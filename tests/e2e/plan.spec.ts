import { expect, test, type Page } from "@playwright/test";
import { add, cable, openAdd, signIn, signUp, synced } from "./helpers";

const tab = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).filter({ visible: true });
const hours = (page: Page) => page.getByRole("list", { name: "The day by the hour" });
const pickDay = (page: Page, name: RegExp) => page.getByRole("button", { name }).click();
// a Wednesday
const NOW = new Date(2027, 1, 10, 9);

test("habit cues: on adding, on editing, and under the name on every device", async ({ page }) => {
  const email = await signUp(page, ["Read"]);
  const form = await openAdd(page);
  await form.getByLabel("Add something").fill("Floss");
  await expect(form.getByLabel("What does it follow?")).toBeHidden();
  await form.getByRole("button", { name: "Every day" }).click();
  await form.getByLabel("What does it follow?").fill("After I brush my teeth");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: /Floss/ })).toContainText("After I brush my teeth");

  await page.getByRole("button", { name: "More for Read" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  const sheet = page.getByRole("dialog", { name: "Edit habit" });
  await sheet.getByRole("button", { name: "Before bed" }).click();
  await sheet.getByLabel("Time").fill("22:30");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("checkbox", { name: /Read/ })).toContainText("22:30, before bed");
  await synced(page);
  const other = await (await page.context().browser()!.newContext()).newPage();
  await signIn(other, email, "signIn");
  await expect(other.getByRole("checkbox", { name: /Read/ })).toContainText("22:30, before bed");
  await other.close();

  await page.getByRole("button", { name: "More for Read" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await sheet.getByRole("button", { name: "Before bed" }).click();
  await sheet.getByRole("button", { name: "Any time" }).click();
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("checkbox", { name: /Read/ })).not.toContainText("bed");
});

test("the plan: add to a day, change its time and day, undo, next week, and find it on the day", async ({ page }) => {
  await page.clock.install({ time: NOW });
  await signUp(page, ["Exercise"]);
  await tab(page, "Plan").click();
  await expect(page.getByText("8 – 14 Feb")).toBeVisible();
  await expect(page.getByRole("link", { name: /Monday,? 8 February/ })).toBeVisible();
  await pickDay(page, /Friday,? 12 February/);
  await hours(page).getByRole("button", { name: /^Free.*at 07:00/ }).click();
  const add = page.getByRole("dialog", { name: "Add a task" });
  await add.getByLabel("Name").fill("Dentist");
  await expect(add.getByLabel("Time")).toHaveValue("07:00");
  await add.getByLabel("Time").fill("16:15");
  await add.getByRole("button", { name: "Add", exact: true }).click();
  const dentist = hours(page).getByRole("button", { name: /Dentist/ });
  await expect(dentist).toContainText("16:15–16:45");
  await expect(page.getByText("2 things planned.")).toBeVisible();

  await dentist.click();
  const edit = page.getByRole("dialog", { name: "Edit task" });
  await expect(edit.getByRole("button", { name: /Tuesday,? 9 February/ })).toBeDisabled();
  await edit.getByRole("button", { name: /Saturday,? 13 February/ }).click();
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(dentist).toHaveCount(0);
  await pickDay(page, /Saturday,? 13 February/);
  await expect(dentist).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(dentist).toHaveCount(0);

  await pickDay(page, /Friday,? 12 February/);
  await dentist.click();
  await edit.getByLabel("Or another date").fill("2027-02-17");
  await edit.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "The week after" }).click();
  await expect(page.getByText("15 – 21 Feb").first()).toBeVisible();
  await pickDay(page, /Wednesday,? 17 February/);
  await expect(dentist).toBeVisible();
  await synced(page);
  await page.clock.setSystemTime(new Date(2027, 1, 17, 9));
  await page.goto("/");
  await expect(page.getByRole("checkbox", { name: /Dentist/ })).toContainText("16:15");
});

