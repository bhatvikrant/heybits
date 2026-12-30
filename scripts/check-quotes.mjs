// Compares every quote in shared/quotes.ts with the book it is credited to, as published by Project Gutenberg. Run after adding one.
import { BOOKS, CHECKED, plain } from "../shared/quotes.ts";
const text = async (id) => {
  for (const url of [`https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`, `https://www.gutenberg.org/files/${id}/${id}-0.txt`]) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) return plain((await r.text()).replace(/\[[^\]]*\]/g, " "));
  }
  throw new Error(`Book ${id} could not be read`);
};
const books = new Map();
const todo = [...new Set(CHECKED.map((q) => q.source))];
await Promise.all(Array.from({ length: 4 }, async () => { for (let k; (k = todo.pop()); ) { const all = []; for (const id of BOOKS[k].gutenberg) all.push(await text(id)); books.set(k, all); } }));
const wrong = CHECKED.filter((q) => !books.get(q.source).some((t) => t.includes(plain(q.text))));
for (const q of wrong) console.log(`Not in ${BOOKS[q.source].book}: ${q.text}`);
console.log(`${CHECKED.length - wrong.length} of ${CHECKED.length} quotes found word for word`);
process.exit(wrong.length ? 1 : 0);
