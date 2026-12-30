import { expect, test, type Page } from "@playwright/test";
import { cable, signIn, signUp, synced } from "./helpers";

const tab = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).filter({ visible: true });
const day = (page: Page, name: RegExp) => page.getByRole("listitem", { name });
// a Wednesday
const NOW = new Date(2027, 1, 10, 9);

test("habit cues: on adding, on editing, and under the name on every device", async ({ page }) => {
  const email = await signUp(page, ["Read"]);
  await page.getByLabel("Add something").fill("Floss");
  await expect(page.getByLabel("What does it follow?")).toBeHidden();
  await page.getByRole("button", { name: "Every day" }).click();
  await page.getByLabel("What does it follow?").fill("After I brush my teeth");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: /Floss/ })).toContainText("After I brush my teeth");

  await page.getByRole("button", { name: "More for Read" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  const sheet = page.getByRole("dialog", { name: "Edit habit" });
  await sheet.getByRole("button", { name: "Before bed" }).click();
  await sheet.getByLabel("Time").fill("22:30");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("checkbox", { name: /Read/ })).toContainText("10:30 pm, before bed");
  await synced(page);
  const other = await (await page.context().browser()!.newContext()).newPage();
  await signIn(other, email, "signIn");
  await expect(other.getByRole("checkbox", { name: /Read/ })).toContainText("10:30 pm, before bed");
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
  await expect(page.getByText("This week 8 to 14 Feb")).toBeVisible();
  await expect(page.getByRole("link", { name: /Monday 8 February/ })).toBeVisible();

  await page.getByRole("button", { name: "Add a task to Friday, 12 February" }).click();
  const add = page.getByRole("dialog", { name: "Add a task" });
  await add.getByLabel("Name").fill("Dentist");
  await add.getByLabel("Time").fill("16:15");
  await add.getByRole("button", { name: "Add", exact: true }).click();
  const friday = day(page, /^Friday,? 12 February/);
  await expect(friday.getByRole("button", { name: /Dentist/ })).toContainText("4:15 pm");
  await expect(friday.getByText("1 habit", { exact: true })).toBeVisible();

  await friday.getByRole("button", { name: /Dentist/ }).click();
  const edit = page.getByRole("dialog", { name: "Edit task" });
  await expect(edit.getByRole("button", { name: /Tuesday,? 9 February/ })).toBeDisabled();
  await edit.getByRole("button", { name: /Saturday,? 13 February/ }).click();
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(day(page, /^Saturday/).getByRole("button", { name: /Dentist/ })).toBeVisible();
  await expect(friday.getByRole("button", { name: /Dentist/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(friday.getByRole("button", { name: /Dentist/ })).toBeVisible();

  await friday.getByRole("button", { name: /Dentist/ }).click();
  await edit.getByLabel("Or another date").fill("2027-02-17");
  await edit.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "The week after" }).click();
  await expect(page.getByText("Next week 15 to 21 Feb")).toBeVisible();
  await expect(day(page, /^Wednesday/).getByRole("button", { name: /Dentist/ })).toBeVisible();
  await synced(page);
  await page.clock.setSystemTime(new Date(2027, 1, 17, 9));
  await page.goto("/");
  await expect(page.getByRole("checkbox", { name: /Dentist/ })).toContainText("4:15 pm");
});

test("the plan: from today it is a move, back again it is the same task; dragging works; offline too", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const offline = await cable(page);
  await page.clock.install({ time: NOW });
  await signUp(page, []);
  await page.getByLabel("Add something").fill("Post the parcel");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await tab(page, "Plan").click();
  await offline(true);
  const [today, thursday, saturday] = [day(page, /^Wednesday/), day(page, /^Thursday/), day(page, /^Saturday/)];
  const parcel = page.getByRole("button", { name: "Post the parcel", exact: true });
  await parcel.dragTo(thursday);
  await expect(thursday.getByRole("button", { name: "Post the parcel" })).toBeVisible();
  await expect(parcel).toHaveCount(1);
  await tab(page, "Today").click();
  await expect(page.getByRole("checkbox", { name: /Post the parcel/ })).toContainText("Moved to Thursday");
  await tab(page, "Plan").click();
  await parcel.dragTo(saturday);
  await expect(saturday.getByRole("button", { name: "Post the parcel" })).toBeVisible();
  await expect(parcel).toHaveCount(1);
  // a day gone by takes nothing
  await parcel.dragTo(page.getByRole("link", { name: /Monday 8 February/ }));
  await expect(saturday.getByRole("button", { name: "Post the parcel" })).toBeVisible();
  await parcel.dragTo(today);
  await expect(today.getByRole("button", { name: "Post the parcel" })).toBeVisible();
  await expect(parcel).toHaveCount(1);
  await offline(false);
  await synced(page);
  await tab(page, "Today").click();
  await expect(page.getByRole("checkbox", { name: /Post the parcel/ })).toHaveCount(1);
  await expect(page.getByRole("checkbox", { name: /Post the parcel/ })).not.toContainText("Moved");
});
