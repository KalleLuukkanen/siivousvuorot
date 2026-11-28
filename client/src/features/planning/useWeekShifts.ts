import { useEffect, useState } from "react";
import { getShifts, type Shift } from "../../api/shifts";
import { addDays } from "../../utils/dates";

// All shifts of one week, Monday 00:00 to next Monday 00:00 (browser time, like useShifts).
// weekStart is the Monday as a day key, e.g. "2026-11-30".
export function useWeekShifts(weekStart: string) {
  // Kept together with the week they belong to: when the week changes, the old week's
  // shifts are not shown while the new ones load (no setState needed in the effect)
  const [result, setResult] = useState<{ weekStart: string; shifts: Shift[]; loadedAt: Date } | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Bumped by reload(): a new value re-runs the effect for the same week
  const [version, setVersion] = useState(0);

  useEffect(() => {
    // Ignore the answer if the week changed or the page was left before it arrived
    let ignore = false;
    getShifts({ from: new Date(`${weekStart}T00:00`), to: new Date(`${addDays(weekStart, 7)}T00:00`) })
      .then((shifts) => {
        if (ignore) return;
        setError(null);
        setResult({ weekStart, shifts, loadedAt: new Date() });
      })
      .catch(() => !ignore && setError("Vuorojen haku epäonnistui. Yritä myöhemmin uudelleen."));
    return () => {
      ignore = true;
    };
  }, [weekStart, version]);

  const isCurrent = result?.weekStart === weekStart;
  return {
    shifts: isCurrent ? result.shifts : null,
    loadedAt: isCurrent ? result.loadedAt : null,
    error,
    // Fetches the week again, e.g. after new shifts were created. The current list stays until then.
    reload: () => setVersion((v) => v + 1),
  };
}
