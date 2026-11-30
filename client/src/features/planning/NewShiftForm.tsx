import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { getEmployees, type Employee } from "../../api/employees";
import { createShifts } from "../../api/shifts";
import { createSite, getSites, type Site } from "../../api/sites";
import Loading from "../../components/Loading";
import { addDays, formatDateKey, isoWeekday, todayKey } from "../../utils/dates";

const inputClass = "mt-1 block w-full rounded border border-line bg-page px-3 py-2 font-normal";
const WEEKDAYS = ["Ma", "Ti", "Ke", "To", "Pe", "La", "Su"]; // index + 1 = ISO weekday
// Same limit as the server (MAX_REPEAT_DAYS)
const MAX_REPEAT_DAYS = 12 * 7;
// Suggested length of a new series: four weeks
const DEFAULT_REPEAT_DAYS = 4 * 7 - 1;
// Value of the "+ Uusi kohde…" option in the site dropdown. Real site ids are numbers, so it can't clash.
const NEW_SITE = "new";

export type CreatedShifts = { count: number; firstDate: string; siteName: string };

type Props = {
  onCreated: (created: CreatedShifts) => void;
  onCancel: () => void;
};

// Manager creates one shift or a weekly series. The server creates all of them or none.
export default function NewShiftForm({ onCreated, onCancel }: Props) {
  const options = useFormOptions();
  // Lazy initial value: the date is read once when the form appears, not on every render
  const [today] = useState(todayKey);
  const [siteId, setSiteId] = useState(""); // "" = not chosen, NEW_SITE = create one with the shift
  const [newSiteName, setNewSiteName] = useState("");
  const [newSiteAddress, setNewSiteAddress] = useState("");
  const [newSiteInstructions, setNewSiteInstructions] = useState("");
  const [cleanerId, setCleanerId] = useState(""); // "" = open shift
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [repeats, setRepeats] = useState(false);
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [untilDate, setUntilDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Turning the repeat on suggests the first day's weekday and four weeks, both easy to change
  const toggleRepeat = (checked: boolean) => {
    setRepeats(checked);
    if (checked && weekdays.length === 0) setWeekdays([isoWeekday(date)]);
    if (checked && !untilDate) setUntilDate(addDays(date, DEFAULT_REPEAT_DAYS));
  };
  const toggleWeekday = (day: number, checked: boolean) =>
    setWeekdays((current) => (checked ? [...current, day].sort((a, b) => a - b) : current.filter((d) => d !== day)));

  const endsNextDay = startTime !== "" && endTime !== "" && endTime < startTime;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    // Checks the browser can't do with input attributes alone
    if (startTime === endTime) return setError("Alku ja loppu eivät voi olla samaan aikaan.");
    if (repeats && weekdays.length === 0) return setError("Valitse vähintään yksi viikonpäivä.");

    setIsSubmitting(true);
    setError(null);

    // A new site is saved first, because the shifts need its id. Two requests, not one transaction:
    // a site is useful on its own, so it is kept even if creating the shifts fails.
    let site = options.sites?.find((s) => String(s.id) === siteId);
    let createdSite: Site | null = null;
    if (siteId === NEW_SITE) {
      try {
        createdSite = await createSite({
          name: newSiteName,
          address: newSiteAddress,
          instructions: newSiteInstructions,
        });
      } catch {
        setError("Kohteen tallennus epäonnistui. Tarkista kohteen tiedot ja yritä uudelleen.");
        setIsSubmitting(false);
        return;
      }
      // From now on it is an ordinary site in the dropdown, so a retry can't create it twice
      options.addSite(createdSite);
      setSiteId(String(createdSite.id));
      site = createdSite;
    }
    // Can't happen (the dropdown is required), but keeps the types honest
    if (!site) {
      setIsSubmitting(false);
      return;
    }

    try {
      const { ids } = await createShifts({
        siteId: site.id,
        cleanerId: cleanerId || null,
        date,
        startTime,
        endTime,
        repeat: repeats ? { weekdays, untilDate } : null,
      });
      onCreated({ count: ids.length, firstDate: date, siteName: site.name });
    } catch (err) {
      const siteNote = createdSite ? ` Kohde ${createdSite.name} tallennettiin, ja se on nyt valittuna.` : "";
      setError(errorMessage(err) + siteNote);
      setIsSubmitting(false);
    }
  };

  if (options.error) {
    return (
      <p role="alert" className="mb-4 text-red-300">
        {options.error}
      </p>
    );
  }
  if (!options.sites || !options.cleaners) return <Loading />;

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Uusi vuoro"
      className="space-y-4"
    >
      <label className="block text-sm font-medium">
        Kohde
        <select required value={siteId} onChange={(e) => setSiteId(e.target.value)} className={inputClass}>
          <option value="">Valitse kohde</option>
          {options.sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
          <option value={NEW_SITE}>+ Uusi kohde…</option>
        </select>
      </label>

      {/* maxLength values match the server's limits, as in SiteEditForm */}
      {siteId === NEW_SITE && (
        <fieldset className="space-y-4 border-l-2 border-line pl-4">
          <legend className="sr-only">Uuden kohteen tiedot</legend>
          <label className="block text-sm font-medium">
            Kohteen nimi
            <input
              required
              maxLength={200}
              value={newSiteName}
              onChange={(e) => setNewSiteName(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium">
            Osoite
            <input
              required
              maxLength={300}
              value={newSiteAddress}
              onChange={(e) => setNewSiteAddress(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium">
            Työohjeet (valinnainen)
            <textarea
              rows={3}
              maxLength={2000}
              value={newSiteInstructions}
              onChange={(e) => setNewSiteInstructions(e.target.value)}
              className={inputClass}
            />
          </label>
        </fieldset>
      )}

      <label className="block text-sm font-medium">
        Siivooja
        <select value={cleanerId} onChange={(e) => setCleanerId(e.target.value)} className={inputClass}>
          <option value="">Ei vielä siivoojaa (avoin vuoro)</option>
          {options.cleaners.map((cleaner) => (
            <option key={cleaner.id} value={cleaner.id}>
              {cleaner.name}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        {repeats ? "Ensimmäinen päivä" : "Päivä"}
        <input
          type="date"
          required
          min={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputClass}
        />
      </label>

      <div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">
            Alkaa
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium">
            Päättyy
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              aria-describedby="new-shift-end-hint"
              className={inputClass}
            />
          </label>
        </div>
        {/* Always in the DOM so screen readers notice when the text appears */}
        <p id="new-shift-end-hint" aria-live="polite" className="mt-1 text-sm text-muted">
          {endsNextDay ? "Vuoro päättyy seuraavana päivänä." : ""}
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={repeats}
          onChange={(e) => toggleRepeat(e.target.checked)}
          className="accent-accent"
        />
        Toista viikoittain
      </label>

      {repeats && (
        <div className="space-y-4 border-l-2 border-line pl-4">
          <fieldset>
            <legend className="text-sm font-medium">Viikonpäivät</legend>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
              {WEEKDAYS.map((label, index) => (
                <label key={label} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={weekdays.includes(index + 1)}
                    onChange={(e) => toggleWeekday(index + 1, e.target.checked)}
                    className="accent-accent"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-medium">
            Viimeinen päivä
            <input
              type="date"
              required
              min={date}
              max={addDays(date, MAX_REPEAT_DAYS)}
              value={untilDate}
              onChange={(e) => setUntilDate(e.target.value)}
              aria-describedby="new-shift-until-hint"
              className={inputClass}
            />
          </label>
          <p id="new-shift-until-hint" className="-mt-3 text-sm text-muted">
            Enintään 12 viikkoa. Jokaisesta päivästä tulee oma vuoronsa.
          </p>
        </div>
      )}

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
          {isSubmitting ? "Luodaan…" : repeats ? "Luo vuorot" : "Luo vuoro"}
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

// 409 = the cleaner is busy on some of the days. The server tells which, so the manager can fix the plan.
function errorMessage(err: unknown) {
  if (err instanceof ApiError && err.status === 409) {
    const dates = (err.body as { conflictDates?: string[] } | null)?.conflictDates ?? [];
    // A formatted date already ends with a period ("Ke 7.1."), so none is added after the list
    return dates.length > 0
      ? `Siivoojalla on jo päällekkäinen vuoro: ${dates.map(formatDateKey).join(", ")} Vuoroja ei luotu.`
      : "Siivoojalla on jo päällekkäinen vuoro. Vuoroja ei luotu.";
  }
  return "Vuoron luonti epäonnistui. Tarkista tiedot ja yritä uudelleen.";
}

// Sites and cleaners for the dropdowns, loaded in parallel
function useFormOptions() {
  const [sites, setSites] = useState<Site[] | null>(null);
  const [cleaners, setCleaners] = useState<Employee[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Ignore the answer if the form was closed before it arrived (and StrictMode's double run)
    let ignore = false;
    Promise.all([getSites(), getEmployees()])
      .then(([siteData, cleanerData]) => {
        if (ignore) return;
        setSites(siteData);
        setCleaners(cleanerData);
      })
      .catch(() => !ignore && setError("Kohteiden ja siivoojien haku epäonnistui. Yritä myöhemmin uudelleen."));
    return () => {
      ignore = true;
    };
  }, []);

  // A site created from this form joins the dropdown, sorted by name like the server's list
  const addSite = (site: Site) =>
    setSites((current) => [...(current ?? []), site].sort((a, b) => a.name.localeCompare(b.name, "fi")));

  return { sites, cleaners, error, addSite };
}
