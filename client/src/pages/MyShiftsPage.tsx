import { useEffect, useState } from "react";
import { completeShift, getShifts, type Shift } from "../api/shifts";
import Loading from "../components/Loading";
import ShiftCard from "../features/shifts/ShiftCard";
import { formatDay, groupByDay } from "../utils/dates";

const DAYS_AHEAD = 7;

// Today 00:00 (browser time) to DAYS_AHEAD days later, so today's earlier shifts are shown too
function currentPeriod() {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + DAYS_AHEAD);
  return { from, to };
}

// Cleaner's view: own shifts for the coming week, grouped by day
export default function MyShiftsPage() {
  const [shifts, setShifts] = useState<Shift[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // When the shifts were loaded: decides which shifts have started (reloading the page refreshes it)
  const [loadedAt, setLoadedAt] = useState(() => new Date());

  useEffect(() => {
    // Ignore the answer if the page was left before it arrived (and StrictMode's double run)
    let ignore = false;
    getShifts(currentPeriod())
      .then((data) => {
        if (ignore) return;
        setLoadedAt(new Date());
        setShifts(data);
      })
      .catch(() => !ignore && setError("Vuorojen haku epäonnistui. Yritä myöhemmin uudelleen."));
    return () => {
      ignore = true;
    };
  }, []);

  // Errors are thrown on to the button, which shows them next to the shift
  const handleComplete = async (shift: Shift) => {
    const { completedAt } = await completeShift(shift.id);
    // Update just this shift from the server's answer instead of reloading the whole list
    setShifts((current) => current?.map((s) => (s.id === shift.id ? { ...s, completedAt } : s)) ?? null);
  };

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Tulevat vuorot</h2>
      <ShiftList shifts={shifts} now={loadedAt} error={error} onComplete={handleComplete} />
    </section>
  );
}

type ShiftListProps = {
  shifts: Shift[] | null;
  now: Date;
  error: string | null;
  onComplete: (shift: Shift) => Promise<void>;
};

function ShiftList({ shifts, now, error, onComplete }: ShiftListProps) {
  if (error) {
    return (
      <p role="alert" className="text-red-300">
        {error}
      </p>
    );
  }
  if (!shifts) return <Loading />;
  if (shifts.length === 0) {
    return <p className="text-muted">Ei vuoroja seuraavan {DAYS_AHEAD} päivän aikana.</p>;
  }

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
