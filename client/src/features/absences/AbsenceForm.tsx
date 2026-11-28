import { useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { createAbsence, type AbsenceReason } from "../../api/absences";
import { todayKey } from "../../utils/dates";

const REASONS: { value: AbsenceReason; label: string }[] = [
  { value: "sick", label: "Sairaus" },
  { value: "other", label: "Muu syy" },
];

const inputClass = "mt-1 block w-full rounded border border-line bg-page px-3 py-2 sm:w-56";

// Form for reporting an absence. Calls onCreated after the server has saved it.
export default function AbsenceForm({ onCreated }: { onCreated: () => void }) {
  // Lazy initial value: the date is read once when the form appears, not on every render
  const [today] = useState(todayKey);
  const [reason, setReason] = useState<AbsenceReason>("sick");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      // Empty end date = until further notice
      await createAbsence({ reason, startDate, endDate: endDate || null });
      onCreated();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? "Sinulla on jo poissaolo tälle ajalle."
          : "Ilmoitus epäonnistui. Tarkista päivämäärät ja yritä uudelleen.",
      );
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-5 rounded-lg border border-line bg-card p-5">
      <fieldset>
        <legend className="text-sm font-medium">Syy</legend>
        <div className="mt-2 flex gap-6">
          {REASONS.map(({ value, label }) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name="reason"
                value={value}
                checked={reason === value}
                onChange={() => setReason(value)}
                className="accent-accent"
              />
              {label}
            </label>
          ))}
        </div>
        {/* Health details are sensitive data, so the form never asks for them */}
        <p className="mt-1 text-sm text-muted">Syytä ei tarvitse kertoa tarkemmin.</p>
      </fieldset>

      <label className="block text-sm font-medium">
        Ensimmäinen poissaolopäivä
        <input
          type="date"
          required
          min={today}
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className={inputClass}
        />
      </label>

      <label className="block text-sm font-medium">
        Viimeinen poissaolopäivä (valinnainen)
        <input
          type="date"
          min={startDate}
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className={inputClass}
        />
        <span className="mt-1 block font-normal text-muted">Jätä tyhjäksi, jos et vielä tiedä paluupäivää.</span>
      </label>

      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded bg-accent px-4 py-2 font-medium text-page hover:bg-sky-300 disabled:opacity-60"
      >
        {isSubmitting ? "Lähetetään…" : "Ilmoita poissaolo"}
      </button>
    </form>
  );
}
