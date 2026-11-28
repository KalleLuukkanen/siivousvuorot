import type { Absence, AbsenceReason } from "../../api/absences";
import { formatDateKey } from "../../utils/dates";

// Finnish names for the absence categories, shown to cleaners and managers
export const ABSENCE_REASON_LABELS: Record<AbsenceReason, string> = {
  sick: "Sairaus",
  other: "Muu syy",
};

// "Ma 30.11. alkaen, toistaiseksi" / "Ma 30.11." / "Ma 30.11.–Ke 2.12."
export function formatAbsencePeriod({ startDate, endDate }: Pick<Absence, "startDate" | "endDate">) {
  if (!endDate) return `${formatDateKey(startDate)} alkaen, toistaiseksi`;
  if (endDate === startDate) return formatDateKey(startDate);
  return `${formatDateKey(startDate)}–${formatDateKey(endDate)}`;
}
