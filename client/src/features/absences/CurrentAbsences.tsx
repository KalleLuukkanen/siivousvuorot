import { useState } from "react";
import { CalendarX } from "lucide-react";
import { endAbsence, type Absence } from "../../api/absences";
import { formatDateKey } from "../../utils/dates";

const REASON_LABELS: Record<Absence["reason"], string> = { sick: "Sairaus", other: "Muu syy" };

function formatPeriod({ startDate, endDate }: Absence) {
  if (!endDate) return `${formatDateKey(startDate)} alkaen, toistaiseksi`;
  if (endDate === startDate) return formatDateKey(startDate);
  return `${formatDateKey(startDate)}–${formatDateKey(endDate)}`;
}

// The cleaner's reported absences, each with "Palasin töihin" (started) or "Peru poissaolo" (upcoming)
export default function CurrentAbsences({ absences, onChanged }: { absences: Absence[]; onChanged: () => void }) {
  return (
    <div className="max-w-lg space-y-3">
      {absences.map((absence) => (
        <AbsenceItem key={absence.id} absence={absence} onChanged={onChanged} />
      ))}
      <p className="text-sm text-muted">
        Vuorosi tältä ajalta näkyvät työnjohtajalle sijaista vaativina.
      </p>
    </div>
  );
}

function AbsenceItem({ absence, onChanged }: { absence: Absence; onChanged: () => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEnd = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      await endAbsence(absence.id);
      onChanged();
    } catch {
      setError("Tallennus epäonnistui. Päivitä sivu ja yritä uudelleen.");
      setIsSubmitting(false);
    }
  };

  return (
    <article className="rounded-lg border border-line bg-card p-4">
      <p className="flex items-center gap-2 font-semibold">
        <CalendarX size={18} aria-hidden="true" className="text-amber-300" />
        {REASON_LABELS[absence.reason]}
      </p>
      <p className="mt-1 text-sm text-muted">{formatPeriod(absence)}</p>

      <button
        onClick={handleEnd}
        disabled={isSubmitting}
        className="mt-3 rounded border border-line px-3 py-1.5 text-sm hover:bg-page disabled:opacity-60"
      >
        {absence.hasStarted ? "Palasin töihin" : "Peru poissaolo"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </article>
  );
}
