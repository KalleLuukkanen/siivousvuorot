import type { Shift } from "../api/shifts";

export const HOUR = 60 * 60 * 1000;

const site = { id: 1, name: "Toimisto Kuusikko", address: "Mallitie 4, Espoo", instructions: "Roskat lajitellaan." };
const cleaner = { id: "2", name: "Sami Siivooja" };

// Test shift. Default time is far in the future (Mon 5.1.2099 17.00–20.00 Finnish time, UTC+2),
// so tests don't change result when the real date moves on.
export const shift = (overrides: Partial<Shift> = {}): Shift => ({
  id: 1,
  startsAt: "2099-01-05T15:00:00Z",
  endsAt: "2099-01-05T18:00:00Z",
  completedAt: null,
  site,
  cleaner,
  needsCover: false,
  absenceReason: null,
  ...overrides,
});

// A shift at a time relative to now, e.g. startedShift() = began an hour ago, ends in an hour
export const shiftAt = (startOffsetMs: number, endOffsetMs: number, overrides: Partial<Shift> = {}) =>
  shift({
    startsAt: new Date(Date.now() + startOffsetMs).toISOString(),
    endsAt: new Date(Date.now() + endOffsetMs).toISOString(),
    ...overrides,
  });

export const startedShift = (overrides: Partial<Shift> = {}) => shiftAt(-HOUR, HOUR, overrides);
export const endedShift = (overrides: Partial<Shift> = {}) => shiftAt(-3 * HOUR, -HOUR, overrides);
