import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { bigPhoto, cable, history, signIn, signUp, synced } from "./helpers";

const tab = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).filter({ visible: true });
const card = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const date = (m: number, d: number) => `2027-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

test("the month: numbers against the last one, highlights, areas, and looking back on its last evening", async ({ page }) => {
  // a Sunday, and the last of January
  await page.clock.install({ time: new Date(2027, 0, 31, 18) });
  const email = await signUp(page, []);
  await history(email, [
    { table: "habits", key: "run", patch: { name: "Run", icon: "dumbbell", order: 0, area: "health", schedules: [{ from: date(1, 1), days: [0, 1, 2, 3, 4, 5, 6] }] } },
    { table: "habits", key: "read", patch: { name: "Read", icon: "book", order: 1, schedules: [{ from: date(1, 1), days: [0, 1, 2, 3, 4, 5, 6] }] } },
    ...Array.from({ length: 12 }, (_, i) => ({ table: "ticks", key: `run:${date(1, 10 + i)}`, patch: { habit: "run", date: date(1, 10 + i), state: "done" } })),
    { table: "ticks", key: `read:${date(1, 10)}`, patch: { habit: "read", date: date(1, 10), state: "done" } },
    { table: "days", key: "2026-12-20", patch: { rating: 4 } },
    { table: "days", key: date(1, 10), patch: { rating: 6, mood: "good", learnings: [{ text: "Slow is smooth", star: true }] } },
    { table: "days", key: date(1, 20), patch: { rating: 9, mood: "great" } },
  ]);
  const invite = page.getByRole("link", { name: /Look back on January/ });
  await invite.click();
  await expect(page.getByRole("heading", { name: "January 2027" })).toBeVisible();
  const numbers = page.getByRole("region", { name: "The month in numbers" });
  await expect(numbers).toContainText("7.5");
  await expect(numbers).toContainText("13");
  await expect(numbers).toContainText("The smaller numbers are December.");
  await expect(card(page, "Highlights")).toContainText("20 January, rated 9");
  await expect(card(page, "Highlights")).toContainText("Run, 12 days");
  await expect(card(page, "Highlights")).toContainText("Run, 12 of 31");
  await expect(card(page, "Habits").getByRole("listitem").filter({ hasText: "Health" })).toContainText("12 of 31");
  await expect(card(page, "Achievements")).toContainText("Slow is smooth");
  await expect(card(page, "How the days went")).toContainText("4 Jan to 10 Jan: average 6");

  const reflect = card(page, "Look back on it");
  await reflect.getByLabel("What went well?").fill("The running");
  await reflect.getByRole("button", { name: "8 out of 10" }).click();
  await synced(page);
  await tab(page, "Today").click();
  await expect(invite).toBeHidden();

  // tagging a habit covers the days it already has
  await tab(page, "More").click();
  await page.getByRole("button", { name: /Edit Read/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Learning" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await tab(page, "Review").click();
  await page.getByRole("button", { name: "Month", exact: true }).click();
  await expect(card(page, "Habits").getByRole("listitem").filter({ hasText: "Learning" })).toContainText("1 of 31");
  await expect(reflect.getByLabel("What went well?")).toHaveValue("The running");
  await page.getByRole("button", { name: "The month before" }).click();
  await expect(reflect.getByLabel("What went well?")).toHaveValue("");
});

test("goals: added, ticked, edited, deleted and brought back, with no signal, and a step counts as an achievement", async ({ page }) => {
  const offline = await cable(page);
  await page.clock.install({ time: new Date(2027, 1, 10, 9) });
  const email = await signUp(page, []);
  await synced(page);
  await tab(page, "Review").click();
  await page.getByRole("button", { name: "Year", exact: true }).click();
  await offline(true);
  await page.getByRole("button", { name: "Add a goal" }).click();
  const add = page.getByRole("dialog", { name: "Add a goal" });
  await add.getByLabel("Name").fill("Career growth");
  await expect(add.getByRole("button", { name: "Add goal" })).toBeDisabled();
  await add.getByLabel("Milestone 1", { exact: true }).fill("Ask for the project");
  await add.getByLabel("Milestone 1", { exact: true }).press("Enter");
  await expect(add.getByLabel("Milestone 2", { exact: true })).toBeFocused();
  await page.keyboard.type("Give the talk");
  await add.getByLabel("Finish by").selectOption("2027-06");
  await add.getByRole("button", { name: "Career" }).click();
  await add.getByRole("button", { name: "Add goal" }).click();
  await expect(add).toBeHidden();
  const goals = card(page, "Goals");
  await expect(goals).toContainText("0 of 2");
  await expect(goals).toContainText("Career, by June 2027");
  await goals.getByText("Career growth").click();
  await goals.getByRole("checkbox", { name: "Ask for the project" }).click();
  await expect(goals).toContainText("1 of 2");

  await goals.getByRole("button", { name: "Edit Career growth" }).click();
  const edit = page.getByRole("dialog", { name: "Edit goal" });
  await edit.getByRole("button", { name: "Delete" }).click();
  await expect(goals.getByText("Career growth")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(goals).toContainText("1 of 2");
  await offline(false);
  await synced(page);

  const other = await (await page.context().browser()!.newContext()).newPage();
  await other.clock.install({ time: new Date(2027, 1, 10, 9) });
  await signIn(other, email, "signIn");
  await tab(other, "Review").click();
  await other.getByRole("button", { name: "Month", exact: true }).click();
  await expect(card(other, "Achievements")).toContainText("Ask for the project");
  await expect(card(other, "Achievements")).toContainText("10 Feb, Career growth");
  await other.close();
});

test("the year in review: card by card, and offered on 31 December until opened", async ({ page }) => {
  await page.clock.install({ time: new Date(2027, 11, 31, 10) });
  const email = await signUp(page, []);
  await history(email, Array.from({ length: 40 }, (_, i) => {
    const d = new Date(Date.UTC(2027, 9, 10 + i)).toISOString().slice(0, 10);
    return { table: "days", key: d, patch: { mood: "good", rating: d < "2027-11-01" ? 5 : 8, learnings: [{ text: `Thing ${i}` }] } };
  }));
  await page.getByRole("link", { name: /Your 2027 is ready/ }).click();
  await expect(page.getByRole("heading", { name: "Your 2027" })).toBeVisible();
  await expect(page.getByText("10 October to 31 December")).toBeVisible();
  await expect(page.getByText("40 days recorded")).toBeInViewport();
  await expect(page.getByRole("button", { name: "The card before" })).toBeDisabled();
  await page.getByRole("button", { name: "The next card" }).click();
  await expect(page.getByText("out of 10, your average day")).toBeInViewport({ ratio: 1 });
  await page.getByRole("list", { name: "The year, card by card" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("November", { exact: true })).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("End");
  await expect(page.getByText("40 things written down. The latest 5:")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "The next card" })).toBeDisabled();
  await page.getByRole("link", { name: "Close" }).click();
  await expect(page).toHaveURL(/year=now/);
  await tab(page, "Today").click();
  await expect(page.getByText("To do")).toBeVisible();
  await expect(page.getByRole("link", { name: /Your 2027 is ready/ })).toHaveCount(0);
  // nothing entered that year
  await page.goto("/year/2025");
  await expect(page).toHaveURL(/\/review/);
});

test("a quiet day brings back something from before", async ({ page }) => {
  await page.clock.install({ time: new Date(2027, 1, 20, 9) });
  const email = await signUp(page, []);
  await history(email, [{ table: "days", key: date(2, 3), patch: { learnings: [{ text: "Ask twice" }] } }]);
  const back = page.getByRole("link", { name: /From 3 February.*Ask twice/ });
  await expect(back).toBeVisible();
  await page.getByLabel("Add something").fill("Post the letter");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(back).toHaveCount(0);
});

/** Chromium under test cannot reach a push service, so the browser's half is stood in for. The server's half is real. */
const fakePush = (page: Page, answer: "granted" | "denied") => page.addInitScript((permission) => {
  let sub: unknown = null;
  const n = Math.random().toString(36).slice(2);
  const manager = {
    getSubscription: async () => sub,
    subscribe: async (o: { applicationServerKey: Uint8Array }) => (sub = {
      endpoint: `https://fcm.googleapis.com/fcm/send/e2e-${n}`, options: { applicationServerKey: o.applicationServerKey.buffer },
      toJSON: () => ({ endpoint: `https://fcm.googleapis.com/fcm/send/e2e-${n}`, keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) } }),
      unsubscribe: async () => { sub = null; return true; },
    }),
  };
  const reg = { pushManager: manager };
  Object.defineProperty(navigator.serviceWorker, "ready", { get: () => Promise.resolve(reg) });
  navigator.serviceWorker.getRegistration = async () => reg as unknown as ServiceWorkerRegistration;
  let now = "default";
  Object.defineProperty(Notification, "permission", { get: () => now });
  Notification.requestPermission = async () => (now = permission) as NotificationPermission;
}, answer);

