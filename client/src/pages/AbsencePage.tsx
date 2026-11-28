import { useCallback, useEffect, useState } from "react";
import { getMyAbsences, type Absence } from "../api/absences";
import Loading from "../components/Loading";
import AbsenceForm from "../features/absences/AbsenceForm";
import CurrentAbsences from "../features/absences/CurrentAbsences";

// Cleaner reports an absence, or sees and ends the one already reported
export default function AbsencePage() {
  const [absences, setAbsences] = useState<Absence[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Loads the list; used on page load and after every change, so the page shows what the server saved
  const load = useCallback(() => {
    let ignore = false;
    getMyAbsences()
      .then((data) => !ignore && setAbsences(data))
      .catch(() => !ignore && setError("Poissaolojen haku epäonnistui. Yritä myöhemmin uudelleen."));
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(load, [load]);

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Ilmoita poissaolo</h2>
      {error ? (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      ) : !absences ? (
        <Loading />
      ) : absences.length > 0 ? (
        // One absence at a time: a new one would overlap an open-ended absence anyway
        <CurrentAbsences absences={absences} onChanged={load} />
      ) : (
        <AbsenceForm onCreated={load} />
      )}
    </section>
  );
}
