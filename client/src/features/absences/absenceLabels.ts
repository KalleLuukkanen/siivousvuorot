import type { AbsenceReason } from "../../api/absences";

// Finnish names for the absence categories, shown to cleaners and managers
export const ABSENCE_REASON_LABELS: Record<AbsenceReason, string> = {
  sick: "Sairaus",
  other: "Muu syy",
};