test("the plan: from today it is a move, back again it is the same task; dragging works; offline too", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const offline = await cable(page);
  await page.clock.install({ time: NOW });
  await signUp(page, []);
  await add(page, "Post the parcel");
  await tab(page, "Plan").click();
  await offline(true);
  const parcel = page.getByRole("button", { name: "Post the parcel", exact: true });
  const strip = (name: RegExp) => page.getByRole("button", { name });
  await parcel.dragTo(strip(/Thursday,? 11 February/));
  await expect(parcel).toHaveCount(0);
  await tab(page, "Today").click();
  await expect(page.getByRole("checkbox", { name: /Post the parcel/ })).toContainText("Moved to Thursday");
  await tab(page, "Plan").click();
  await pickDay(page, /Thursday,? 11 February/);
  await parcel.dragTo(strip(/Saturday,? 13 February/));
  await expect(parcel).toHaveCount(0);
  await pickDay(page, /Saturday,? 13 February/);
  // a day gone by takes nothing
  await parcel.dragTo(page.getByRole("link", { name: /Monday,? 8 February/ }));
  await expect(parcel).toHaveCount(1);
  await parcel.dragTo(strip(/Wednesday,? 10 February/));
  await expect(parcel).toHaveCount(0);
  await pickDay(page, /Wednesday,? 10 February/);
  await expect(parcel).toHaveCount(1);
  await offline(false);
  await synced(page);
  await tab(page, "Today").click();
  await expect(page.getByRole("checkbox", { name: /Post the parcel/ })).toHaveCount(1);
  await expect(page.getByRole("checkbox", { name: /Post the parcel/ })).not.toContainText("Moved");
});

test("back on track: a missed morning is planned again, seen first, and can be undone", async ({ page }) => {
  await page.clock.install({ time: NOW });
  await signUp(page, []);
  await add(page, "Write the report today at 8:00");
  await tab(page, "Plan").click();
  const report = hours(page).getByRole("button", { name: /Write the report/ });
  await expect(report).toContainText("08:00");
  await page.getByRole("button", { name: "Re-plan" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: /I woke up late/ }).click();
  await expect(sheet).toContainText("Write the report");
  await sheet.getByRole("button", { name: "Accept the new plan" }).click();
  await expect(report).not.toContainText("08:00");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(report).toContainText("08:00");
});

test("the inbox and fixed hours: jotted down with no signal, planned around work", async ({ page }) => {
  const offline = await cable(page);
  await page.clock.install({ time: NOW });
  await signUp(page, []);
  await synced(page);
  await tab(page, "Plan").click();
  await offline(true);
  const fixed = page.getByRole("region", { name: "Fixed commitments" });
  await fixed.getByRole("button", { name: "+ Add" }).click();
  const form = page.getByRole("dialog", { name: "Add a commitment" });
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await expect(fixed).toContainText("Weekdays");
  await expect(hours(page).getByRole("button", { name: /^Work/ })).toContainText("09:00–17:00");
  const inbox = page.getByRole("region", { name: "Inbox" });
  for (const t of ["Email landlord", "Gym tomorrow at 7pm"]) { await inbox.getByLabel("Jot something down").fill(t); await page.keyboard.press("Enter"); }
  await expect(inbox).toContainText("2 waiting");
  await inbox.getByRole("button", { name: "Plan Gym tomorrow at 7pm" }).click();
  await expect(inbox.getByRole("status")).toContainText("Gym: planned for tomorrow at 19:00.");
  // the first room there is comes after work
  await inbox.getByRole("button", { name: "Plan Email landlord" }).click();
  await expect(inbox.getByRole("status")).toContainText("Email landlord: planned for today at 17:00.");
  await expect(hours(page).getByRole("button", { name: /Email landlord/ })).toBeVisible();
  await inbox.getByRole("button", { name: "Undo" }).click();
  await expect(inbox).toContainText("1 waiting");
  await expect(hours(page).getByRole("button", { name: /Email landlord/ })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Where your week goes" })).toContainText("Work40 h");
  await offline(false);
  await synced(page);
});