test("the evening reminder: off at first, on at a chosen time, and off again", async ({ page }) => {
  await fakePush(page, "granted");
  const email = await signUp(page, []);
  await tab(page, "More").click();
  const box = card(page, "Evening reminder");
  const toggle = box.getByRole("switch", { name: "Evening reminder" });
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(box.getByLabel("Time")).toHaveValue("21:00");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await box.getByLabel("Time").fill("20:15");
  await box.getByLabel("Time").blur();

  const other = await (await page.context().browser()!.newContext()).newPage();
  await fakePush(other, "granted");
  await signIn(other, email, "signIn");
  await tab(other, "More").click();
  const there = card(other, "Evening reminder");
  await expect(there.getByLabel("Time")).toHaveValue("20:15");
  await there.getByRole("button", { name: "Add this device" }).click();
  await expect(there.getByRole("button", { name: "Add this device" })).toHaveCount(0);
  await there.getByRole("switch").click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await other.close();
});

test("the evening reminder says so when the browser refuses, and tells an iPhone to install first", async ({ page, browser }) => {
  await fakePush(page, "denied");
  await signUp(page, []);
  await tab(page, "More").click();
  const box = card(page, "Evening reminder");
  await box.getByRole("switch").click();
  await expect(box.getByRole("status")).toContainText("blocked in this browser");
  await expect(box.getByRole("switch")).toHaveAttribute("aria-checked", "false");

  const phone = await (await browser.newContext({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1" })).newPage();
  await phone.addInitScript(() => { delete (window as { PushManager?: unknown }).PushManager; });
  await signUp(phone, []);
  await tab(phone, "More").click();
  await expect(card(phone, "Evening reminder").getByRole("status")).toContainText("Add to Home Screen");
  await expect(card(phone, "Evening reminder").getByRole("switch")).toBeDisabled();
  await phone.close();
});

test("export: one file with everything in it, photos too", async ({ page }) => {
  await signUp(page, ["Read"]);
  await page.locator('input[type="file"]').first().setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: await bigPhoto(page) });
  await expect(page.locator("img.photo")).toBeVisible();
  await page.getByLabel("Note").fill('She said "yes", then left\n=1+1');
  await page.getByRole("checkbox", { name: "Read" }).click();
  await synced(page);
  await tab(page, "More").click();
  const waits = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export everything" }).click();
  const file = await (await waits).path();
  await expect(page.getByRole("link", { name: "save the file" })).toBeVisible();
  // the system's own unzip checks every file against its checksum
  expect(execFileSync("unzip", ["-t", file], { encoding: "utf8" })).toContain("No errors detected");
  const read = (name: string) => execFileSync("unzip", ["-p", file, name], { encoding: "utf8" });
  const all = JSON.parse(read("heybits.json")) as { habits: { name: string }[]; days: { note: string; photo: string }[]; ticks: unknown[] };
  expect(all.habits[0].name).toBe("Read");
  expect(all.ticks).toHaveLength(1);
  expect(all.days[0].photo).toMatch(/^photos\/\d{4}-\d\d-\d\d\.(jpg|webp)$/);
  expect(execFileSync("unzip", ["-l", file], { encoding: "utf8" })).toContain(all.days[0].photo);
  expect(read("days.csv")).toContain('"She said ""yes"", then left');
  expect(JSON.stringify(all)).not.toContain("stamps");
});
