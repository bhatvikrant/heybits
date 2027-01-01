/**
 * The app's data. Every screen reads `data`, a copy of the account's documents kept on this device with
 * the changes made here already in it. A change is made here first, written to the queue on the device,
 * and sent when there is a connection; the server's own changes are followed as they happen.
 *
 * Changes are patches with a time (shared/model.ts), so making one twice does nothing the second time.
 * That is what keeps this simple: the queue can be sent again after a lost answer, and can be laid over
 * whatever the server has sent, without working out which of the two came first.
 */
import { TABLES, applyPatch, problem, type AnyDoc, type DocOf, type Op, type Table } from "@shared/model";
import { MemoryLocal, type Local, type Profile, type QueuedOp, type Row } from "./local";

export type Data = { [T in Table]: ReadonlyMap<string, DocOf[T]> };
export type Changes = { rev: number; docs: Row[]; more: boolean; reset: boolean } | null;

export interface Remote {
  connected(): boolean;
  apply(ops: Op[]): Promise<{ id: string; error: string | null }[]>;
  /** Calls back with everything after `since`, now and whenever it changes, until told to stop. */
  follow(since: number, cb: (c: Changes) => void): () => void;
  upload(key: string, blob: Blob): Promise<"ok" | "refused">;
  download(key: string): Promise<Blob | null>;
}

export type State = {
  /** The device's own copy has been read. */
  ready: boolean;
  /** There is a copy to show: false only on a new device until its first load. */
  loaded: boolean;
  profile: Profile | null;
  data: Data;
  /** Changes and photos not on the server yet. */
  pending: number;
  /** Nothing can be stored here, so nothing survives a reload. */
  memoryOnly: boolean;
};

const empty = (): Data => ({ habits: new Map(), ticks: new Map(), tasks: new Map(), days: new Map(), settings: new Map(), reflections: new Map(), quotes: new Map(), goals: new Map(), foods: new Map(), commitments: new Map(), focus: new Map(), todos: new Map() });
const uuid = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
export const newKey = uuid;

const BATCH = 50;
const RETRY_MS = [2_000, 15_000, 60_000];

export class Store {
  private state: State = { ready: false, loaded: false, profile: null, data: empty(), pending: 0, memoryOnly: false };
  private listeners = new Set<() => void>();
  /** The server's documents, without what is still queued. */
  private base: Data = empty();
  private ops: QueuedOp[] = [];
  private rev: number | null = null;
  private photosPending = new Set<string>();
  /** The account the server says is signed in; null while unknown or signed out. */
  private online: string | null = null;
  private unfollow: (() => void) | null = null;
  private sending = false;
  private uploading = false;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private failures = 0;
  /** Moves on when the copy is wiped: an answer to something asked before belongs to nobody. */
  private generation = 0;
  private lastAt = 0;
  private memorySeq = -1;

  /** A change the server refused: undone here, and worth telling. */
  onRefused: (error: string) => void = () => {};

  private local: Local;
  private remote: Remote;
  constructor(local: Local, remote: Remote) {
    this.local = local;
    this.remote = remote;
  }

  getState = (): State => this.state;
  subscribe = (l: () => void) => { this.listeners.add(l); return () => void this.listeners.delete(l); };
  private set(next: Partial<State>) {
    this.state = { ...this.state, ...next, pending: this.ops.length + this.photosPending.size };
    for (const l of this.listeners) l();
  }

  async boot(): Promise<void> {
    let memoryOnly = false;
    let r: Awaited<ReturnType<Local["read"]>>;
    try {
      r = await this.local.read();
    } catch {
      this.local = new MemoryLocal();
      memoryOnly = true;
      r = await this.local.read();
    }
    this.base = merge(empty(), r.rows);
    this.ops = await this.current(r.ops);
    this.rev = r.meta.rev;
    this.photosPending = new Set(r.pendingPhotos);
    this.set({ ready: true, loaded: this.rev !== null, profile: r.meta.profile, data: overlay(this.base, this.ops), memoryOnly });
  }

  /** Without changes to things the app no longer has, left in the queue by an older version. They are taken off the device too. */
  private async current(ops: QueuedOp[]): Promise<QueuedOp[]> {
    const gone = ops.filter((o) => !TABLES.includes(o.table));
    if (!gone.length) return ops;
    await this.local.commit([], null, gone.map((o) => o.seq)).catch(() => {});
    return ops.filter((o) => TABLES.includes(o.table));
  }

