import { CalendarX, Clock, MapPin, UserX } from "lucide-react";
import type { Shift } from "../../api/shifts";
import { formatTimeRange } from "../../utils/dates";
import { ABSENCE_REASON_LABELS } from "../absences/absenceLabels";

// A shift that needs a (new) cleaner, as the manager sees it. Substitute picking is added here later.
export default function CoverNeededCard({ shift }: { shift: Shift }) {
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
