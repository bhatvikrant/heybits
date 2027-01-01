import { beforeEach, expect, test, vi } from "vitest";
import { applyPatch, op, problem, type AnyDoc, type Op, type Table } from "../../shared/model";
import { MemoryLocal, type Profile } from "../../src/store/local";
import { Store, type Changes, type Remote } from "../../src/store/store";

const me: Profile = { userId: "u1", name: "A", email: null, image: null };

/** A server that behaves like convex/sync.ts, with a plug to pull. */
class Server implements Remote {
  up = true;
  rev = 0;
  docs = new Map<string, { table: Table; doc: AnyDoc }>();
  photos = new Map<string, Blob>();
  watchers = new Set<() => void>();
  loseAnswer = false;
  applied = 0;
  connected = () => this.up;
  async apply(ops: Op[]) {
    if (!this.up) throw new Error("offline");
    this.applied += ops.length;
    this.rev++;
    const out = ops.map((o) => {
      const k = `${o.table}/${o.key}`;
      const error = problem(o, this.docs.get(k)?.doc);
      if (!error) this.docs.set(k, { table: o.table, doc: { ...applyPatch(this.docs.get(k)?.doc, o), rev: this.rev } });
      return { id: o.id, error };
    });
    for (const w of this.watchers) w();
    if (this.loseAnswer) { this.loseAnswer = false; throw new Error("connection lost"); }
    return out;
  }
  follow(since: number, cb: (c: Changes) => void) {
    const tell = () => {
      if (!this.up) return;
      if (since > this.rev) return cb({ rev: 0, docs: [], more: true, reset: true });
      cb({ rev: this.rev, docs: [...this.docs.values()].filter((d) => d.doc.rev! > since), more: false, reset: false });
    };
    this.watchers.add(tell);
    queueMicrotask(() => this.watchers.has(tell) && tell());
    return () => void this.watchers.delete(tell);
  }
  async upload(key: string, blob: Blob) { if (!this.up) throw new Error("offline"); this.photos.set(key, blob); return "ok" as const; }
  async download(key: string) { return this.photos.get(key) ?? null; }
}
const settle = () => vi.advanceTimersByTimeAsync(50);
const open = async (local: MemoryLocal, server: Server) => {
  const s = new Store(local, server);
  await s.boot();
  await s.signedIn(me);
  await settle();
  return s;
};
const D = "2027-01-05";
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(1_800_000_000_000); });

test("a change shows at once, reaches the server, and another device sees it", async () => {
  const server = new Server();
  const [a, b] = [await open(new MemoryLocal(), server), await open(new MemoryLocal(), server)];
  a.dispatch(op("days", D, { mood: "good" }));
  expect(a.getState().data.days.get(D)?.mood).toBe("good");
  expect(a.getState().pending).toBe(1);
  await settle();
  expect(a.getState().pending).toBe(0);
  expect(b.getState().data.days.get(D)?.mood).toBe("good");
});

test("offline changes survive closing the app and are sent when back", async () => {
  const server = new Server();
  const local = new MemoryLocal();
  await open(local, server);
  server.up = false;
  const first = new Store(local, server);
  await first.boot();
  first.dispatch(op("days", D, { rating: 7 }));
  await settle();
  // the app is killed; it opens again with no connection
  const again = new Store(local, server);
  await again.boot();
  expect(again.getState()).toMatchObject({ loaded: true, pending: 1 });
  expect(again.getState().data.days.get(D)?.rating).toBe(7);
  server.up = true;
  await again.signedIn(me);
  await settle();
  expect(server.docs.get(`days/${D}`)?.doc).toMatchObject({ rating: 7 });
  expect((await local.read()).ops).toEqual([]);
  // and it is still there after one more restart
  const last = new Store(local, server);
  await last.boot();
  expect(last.getState().data.days.get(D)?.rating).toBe(7);
});

