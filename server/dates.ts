// Calendar-day helpers shared by the controllers and services. Days are "YYYY-MM-DD" strings.
import { TIME_ZONE } from "./config.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// en-CA formats as YYYY-MM-DD, so dates compare correctly as plain strings
export const todayInFinland = () => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());

// A real calendar date in YYYY-MM-DD form (rejects e.g. 2026-02-30)
export function isDateString(value: unknown): value is string {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Day arithmetic at noon UTC, so daylight saving time can never move the result to another day
const toNoonUtc = (day: string) => new Date(`${day}T12:00:00Z`);

// "2026-11-30" + 3 -> "2026-12-03"
export function addDays(day: string, days: number) {
    return new Date(toNoonUtc(day).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

// Whole days from one day to another ("2026-11-30" -> "2026-12-03" = 3)
export function daysBetween(from: string, to: string) {
    return Math.round((toNoonUtc(to).getTime() - toNoonUtc(from).getTime()) / DAY_MS);
}

// ISO weekday: 1 = Monday ... 7 = Sunday
export function isoWeekday(day: string) {
    return toNoonUtc(day).getUTCDay() || 7;
}
