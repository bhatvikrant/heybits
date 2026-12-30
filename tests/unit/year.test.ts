import { expect, test } from "vitest";
import { doneLevel, moodLevel, ratingLevel, yearDays } from "../../shared/year";

test("only a whole list gets the strongest square, and nothing done is blank", () => {
  expect([[0, 0], [0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [49, 50], [5, 5], [1, 1]].map(([a, b]) => doneLevel(a, b))).toEqual([0, 0, 1, 2, 3, 4, 4, 5, 5]);
  expect([undefined, 1, 2, 3, 10].map(ratingLevel)).toEqual([0, 1, 1, 2, 5]);
  expect([moodLevel(undefined), moodLevel("bad"), moodLevel("great")]).toEqual([0, 1, 5]);
});

test("every day of the year is there, leap day included", () => {
  const none = { habits: new Map(), ticks: new Map(), tasks: new Map(), days: new Map([["2028-02-29", { key: "2028-02-29", stamps: {}, rating: 6 }]]) };
  expect(yearDays(2027, none)).toHaveLength(365);
  const leap = yearDays(2028, none);
  expect(leap).toHaveLength(366);
  expect(leap[59]).toMatchObject({ date: "2028-02-29", rating: 6 });
});
