import { apiFetch } from "./client";
import type { Site } from "./sites";
import type { AbsenceReason } from "./absences";

// Dates arrive as ISO strings in JSON; convert with new Date() where needed
export type Shift = {
  id: number;
  startsAt: string;
  endsAt: string;
  completedAt: string | null;
  site: Site;
  cleaner: { id: string; name: string } | null;
  needsCover: boolean;
  // Category of the cleaner's absence overlapping the shift, if any
  absenceReason: AbsenceReason | null;
};

// upcoming    = cleaner's to-do (not completed, incl. ended but never marked done)
// past        = completed, or missed because of an absence
// needs-cover = needs a (new) cleaner and hasn't ended yet
export type ShiftScope = "upcoming" | "past" | "needs-cover";

// Manager gets all shifts in the period, cleaner only their own (decided by the server)
export function getShifts({ from, to, scope }: { from: Date; to: Date; scope?: ShiftScope }) {
  const params = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  if (scope) params.set("scope", scope);
  return apiFetch<Shift[]>(`/api/shifts?${params}`);
}

// A new shift, or a weekly series of them. Times are Finnish time ("HH:MM");
// an end not after the start means the shift ends the next day.
export type NewShifts = {
  siteId: number;
  cleanerId: string | null; // null = open shift
  date: string; // "YYYY-MM-DD", the first day
  startTime: string;
  endTime: string;
  // weekdays: 1 = Monday ... 7 = Sunday; untilDate is the last day, inclusive
  repeat: { weekdays: number[]; untilDate: string } | null;
};

// The whole series is created or nothing. 409: the cleaner is busy on conflictDates.
export const createShifts = (newShifts: NewShifts) =>
  apiFetch<{ ids: number[] }>("/api/shifts", { method: "POST", body: JSON.stringify(newShifts) });

// New cleaner and time for one shift that hasn't started. Same time rules as NewShifts.
export type ShiftChanges = Omit<NewShifts, "siteId" | "repeat">;
// Why a change was refused, in the error body's reason field
export type UpdateShiftErrorReason = "absent" | "overlap" | "started" | "start-in-past";

export const updateShift = (id: number, changes: ShiftChanges) =>
  apiFetch<{ id: number }>(`/api/shifts/${id}`, { method: "PUT", body: JSON.stringify(changes) });

// Cleaner marks their own, already started shift as done
export const completeShift = (id: number) =>
  apiFetch<{ id: number; completedAt: string }>(`/api/shifts/${id}/complete`, { method: "POST" });

// The closest shift before or after, to judge how a substitute's day fits together
export type NeighborShift = {
  siteName: string;
  startsAt: string;
  endsAt: string;
  gapMinutes: number;
  sameDay: boolean;
};

// same-day = works that day with enough time between, free-day = no other shifts that day,
// tight = under an hour to/from another shift that day
export type SubstituteFit = "same-day" | "free-day" | "tight";

export type Substitute = {
  id: string;
  name: string;
  previousShift: NeighborShift | null;
  nextShift: NeighborShift | null;
  fit: SubstituteFit;
};

// Free cleaners for a shift, best fit first (ranked by the server)
export const getSubstitutes = (shiftId: number) => apiFetch<Substitute[]>(`/api/shifts/${shiftId}/substitutes`);

export const assignSubstitute = (shiftId: number, cleanerId: string) =>
  apiFetch<{ id: number; cleaner: { id: string; name: string } }>(`/api/shifts/${shiftId}/assign`, {
    method: "POST",
    body: JSON.stringify({ cleanerId }),
  });
