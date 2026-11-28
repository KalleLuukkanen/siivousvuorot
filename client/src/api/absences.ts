import { apiFetch } from "./client";

export type AbsenceReason = "sick" | "other";

// Dates are Finnish calendar days as "YYYY-MM-DD"
export type Absence = {
  id: number;
  startDate: string;
  endDate: string | null; // last day of absence, null = until further notice
  reason: AbsenceReason;
  hasStarted: boolean;
};

export type NewAbsence = Omit<Absence, "id" | "hasStarted">;

// The logged-in cleaner's current and upcoming absences
export const getMyAbsences = () => apiFetch<Absence[]>("/api/absences/mine");

export const createAbsence = (absence: NewAbsence) =>
  apiFetch<{ id: number }>("/api/absences", { method: "POST", body: JSON.stringify(absence) });

// Started absence ends now ("Palasin töihin"), a future one is cancelled
export const endAbsence = (id: number) =>
  apiFetch<{ id: number; result: "ended" | "cancelled" }>(`/api/absences/${id}/end`, { method: "POST" });
