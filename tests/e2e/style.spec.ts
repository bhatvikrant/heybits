import { expect, test } from "@playwright/test";
import { cable, signUp, synced } from "./helpers";

test("style: choices show at once, survive a reload with no flash, reach another device and can be put back", async ({ page, browser }) => {
  const offline = await cable(page);
  const email = await signUp(page, []);
  const root = page.locator("html");
  const pick = (group: string, name: string) => page.getByRole("group", { name: group, exact: true }).getByRole("button", { name, exact: true });
  await page.getByRole("link", { name: "Profile", exact: true }).first().click();
  await page.getByRole("link", { name: /^Style/ }).click();
  await expect(page.getByRole("button", { name: "Back to the usual style" })).toBeHidden();
  await offline(true);
  await pick("Theme", "Dark").click();
  await page.getByRole("switch", { name: "True black" }).click();
  await pick("Accent", "Sky").click();
  await pick("Background", "Sage").click();
  await pick("Pattern", "Dots").click();
  await pick("Corners", "Round").click();
  await expect(root).toHaveClass(/dark/);
  for (const [k, v] of [["accent", "sky"], ["tint", "sage"], ["pattern", "dots"], ["corners", "round"], ["black", ""]]) await expect(root).toHaveAttribute(`data-${k}`, v);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toMatch(/^(rgb\(0, 0, 0\)|oklch\(0 0 0\))$/);
  await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute("content", "#000000");
  await offline(false);
  await synced(page);

  // painted by index.html's own script, before the app's code has run
  const early = await page.context().newPage();
  await early.route("**/*.js", (r) => r.abort());
  await early.route("**/src/main.tsx*", (r) => r.abort());
  await early.goto("/more/style");
  await expect(early.locator("html")).toHaveAttribute("data-accent", "sky");
  await expect(early.locator("html")).toHaveClass(/dark/);
  await early.close();

  const other = await (await browser.newContext()).newPage();
  await other.goto("/");
  await other.waitForFunction(() => window.__e2eSignIn);
  await other.evaluate((e) => window.__e2eSignIn!({ email: e, password: "e2e-password-1", flow: "signIn" }), email);
  await expect(other.locator("html")).toHaveAttribute("data-accent", "sky");
  await expect(other.locator("html")).toHaveAttribute("data-pattern", "dots");

  await page.getByRole("button", { name: "Back to the usual style" }).click();
  await expect(root).toHaveAttribute("data-accent", "ink");
  await expect(root).not.toHaveAttribute("data-black", "");
  await expect(root).toHaveClass(/dark/);
  await expect(other.locator("html")).toHaveAttribute("data-accent", "ink");
  await other.context().close();
});
