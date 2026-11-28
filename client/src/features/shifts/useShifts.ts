import { useEffect, useState } from "react";
import { getShifts, type Shift, type ShiftScope } from "../../api/shifts";

export const UPCOMING_DAYS = 7;
export const PAST_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

// Past: the last PAST_DAYS until now.
// Upcoming: also starts PAST_DAYS back, so ended shifts that were never marked done are included,
// and ends UPCOMING_DAYS from today 00:00 (browser time).
// Needs cover: from now (ended shifts can't be covered any more) to the same end as upcoming.
function periodFor(scope: ShiftScope) {
  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const upcomingEnd = new Date(today.getTime() + UPCOMING_DAYS * DAY_MS);

  if (scope === "past") return { from: new Date(now.getTime() - PAST_DAYS * DAY_MS), to: now };
  if (scope === "needs-cover") return { from: now, to: upcomingEnd };
  return { from: new Date(now.getTime() - PAST_DAYS * DAY_MS), to: upcomingEnd };
}

// Loads the logged-in user's shifts for one scope. setShifts lets the page update the list after a change.
export function useShifts(scope: ShiftScope) {
  const [shifts, setShifts] = useState<Shift[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // When the shifts were loaded: decides which shifts have started/ended (reloading the page refreshes it)
  const [loadedAt, setLoadedAt] = useState(() => new Date());

  useEffect(() => {
    // Ignore the answer if the page was left before it arrived (and StrictMode's double run)
    let ignore = false;
    getShifts({ ...periodFor(scope), scope })
      .then((data) => {
        if (ignore) return;
        setLoadedAt(new Date());
        setShifts(data);
      })
      .catch(() => !ignore && setError("Vuorojen haku epäonnistui. Yritä myöhemmin uudelleen."));
    return () => {
      ignore = true;
    };
  }, [scope]);

  return { shifts, setShifts, error, loadedAt };
}
