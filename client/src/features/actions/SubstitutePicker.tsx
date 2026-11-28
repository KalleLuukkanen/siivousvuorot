import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { ApiError } from "../../api/client";
import {
  assignSubstitute,
  getSubstitutes,
  type NeighborShift,
  type Shift,
  type Substitute,
  type SubstituteFit,
} from "../../api/shifts";
import Loading from "../../components/Loading";
import { formatDay, formatDuration, formatTimeRange } from "../../utils/dates";

const FIT_BADGES: Record<SubstituteFit, { label: string; className: string }> = {
  "same-day": { label: "Sopii päivään", className: "bg-emerald-500/15 text-emerald-300" },
  "free-day": { label: "Vapaa päivä", className: "bg-sky-500/15 text-sky-300" },
  tight: { label: "Tiukka siirtymä", className: "bg-amber-500/15 text-amber-300" },
};

type Props = {
  shift: Shift;
  onAssigned: (cleaner: { id: string; name: string }) => void;
};

// List of free cleaners for one shift. Clicking a name shows their previous and next shift.
export default function SubstitutePicker({ shift, onAssigned }: Props) {
  const [candidates, setCandidates] = useState<Substitute[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    getSubstitutes(shift.id)
      .then((data) => !ignore && setCandidates(data))
      .catch(() => !ignore && setLoadError("Sijaisten haku epäonnistui."));
    return () => {
      ignore = true;
    };
  }, [shift.id]);

  const handleAssign = async (candidate: Substitute) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const { cleaner } = await assignSubstitute(shift.id, candidate.id);
      onAssigned(cleaner);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError && err.status === 409
          ? "Tilanne ehti muuttua: vuoro on jo hoidettu tai siivooja ei ole enää vapaa. Päivitä sivu."
          : "Sijaisen asettaminen epäonnistui. Yritä uudelleen.",
      );
      setIsSubmitting(false);
    }
  };

  if (loadError) return <p role="alert" className="mt-3 text-sm text-red-300">{loadError}</p>;
  if (!candidates) return <Loading />;
  if (candidates.length === 0) {
    return <p className="mt-3 text-sm text-muted">Ei vapaita siivoojia tälle vuorolle.</p>;
  }

  return (
    <ul className="mt-3 divide-y divide-line rounded border border-line" aria-label="Vapaat siivoojat">
      {candidates.map((candidate) => {
        const isSelected = candidate.id === selectedId;
        const badge = FIT_BADGES[candidate.fit];
        return (
          <li key={candidate.id}>
            <button
              onClick={() => {
                setSelectedId(isSelected ? null : candidate.id);
                setSubmitError(null);
              }}
              aria-expanded={isSelected}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-page"
            >
              <span className="flex items-center gap-1.5">
                {isSelected ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
                {candidate.name}
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs ${badge.className}`}>{badge.label}</span>
            </button>

            {isSelected && (
              <div className="space-y-1 px-3 pb-3 pl-9 text-sm">
                <NeighborLine label="Edellinen vuoro" neighbor={candidate.previousShift} />
                <NeighborLine label="Seuraava vuoro" neighbor={candidate.nextShift} />
                <button
                  onClick={() => handleAssign(candidate)}
                  disabled={isSubmitting}
                  className="mt-2 rounded bg-accent px-3 py-1.5 font-medium text-page hover:bg-sky-300 disabled:opacity-60"
                >
                  {isSubmitting ? "Tallennetaan…" : `Aseta ${candidate.name} sijaiseksi`}
                </button>
                {submitError && (
                  <p role="alert" className="text-red-300">
                    {submitError}
                  </p>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// "Edellinen vuoro: Kauppakeskus Itäkulma, Ma 30.11. 06.00–10.00 (väli 2 h)"
function NeighborLine({ label, neighbor }: { label: string; neighbor: NeighborShift | null }) {
  if (!neighbor) {
    return (
      <p className="text-muted">
        {label}: ei vuoroja
      </p>
    );
  }
  const startsAt = new Date(neighbor.startsAt);
  return (
    <p className="text-muted">
      {label}:{" "}
      <span className="text-slate-100">
        {neighbor.siteName}, {formatDay(startsAt)} {formatTimeRange(startsAt, new Date(neighbor.endsAt))}
      </span>
      {/* The gap only matters on the same day; across days the date tells enough */}
      {neighbor.sameDay && ` (väli ${formatDuration(neighbor.gapMinutes)})`}
    </p>
  );
}
