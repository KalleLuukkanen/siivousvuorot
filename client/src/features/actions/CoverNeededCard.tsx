import { useState } from "react";
import { CalendarX, Clock, MapPin, UserPlus, UserX } from "lucide-react";
import type { Shift } from "../../api/shifts";
import { formatTimeRange } from "../../utils/dates";
import { ABSENCE_REASON_LABELS } from "../absences/absenceLabels";
import SubstitutePicker from "./SubstitutePicker";

type Props = {
  shift: Shift;
  onAssigned: (cleaner: { id: string; name: string }) => void;
};

// A shift that needs a (new) cleaner, as the manager sees it, with the substitute picker
export default function CoverNeededCard({ shift, onAssigned }: Props) {
  // The candidate list is loaded only when opened, not for every card on page load
  const [isPicking, setIsPicking] = useState(false);

  return (
    <article className="rounded-lg border border-amber-500/40 bg-card p-4">
      <h4 className="font-semibold">{shift.site.name}</h4>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
        <Clock size={14} aria-hidden="true" />
        {formatTimeRange(new Date(shift.startsAt), new Date(shift.endsAt))}
      </p>
      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
        <MapPin size={14} aria-hidden="true" />
        {shift.site.address}
      </p>
      <CoverReason shift={shift} />

      <button
        onClick={() => setIsPicking((open) => !open)}
        aria-expanded={isPicking}
        className="mt-3 flex items-center gap-1.5 rounded border border-line px-3 py-1.5 text-sm hover:bg-page"
      >
        <UserPlus size={16} aria-hidden="true" />
        {isPicking ? "Sulje" : "Valitse sijainen"}
      </button>
      {isPicking && <SubstitutePicker shift={shift} onAssigned={onAssigned} />}
    </article>
  );
}

// Why the shift needs cover: nobody assigned, or the assigned cleaner is absent
function CoverReason({ shift }: { shift: Shift }) {
  if (!shift.cleaner) {
    return (
      <p className="mt-3 flex items-center gap-1.5 text-sm text-amber-300">
        <UserX size={16} aria-hidden="true" /> Avoin vuoro – ei siivoojaa
      </p>
    );
  }
  const reason = shift.absenceReason ? ABSENCE_REASON_LABELS[shift.absenceReason].toLowerCase() : null;
  return (
    <p className="mt-3 flex items-center gap-1.5 text-sm text-amber-300">
      <CalendarX size={16} aria-hidden="true" />
      {shift.cleaner.name} poissa{reason && ` (${reason})`}
    </p>
  );
}
