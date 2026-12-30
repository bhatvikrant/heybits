// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { ACCENTS, CORNERS, PATTERNS, problem, TINTS } from "@shared/model";

const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");

test("a look is saved only when it is one the app offers, and can be cleared", () => {
  const p = (patch: Record<string, unknown>) => problem({ table: "settings", key: "settings", patch }, undefined);
  expect(p({ accent: "sky", tint: "sage", pattern: "dots", corners: "round", trueBlack: true })).toBeNull();
  expect(p({ accent: null, tint: null, pattern: null, corners: null, trueBlack: null })).toBeNull();
  for (const bad of [{ accent: "beige" }, { tint: "sky" }, { pattern: "stripes" }, { corners: "wavy" }, { trueBlack: "yes" }]) expect(p(bad)).toMatch(/cannot be saved/);
});

test("every choice has its rule", () => {
  const css = read("src/index.css"), html = read("index.html");
  for (const a of ACCENTS.slice(1)) expect(css).toContain(`[data-accent="${a}"]`);
  for (const t of TINTS) expect(html).toContain(`[data-tint="${t}"]`);
  for (const p of PATTERNS.slice(1)) expect(css).toContain(`[data-pattern="${p}"]`);
  for (const c of CORNERS.slice(1)) expect(css).toContain(`[data-corners="${c}"]`);
});
