import { addDays, isoWeekNumber, mondayOf } from "./dates";

test("addDays crosses month and year boundaries", () => {
  expect(addDays("2026-11-30", 3)).toBe("2026-12-03");
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  // The day DST starts in Finland is not shorter in day-key arithmetic
  expect(addDays("2027-03-28", 1)).toBe("2027-03-29");
});

test("mondayOf returns the Monday of the same week", () => {
  expect(mondayOf("2026-11-30")).toBe("2026-11-30"); // Monday itself
  expect(mondayOf("2026-12-06")).toBe("2026-11-30"); // Sunday belongs to the week before
  expect(mondayOf("2027-01-01")).toBe("2026-12-28"); // across the year boundary
});

test.each([
  ["2026-11-30", 49],
  ["2026-12-28", 53], // 2026 has 53 weeks (it starts on a Thursday)
  ["2027-01-03", 53], // ... so the first days of 2027 are still week 53
  ["2027-01-04", 1],
  ["2025-12-29", 1], // a week can belong to the next year
])("isoWeekNumber(%s) is %i", (key, week) => {
  expect(isoWeekNumber(key)).toBe(week);
});
