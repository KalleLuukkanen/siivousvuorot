import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { getEmployees, type Employee } from "../../api/employees";
import { updateShift, type Shift, type UpdateShiftErrorReason } from "../../api/shifts";
import Loading from "../../components/Loading";
import { dayKey, timeKey, todayKey } from "../../utils/dates";
import ShiftTimeFields, { inputClass } from "./ShiftTimeFields";

type Props = {
  shift: Shift;
  // Gets the shift's (possibly new) day
  onSaved: (date: string) => void;
  onCancel: () => void;
};

// Changes the cleaner and time of one shift. Only this shift changes, also when it belongs to
// a weekly series: every shift is its own row. The site stays.
export default function EditShiftForm({ shift, onSaved, onCancel }: Props) {
  const { cleaners, error: loadError } = useCleaners();
  const [today] = useState(todayKey);
  // Filled in from the shift, in Finnish time like everything else in the app
  const [cleanerId, setCleanerId] = useState(shift.cleaner?.id ?? ""); // "" = open shift
  const [date, setDate] = useState(() => dayKey(new Date(shift.startsAt)));
  const [startTime, setStartTime] = useState(() => timeKey(new Date(shift.startsAt)));
  const [endTime, setEndTime] = useState(() => timeKey(new Date(shift.endsAt)));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (startTime === endTime) return setError("Alku ja loppu eivät voi olla samaan aikaan.");

    setIsSubmitting(true);
    setError(null);
    try {
      await updateShift(shift.id, { cleanerId: cleanerId || null, date, startTime, endTime });
      onSaved(date);
    } catch (err) {
      setError(errorMessage(err));
      setIsSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <p role="alert" className="text-red-300">
        {loadError}
      </p>
    );
  }
  if (!cleaners) return <Loading />;

  return (
    <form onSubmit={handleSubmit} aria-label="Muokkaa vuoroa" className="space-y-4">
      <div>
        <p className="text-sm font-medium">Kohde</p>
        <p className="mt-1">{shift.site.name}</p>
      </div>

      <label className="block text-sm font-medium">
        Siivooja
        <select value={cleanerId} onChange={(e) => setCleanerId(e.target.value)} className={inputClass}>
          <option value="">Ei siivoojaa (avoin vuoro)</option>
          {cleaners.map((cleaner) => (
            <option key={cleaner.id} value={cleaner.id}>
              {cleaner.name}
            </option>
          ))}
        </select>
      </label>

      <ShiftTimeFields
        dateLabel="Päivä"
        minDate={today}
        date={date}
        startTime={startTime}
        endTime={endTime}
        onDateChange={setDate}
        onStartTimeChange={setStartTime}
        onEndTimeChange={setEndTime}
      />

      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-accent px-3 py-1.5 text-sm font-medium text-page hover:bg-sky-300 disabled:opacity-60"
        >
          {isSubmitting ? "Tallennetaan…" : "Tallenna"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="rounded border border-line px-3 py-1.5 text-sm hover:bg-page disabled:opacity-60"
        >
          Peruuta
        </button>
      </div>
    </form>
  );
}

// The server tells the reason in the error body, so the text doesn't depend on its English message
const REASON_MESSAGES: Record<UpdateShiftErrorReason, string> = {
  absent: "Siivooja on poissa tuona aikana. Valitse toinen siivooja.",
  overlap: "Siivoojalla on jo päällekkäinen vuoro tuona aikana.",
  started: "Vuoro on jo alkanut, joten sitä ei voi enää muuttaa.",
  "start-in-past": "Alkuaika on jo mennyt. Valitse myöhäisempi aika.",
};

function errorMessage(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 404) return "Vuoroa ei enää löydy.";
    const reason = (err.body as { reason?: UpdateShiftErrorReason } | null)?.reason;
    if (reason && reason in REASON_MESSAGES) return REASON_MESSAGES[reason];
  }
  return "Tallennus epäonnistui. Tarkista tiedot ja yritä uudelleen.";
}

// Cleaners for the dropdown
function useCleaners() {
  const [cleaners, setCleaners] = useState<Employee[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Ignore the answer if the form was closed before it arrived (and StrictMode's double run)
    let ignore = false;
    getEmployees()
      .then((data) => !ignore && setCleaners(data))
      .catch(() => !ignore && setError("Siivoojien haku epäonnistui. Yritä myöhemmin uudelleen."));
    return () => {
      ignore = true;
    };
  }, []);

  return { cleaners, error };
}
