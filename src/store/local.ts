/** What is kept on this device: the copy of the account's documents, the queue of changes, and photos. */
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { AnyDoc, Op, Table } from "@shared/model";

export type Row = { table: Table; doc: AnyDoc };
export type QueuedOp = Op & { seq: number };
export type Profile = { userId: string; name: string | null; email: string | null; image: string | null };
export type Meta = { profile: Profile | null; /** The change number the copy is up to; null until the first full load. */ rev: number | null };
/** `pending`: not on the server yet. */
export type StoredPhoto = { blob: Blob; at: number; pending: boolean };

export interface Local {
  read(): Promise<{ meta: Meta; rows: Row[]; ops: QueuedOp[]; pendingPhotos: string[] }>;
  /** Only what is waiting to be sent: another tab may have added to it. */
  waiting(): Promise<{ ops: QueuedOp[]; pendingPhotos: string[] }>;
  addOp(op: Op): Promise<number>;
  /** Documents, how far they are up to, and the changes they now include, all or nothing. */
  commit(rows: Row[], rev: number | null, drop: number[]): Promise<void>;
  setProfile(p: Profile): Promise<void>;
  putPhoto(key: string, blob: Blob, pending: boolean): Promise<void>;
  getPhoto(key: string): Promise<StoredPhoto | undefined>;
  dropPhoto(key: string): Promise<void>;
  wipe(): Promise<void>;
}

/** Photos kept for looking back with no connection, besides those still waiting to be sent. */
const PHOTOS_KEPT = 90;

interface Schema extends DBSchema {
  docs: { key: string; value: Row };
  ops: { key: number; value: Op & { seq?: number } };
  meta: { key: string; value: unknown };
  photos: { key: string; value: StoredPhoto };
}
const STORES = ["docs", "ops", "meta", "photos"] as const;

/** WebKit can leave an IndexedDB request unanswered for good after the app comes back from the background. */
const TIMEOUT_MS = 4000;
const orTimeout = <T,>(p: Promise<T>): Promise<T> => {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<never>((_, no) => { t = setTimeout(() => no(new Error("Storage did not answer")), TIMEOUT_MS); })]).finally(() => clearTimeout(t));
};

export class IdbLocal implements Local {
  private opened: Promise<IDBPDatabase<Schema>> | null = null;

  private db(): Promise<IDBPDatabase<Schema>> {
    if (this.opened) return this.opened;
    const forget = () => { if (this.opened === p) this.opened = null; };
    const p: Promise<IDBPDatabase<Schema>> = openDB<Schema>("heybits", 1, {
      upgrade(d) {
        const has = (n: string) => d.objectStoreNames.contains(n as never);
        if (!has("docs")) d.createObjectStore("docs");
        if (!has("ops")) d.createObjectStore("ops", { keyPath: "seq", autoIncrement: true });
        if (!has("meta")) d.createObjectStore("meta");
        if (!has("photos")) d.createObjectStore("photos");
      },
      // a newer version of the app in another tab needs this connection gone
      blocking() { void p.then((d) => d.close()); forget(); },
      terminated: forget,
    });
    p.catch(forget);
    return (this.opened = p);
  }

  /** Runs f, and once more on a fresh connection if it fails (WebKit drops connections). Every write here may safely run twice. */
  private async with<T>(f: (d: IDBPDatabase<Schema>) => Promise<T>): Promise<T> {
    const go = async () => orTimeout(this.db().then(f));
    try { return await go(); } catch { this.opened = null; return go(); }
  }

  read() {
    return this.with(async (d) => {
      const tx = d.transaction(STORES, "readonly");
      const [profile, rev, rows, ops, photoKeys] = await Promise.all([
        tx.objectStore("meta").get("profile"), tx.objectStore("meta").get("rev"),
        tx.objectStore("docs").getAll(), tx.objectStore("ops").getAll(), tx.objectStore("meta").get("pendingPhotos"),
      ]);
      return {
        meta: { profile: (profile as Profile | undefined) ?? null, rev: (rev as number | undefined) ?? null },
        rows, ops: ops as QueuedOp[], pendingPhotos: (photoKeys as string[] | undefined) ?? [],
      };
    });
  }

