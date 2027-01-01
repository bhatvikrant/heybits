/** Everything the account holds, to keep or to open elsewhere: one file with all of it, tables for a spreadsheet, and the photos. */
import type { AnyDoc, Task } from "@shared/model";
import type { Data } from "@/store/store";
import { zip } from "./zip";

/** Without what only syncing needs. */
const plain = (docs: Iterable<AnyDoc>) => [...docs].map(({ stamps: _, rev: __, ...doc }) => doc).sort((a, b) => a.key.localeCompare(b.key));
const cell = (v: unknown) => { const s = v === undefined || v === null ? "" : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
/** The mark at the start tells Excel it is UTF-8. */
export const csv = (rows: unknown[][]) => `\ufeff${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;

const photoName = (date: string, type: string) => `photos/${date}.${type === "image/webp" ? "webp" : type === "image/png" ? "png" : "jpg"}`;

export type Exported = { blob: Blob; name: string; photos: number; /** Days whose photo could not be had. */ missing: string[] };
export async function exportAll(data: Data, today: string, photo: (key: string) => Promise<Blob | null>, onProgress: (done: number, of: number) => void): Promise<Exported> {
  const days = [...data.days.values()].sort((a, b) => a.key.localeCompare(b.key));
  const wanted = days.filter((d) => d.photo);
  const photos = new Map<string, { name: string; data: Blob }>();
  const missing: string[] = [];
  let done = 0;
  onProgress(0, wanted.length);
  const queue = [...wanted];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let d = queue.shift(); d; d = queue.shift()) {
      const blob = await photo(d.photo!).catch(() => null);
      if (blob) photos.set(d.key, { name: photoName(d.key, blob.type), data: blob });
      else missing.push(d.key);
      onProgress(++done, wanted.length);
    }
  }));

  const habits = [...data.habits.values()].sort((a, b) => a.order - b.order);
  const names = new Map(habits.map((h) => [h.key, h.name]));
  const tasks = [...data.tasks.values()].filter((t) => !t.deleted).sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);
  const goals = [...data.goals.values()].filter((g) => !g.deleted).sort((a, b) => a.order - b.order);
  const ticks = [...data.ticks.values()].filter((t) => t.state !== "none").sort((a, b) => a.date.localeCompare(b.date));
  const all = {
    app: "HeyBits", exported: today,
    days: plain(days).map((d) => { const p = photos.get(d.key); const { photo: _, ...rest } = d as typeof d & { photo?: string }; return p ? { ...rest, photo: p.name } : rest; }),
    habits: plain(habits), ticks: plain(ticks), tasks: plain(tasks as Task[]), goals: plain(goals),
    reflections: plain(data.reflections.values()), quotes: plain(data.quotes.values()), settings: plain(data.settings.values()),
    foods: plain([...data.foods.values()].filter((f) => !f.deleted)), inbox: plain([...data.inbox.values()].filter((i) => !i.deleted)), todos: plain([...data.todos.values()].filter((t) => !t.deleted)), commitments: plain([...data.commitments.values()].filter((c) => !c.deleted)), focus: plain(data.focus.values()),
  };
  const text = (name: string, s: string, type = "text/csv") => ({ name, data: new Blob([s], { type }) });
  const blob = await zip([
    text("heybits.json", JSON.stringify(all, null, 2), "application/json"),
    text("days.csv", csv([["Date", "Mood", "Rating", "Learned", "Note", "Photo"], ...days.map((d) => [d.key, d.mood, d.rating, d.learnings?.map((l) => l.text).join("\n"), d.note, photos.get(d.key)?.name])])),
    text("habits.csv", csv([["Date", "Habit", "State"], ...ticks.map((t) => [t.date, names.get(t.habit) ?? t.habit, t.state])])),
    text("tasks.csv", csv([["Date", "Time", "Task", "Done", "Moved to"], ...tasks.map((t) => [t.date, t.time, t.title, t.done ? "yes" : "no", t.movedTo])])),
    text("todos.csv", csv([["To-do", "Done"], ...[...data.todos.values()].filter((t) => !t.deleted).sort((a, b) => b.order - a.order).map((t) => [t.title, t.done ? "yes" : "no"])])),
    text("goals.csv", csv([["Goal", "Finish by", "Milestone", "Done on"], ...goals.flatMap((g) => g.milestones.map((m) => [g.name, g.month, m.text, m.done]))])),
    text("food.csv", csv([["Date", "Meal", "Food", "kcal", "Protein", "Carbs", "Fat"], ...[...data.foods.values()].filter((f) => !f.deleted).sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order).map((f) => [f.date, f.meal, f.name, f.kcal, f.protein, f.carbs, f.fat])])),
    text("focus.csv", csv([["Date", "Minutes", "What"], ...[...data.focus.values()].sort((a, b) => a.date.localeCompare(b.date)).map((f) => [f.date, f.mins, f.what])])),
    ...[...photos.values()].sort((a, b) => a.name.localeCompare(b.name)),
  ]);
  return { blob, name: `heybits-${today}.zip`, photos: photos.size, missing: missing.sort() };
}
