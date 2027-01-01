const KEY = "heybits:celebrated";
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLOURS = ["var(--done)", "var(--star)", "var(--flame)", "var(--foreground)"];

/** Once a day: small bits fly up out of the top of the list and fall. Never blocks a tap, and does not run with reduced motion. */
export function celebrate(date: string, at: HTMLElement): void {
  try {
    if (localStorage.getItem(KEY) === date) return;
    localStorage.setItem(KEY, date);
  } catch { /* private mode: it may play twice */ }
  if (reduced() || document.visibilityState === "hidden") return;
  const box = at.getBoundingClientRect();
  // where it can be seen, however far the page is scrolled
  const top = Math.min(Math.max(box.top, 90), window.innerHeight - 140);
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:60";
  document.body.append(layer);
  const runs = Array.from({ length: 22 }, (_, i) => {
    const bit = document.createElement("i");
    const size = 6 + (i % 3) * 2;
    bit.style.cssText = `position:absolute;left:${box.left + box.width * ((i + 0.5) / 22)}px;top:${top}px;width:${size}px;height:${size}px;border-radius:2px;background:${COLOURS[i % COLOURS.length]}`;
    layer.append(bit);
    const x = (Math.random() - 0.5) * 120;
    const up = 50 + Math.random() * 90;
    const turn = (Math.random() - 0.5) * 540;
    return bit.animate([
      { transform: "translate(0, 0) rotate(0deg)", opacity: 1, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
      { transform: `translate(${x * 0.6}px, ${-up}px) rotate(${turn * 0.5}deg)`, opacity: 1, offset: 0.4, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
      { transform: `translate(${x}px, ${70 + Math.random() * 60}px) rotate(${turn}deg)`, opacity: 0 },
    ], { duration: 1000 + Math.random() * 300, delay: Math.random() * 80, fill: "both" }).finished;
  });
  void Promise.allSettled(runs).then(() => layer.remove());
}
