import { expect, test } from "@playwright/test";
import { cable, signUp, synced } from "./helpers";

test("the to-do list: added, edited, ticked and deleted, and still there months later", async ({ page }) => {
  await page.clock.install({ time: new Date(2027, 1, 10, 9) });
  await signUp(page, []);
  const card = page.getByRole("region", { name: "To-do list" });
  for (const t of ["Fix the gate", "Sell the old bike", "Learn to juggle"]) { await card.getByLabel("Add a to-do").fill(t); await page.keyboard.press("Enter"); }
  await expect(card.getByRole("listitem")).toHaveText(["Learn to juggle", "Sell the old bike", "Fix the gate"]);

  await card.getByRole("button", { name: "Edit Fix the gate" }).click();
  const edit = card.getByLabel("Edit to-do");
  await expect(edit).toBeFocused();
  await edit.fill("Fix the garden gate");
  await page.keyboard.press("Enter");
  await expect(card.getByRole("button", { name: "Edit Fix the garden gate" })).toBeFocused();
  await card.getByRole("button", { name: "Edit Learn to juggle" }).click();
  await edit.fill("Something else");
  await page.keyboard.press("Escape");
  await expect(card.getByRole("checkbox", { name: "Done: Learn to juggle" })).toBeVisible();

  // ticked, it keeps its place until the screen is left
  await card.getByRole("checkbox", { name: "Done: Sell the old bike" }).click();
  await expect(card.getByRole("checkbox", { name: "Done: Sell the old bike" })).toBeChecked();
  await synced(page);

  await page.clock.setFixedTime(new Date(2027, 7, 20, 9));
  await page.goto("/todos");
  await expect(page.getByText("2 to do")).toBeVisible();
  await expect(page.getByRole("list", { name: "To do", exact: true }).getByRole("listitem")).toHaveText(["Learn to juggle", "Fix the garden gate"]);
  const done = page.getByRole("region", { name: /^Done/ });
  await expect(done.getByRole("checkbox", { name: "Done: Sell the old bike" })).toBeChecked();

  await page.getByRole("button", { name: "Edit Learn to juggle" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("button", { name: "Edit Fix the garden gate" })).toBeFocused();
  await expect(page.getByText("1 to do")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("2 to do")).toBeVisible();
  await done.getByRole("button", { name: "Clear done" }).click();
  await expect(done).toHaveCount(0);
  await synced(page);
});

test("a to-do written with no signal is kept and sent later", async ({ page }) => {
  const offline = await cable(page);
  await signUp(page, []);
  await synced(page);
  await offline(true);
  const card = page.getByRole("region", { name: "To-do list" });
  await card.getByLabel("Add a to-do").fill("Buy a lamp");
  await card.getByRole("button", { name: "Add to the list" }).click();
  await expect(card.getByRole("checkbox", { name: "Done: Buy a lamp" })).toBeVisible();
  await offline(false);
  await synced(page);
  await page.reload();
  await expect(card.getByRole("checkbox", { name: "Done: Buy a lamp" })).toBeVisible();
});

test("a to-do that was missed is crossed off, kept apart from the done, and can come back", async ({ page }) => {
  await signUp(page, []);
  const card = page.getByRole("region", { name: "To-do list" });
  for (const t of ["Call the plumber", "Return the book"]) { await card.getByLabel("Add a to-do").fill(t); await page.keyboard.press("Enter"); }
  const missed = card.getByRole("checkbox", { name: "Missed: Call the plumber" });
  await missed.click();
  await expect(missed).toBeChecked();
  // it is one or the other
  await card.getByRole("checkbox", { name: "Done: Call the plumber" }).click();
  await expect(missed).not.toBeChecked();
  await missed.click();
  await synced(page);
  await page.goto("/todos");
  await expect(page.getByText("1 to do")).toBeVisible();
  const off = page.getByRole("region", { name: /^Missed/ });
  await expect(off.getByRole("listitem")).toHaveText(["Call the plumber"]);
  await expect(page.getByRole("region", { name: /^Done/ })).toHaveCount(0);
  await off.getByRole("checkbox", { name: "Missed: Call the plumber" }).click();
  await expect(page.getByText("2 to do")).toBeVisible();
});
