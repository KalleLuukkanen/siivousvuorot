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
