/** Light, dark or the system's: a class on <html> (index.html sets it before first paint; the tokens are in index.css). */
export type Theme = "system" | "light" | "dark";

const KEY = "heybits:theme";
const scheme = window.matchMedia("(prefers-color-scheme: dark)");

export function applyTheme(theme: Theme): void {
  // kept on the device so the next launch paints in the right theme before any data has loaded
  try { localStorage.setItem(KEY, theme); } catch { /* private mode */ }
  const dark = theme === "dark" || (theme === "system" && scheme.matches);
  const root = document.documentElement;
  if (root.classList.contains("dark") !== dark) {
    // everything changes at once, not each part at its own pace
    root.classList.add("no-transitions");
    root.classList.toggle("dark", dark);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-transitions")));
  }
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? "#141210" : "#f9f6f2"));
}

export function storedTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

/** Follow the system while the setting says so. */
scheme.addEventListener("change", () => applyTheme(storedTheme()));