test("what an older version queued for something since removed is dropped, and the rest is sent", async () => {
  const local = new MemoryLocal();
  await local.addOp({ id: "old", table: "inbox" as Table, key: "i", patch: { title: "Email landlord", order: 0 }, at: 1 });
  await local.addOp({ id: "mood", ...op("days", D, { mood: "good" }), at: 2 });
  const server = new Server();
  const s = await open(local, server);
  expect(s.getState().data.days.get(D)).toMatchObject({ mood: "good" });
  expect([...server.docs.keys()]).toEqual([`days/${D}`]);
  expect(s.getState().pending).toBe(0);
  expect(local.ops).toEqual([]);
});

test("a lost answer is sent again and changes nothing twice", async () => {
  const server = new Server();
  const s = await open(new MemoryLocal(), server);
  server.loseAnswer = true;
  s.dispatch(op("days", D, { mood: "low" }));
  await settle();
  expect(s.getState().pending).toBe(1);
  s.dispatch(op("days", D, { mood: "great" }));
  await vi.advanceTimersByTimeAsync(3000);
  expect(s.getState().pending).toBe(0);
  expect(server.docs.get(`days/${D}`)?.doc).toMatchObject({ mood: "great" });
});

test("a day edited offline does not undo what another device changed later", async () => {
  const server = new Server();
  const local = new MemoryLocal();
  await open(local, server);
  server.up = false;
  const phone = new Store(local, server);
  await phone.boot();
  phone.dispatch(op("days", D, { mood: "bad", note: "from the phone" }));
  await vi.advanceTimersByTimeAsync(5000);
  server.up = true;
  const laptop = await open(new MemoryLocal(), server);
  laptop.dispatch(op("days", D, { mood: "good" }));
  await settle();
  await phone.signedIn(me);
  await settle();
  for (const s of [phone, laptop]) expect(s.getState().data.days.get(D)).toMatchObject({ mood: "good", note: "from the phone" });
});

test("someone else signing in never sees or sends what was here", async () => {
  const server = new Server();
  const local = new MemoryLocal();
  const s = await open(local, server);
  server.up = false;
  s.dispatch(op("days", D, { note: "private" }));
  await settle();
  server.up = true;
  const before = server.applied;
  await s.signedIn({ ...me, userId: "u2" });
  await settle();
  expect(s.getState().data.days.size).toBe(0);
  expect(server.applied).toBe(before);
  expect(local.docs.size).toBe(0);
});

test("a photo taken offline waits, is sent once, and one taken off before that is never sent", async () => {
  const server = new Server();
  const local = new MemoryLocal();
  const s = await open(local, server);
  server.up = false;
  const [keep, drop] = [await s.addPhoto(new Blob(["a"])), await s.addPhoto(new Blob(["b"]))];
  s.dispatch(op("days", D, { photo: drop }));
  s.dispatch(op("days", D, { photo: keep }));
  await settle();
  expect(await (await s.photo(keep))!.text()).toBe("a");
  server.up = true;
  await s.send();
  await settle();
  expect([...server.photos.keys()]).toEqual([keep]);
  expect(s.getState().pending).toBe(0);
});

test("what the server refuses is undone and reported", async () => {
  const server = new Server();
  const s = await open(new MemoryLocal(), server);
  const told: string[] = [];
  s.onRefused = (e) => told.push(e);
  s.dispatch(op("days", D, { rating: 11 }));
  expect(told).toHaveLength(1);
  vi.spyOn(server, "apply").mockImplementationOnce(async (ops) => ops.map((o) => ({ id: o.id, error: "No" })));
  s.dispatch(op("days", D, { rating: 5 }));
  await settle();
  expect(told).toEqual([told[0], "No"]);
  expect(s.getState().data.days.get(D)?.rating).toBeUndefined();
});

test("a server whose data was replaced is loaded afresh", async () => {
  const server = new Server();
  const local = new MemoryLocal();
  const s = await open(local, server);
  s.dispatch(op("days", D, { mood: "good" }));
  await settle();
  server.rev = 0;
  server.docs.clear();
  const again = await open(local, server);
  expect(again.getState().loaded).toBe(true);
});
