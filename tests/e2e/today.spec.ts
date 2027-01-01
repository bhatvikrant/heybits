import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

test.use({ hasTouch: true, isMobile: true });

test("milestones: seven at the top, each starts a goal of its own and then opens it", async ({ page }) => {
  await signUp(page, []);
  const top = page.getByRole("region", { name: "Milestones" });
  await expect(top.getByRole("listitem")).toHaveText(["Career", "Money", "Health", "Relationships", "Personal growth", "Freedom", "Time"]);
  await top.getByRole("button", { name: "Freedom, set a goal" }).tap();
  const form = page.getByRole("dialog", { name: "Add a goal" });
  await expect(form.getByRole("button", { name: "Freedom" })).toHaveAttribute("aria-pressed", "true");
  await form.getByLabel("Name").fill("Work from anywhere");
  await form.getByRole("textbox", { name: "Milestone 1" }).fill("Ask about remote days");
  await form.getByRole("button", { name: "Add goal" }).tap();
  await top.getByRole("link", { name: /^Freedom.*0 of 3/ }).tap();
  await expect(page.getByRole("heading", { name: "Work from anywhere", level: 1 })).toBeVisible();
});

test("a scroll that starts on a row's menu button scrolls, and a tap still opens the menu", async ({ page }) => {
  await signUp(page, ["Exercise", "Read"]);
  const more = page.getByRole("button", { name: "More for Read" });
  await more.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 500));
  const from = await page.evaluate(() => window.scrollY);
  const box = (await more.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let i = 1; i <= 15; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - i * 13 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(from + 100);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await more.tap();
  await expect(page.getByRole("menuitem", { name: "Edit" })).toBeVisible();
  await page.touchscreen.tap(100, 150);
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("rituals: one is added with its days, is on Today's plan on them, and can be changed", async ({ page }) => {
  await page.clock.install({ time: new Date(2027, 1, 10, 9) }); // a Wednesday
  await signUp(page, []);
  await page.getByRole("link", { name: /^Rituals/ }).tap();
  const hair = page.getByRole("region", { name: "Hair ritual" });
  await hair.getByRole("button", { name: "Hair wash" }).tap();
  const form = page.getByRole("dialog", { name: "Hair ritual" });
  await expect(form.getByLabel("Name")).toHaveValue("Hair wash");
  await expect(form.getByRole("button", { name: "Add", exact: true })).toBeDisabled();
  await form.getByRole("button", { name: "Wednesday" }).tap();
  await form.getByRole("button", { name: "Sunday" }).tap();
  await form.getByRole("button", { name: "Add", exact: true }).tap();
  await expect(hair).toContainText("Wed, Sun · Today");
  await page.getByRole("region", { name: "Body ritual" }).getByRole("button", { name: "Cut nails" }).tap();
  const nails = page.getByRole("dialog", { name: "Body ritual" });
  await nails.getByRole("button", { name: "Saturday" }).tap();
  await nails.getByRole("button", { name: "Add", exact: true }).tap();
  await page.getByRole("link", { name: "Back to Today" }).tap();
  const plan = page.getByRole("region", { name: "Today’s plan" });
  await expect(plan.getByRole("checkbox", { name: /Cut nails/ })).toHaveCount(0);
  await plan.getByRole("checkbox", { name: /Hair wash.*Hair ritual/ }).tap();
  await expect(page.getByRole("link", { name: /^Rituals/ })).toContainText("Done for today");
  await page.getByRole("link", { name: /^Rituals/ }).tap();
  await hair.getByRole("button", { name: "Edit Hair wash" }).tap();
  const edit = page.getByRole("dialog", { name: "Edit habit" });
  await edit.getByRole("button", { name: "Skin", exact: true }).tap();
  await edit.getByRole("button", { name: "Save" }).tap();
  await expect(page.getByRole("region", { name: "Skin ritual" })).toContainText("Hair wash");
});

test("always remember: opened from Profile, all five parts on one screen", async ({ page }) => {
  await signUp(page, []);
  await page.getByRole("link", { name: "Profile", exact: true }).filter({ visible: true }).tap();
  await page.getByRole("link", { name: /^Always remember/ }).tap();
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(["Body", "Mind", "Glow", "Growth", "Life"]);
  await expect(page.getByRole("region", { name: "Glow" })).toContainText("Trim nails every Sunday");
  await page.getByRole("link", { name: "Back to Profile" }).tap();
  await expect(page.getByRole("heading", { name: "Profile", level: 1 })).toBeVisible();
});

test("today: the extras are put away until wanted and stay open once opened, and the energy and score come last", async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem("heybits:folds")) localStorage.setItem("heybits:folds", "[]"); });
  await signUp(page, ["Read"]);
  await expect(page.getByRole("heading", { name: "Rate the day" })).toHaveCount(0);
  await page.getByRole("button", { name: /^Keep today/ }).tap();
  await expect(page.getByRole("heading", { name: "Rate the day" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Rate the day" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What can I do now?" })).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("heading", { level: 2 }).last()).toHaveText("Day score");
});
