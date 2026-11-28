// Turns "this date, repeated on these weekdays until X" into the list of days to create shifts on.
// Pure logic: no SQL, no HTTP. Each day becomes its own shift row; no repeat rule is stored.
import { addDays, daysBetween, isoWeekday } from "../dates.js";

// Upper limit for one series, so a typo in the year can't create thousands of shifts
export const MAX_REPEAT_DAYS = 12 * 7;

export type Repeat = {
    // ISO weekdays: 1 = Monday ... 7 = Sunday
    weekdays: number[];
    // Last day of the series, inclusive
    untilDate: string;
};

// Without a repeat, just the start date. With one, every selected weekday from startDate to
// untilDate (both included). startDate itself is included only if its weekday is selected.
// The caller validates the input (untilDate not before startDate, within MAX_REPEAT_DAYS).
export function expandDates(startDate: string, repeat: Repeat | null): string[] {
    if (!repeat) return [startDate];

    const days: string[] = [];
    for (let i = 0; i <= daysBetween(startDate, repeat.untilDate); i++) {
        const day = addDays(startDate, i);
        if (repeat.weekdays.includes(isoWeekday(day))) days.push(day);
    }
    return days;
}
