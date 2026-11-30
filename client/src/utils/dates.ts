// Date helpers. Every shift is shown in Finnish time, whatever the browser's time zone is.
const TIME_ZONE = "Europe/Helsinki";

// Formatters are created once: building an Intl.DateTimeFormat is relatively slow
const dayFormat = new Intl.DateTimeFormat("fi-FI", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("fi-FI", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});
// en-CA formats dates as YYYY-MM-DD, which works as a sortable grouping key
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });

// "Ma 30.11."
export function formatDay(date: Date) {
  const text = dayFormat.format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "06.00–10.00"
export function formatTimeRange(start: Date, end: Date) {
  return `${timeFormat.format(start)}–${timeFormat.format(end)}`;
}

// "06:00": the Finnish wall-clock time of a moment, in the format of <input type="time">
const timeKeyFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export function timeKey(date: Date) {
  return timeKeyFormat.format(date);
}

// "2026-11-30": the Finnish calendar day of a moment
export function dayKey(date: Date) {
  return dayKeyFormat.format(date);
}

// Groups items by Finnish calendar day, keeping the original order inside each day
export function groupByDay<T>(items: T[], getDate: (item: T) => Date) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = dayKey(getDate(item));
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

// Today's Finnish calendar day as "YYYY-MM-DD" (the format of <input type="date">)
export function todayKey() {
  return dayKey(new Date());
}

// "2026-11-30" -> "Ma 30.11.". Noon UTC is the same calendar day in Finland all year round.
export function formatDateKey(key: string) {
  return formatDay(new Date(`${key}T12:00:00Z`));
}

// 45 -> "45 min", 120 -> "2 h", 90 -> "1 h 30 min"
export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

const DAY_MS = 24 * 60 * 60 * 1000;
// A day key as a Date at noon UTC: safe for calendar arithmetic (no DST or time zone surprises)
const keyToNoonUtc = (key: string) => new Date(`${key}T12:00:00Z`);
const noonUtcToKey = (date: Date) => date.toISOString().slice(0, 10);

// "2026-11-30" + 3 -> "2026-12-03"
export function addDays(key: string, days: number) {
  return noonUtcToKey(new Date(keyToNoonUtc(key).getTime() + days * DAY_MS));
}

// ISO weekday: 1 = Monday ... 7 = Sunday (same numbers as the server uses for repeats)
export function isoWeekday(key: string) {
  return keyToNoonUtc(key).getUTCDay() || 7;
}

// Monday of the week the day belongs to (Finnish weeks start on Monday)
export function mondayOf(key: string) {
  return addDays(key, 1 - isoWeekday(key));
}

// ISO 8601 week number, the one used in Finnish calendars ("viikko 49").
// The week belongs to the year its Thursday is in, and week 1 contains the year's first Thursday.
export function isoWeekNumber(key: string) {
  const thursday = keyToNoonUtc(addDays(mondayOf(key), 3));
  const januaryFirst = Date.UTC(thursday.getUTCFullYear(), 0, 1, 12);
  return Math.floor((thursday.getTime() - januaryFirst) / DAY_MS / 7) + 1;
}
