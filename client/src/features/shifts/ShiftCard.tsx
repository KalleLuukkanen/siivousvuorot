import { CheckCircle2, Clock, MapPin, TriangleAlert } from "lucide-react";
import type { Shift } from "../../api/shifts";
import { formatTimeRange } from "../../utils/dates";
import CompleteShiftButton from "./CompleteShiftButton";

type Props = {
  shift: Shift;
  // The moment to compare against; passed in so rendering doesn't depend on the clock
  now: Date;
  // When given, the "Merkitse tehdyksi" button is shown for started, unfinished shifts
  onComplete?: (shift: Shift) => Promise<void>;
};

// One shift as a card. Used in the cleaner's list; the manager view can reuse it later.
export default function ShiftCard({ shift, now, onComplete }: Props) {
  const startsAt = new Date(shift.startsAt);
  const endsAt = new Date(shift.endsAt);
  // Same rules as the server; the server still decides, this only hides a button that would fail
  const canComplete = onComplete && !shift.completedAt && !shift.needsCover && startsAt <= now;

  return (
    <article className="rounded-lg border border-line bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold">{shift.site.name}</h4>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <Clock size={14} aria-hidden="true" />
            {formatTimeRange(startsAt, endsAt)}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
            <MapPin size={14} aria-hidden="true" />
            {shift.site.address}
          </p>
        </div>
        <ShiftStatus shift={shift} />
      </div>

      {shift.site.instructions && (
        <p className="mt-3 border-t border-line pt-3 text-sm">{shift.site.instructions}</p>
      )}

      {canComplete && <CompleteShiftButton onComplete={() => onComplete(shift)} />}
    </article>
  );
}

function ShiftStatus({ shift }: { shift: Shift }) {
  if (shift.completedAt) {
    return (
      <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-300">
        <CheckCircle2 size={14} aria-hidden="true" /> Tehty
      </span>
    );
  }
  // For a cleaner's own shift, needsCover means they are absent during it
  if (shift.needsCover) {
    return (
      <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs text-amber-300">
        <TriangleAlert size={14} aria-hidden="true" /> Poissa – etsitään sijaista
      </span>
    );
  }
  return null;
}
