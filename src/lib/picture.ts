/** The timetable as a picture. The studio shows the same drawing it saves. */
import { WEEKDAYS, WEEKDAYS_LONG, weekday } from "@shared/dates";
import { DEFAULT_MINS, lanes, type Block } from "@shared/schedule";
import { FIXED, colourOf } from "./colours";

export type Sticker = { id: string; name: StickerName; /** Of the picture's width and height. */ x: number; y: number; size: number; turn: number };
export const STICKERS = {
  star: { label: "Star", fill: "#f6cc59", d: "M0 -40 11.500 -14 40 -11 18.500 8 25 36 0 21 -25 36 -18.500 8 -40 -11 -11.500 -14z" },
  heart: { label: "Heart", fill: "#f28aa0", d: "M0 34C-50 0 -38 -36 -14 -34 -5 -33 0 -26 0 -20 0 -26 5 -33 14 -34 38 -36 50 0 0 34z" },
  sparkle: { label: "Sparkle", fill: "#9aaefe", d: "M0 -40C5 -10 10 -5 40 0 10 5 5 10 0 40 -5 10 -10 5 -40 0 -10 -5 -5 -10 0 -40z" },
  flower: { label: "Flower", fill: "#fbb795", d: "M0 -10a13 15 0 1 1 9 5a15 13 0 1 1 3 11a13 15 0 1 1 -12 6a13 15 0 1 1 -12 -6a15 13 0 1 1 3 -11a13 15 0 1 1 9 -5z" },
  cloud: { label: "Cloud", fill: "#ffffff", d: "M-26 22a15 15 0 0 1 -3 -30 21 21 0 0 1 39 -8 16 16 0 0 1 20 22 9 9 0 0 1 -4 16z" },
  sprout: { label: "Sprout", fill: "#d5e65a", d: "M-3 36C-4 14 -3 6 0 -2 -10 -22 -28 -26 -40 -20 -36 -2 -20 6 0 -2 4 -26 22 -36 40 -30 38 -10 22 2 0 -2 2 6 3 14 3 36z" },
} as const;
export type StickerName = keyof typeof STICKERS;
/** How big a sticker is at size 1, in the picture's width. */
export const STICKER = 0.12;

export const SHAPES = { picture: { w: 1080, h: 1350 }, wallpaper: { w: 1170, h: 2532 } } as const;
export type Shape = keyof typeof SHAPES;
export type Page = { title: string; sub: string; days: { date: string; blocks: Block[] }[]; shape: Shape };

const INK = "#141414";
const font = (size: number, weight = 700) => `${weight} ${size}px "Inter Variable", system-ui, sans-serif`;

function words(c: CanvasRenderingContext2D, text: string, width: number, most: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width <= width || !line) line = next; else { out.push(line); line = word; }
  }
  if (line) out.push(line);
  const kept = out.slice(0, Math.max(1, most));
  return kept.map((l, i) => {
    let s = i === kept.length - 1 && out.length > kept.length ? `${l}…` : l;
    while (s.length > 2 && c.measureText(s).width > width) s = `${s.replace(/…$/, "").slice(0, -1)}…`;
    return s;
  });
}

