import { apiFetch } from "./client";
import type { Site } from "./sites";

// Dates arrive as ISO strings in JSON; convert with new Date() where needed
export type Shift = {
  id: number;
  startsAt: string;
  endsAt: string;
  completedAt: string | null;
  site: Site;
  cleaner: { id: string; name: string } | null;
  needsCover: boolean;
};

// Manager gets all shifts in the period, cleaner only their own (decided by the server)
export function getShifts(period?: { from: Date; to: Date }) {
  const query = period
    ? "?" + new URLSearchParams({ from: period.from.toISOString(), to: period.to.toISOString() })
    : "";
  return apiFetch<Shift[]>(`/api/shifts${query}`);
}
