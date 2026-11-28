import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Shift } from "../api/shifts";
import Loading from "../components/Loading";
import PlanningShiftRow from "../features/planning/PlanningShiftRow";
import { useWeekShifts } from "../features/planning/useWeekShifts";
import { addDays, dayKey, formatDateKey, groupByDay, isoWeekNumber, mondayOf, todayKey } from "../utils/dates";

const navButtonClass =
  "flex items-center gap-1 rounded border border-line px-3 py-1.5 text-sm hover:bg-card disabled:opacity-60";

// Manager's week view of every shift, day by day
export default function ShiftPlanningPage() {
  const [weekStart, setWeekStart] = useState(() => mondayOf(todayKey()));
  const { shifts, loadedAt, error } = useWeekShifts(weekStart);
  const isThisWeek = weekStart === mondayOf(todayKey());

  return (
    <section>
      <h2 className="text-xl font-semibold">Vuorosuunnittelu</h2>

      <div className="mb-4 mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium" aria-live="polite">
          Viikko {isoWeekNumber(weekStart)} · {formatDateKey(weekStart)}–{formatDateKey(addDays(weekStart, 6))}
        </p>
        <div className="flex gap-2">
          <button onClick={() => setWeekStart(addDays(weekStart, -7))} className={navButtonClass}>
            <ChevronLeft size={16} aria-hidden="true" /> Edellinen
          </button>
          <button
            onClick={() => setWeekStart(mondayOf(todayKey()))}
            disabled={isThisWeek}
            className={navButtonClass}
          >
            Tämä viikko
          </button>
          <button onClick={() => setWeekStart(addDays(weekStart, 7))} className={navButtonClass}>
            Seuraava <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      ) : shifts && loadedAt ? (
        <WeekDays weekStart={weekStart} shifts={shifts} now={loadedAt} />
      ) : (
        <Loading />
      )}
    </section>
  );
}

// All seven days, also the empty ones: a planner needs to see the gaps too
function WeekDays({ weekStart, shifts, now }: { weekStart: string; shifts: Shift[]; now: Date }) {
  const byDay = groupByDay(shifts, (shift) => new Date(shift.startsAt));
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = dayKey(now);

  return (
    <div className="space-y-5">
      {days.map((day) => {
        const dayShifts = byDay.get(day) ?? [];
        return (
          <div key={day}>
            <h3 className="mb-2 text-sm font-medium uppercase tracking-wide text-muted">
              {formatDateKey(day)}
              {day === today && <span className="ml-2 normal-case tracking-normal text-accent">tänään</span>}
            </h3>
            {dayShifts.length === 0 ? (
              <p className="text-sm text-muted">Ei vuoroja.</p>
            ) : (
              <ul className="space-y-2" aria-label={`Vuorot ${formatDateKey(day)}`}>
                {dayShifts.map((shift) => (
                  <PlanningShiftRow key={shift.id} shift={shift} now={now} />
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
