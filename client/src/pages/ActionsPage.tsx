import CoverNeededCard from "../features/actions/CoverNeededCard";
import ShiftDayList from "../features/shifts/ShiftDayList";
import { UPCOMING_DAYS, useShifts } from "../features/shifts/useShifts";

// Manager's home: shifts in the coming week that need a (new) cleaner
export default function ActionsPage() {
  const { shifts, error, loadedAt } = useShifts("needs-cover");

  return (
    <section>
      <h2 className="text-xl font-semibold">Vaatii toimenpiteitä</h2>
      <p className="mb-4 mt-1 text-sm text-muted">
        {shifts && shifts.length > 0
          ? `${shifts.length} ${shifts.length === 1 ? "vuoro tarvitsee" : "vuoroa tarvitsee"} sijaisen seuraavan ${UPCOMING_DAYS} päivän aikana.`
          : `Vuorot, joille tarvitaan sijainen seuraavan ${UPCOMING_DAYS} päivän aikana.`}
      </p>
      <ShiftDayList
        shifts={shifts}
        now={loadedAt}
        error={error}
        emptyText="Kaikilla vuoroilla on tekijä. Ei toimenpiteitä."
        renderShift={(shift) => <CoverNeededCard shift={shift} />}
      />
    </section>
  );
}
