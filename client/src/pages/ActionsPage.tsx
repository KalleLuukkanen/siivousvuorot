import { useState } from "react";
import type { Shift } from "../api/shifts";
import CoverNeededCard from "../features/actions/CoverNeededCard";
import ShiftDayList from "../features/shifts/ShiftDayList";
import { UPCOMING_DAYS, useShifts } from "../features/shifts/useShifts";
import { formatDay, formatTimeRange } from "../utils/dates";

// Manager's home: shifts in the coming week that need a (new) cleaner
export default function ActionsPage() {
  const { shifts, setShifts, error, loadedAt } = useShifts("needs-cover");
  const [notice, setNotice] = useState<string | null>(null);

  // The shift is covered now, so it leaves this list
  const handleAssigned = (shift: Shift, cleaner: { name: string }) => {
    setShifts((current) => current?.filter((s) => s.id !== shift.id) ?? null);
    const startsAt = new Date(shift.startsAt);
    setNotice(
      `${cleaner.name} asetettu vuoroon: ${shift.site.name}, ${formatDay(startsAt)} ${formatTimeRange(startsAt, new Date(shift.endsAt))}.`,
    );
  };

  return (
    <section>
      <h2 className="text-xl font-semibold">Vaatii toimenpiteitä</h2>
      <p className="mb-4 mt-1 text-sm text-muted">
        {shifts && shifts.length > 0
          ? `${shifts.length} ${shifts.length === 1 ? "vuoro tarvitsee" : "vuoroa tarvitsee"} sijaisen seuraavan ${UPCOMING_DAYS} päivän aikana.`
          : `Vuorot, joille tarvitaan sijainen seuraavan ${UPCOMING_DAYS} päivän aikana.`}
      </p>
      {notice && (
        <p role="status" className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm">
          {notice}
        </p>
      )}
      <ShiftDayList
        shifts={shifts}
        now={loadedAt}
        error={error}
        emptyText="Kaikilla vuoroilla on tekijä. Ei toimenpiteitä."
        renderShift={(shift) => (
          <CoverNeededCard shift={shift} onAssigned={(cleaner) => handleAssigned(shift, cleaner)} />
        )}
      />
    </section>
  );
}