export function draw(canvas: HTMLCanvasElement, p: Page, stickers: Sticker[] = []): void {
  const { w, h } = SHAPES[p.shape];
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext("2d")!;
  const sky = c.createLinearGradient(0, 0, w * 0.35, h);
  sky.addColorStop(0, "#fdeef4"); sky.addColorStop(0.45, "#f0e6fb"); sky.addColorStop(1, "#d6d8ff");
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  c.textBaseline = "alphabetic"; c.fillStyle = INK; c.letterSpacing = "-2px";
  // a wallpaper leaves room for the clock above and the buttons below
  const tall = p.shape === "wallpaper";
  const top = tall ? 760 : 64;
  const bottom = h - (tall ? 330 : 90);
  c.font = font(60, 750); c.fillText(words(c, p.title, w - 128, 1)[0], 64, top + 52);
  c.letterSpacing = "0px"; c.font = font(30, 500); c.fillStyle = "rgb(20 20 20 / 65%)"; c.fillText(p.sub, 64, top + 100);

  const one = p.days.length === 1;
  const from = 7 * 60, to = 23 * 60;
  const left = 132, right = w - 48, head = top + (one ? 130 : 190), wide = (right - left) / p.days.length;
  const y = (m: number) => head + ((Math.min(to, Math.max(from, m)) - from) / (to - from)) * (bottom - head);
  c.textAlign = "center"; c.fillStyle = INK; c.font = font(26, 700);
  if (!one) p.days.forEach(({ date }, i) => c.fillText(`${WEEKDAYS[weekday(date)]} ${Number(date.slice(8))}`, left + wide * (i + 0.5), head - 28));
  c.textAlign = "right";
  for (let m = from; m <= to; m += 60) {
    c.fillStyle = "rgb(20 20 20 / 55%)"; c.font = font(21, 500); c.fillText(`${String(m / 60).padStart(2, "0")}:00`, left - 18, y(m) + 7);
    c.fillStyle = "rgb(20 20 20 / 11%)"; c.fillRect(left, y(m), right - left, 2);
  }
  p.days.forEach(({ blocks }, i) => {
    const shown = blocks.filter((b) => b.kind !== "sleep" && b.start < to && b.end > from).map((b) => ({ ...b, end: Math.max(b.end, b.start + DEFAULT_MINS) }));
    // in a week, fixed hours fill the column and the rest lies on top, so a name keeps its width
    for (const b of one ? lanes(shown) : [...lanes(shown.filter((x) => x.commitment)), ...lanes(shown.filter((x) => !x.commitment))]) {
      const colour = b.commitment ? FIXED : colourOf(b);
      const x = left + wide * i + 4 + ((wide - 8) * b.lane) / b.of, bw = (wide - 8) / b.of - (b.of > 1 ? 3 : 0);
      const [t, e] = [y(b.start) + 2, y(b.end) - 2];
      const size = one ? 32 : 21;
      const bh = Math.max(e - t, size + 14);
      // its name goes where nothing lies over it
      const spots = b.commitment && !one && bh > size * 4 ? [t + size * 1.15, t + bh / 2, t + bh - size * 1.15] : [t + bh / 2];
      const mid = spots.find((s) => !shown.some((x) => !x.commitment && y(x.start) < s + size && y(x.end) > s - size)) ?? spots[0];
      c.fillStyle = b.commitment ? "#ffffff" : colour.hex;
      c.beginPath(); c.roundRect(x, t, bw, bh, Math.min(18, bh / 2)); c.fill();
      c.fillStyle = !b.commitment && colour.light ? "#f6f1e4" : INK; c.textAlign = one ? "left" : "center"; c.font = font(size, 650);
      const pad = one ? 26 : 8;
      const lines = words(c, b.name, bw - pad * 2 - (one ? 90 : 0), Math.floor((bh - 6) / (size * 1.15)));
      lines.forEach((l, n) => c.fillText(l, one ? x + pad : x + bw / 2, mid + size * 0.36 + (n - (lines.length - 1) / 2) * size * 1.15));
      if (one && !lines[1]) { c.textAlign = "right"; c.font = font(24, 500); c.fillText(`${String(Math.floor(b.start / 60) % 24).padStart(2, "0")}:${String(b.start % 60).padStart(2, "0")}`, x + bw - pad, mid + 9); }
    }
  });
  c.textAlign = "right"; c.fillStyle = "rgb(20 20 20 / 70%)"; c.font = font(24, 750); c.letterSpacing = "5px"; c.fillText("HEYBITS", w - 44, bottom + 58); c.letterSpacing = "0px";

  for (const s of stickers) {
    const k = (w * STICKER * s.size) / 100;
    c.save(); c.translate(s.x * w, s.y * h); c.rotate((s.turn * Math.PI) / 180); c.scale(k, k);
    c.fillStyle = STICKERS[s.name].fill; c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = "round";
    const path = new Path2D(STICKERS[s.name].d); c.fill(path); c.stroke(path); c.restore();
  }
}
/** In words, for whoever cannot see it. */
export const describe = (p: Page) => p.days.map(({ date, blocks }) => `${WEEKDAYS_LONG[weekday(date)]}: ${blocks.filter((b) => b.kind !== "sleep").map((b) => b.name).join(", ") || "nothing"}`).join(". ");