  waiting() {
    return this.with(async (d) => {
      const tx = d.transaction(["ops", "meta"], "readonly");
      const [ops, keys] = await Promise.all([tx.objectStore("ops").getAll(), tx.objectStore("meta").get("pendingPhotos")]);
      return { ops: ops as QueuedOp[], pendingPhotos: (keys as string[] | undefined) ?? [] };
    });
  }

  async addOp(op: Op) {
    return (await this.with((d) => d.add("ops", op))) as number;
  }

  commit(rows: Row[], rev: number | null, drop: number[]) {
    return this.with(async (d) => {
      const tx = d.transaction(["docs", "meta", "ops"], "readwrite");
      for (const r of rows) void tx.objectStore("docs").put(r, `${r.table}/${r.doc.key}`);
      if (rev !== null) void tx.objectStore("meta").put(rev, "rev");
      for (const s of drop) void tx.objectStore("ops").delete(s);
      await tx.done;
    });
  }

  async setProfile(p: Profile) { await this.with((d) => d.put("meta", p, "profile")); }

  putPhoto(key: string, blob: Blob, pending: boolean) {
    return this.with(async (d) => {
      const tx = d.transaction(["photos", "meta"], "readwrite");
      const photos = tx.objectStore("photos");
      await photos.put({ blob, at: Date.now(), pending }, key);
      const list = new Set((await tx.objectStore("meta").get("pendingPhotos")) as string[] | undefined);
      if (pending) list.add(key); else list.delete(key);
      await tx.objectStore("meta").put([...list], "pendingPhotos");
      // drop the oldest copies; the server has them
      if ((await photos.count()) > PHOTOS_KEPT + list.size) {
        const old: { key: string; at: number }[] = [];
        for (let c = await photos.openCursor(); c; c = await c.continue()) if (!c.value.pending && c.key !== key) old.push({ key: c.key, at: c.value.at });
        old.sort((a, b) => a.at - b.at);
        for (const o of old.slice(0, Math.max(0, old.length - PHOTOS_KEPT + 1))) void photos.delete(o.key);
      }
      await tx.done;
    });
  }
  getPhoto(key: string) { return this.with((d) => d.get("photos", key)); }
  dropPhoto(key: string) {
    return this.with(async (d) => {
      const tx = d.transaction(["photos", "meta"], "readwrite");
      void tx.objectStore("photos").delete(key);
      const list = ((await tx.objectStore("meta").get("pendingPhotos")) as string[] | undefined) ?? [];
      void tx.objectStore("meta").put(list.filter((k) => k !== key), "pendingPhotos");
      await tx.done;
    });
  }
  wipe() {
    return this.with(async (d) => {
      const tx = d.transaction(STORES, "readwrite");
      for (const s of STORES) void tx.objectStore(s).clear();
      await tx.done;
    });
  }
}

/** When the browser will not store anything (blocked, some private windows): works while online, and forgets on reload. Also the tests' store. */
export class MemoryLocal implements Local {
  meta: Meta = { profile: null, rev: null };
  docs = new Map<string, Row>();
  ops: QueuedOp[] = [];
  photos = new Map<string, StoredPhoto>();
  private seq = 0;
  async read() {
    return { meta: { ...this.meta }, rows: [...this.docs.values()], ops: [...this.ops], pendingPhotos: [...this.photos].filter(([, p]) => p.pending).map(([k]) => k) };
  }
  async waiting() { const { ops, pendingPhotos } = await this.read(); return { ops, pendingPhotos }; }
  async addOp(op: Op) { this.ops.push({ ...op, seq: ++this.seq }); return this.seq; }
  async commit(rows: Row[], rev: number | null, drop: number[]) {
    for (const r of rows) this.docs.set(`${r.table}/${r.doc.key}`, r);
    if (rev !== null) this.meta.rev = rev;
    this.ops = this.ops.filter((o) => !drop.includes(o.seq));
  }
  async setProfile(p: Profile) { this.meta.profile = p; }
  async putPhoto(key: string, blob: Blob, pending: boolean) { this.photos.set(key, { blob, at: Date.now(), pending }); }
  async getPhoto(key: string) { return this.photos.get(key); }
  async dropPhoto(key: string) { this.photos.delete(key); }
  async wipe() { this.meta = { profile: null, rev: null }; this.docs.clear(); this.ops = []; this.photos.clear(); }
}
