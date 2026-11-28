import type { Shift } from "../../api/shifts";
import Loading from "../../components/Loading";
import { formatDay, groupByDay } from "../../utils/dates";
import ShiftCard from "./ShiftCard";

type Props = {
  shifts: Shift[] | null; // null = still loading
  now: Date;
  error: string | null;
  emptyText: string;
  onComplete?: (shift: Shift) => Promise<void>;
};

// Shifts grouped under day headings, in the order the server returned them
export default function ShiftDayList({ shifts, now, error, emptyText, onComplete }: Props) {
  if (error) {
    return (
      <p role="alert" className="text-red-300">
        {error}
      </p>
    );
  }
  if (!shifts) return <Loading />;
  if (shifts.length === 0) return <p className="text-muted">{emptyText}</p>;

  const days = groupByDay(shifts, (shift) => new Date(shift.startsAt));
  return (
    <div className="space-y-6">
      {[...days].map(([day, dayShifts]) => (
        <div key={day}>
          <h3 className="mb-2 text-sm font-medium uppercase tracking-wide text-muted">
            {formatDay(new Date(dayShifts[0].startsAt))}
          </h3>
          <div className="space-y-3">
            {dayShifts.map((shift) => (
              <ShiftCard key={shift.id} shift={shift} now={now} onComplete={onComplete} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
