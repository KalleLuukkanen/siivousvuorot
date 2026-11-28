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

// Cleaner marks their own, already started shift as done
export const completeShift = (id: number) =>
  apiFetch<{ id: number; completedAt: string }>(`/api/shifts/${id}/complete`, { method: "POST" });
