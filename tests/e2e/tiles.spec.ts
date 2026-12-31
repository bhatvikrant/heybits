import { expect, test, type Page } from "@playwright/test";
import { cable, history, signUp, synced } from "./helpers";

const tiles = (page: Page) => page.getByRole("region", { name: "At a glance" });
const row = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}`) });

test("tiles: do the next thing, keep a streak and take a step, with no signal, then plan tomorrow", async ({ page }) => {
  const offline = await cable(page);
  await page.clock.install({ time: new Date(2027, 0, 20, 9) });
  const email = await signUp(page, []);
  await expect(tiles(page)).toBeHidden();
  const every = [{ from: "2027-01-11", days: [0, 1, 2, 3, 4, 5, 6] }];
  await history(email, [
    { table: "habits", key: "read", patch: { name: "Read", icon: "book", order: 0, schedules: every } },
    ...[16, 17, 18, 19].map((d) => ({ table: "ticks", key: `read:2027-01-${d}`, patch: { habit: "read", date: `2027-01-${d}`, state: "done" } })),
    { table: "tasks", key: "bank", patch: { title: "Call the bank", date: "2027-01-20", order: 0, done: false, time: "11:00" } },
    { table: "tasks", key: "post", patch: { title: "Post the parcel", date: "2027-01-20", order: 1, done: false } },
    { table: "goals", key: "g", patch: { name: "Run 10 km", order: 0, milestones: [{ id: "a", text: "Run 3 km" }, { id: "b", text: "Run 5 km" }] } },
  ]);
  await expect(tiles(page)).toContainText("4 days");
  await expect(tiles(page)).toContainText("2 of 3");
  await offline(true);
  // two quick taps finish one thing, not two
  await tiles(page).getByRole("button", { name: "Done: Call the bank" }).click();
  await tiles(page).getByRole("button", { name: "Done: Post the parcel" }).click();
  await expect(row(page, "Call the bank")).toBeChecked();
  await expect(row(page, "Post the parcel")).not.toBeChecked();
  await page.clock.runFor(1000);
  await tiles(page).getByRole("button", { name: "Read done today" }).click();
  await expect(tiles(page)).toContainText("5 days");
  await expect(row(page, "Read")).toBeChecked();
  await page.clock.runFor(1000);
  await tiles(page).getByRole("button", { name: "Step done: Run 3 km" }).click();
  await expect(tiles(page)).toContainText("Run 10 km, 1 of 2");
  await page.getByRole("button", { name: "Undo" }).first().click();
  await expect(tiles(page)).toContainText("Run 10 km, 0 of 2");
  await page.clock.runFor(1000);
  await tiles(page).getByRole("button", { name: "Done: Post the parcel" }).click();
  await expect(page.getByRole("region", { name: "Day score" })).toContainText("All 3 done");
  await offline(false);
  await synced(page);
  await tiles(page).getByRole("link", { name: "Plan tomorrow" }).click();
  await expect(page.getByRole("heading", { name: "Your week", exact: true })).toBeVisible();
});
