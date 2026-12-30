/**
 * How the app looks: light, dark or the system's, and the choices on the Style page. All of it is a class and some
 * data attributes on <html>. index.html sets them before first paint and holds the page colours; the rest is in index.css.
 */
import { ACCENTS, CORNERS, PATTERNS, TINTS, type Settings } from "@shared/model";

export type Theme = "system" | "light" | "dark";
export type Look = Pick<Settings, "accent" | "tint" | "pattern" | "corners" | "trueBlack">;

const KEY = "heybits:theme";
const LOOK_KEY = "heybits:look";
const scheme = window.matchMedia("(prefers-color-scheme: dark)");

/** A CSS colour as #rrggbb: browsers differ on what they read in the theme-color tag. */
function hex(color: string): string {
  const c = document.createElement("canvas").getContext("2d");
  if (!c) return "#f9f6f2";
  c.fillStyle = color;
  c.fillRect(0, 0, 1, 1);
  return `#${[...c.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

/** Everything changes at once, not each part at its own pace. */
function atOnce(change: () => void): void {
  const root = document.documentElement;
  root.classList.add("no-transitions");
  change();
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", hex(getComputedStyle(root).backgroundColor)));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-transitions")));
}

export function applyTheme(theme: Theme): void {
  // kept on the device so the next launch paints in the right theme before any data has loaded
  try { localStorage.setItem(KEY, theme); } catch { /* private mode */ }
  atOnce(() => document.documentElement.classList.toggle("dark", theme === "dark" || (theme === "system" && scheme.matches)));
}

/** A choice this version does not know is the usual look. */
const known = <T extends string>(all: readonly T[], v: string | undefined): T => all.find((x) => x === v) ?? all[0];
export const lookOf = (l: Look) => ({
  accent: known(ACCENTS, l.accent), tint: known(TINTS, l.tint), pattern: known(PATTERNS, l.pattern), corners: known(CORNERS, l.corners), trueBlack: !!l.trueBlack,
});

export function applyLook(look: Look): void {
  const { trueBlack, ...l } = lookOf(look);
  try { localStorage.setItem(LOOK_KEY, JSON.stringify({ ...l, trueBlack })); } catch { /* private mode */ }
  atOnce(() => {
    const { dataset } = document.documentElement;
    Object.assign(dataset, l);
    if (trueBlack) dataset.black = ""; else delete dataset.black;
  });
}

export function storedTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}
export function storedLook(): Look {
  try {
    return (JSON.parse(localStorage.getItem(LOOK_KEY) ?? "{}") ?? {}) as Look;
  } catch {
    return {};
  }
}

/** Follow the system while the setting says so. */
scheme.addEventListener("change", () => applyTheme(storedTheme()));
