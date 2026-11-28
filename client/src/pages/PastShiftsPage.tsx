import ShiftDayList from "../features/shifts/ShiftDayList";
import { PAST_DAYS, useShifts } from "../features/shifts/useShifts";

// Cleaner's past shifts, latest first: done ones, and ones missed because of an absence.
// Ended shifts that were never marked done stay under upcoming until they are marked.
export default function PastShiftsPage() {
  const { shifts, error, loadedAt } = useShifts("past");

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Menneet vuorot</h2>
      <ShiftDayList
        shifts={shifts}
        now={loadedAt}
        error={error}
        emptyText={`Ei vuoroja viimeisen ${PAST_DAYS} päivän ajalta.`}
      />
    </section>
  );
}