  /** The server has said who is signed in (null: nobody, or not known). */
  async signedIn(me: Profile | null): Promise<void> {
    if (!this.state.ready) return;
    if (!me) {
      this.online = null;
      this.stop();
      return;
    }
    if (this.state.profile && this.state.profile.userId !== me.userId) await this.forget();
    if (JSON.stringify(this.state.profile) !== JSON.stringify(me)) {
      this.set({ profile: me });
      await this.local.setProfile(me).catch(() => {});
    }
    if (this.online === me.userId) return;
    this.online = me.userId;
    this.follow();
    void this.send();
  }

  /** Clears this device: on sign-out, account deletion, or when someone else signs in. */
  async forget(): Promise<void> {
    this.generation++;
    this.online = null;
    this.stop();
    clearTimeout(this.retry);
    this.base = empty();
    this.ops = [];
    this.rev = null;
    this.photosPending.clear();
    this.set({ loaded: false, profile: null, data: empty() });
    // kept by the focus timer and the timetable studio
    try { localStorage.removeItem("heybits:focus"); localStorage.removeItem("heybits:stickers"); } catch { /* no storage, nothing to clear */ }
    await this.local.wipe().catch(() => {});
  }

  /** Make changes, all at once. They show immediately and are safe on the device a moment later. */
  dispatch(...changes: Pick<Op, "table" | "key" | "patch">[]): void {
    if (!changes.length) return;
    // never two changes with the same time, and never one behind the last, even if the clock is set back
    const at = (this.lastAt = Math.max(Date.now(), this.lastAt + 1));
    const generation = this.generation;
    const added: QueuedOp[] = [];
    let data = this.state.data;
    for (const c of changes) {
      const op: QueuedOp = { ...c, id: uuid(), at, seq: this.memorySeq-- };
      const error = problem(op, data[op.table].get(op.key));
      if (error) { this.onRefused(error); continue; }
      data = overlay(data, [op]);
      added.push(op);
    }
    if (!added.length) return;
    this.ops = [...this.ops, ...added];
    this.set({ data });
    const saved = added.map(async (op) => {
      const { seq: _, ...plain } = op;
      const seq = await this.local.addOp(plain);
      if (generation === this.generation) op.seq = seq;
    });
    // storage full or broken: the change is still in memory and still sent
    void Promise.allSettled(saved).then(() => this.send());
  }

  /* ---- the server's changes ---- */
  private stop() { this.unfollow?.(); this.unfollow = null; }
  private follow() {
    this.stop();
    const since = this.rev ?? 0;
    let live = true;
    const undo = this.remote.follow(since, (c) => { if (live && c) this.receive(since, c); });
    this.unfollow = () => { live = false; undo(); };
  }
  private receive(since: number, c: NonNullable<Changes>) {
    if (c.reset) {
      this.base = empty();
      this.rev = null;
      this.set({ data: overlay(this.base, this.ops) });
      void this.local.commit([], 0, []).catch(() => {});
      this.follow();
      return;
    }
    if (c.docs.length) {
      this.base = merge(this.base, c.docs);
      this.set({ data: overlay(this.base, this.ops) });
    }
    if (c.rev !== since || this.rev === null) {
      // a first load counts only once it is complete, so a half-loaded copy never passes for the whole
      const done = !c.more || this.state.loaded;
      this.rev = c.rev;
      void this.local.commit(c.docs, done ? c.rev : null, []).catch(() => {});
      if (!c.more && !this.state.loaded) this.set({ loaded: true });
      if (c.rev !== since) this.follow();
    }
  }

  /* ---- this device's changes ---- */
  /** Sends what is waiting. Called after every change, when the connection returns, and when the app comes to the front. */
  send = async (): Promise<void> => {
    if (this.sending || !this.online || !this.remote.connected()) return;
    this.sending = true;
    const generation = this.generation;
    let failed = false;
    try {
      await this.adopt();
      while (this.ops.length && generation === this.generation) {
        const batch = this.ops.slice(0, BATCH);
        const out = new Map((await this.remote.apply(batch.map(({ seq: _, ...op }) => op))).map((o) => [o.id, o.error]));
        if (generation !== this.generation) return;
        const made = batch.filter((o) => out.get(o.id) === null);
        // what was just made is now part of the base, so it stays on screen until the server's copy of it arrives
        const next = overlay(this.base, made);
        const rows = made.map((o): Row => ({ table: o.table, doc: next[o.table].get(o.key)! }));
        this.base = next;
        const sent = new Set(batch.map((o) => o.id));
        this.ops = this.ops.filter((o) => !sent.has(o.id));
        this.set({ data: overlay(this.base, this.ops) });
        await this.local.commit(rows, null, batch.map((o) => o.seq).filter((s) => s > 0)).catch(() => {});
        for (const o of batch) { const error = out.get(o.id); if (error) this.onRefused(error); }
      }
      this.failures = 0;
    } catch {
      failed = true;
    } finally {
      this.sending = false;
    }
    if (generation !== this.generation) return;
    if (failed) this.again();
    else if (this.ops.length) void this.send();
    else void this.sendPhotos();
  };

