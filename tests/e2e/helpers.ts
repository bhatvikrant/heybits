import { expect, type Page } from "@playwright/test";
import { ConvexHttpClient } from "convex/browser";
import { readFileSync } from "node:fs";
import { api } from "../../convex/_generated/api";
import type { Table } from "../../shared/model";

/** A photo big enough to need shrinking, drawn in the page. */
export async function bigPhoto(page: Page, hue = 30): Promise<Buffer> {
  const b64 = await page.evaluate(async (h) => {
    const c = new OffscreenCanvas(3000, 2250);
    const x = c.getContext("2d")!;
    const g = x.createLinearGradient(0, 0, 0, 2250);
    g.addColorStop(0, `hsl(${h + 180} 60% 75%)`); g.addColorStop(0.6, `hsl(${h} 80% 75%)`); g.addColorStop(0.61, `hsl(${h + 90} 35% 35%)`); g.addColorStop(1, `hsl(${h + 90} 40% 20%)`);
    x.fillStyle = g; x.fillRect(0, 0, 3000, 2250);
    x.fillStyle = `hsl(${h + 10} 95% 65%)`; x.beginPath(); x.arc(2100, 900, 260, 0, 7); x.fill();
    const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 0.9 })).arrayBuffer());
    let s = ""; for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s);
  }, hue);
  return Buffer.from(b64, "base64");
}

/** Signs in through the test-only provider (convex/auth.ts), which exists only on a local deployment. */
export async function signIn(page: Page, email: string, flow: "signUp" | "signIn") {
  // the folded parts of Today open, as for someone who leaves them so; today.spec.ts has the folds themselves
  await page.addInitScript(() => { if (!localStorage.getItem("heybits:folds")) localStorage.setItem("heybits:folds", JSON.stringify(["keep", "more"])); });
  await page.goto("/");
  await page.waitForFunction(() => typeof window.__e2eSignIn === "function");
  await page.evaluate(([e, f]) => window.__e2eSignIn!({ email: e, password: "e2e-password-1", flow: f, name: "E2E Person" }), [email, flow]);
}
export const newEmail = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@heybits.test`;

export async function signUp(page: Page, habits: string[] = ["Exercise", "Read"]): Promise<string> {
  const email = newEmail();
  await signIn(page, email, "signUp");
  await expect(page.getByRole("heading", { name: "What do you want to keep up?" })).toBeVisible();
  for (const h of habits) await page.getByRole("button", { name: h, exact: true }).click();
  await page.getByRole("button", { name: habits.length ? `Start with ${habits.length}` : "Skip for now" }).click();
  await expect(page.getByRole("heading", { name: HELLO })).toBeVisible();
  return email;
}

/** Opens the Add sheet from Today's list; the last button in it saves. */
export async function openAdd(page: Page) {
  await page.getByRole("region", { name: "Today’s plan" }).getByRole("button", { name: "Add", exact: true }).click();
  return page.getByRole("dialog", { name: "Add" });
}
export async function add(page: Page, text: string, often?: string) {
  const sheet = await openAdd(page);
  await sheet.getByLabel("Add something").fill(text);
  if (often) await sheet.getByRole("button", { name: often, exact: true }).click();
  await sheet.getByRole("button", { name: "Add", exact: true }).click();
  await expect(sheet).toBeHidden();
}
export const HELLO = /^(Morning|Afternoon|Evening|Still up)/;

/** Changes and photos the device has not sent yet. */
export const waiting = (page: Page) => page.evaluate(() => new Promise<number>((resolve) => {
  const open = indexedDB.open("heybits");
  open.onsuccess = () => {
    const tx = open.result.transaction(["ops", "meta"], "readonly");
    const ops = tx.objectStore("ops").count();
    const photos = tx.objectStore("meta").get("pendingPhotos");
    tx.oncomplete = () => { open.result.close(); resolve(ops.result + ((photos.result as string[] | undefined)?.length ?? 0)); };
  };
  open.onerror = () => resolve(-1);
}));
export const synced = (page: Page) => expect.poll(() => waiting(page)).toBe(0);

/** A connection that can really be cut: setOffline alone leaves an open WebSocket working. Call before the page loads. */
export async function cable(page: Page) {
  let cut = false;
  const open = new Set<{ close: () => Promise<void> }>();
  await page.routeWebSocket(/\/api\/.*sync/, (ws) => {
    if (cut) { void ws.close(); return; }
    ws.connectToServer();
    open.add(ws);
  });
  return async (down: boolean) => {
    cut = down;
    await page.context().setOffline(down);
    if (down) { for (const ws of open) await ws.close(); open.clear(); }
  };
}

/** Puts history straight into an account on the local backend: weeks of it by hand would take minutes. */
export async function history(email: string, ops: { table: string; key: string; patch: Record<string, unknown> }[]) {
  const url = readFileSync(".env.local", "utf8").match(/^VITE_CONVEX_URL=(.+)$/m)![1].trim();
  if (!url.startsWith("http://127.0.0.1")) throw new Error("local only");
  const client = new ConvexHttpClient(url);
  const { tokens } = await client.action(api.auth.signIn, { provider: "password", params: { email, password: "e2e-password-1", flow: "signIn" } });
  client.setAuth(tokens!.token);
  const at = Date.now() - 1000;
  const sent = await client.mutation(api.sync.apply, { ops: ops.map((o, i) => ({ id: `h${at}-${i}`, at, ...o, table: o.table as Table })) });
  const wrong = sent.find((s) => s.error);
  if (wrong) throw new Error(wrong.error!);
}
