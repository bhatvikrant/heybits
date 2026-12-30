import { expect, test } from "@playwright/test";
import { bigPhoto, cable, newEmail, signIn, signUp, synced, waiting } from "./helpers";

test("a full day: set up, tick, capture, rate, and find it on another device", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const email = await signUp(page, ["Exercise", "Read"]);
  await page.getByRole("button", { name: "Good" }).click();
  await page.getByRole("checkbox", { name: "Exercise" }).click();
  await expect(page.getByText("1 of 2")).toBeVisible();

  // one-off, and a habit
  await page.getByLabel("Add something").fill("Buy milk");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
  await page.getByLabel("Add something").fill("Drink water");
  await page.getByRole("button", { name: "Every day", exact: true }).click();
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("1 of 4")).toBeVisible();

  // press and hold skips, and the release does not tick
  const read = page.getByRole("checkbox", { name: "Read" });
  await read.hover();
  await page.mouse.down();
  await page.waitForTimeout(650);
  await page.mouse.up();
  await expect(read).toContainText("Skipped today");
  await expect(page.getByText("1 of 3")).toBeVisible();

  await page.getByTestId("photo-input").setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: await bigPhoto(page) });
  await expect(page.getByAltText("Your photo of the day")).toBeVisible();
  await page.getByLabel("Something you learned", { exact: true }).fill("Bread needs time");
  await page.getByLabel("Note").fill("A slow, good day");
  await page.getByLabel("Note").blur();
  await page.getByRole("button", { name: "Star this learning as an achievement" }).click();
  await page.getByRole("button", { name: "8 out of 10" }).click();
  const card = page.getByTestId("day-card");
  await expect(card).toContainText("8 / 10");
  await expect(card).toContainText("Bread needs time");
  await page.getByRole("checkbox", { name: "Buy milk" }).click();
  await page.getByRole("checkbox", { name: "Drink water" }).click();
  await expect(page.getByText("All 3 done")).toBeVisible();
  await synced(page);

  const other = await (await browser.newContext()).newPage();
  await signIn(other, email, "signIn");
  await expect(other.getByTestId("day-card")).toContainText("Bread needs time");
  await expect(other.getByTestId("day-card").getByAltText("Your photo of the day")).toBeVisible();
  await other.getByRole("button", { name: "9 out of 10" }).click();
  await expect(card).toContainText("9 / 10");
  await other.close();
  expect(errors).toEqual([]);
});

test("offline: opens, takes a whole day, and sends it later", async ({ page }) => {
  const offline = await cable(page);
  await signUp(page);
  await synced(page);
  const photo = await bigPhoto(page, 200);
  await offline(true);
  await page.getByRole("checkbox", { name: "Exercise" }).click();
  await page.getByRole("button", { name: "Great" }).click();
  await page.getByTestId("photo-input").setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(page.getByAltText("Your photo of the day")).toBeVisible();
  await expect(page.getByText("Offline. Saved on this device")).toBeVisible();
  expect(await waiting(page)).toBeGreaterThan(2);
  await offline(false);
  await expect.poll(() => waiting(page), { timeout: 40_000 }).toBe(0);
  await expect(page.getByText("Offline")).toBeHidden();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Exercise" })).toBeChecked();
});

test("past days: fill one in from before the habits, and see it in Review", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: /The day before/ }).click();
  await expect(page.getByRole("heading", { name: "Yesterday" })).toBeVisible();
  await page.getByRole("button", { name: "Start my habits from this day" }).click();
  await page.getByRole("checkbox", { name: "Read" }).click();
  await page.getByRole("button", { name: "6 out of 10" }).click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByTestId("day-card")).toContainText("1 of 2 habits kept");
  await page.getByRole("button", { name: "Edit this day" }).click();
  await page.getByLabel("Add something").fill("Paid rent");
  await page.keyboard.press("Enter");
  await expect(page.getByText("1 of 3")).toBeVisible();
  await page.getByRole("link", { name: /The day after/ }).click();
  // yesterday's open task is offered once
  await page.getByRole("button", { name: "Move Paid rent to today" }).click();
  await expect(page.getByRole("checkbox", { name: "Paid rent" })).toBeVisible();
  await expect(page.getByText("Still open from before")).toBeHidden();
  await page.goto("/day/2999-01-01");
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
});

test("editing a habit, stopping it with undo, and signing out leaves nothing behind", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "More for Read" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await page.getByLabel("Name").fill("Read ten pages");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("checkbox", { name: "Read ten pages" })).toBeVisible();
  await page.getByRole("button", { name: "More for Exercise" }).click();
  await page.getByRole("menuitem", { name: "Stop this habit" }).click();
  await expect(page.getByRole("checkbox", { name: "Exercise" })).toBeHidden();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("checkbox", { name: "Exercise" })).toBeVisible();
  await synced(page);
  await page.getByRole("link", { name: "More" }).filter({ visible: true }).click();
  await page.getByRole("link", { name: /^Style/ }).click();
  await page.getByRole("button", { name: "Dark" }).click();
  await page.getByRole("button", { name: "Rose" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.locator("html")).toHaveAttribute("data-tint", "rose");
  await page.getByRole("main").getByRole("link", { name: "More" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-tint", "butter");
  // a different person on the same device starts empty
  await signIn(page, newEmail(), "signUp");
  await expect(page.getByRole("heading", { name: "What do you want to keep up?" })).toBeVisible();
});

test("deleting the account ends it everywhere", async ({ page, browser }) => {
  const email = await signUp(page);
  await synced(page);
  const other = await (await browser.newContext()).newPage();
  await signIn(other, email, "signIn");
  await expect(other.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
  await page.goto("/more");
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  for (const p of [page, other]) await expect(p.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await other.close();
});
