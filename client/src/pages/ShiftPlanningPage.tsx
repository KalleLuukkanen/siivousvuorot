import { useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight } from "lucide-react";
import type { Shift } from "../api/shifts";
import Loading from "../components/Loading";
import Dialog from "../components/Dialog";
import EditShiftForm from "../features/planning/EditShiftForm";
import NewShiftForm, { type CreatedShifts } from "../features/planning/NewShiftForm";
import PlanningShiftRow from "../features/planning/PlanningShiftRow";
import { useWeekShifts } from "../features/planning/useWeekShifts";
import { addDays, dayKey, formatDateKey, groupByDay, isoWeekNumber, mondayOf, todayKey } from "../utils/dates";

const navButtonClass =
  "flex items-center gap-1 rounded border border-line px-3 py-1.5 text-sm hover:bg-card disabled:opacity-60";

// Manager's week view of every shift, day by day, and creating and editing shifts
export default function ShiftPlanningPage() {
  const [weekStart, setWeekStart] = useState(() => mondayOf(todayKey()));
  const { shifts, loadedAt, error, reload } = useWeekShifts(weekStart);
  const isThisWeek = weekStart === mondayOf(todayKey());
  const [isCreating, setIsCreating] = useState(false);
  // The shift open in the edit dialog
  const [editing, setEditing] = useState<Shift | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Show the week where the new shifts start. If it is already on screen, fetch it again.
  const handleCreated = ({ count, firstDate, siteName }: CreatedShifts) => {
    setIsCreating(false);
    const firstWeek = mondayOf(firstDate);
    if (firstWeek === weekStart) reload();
    else setWeekStart(firstWeek);
    setNotice(
      count === 1
        ? `Vuoro luotu: ${siteName}, ${formatDateKey(firstDate)}.`
        : `${count} vuoroa luotu kohteeseen ${siteName}, ensimmäinen ${formatDateKey(firstDate)}.`,
    );
  };

  // The shift may have moved to another day or week, so the notice tells where it is now
  const handleSaved = (shift: Shift, date: string) => {
    setEditing(null);
    reload();
    setNotice(`Vuoro tallennettu: ${shift.site.name}, ${formatDateKey(date)}.`);
  };

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Vuorosuunnittelu</h2>
        {/* Always visible: the dialog returns focus here when it closes */}
        <button
          onClick={() => {
            setIsCreating(true);
            setNotice(null);
          }}
          className="flex items-center gap-1.5 rounded bg-accent px-3 py-1.5 text-sm font-medium text-page hover:bg-sky-300"
        >
          <CalendarPlus size={16} aria-hidden="true" /> Uusi vuoro
        </button>
      </div>
      <Dialog open={isCreating} title="Uusi vuoro" onClose={() => setIsCreating(false)}>
        <NewShiftForm onCreated={handleCreated} onCancel={() => setIsCreating(false)} />
      </Dialog>
      <Dialog open={editing !== null} title="Muokkaa vuoroa" onClose={() => setEditing(null)}>
        {editing && (
          <EditShiftForm
            shift={editing}
            onSaved={(date) => handleSaved(editing, date)}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>
      {notice && (
        <p role="status" className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm">
          {notice}
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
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
        <WeekDays
          weekStart={weekStart}
          shifts={shifts}
          now={loadedAt}
          onEdit={(shift) => {
            setEditing(shift);
            setNotice(null);
          }}
        />
      ) : (
        <Loading />
      )}
    </section>
  );
}

// All seven days, also the empty ones: a planner needs to see the gaps too
type WeekDaysProps = { weekStart: string; shifts: Shift[]; now: Date; onEdit: (shift: Shift) => void };

function WeekDays({ weekStart, shifts, now, onEdit }: WeekDaysProps) {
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
                  <PlanningShiftRow key={shift.id} shift={shift} now={now} onEdit={() => onEdit(shift)} />
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
