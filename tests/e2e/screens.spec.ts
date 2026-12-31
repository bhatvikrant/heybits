import { expect, test, type Page } from "@playwright/test";
import { add, cable, history, signUp, synced } from "./helpers";

const NOW = new Date(2027, 1, 10, 9);
const pct = (page: Page) => page.locator("header").getByText(/^\d+%$/);

test("a goal's own screen: the number, the road, and why, with no signal", async ({ page }) => {
  const offline = await cable(page);
  await page.clock.install({ time: NOW });
  const email = await signUp(page, []);
  await history(email, [{ table: "goals", key: "g", patch: { name: "Run 10 km", order: 0, why: "To feel strong", unit: "km", target: 10, current: 4, begun: "2027-01-10", month: "2027-04", milestones: [{ id: "a", text: "Run 2 km", done: "2027-01-20" }, { id: "b", text: "Run 5 km" }] } }]);
  await page.getByRole("link", { name: /Run 10 km/ }).first().click();
  await expect(page.getByRole("heading", { name: "Run 10 km", level: 1 })).toBeVisible();
  await expect(pct(page)).toHaveText("40%");
  await expect(page.getByText("“To feel strong”")).toBeVisible();
  await synced(page);
  await offline(true);
  await page.getByLabel(/have you done so far/).fill("5.5");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(pct(page)).toHaveText("55%");
  const road = page.getByRole("region", { name: "The road" });
  await expect(road.getByRole("checkbox", { name: "Run 5 km" })).toContainText("YOU’RE HERE");
  await road.getByRole("checkbox", { name: "Run 5 km" }).click();
  await expect(road.getByRole("checkbox", { name: "Run 5 km" })).toBeChecked();
  await page.getByRole("button", { name: "Add a session" }).click();
  const form = page.getByRole("dialog", { name: "Add" });
  await form.getByLabel("Add something").fill("Easy run tomorrow 7am 30 min");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("region", { name: "Coming up" })).toContainText("Easy run");
  await offline(false);
  await synced(page);
  await page.goto("/goals/nothing-here");
  await expect(page).toHaveURL(/\/$/);
});

test("focus: starts, pauses, runs on while away, counts once, and ticks the task off", async ({ page }) => {
  await page.clock.install({ time: NOW });
  await signUp(page, []);
  await add(page, "Portfolio");
  await page.getByRole("link", { name: "Start now" }).click();
  await expect(page.getByRole("heading", { name: "Focus" })).toBeVisible();
  const timer = page.getByRole("timer");
  if (await page.getByRole("button", { name: "Start", exact: true }).count()) await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByText("Portfolio", { exact: true })).toBeVisible();
  await page.clock.runFor(60_000);
  await expect(timer).toHaveText(/^29:0|^29:[0-5]|^28:5/);
  await page.getByRole("button", { name: "Pause" }).click();
  const held = await timer.textContent();
  await page.clock.runFor(120_000);
  await expect(timer).toHaveText(held!);
  await page.getByRole("button", { name: "Go on" }).click();
  await page.goto("/plan");
  await page.clock.runFor(31 * 60_000);
  await page.goto("/focus");
  await expect(page.getByText("30 min done. Nice work.")).toBeVisible();
  await expect(page.getByText("1 / 5 sessions today")).toBeVisible();
  await page.getByRole("button", { name: "Tick it off" }).click();
  await synced(page);
  await page.goto("/");
  await expect(page.getByRole("checkbox", { name: /^Portfolio/ })).toBeChecked();
});

test("the food log: added, reused, planned for tomorrow, and against a target", async ({ page }) => {
  await page.clock.install({ time: NOW });
  await signUp(page, []);
  await page.getByRole("link", { name: /^Food/ }).click();
  await page.getByRole("button", { name: "Add to breakfast" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("What").fill("Porridge");
  await expect(form.getByRole("button", { name: "Add", exact: true })).toBeDisabled();
  await form.getByLabel("Energy, kcal").fill("380");
  await form.getByLabel("Protein").fill("14");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  const totals = page.getByRole("region", { name: "Totals" });
  await expect(totals).toContainText("1,620 kcal left");
  await totals.getByRole("button", { name: "Change the targets" }).click();
  await form.getByLabel("Energy, kcal").fill("1800");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(totals).toContainText("1,420 kcal left");
  await page.getByRole("button", { name: /11 February/ }).click();
  await page.getByRole("button", { name: "Add to breakfast" }).click();
  await form.getByRole("button", { name: /^Porridge/ }).click();
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await synced(page);
  await page.goto("/plan?day=2027-02-11&show=meals");
  await expect(page.getByRole("region", { name: "Breakfast" })).toContainText("Porridge");
});

test("the living room: try things on, pay with points, put one away", async ({ page }) => {
  await page.clock.install({ time: NOW });
  const email = await signUp(page, []);
  await history(email, [{ table: "focus", key: "f1", patch: { date: "2027-02-08", mins: 90, what: "Work" } }]);
  await page.getByRole("link", { name: /living room/i }).click();
  await expect(page.getByText("360 pts")).toBeVisible();
  await page.getByRole("button", { name: /Bow tie/ }).click();
  await page.getByRole("button", { name: /Party hat/ }).click();
  await expect(page.getByText("40 more to go")).toBeVisible();
  await expect(page.getByRole("button", { name: "Get all" })).toBeDisabled();
  await page.getByRole("button", { name: /Party hat/ }).click();
  await page.getByRole("button", { name: "Get it" }).click();
  await expect(page.getByText("210 pts", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Bow tie/ }).click();
  await expect(page.getByRole("button", { name: /Bow tie/ })).toContainText("Put away");
  await synced(page);
});

test("the timetable studio: stickers stay, and the picture is saved in both shapes", async ({ page }) => {
  await signUp(page, []);
  await page.goto("/plan/studio");
  await page.getByRole("button", { name: "Add a star" }).click();
  const star = page.getByRole("button", { name: /^Star sticker/ });
  await star.focus();
  const before = (await star.boundingBox())!;
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
  expect((await star.boundingBox())!.x).toBeLessThan(before.x - 20);
  for (const [shape, height] of [["Picture", 1350], ["Wallpaper", 2532]] as const) {
    await page.getByRole("button", { name: shape, exact: true }).click();
    const waits = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save picture" }).click();
    const file = await waits;
    expect(file.suggestedFilename()).toMatch(/^heybits-week-.*\.png$/);
    const { readFileSync } = await import("node:fs");
    // a PNG says its height in bytes 20 to 23
    expect(readFileSync(await file.path()).readUInt32BE(20)).toBe(height);
  }
  await page.reload();
  await expect(star).toBeVisible();
});
