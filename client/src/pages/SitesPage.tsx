import { useEffect, useState } from "react";
import { getSites, type Site } from "../api/sites";
import Loading from "../components/Loading";
import SiteCard from "../features/sites/SiteCard";

// Manager's list of sites to be cleaned, in alphabetical order (sorted by the server)
export default function SitesPage() {
  const [sites, setSites] = useState<Site[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Ignore the answer if the page was left before it arrived (and StrictMode's double run)
    let ignore = false;
    getSites()
      .then((data) => !ignore && setSites(data))
      .catch(() => !ignore && setError("Kohteiden haku epäonnistui. Yritä myöhemmin uudelleen."));
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Kohteet</h2>
      <SiteList
        sites={sites}
        error={error}
        // Replace the edited site in place; the list keeps its order until the next load
        onUpdated={(saved) => setSites((current) => current?.map((s) => (s.id === saved.id ? saved : s)) ?? null)}
      />
    </section>
  );
}

type SiteListProps = {
  sites: Site[] | null;
  error: string | null;
  onUpdated: (site: Site) => void;
};

function SiteList({ sites, error, onUpdated }: SiteListProps) {
  if (error) {
    return (
      <p role="alert" className="text-red-300">
        {error}
      </p>
    );
  }
  if (!sites) return <Loading />;
  if (sites.length === 0) return <p className="text-muted">Ei kohteita.</p>;

  return (
    <ul className="grid gap-3 sm:grid-cols-2" aria-label="Kohteet">
      {sites.map((site) => (
        <li key={site.id} className="rounded-lg border border-line bg-card p-4">
          <SiteCard site={site} onUpdated={onUpdated} />
        </li>
      ))}
    </ul>
  );
}