  /** Changes queued by another tab that was closed before it could send them. */
  private async adopt() {
    if (this.state.memoryOnly) return;
    const generation = this.generation;
    const stored = await this.local.waiting().catch(() => null);
    if (!stored || generation !== this.generation) return;
    const ops = await this.current(stored.ops);
    if (generation !== this.generation) return;
    const known = new Set(this.ops.map((o) => o.id));
    const others = ops.filter((o) => !known.has(o.id));
    for (const k of stored.pendingPhotos) this.photosPending.add(k);
    if (others.length) {
      this.ops = [...others, ...this.ops];
      this.set({ data: overlay(this.base, this.ops) });
    }
  }

  private again() {
    clearTimeout(this.retry);
    this.retry = setTimeout(() => void this.send(), RETRY_MS[Math.min(this.failures++, RETRY_MS.length - 1)]);
  }

  /* ---- photos ---- */
  /** Keeps a photo on the device until it can be sent, and returns its key. */
  async addPhoto(blob: Blob): Promise<string> {
    const key = uuid();
    await this.keepPhoto(key, blob);
    return key;
  }
  async keepPhoto(key: string, blob: Blob): Promise<void> {
    await this.local.putPhoto(key, blob, true);
    this.photosPending.add(key);
    this.set({});
  }
  /** The device's copy, or the server's; null when there is neither (offline, never opened here). */
  async photo(key: string): Promise<Blob | null> {
    const here = await this.local.getPhoto(key).catch(() => undefined);
    if (here) return here.blob;
    if (!this.online) return null;
    const generation = this.generation;
    const blob = await this.remote.download(key).catch(() => null);
    if (blob && generation === this.generation) await this.local.putPhoto(key, blob, false).catch(() => {});
    return blob;
  }
  /** The same, without keeping what is fetched: an export would push the recent ones off the device. */
  photoOnly = async (key: string): Promise<Blob | null> => {
    const here = await this.local.getPhoto(key).catch(() => undefined);
    return here?.blob ?? (this.online ? this.remote.download(key) : null);
  };
  private async sendPhotos() {
    if (this.uploading || !this.photosPending.size) return;
    this.uploading = true;
    const generation = this.generation;
    let failed = false;
    try {
      for (const key of [...this.photosPending]) {
        if (!this.online || !this.remote.connected()) break;
        const p = await this.local.getPhoto(key);
        if (generation !== this.generation) return;
        const used = [...this.state.data.days.values()].some((d) => d.photo === key);
        if (p && used) {
          const r = await this.remote.upload(key, p.blob);
          if (generation !== this.generation) return;
          if (r === "ok") await this.local.putPhoto(key, p.blob, false);
          else { this.onRefused("That photo could not be saved"); await this.local.dropPhoto(key); }
        } else await this.local.dropPhoto(key); // replaced or taken off before it was ever sent
        this.photosPending.delete(key);
        this.set({});
      }
    } catch {
      failed = true;
    } finally {
      this.uploading = false;
    }
    if (failed && generation === this.generation) this.again();
  }
}

/** The data with these documents in place of its own. Tables that do not change keep their identity. */
function merge(data: Data, rows: Row[]): Data {
  const next = { ...data } as Record<Table, Map<string, AnyDoc>>;
  for (const t of TABLES) {
    const mine = rows.filter((r) => r.table === t);
    if (!mine.length) continue;
    next[t] = new Map(next[t]);
    for (const { doc } of mine) next[t].set(doc.key, doc);
  }
  return next as unknown as Data;
}

/** The data with these changes made on top. One that no longer makes sense is left out; the server will say so. */
function overlay(data: Data, ops: Op[]): Data {
  const next = { ...data } as Record<Table, Map<string, AnyDoc>>;
  const copied = new Set<Table>();
  for (const o of ops) {
    const before = next[o.table].get(o.key);
    if (problem(o, before)) continue;
    const after = applyPatch(before, o);
    if (after === before) continue;
    if (!copied.has(o.table)) { next[o.table] = new Map(next[o.table]); copied.add(o.table); }
    next[o.table].set(o.key, after);
  }
  return copied.size ? (next as unknown as Data) : data;
}
