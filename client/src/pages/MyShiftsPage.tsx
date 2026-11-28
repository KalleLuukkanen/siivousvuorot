import { useState } from "react";
import { Link } from "react-router-dom";
import { completeShift, type Shift } from "../api/shifts";
import ShiftDayList from "../features/shifts/ShiftDayList";
import { UPCOMING_DAYS, useShifts } from "../features/shifts/useShifts";

// Cleaner's view: own shifts still to do in the coming week, grouped by day
export default function MyShiftsPage() {
  const { shifts, setShifts, error, loadedAt } = useShifts("upcoming");
  const [notice, setNotice] = useState<string | null>(null);

  // Errors are thrown on to the button, which shows them next to the shift
  const handleComplete = async (shift: Shift) => {
    await completeShift(shift.id);
    // A completed shift is no longer upcoming: remove it here; it shows up under past shifts
    setShifts((current) => current?.filter((s) => s.id !== shift.id) ?? null);
    setNotice(`${shift.site.name} merkitty tehdyksi.`);
  };

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Tulevat vuorot</h2>
      {notice && (
        // role="status": screen readers announce the message without moving focus
        <p role="status" className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm">
          {notice}{" "}
          <Link to="/vuorot/menneet" className="text-accent underline">
            Näytä menneet vuorot
          </Link>
        </p>
      )}
      <ShiftDayList
        shifts={shifts}
        now={loadedAt}
        error={error}
        emptyText={`Ei tulevia vuoroja seuraavan ${UPCOMING_DAYS} päivän aikana.`}
        onComplete={handleComplete}
      />
    </section>
  );
}
