/** The store's link to Convex (convex/sync.ts, convex/photos.ts). */
import type { ConvexReactClient } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Op } from "@shared/model";
import type { Changes, Remote } from "./store";

export class ConvexRemote implements Remote {
  /** The signed-in user's token, for photos (StoreProvider keeps it current). */
  token: string | null = null;
  private client: ConvexReactClient;
  private site: string;
  constructor(client: ConvexReactClient, site: string) {
    this.client = client;
    this.site = site;
  }

  connected = () => this.client.connectionState().isWebSocketConnected;

  apply(ops: Op[]) { return this.client.mutation(api.sync.apply, { ops }); }

  follow(since: number, cb: (c: Changes) => void) {
    const watch = this.client.watchQuery(api.sync.changes, { since });
    const tell = () => {
      let r: Changes | undefined;
      try { r = watch.localQueryResult() as Changes | undefined; } catch { return; } // an error on the server: the copy here stays as it is
      if (r !== undefined) cb(r);
    };
    const undo = watch.onUpdate(tell);
    let live = true;
    queueMicrotask(() => { if (live) tell(); });
    return () => { live = false; undo(); };
  }

  private photo(key: string, init?: RequestInit) {
    if (!this.token) throw new Error("Not signed in");
    return fetch(`${this.site}/photo?key=${encodeURIComponent(key)}`, { ...init, headers: { ...init?.headers, Authorization: `Bearer ${this.token}` } });
  }
  async upload(key: string, blob: Blob): Promise<"ok" | "refused"> {
    const r = await this.photo(key, { method: "POST", body: blob, headers: { "Content-Type": blob.type } });
    if (r.ok) return "ok";
    if (r.status === 400 || r.status === 413 || r.status === 415) return "refused";
    throw new Error(`Upload failed (${r.status})`); // signed out, too many today, server trouble: tried again later
  }
  async download(key: string) {
    const r = await this.photo(key);
    return r.ok ? r.blob() : null;
  }
}
