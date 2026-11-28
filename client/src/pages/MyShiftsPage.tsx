import { useEffect, useState } from "react";
import { getShifts, type Shift } from "../api/shifts";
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

  useEffect(() => {
    // Ignore the answer if the page was left before it arrived (and StrictMode's double run)
    let ignore = false;
    getShifts(currentPeriod())
      .then((data) => !ignore && setShifts(data))
      .catch(() => !ignore && setError("Vuorojen haku epäonnistui. Yritä myöhemmin uudelleen."));
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Omat vuorot</h2>
      <ShiftList shifts={shifts} error={error} />
    </section>
  );
}

function ShiftList({ shifts, error }: { shifts: Shift[] | null; error: string | null }) {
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
              <ShiftCard key={shift.id} shift={shift} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
