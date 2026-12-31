import { expect, test, type Page } from "@playwright/test";
import { cable, newEmail, signIn, signUp, synced } from "./helpers";

const tab = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).filter({ visible: true });
/** The latest Sunday, today included, at an hour; `plus` days after it. The page's clock is moved there; the server's is not. */
function sunday(hour: number, plus = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7) - 7 + plus);
  d.setHours(hour, 0, 0, 0);
  return d;
}

test("the week: numbers, a look back on Sunday, and its one thing on Monday", async ({ page }) => {
  await page.clock.install({ time: sunday(16) });
  const email = await signUp(page, ["Exercise", "Read"]);
  await expect(page.getByRole("link", { name: /Look back on your week/ })).toBeHidden();
  await page.getByRole("checkbox", { name: "Exercise" }).click();
  await page.getByRole("button", { name: "Good" }).click();
  await page.getByLabel("Something you learned", { exact: true }).fill("Rest is part of it");
  await page.getByRole("button", { name: "8 out of 10" }).click();
  await synced(page);
  await page.clock.setSystemTime(sunday(18));
  await page.clock.runFor(31_000);
  await page.getByRole("link", { name: /Look back on your week/ }).click();

  await expect(page.getByRole("heading", { name: /This week/ })).toBeVisible();
  const numbers = page.getByRole("region", { name: "The week in numbers" });
  await expect(numbers).toContainText("1 of 2");
  await expect(numbers).toContainText("8 of 10");
  await expect(page.getByRole("link", { name: /^Sunday .*rated 8 out of 10, mood good/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Habits" })).toContainText("Sunday done");
  await expect(page.getByText("Rest is part of it")).toBeVisible();
  await page.getByLabel("One thing for next week?").fill("Lights out by eleven");
  await page.getByLabel("One thing for next week?").blur();
  await synced(page);
  await tab(page, "Today").click();
  await expect(page.getByRole("link", { name: /Look back on your week/ })).toBeHidden();

  // the week before is empty and can still be opened and filled in
  await tab(page, "Review").click();
  await page.getByRole("button", { name: "The week before" }).click();
  await expect(page.getByText("Nothing recorded this week")).toBeVisible();
  await page.getByRole("button", { name: "Month", exact: true }).click();
  await expect(page.getByRole("button", { name: "The month before" })).toBeVisible();

  const monday = await (await page.context().browser()!.newContext()).newPage();
  await monday.clock.install({ time: sunday(9, 1) });
  await signIn(monday, email, "signIn");
  await expect(monday.getByRole("region", { name: "Your one thing for this week" })).toContainText("Lights out by eleven");
  await monday.close();
});

test("the quote: there on opening, a new one on asking, kinds kept, and still there offline", async ({ page }) => {
  const offline = await cable(page);
  await signUp(page);
  const line = page.getByRole("button", { name: /^Today’s quote/ });
  await expect(line).toBeVisible();
  const first = await line.textContent();
  await line.click();
  const sheet = page.getByRole("dialog", { name: "Today’s quote" });
  await expect(sheet.getByText("5 left today")).toBeVisible();
  await sheet.getByRole("button", { name: "Funny" }).click();
  await sheet.getByLabel("Or in your own words").fill("Mark Twain");
  await sheet.getByRole("button", { name: "Another one" }).click();
  await expect(sheet.getByText("4 left today")).toBeVisible();
  for (let n = 3; n > 0; n--) { await sheet.getByRole("button", { name: "Another one" }).click(); await expect(sheet.getByText(`${n} left today`)).toBeVisible(); }
  await sheet.getByRole("button", { name: "Another one" }).click();
  await expect(sheet.getByText("That was the last one for today.")).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Another one" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(line).toBeFocused();
  const now = await line.textContent();
  expect(now).not.toBe(first);
  await synced(page);

  await tab(page, "Profile").click();
  await expect(page.getByRole("button", { name: "Funny" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Or in your own words")).toHaveValue("Mark Twain");
  await tab(page, "Today").click();
  await offline(true);
  await expect(line).toHaveText(now!);
  await line.click();
  await expect(sheet.getByText("You need to be online for another one.")).toBeVisible();
});

test("a new person with no signal after signing in still gets a quote from the list", async ({ page }) => {
  const offline = await cable(page);
  await signIn(page, newEmail(), "signUp");
  await expect(page.getByRole("heading", { name: "What do you want to keep up?" })).toBeVisible();
  await synced(page);
  await offline(true);
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByRole("button", { name: /^Today’s quote/ })).toBeVisible();
});

test("the year: a square for each day, coloured three ways, by keyboard too", async ({ page }) => {
  await page.clock.install({ time: new Date(2027, 1, 10, 12) });
  await signUp(page, ["Exercise"]);
  await page.getByRole("checkbox", { name: "Exercise" }).click();
  await page.getByRole("button", { name: "7 out of 10" }).click();
  await tab(page, "Review").click();
  await page.getByRole("button", { name: "Year", exact: true }).click();
  const days = page.getByRole("list", { name: "Days of 2027" });
  await expect(days.getByRole("link")).toHaveCount(41);
  const today = days.getByRole("link", { name: "10 February, 1 of 1 done, rated 7" });
  await expect(today).toHaveAttribute("aria-current", "date");
  await expect(page.getByText("1 day with something done")).toBeVisible();
  await page.getByRole("button", { name: "Rating", exact: true }).click();
  await expect(today).toHaveText("7");
  await today.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  await expect(days.getByRole("link", { name: /^9 January/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/day\/2027-01-09$/);
  await page.goBack();
  await expect(page.getByRole("button", { name: "Rating", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "The year before" }).click();
  await expect(page.getByRole("list", { name: "Days of 2026" }).getByRole("link")).toHaveCount(365);
});
