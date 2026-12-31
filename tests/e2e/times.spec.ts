import { expect, test, type Page } from "@playwright/test";
import { cable, openAdd, history, signIn, signUp, synced } from "./helpers";

const tab = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).filter({ visible: true });
const row = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}`) });
const list = (page: Page) => page.getByRole("region", { name: "Day score" });

test("a number of days a week: added, ticked with no signal, planned, changed, stopped and started again", async ({ page, browser }) => {
  const offline = await cable(page);
  await page.clock.install({ time: new Date(2027, 0, 5, 9) }); // a Tuesday
  const email = await signUp(page, []);
  await synced(page);
  await offline(true);
  const form = await openAdd(page);
  await form.getByLabel("Add something").fill("Climb");
  await form.getByRole("button", { name: "Times a week" }).click();
  await expect(form.getByRole("button", { name: "3 times a week", exact: true })).toHaveAttribute("aria-pressed", "true");
  await form.getByRole("button", { name: "Twice a week" }).click();
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await expect(row(page, "Climb")).toContainText("0 of 2 this week");
  // nothing has to be done today, so nothing is counted yet
  await expect(list(page)).not.toContainText("0 of 1");
  await row(page, "Climb").click();
  await expect(row(page, "Climb")).toContainText("1 of 2 this week");
  await expect(list(page)).toContainText("All 1 done");
  await row(page, "Climb").click();

  await page.getByRole("button", { name: "More for Climb" }).click();
  await page.getByRole("menuitem", { name: "Skip this week" }).click();
  await expect(row(page, "Climb")).toContainText("Skipped this week");
  await page.getByRole("button", { name: "More for Climb" }).click();
  await page.getByRole("menuitem", { name: "Don’t skip" }).click();
  await row(page, "Climb").click();
  await offline(false);
  await synced(page);

  await tab(page, "Plan").click();
  const any = page.getByRole("region", { name: "Any day this week" });
  await expect(any).toContainText("1 of 2");
  await any.getByRole("button", { name: /Climb/ }).click();
  const edit = page.getByRole("dialog", { name: "Edit habit" });
  await expect(edit.getByRole("button", { name: "Twice a week" })).toHaveAttribute("aria-pressed", "true");
  await edit.getByRole("button", { name: "4 times a week" }).click();
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(any).toContainText("1 of 4");

  await tab(page, "Profile").click();
  const habits = page.getByRole("region", { name: "Habits", exact: true });
  await expect(habits).toContainText("4 times a week");
  await page.clock.setSystemTime(new Date(2027, 0, 6, 9));
  await page.clock.runFor(31_000);
  await habits.getByRole("button", { name: "Stop Climb" }).click();
  await habits.getByRole("button", { name: "Start Climb again" }).click();
  await expect(habits).toContainText("4 times a week");
  // and to set days
  await habits.getByRole("button", { name: "Edit Climb" }).click();
  await edit.getByRole("button", { name: "Set days" }).click();
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(habits).toContainText("Every day");
  await synced(page);

  const other = await (await browser.newContext()).newPage();
  await other.clock.install({ time: new Date(2027, 0, 5, 12) });
  await signIn(other, email, "signIn");
  await expect(row(other, "Climb")).toBeChecked();
  await other.context().close();
});

test("the last days of the week count, and streaks are in weeks", async ({ page }) => {
  await page.clock.install({ time: new Date(2027, 0, 24, 9) }); // a Sunday
  const email = await signUp(page, []);
  const done = [4, 6, 9, 11, 13, 16, 18, 20];
  await history(email, [
    { table: "habits", key: "climb", patch: { name: "Climb", icon: "dumbbell", order: 0, schedules: [{ from: "2027-01-04", days: [0, 1, 2, 3, 4, 5, 6], times: 3 }] } },
    ...done.map((d) => { const date = `2027-01-${String(d).padStart(2, "0")}`; return { table: "ticks", key: `climb:${date}`, patch: { habit: "climb", date, state: "done" } }; }),
  ]);
  await expect(row(page, "Climb")).toContainText("2 of 3 this week");
  await expect(row(page, "Climb")).toContainText("2 weeks in a row");
  await expect(list(page)).toContainText("0 of 1");
  await row(page, "Climb").click();
  await expect(list(page)).toContainText("All 1 done");
  await expect(row(page, "Climb")).toContainText("3 weeks in a row");
  await tab(page, "Review").click();
  await expect(page.getByRole("region", { name: "Habits", exact: true })).toContainText("3 of 3, any days");
  await page.getByRole("button", { name: "Month", exact: true }).click();
  await expect(page.getByRole("region", { name: "Highlights" })).toContainText("Climb, 3 weeks");
  await expect(page.getByRole("region", { name: "Habits", exact: true })).toContainText("9 of 9");
});
