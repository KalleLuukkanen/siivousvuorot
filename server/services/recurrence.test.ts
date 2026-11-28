import { describe, expect, test } from "vitest";
import { expandDates } from "./recurrence.js";

describe("expandDates", () => {
    test("without a repeat gives just the start date", () => {
        expect(expandDates("2026-11-30", null)).toEqual(["2026-11-30"]);
    });

    test("Monday to Friday for two weeks skips the weekends", () => {
        expect(expandDates("2026-11-30", { weekdays: [1, 2, 3, 4, 5], untilDate: "2026-12-11" })).toEqual([
            "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04",
            "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11",
        ]);
    });

    test("includes the start date only if its weekday is selected", () => {
        // 2.12.2026 is a Wednesday; only Mondays are selected
        expect(expandDates("2026-12-02", { weekdays: [1], untilDate: "2026-12-14" })).toEqual([
            "2026-12-07", "2026-12-14",
        ]);
    });

    test("Sunday is weekday 7 and the series can cross the year boundary", () => {
        expect(expandDates("2026-12-27", { weekdays: [7], untilDate: "2027-01-10" })).toEqual([
            "2026-12-27", "2027-01-03", "2027-01-10",
        ]);
    });

    test("daylight saving time doesn't skip or repeat a day", () => {
        // Finland moves the clocks forward on Sunday 28.3.2027
        expect(expandDates("2027-03-27", { weekdays: [1, 2, 3, 4, 5, 6, 7], untilDate: "2027-03-29" })).toEqual([
            "2027-03-27", "2027-03-28", "2027-03-29",
        ]);
    });

    test("gives nothing when no selected weekday falls in the period", () => {
        // Mon 30.11. to Fri 4.12., only Saturdays selected
        expect(expandDates("2026-11-30", { weekdays: [6], untilDate: "2026-12-04" })).toEqual([]);
    });
});
