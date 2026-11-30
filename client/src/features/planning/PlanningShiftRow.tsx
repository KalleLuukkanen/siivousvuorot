import { CheckCircle2, CircleAlert, TriangleAlert, User } from "lucide-react";
import type { Shift } from "../../api/shifts";
import { ABSENCE_REASON_LABELS } from "../absences/absenceLabels";
import { formatTimeRange } from "../../utils/dates";

type Props = {
  shift: Shift;
  // The moment to compare against; passed in so rendering doesn't depend on the clock
  now: Date;
  onEdit: () => void;
};

const rowClass = "flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-card px-4 py-3";

// One shift as a compact row in the manager's week view: time, site, cleaner and status.
// A shift that hasn't started is a button that opens it for editing; the rest is history.
export default function PlanningShiftRow({ shift, now, onEdit }: Props) {
  const canEdit = !shift.completedAt && new Date(shift.startsAt) > now;
  const content = <RowContent shift={shift} now={now} />;

  return (
    <li>
      {canEdit ? (
        <button type="button" onClick={onEdit} className={`${rowClass} text-left hover:border-accent`}>
          {content}
        </button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  );
}

function RowContent({ shift, now }: { shift: Shift; now: Date }) {
  return (
    <>
      <div>
        <p className="font-medium">
          <span className="tabular-nums">{formatTimeRange(new Date(shift.startsAt), new Date(shift.endsAt))}</span>{" "}
          · {shift.site.name}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
          <User size={14} aria-hidden="true" />
          {shift.cleaner ? shift.cleaner.name : "Ei siivoojaa"}
        </p>
      </div>
      <PlanningStatus shift={shift} hasEnded={new Date(shift.endsAt) <= now} />
    </>
  );
}

function PlanningStatus({ shift, hasEnded }: { shift: Shift; hasEnded: boolean }) {
  if (shift.completedAt) {
    return (
      <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-300">
        <CheckCircle2 size={14} aria-hidden="true" /> Tehty
      </span>
    );
  }
  if (shift.needsCover) {
    // Open shift, or the cleaner is absent ("Poissa (sairaus)"). Ended ones can't be covered any more.
    const reason = shift.absenceReason
      ? `Poissa (${ABSENCE_REASON_LABELS[shift.absenceReason].toLowerCase()})`
      : "Avoin vuoro";
    return (
      <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs text-amber-300">
        <TriangleAlert size={14} aria-hidden="true" /> {hasEnded ? reason : `${reason} – tarvitsee sijaisen`}
      </span>
    );
  }
  if (hasEnded) {
    return (
      <span className="flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-1 text-xs text-red-300">
        <CircleAlert size={14} aria-hidden="true" /> Merkitsemättä
      </span>
    );
  }
  return null;
}
