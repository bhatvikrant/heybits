import { expect, test } from "vitest";
import { QUOTE_KINDS } from "../../shared/model";
import { cleanOwn, prefsKey, quoteRequest, readAnswer, readPrefs } from "../../shared/quoteAi";
import { CHECKED, checkedLike, ofKinds, pickChecked, plain } from "../../shared/quotes";

const answer = (...quotes: [string, string][]) => JSON.stringify({ quotes: quotes.map(([from, value]) => ({ from, value })) });

test("the checked list: something of every kind, no repeats, short enough for the screen", () => {
  for (const k of QUOTE_KINDS) expect(ofKinds([k]).length).toBeGreaterThan(5);
  expect(new Set(CHECKED.map((q) => plain(q.text))).size).toBe(CHECKED.length);
  expect(new Set(CHECKED.map((q) => q.id)).size).toBe(CHECKED.length);
  for (const q of CHECKED) expect(q.text.length).toBeLessThanOrEqual(160);
});

test("picking from the list keeps to the kinds, is the same all day, and avoids what was shown", () => {
  const a = pickChecked(["funny"], "2027-01-05");
  expect(a.kind).toBe("funny");
  expect(pickChecked(["funny"], "2027-01-05")).toBe(a);
  expect(pickChecked(["funny"], "2027-01-05", [a.text])).not.toBe(a);
  expect(pickChecked(["funny"], "2027-01-05", ofKinds(["funny"]).map((q) => q.text)).kind).toBe("funny");
});

test("a name comes only from the list", () => {
  const id = CHECKED[0].id;
  expect(readAnswer(answer(["list", id]), [])).toEqual([{ text: CHECKED[0].text, by: CHECKED[0].by }]);
  const lines = readAnswer(answer(
    ["own", "Small steps still move the furniture."],
    ["own", "Be yourself; everyone else is taken. - Oscar Wilde"],
    ["own", "As Thoreau knew, less is plenty."],
    ["own", "Be the change — Gandhi"],
    ["own", "\"The kettle does not hurry either.\""],
    ["own", "Shine on ✨"],
    ["own", "no"],
    ["list", "stoic-9999"],
  ), []);
  expect(lines).toEqual([{ text: "Small steps still move the furniture." }, { text: "The kettle does not hurry either." }]);
  // a real quote passed off as a line of its own gets its name back
  expect(readAnswer(answer(["own", "work is love made visible"]), [])).toEqual([{ text: "Work is love made visible.", by: "Kahlil Gibran" }]);
  expect(checkedLike("Work is love, made visible")?.by).toBe("Kahlil Gibran");
});

test("repeats and broken answers are dropped", () => {
  expect(readAnswer(answer(["own", "Water the plants first."], ["own", "Water the plants, first!"]), [])).toHaveLength(1);
  expect(readAnswer(answer(["own", "Water the plants first."]), ["water the plants first"])).toEqual([]);
  for (const bad of ["", "null", "[]", "{\"quotes\":3}", "{\"quotes\":[null,{\"from\":\"own\"}]}"]) expect(readAnswer(bad, [])).toEqual([]);
});

test("Claude is sent tastes and recent quotes, and nothing else", () => {
  const prefs = prefsKey(["stoic", "calm"], cleanOwn("  short |  ones "));
  expect(readPrefs(prefs)).toEqual({ kinds: ["calm", "stoic"], own: "short | ones" });
  const shown = ofKinds(["calm"])[0].text;
  const req = quoteRequest(prefsKey(["calm"], ""), [shown]);
  const sent = JSON.parse(req.messages[0].content as string);
  expect(Object.keys(sent).sort()).toEqual(["kinds", "list", "own", "recent"]);
  expect(sent.list).toHaveLength(ofKinds(["calm"]).length - 1);
  // asking for an author looks through the whole list
  expect(JSON.parse(quoteRequest(prefsKey(["calm"], "Mark Twain"), []).messages[0].content as string).list).toHaveLength(CHECKED.length);
});
