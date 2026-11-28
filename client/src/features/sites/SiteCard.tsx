import { useState } from "react";
import { Building2, MapPin, Pencil } from "lucide-react";
import type { Site } from "../../api/sites";
import SiteEditForm from "./SiteEditForm";

type Props = {
  site: Site;
  onUpdated: (site: Site) => void;
};

// One site in the manager's list; "Muokkaa" turns the card into an edit form
export default function SiteCard({ site, onUpdated }: Props) {
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <SiteEditForm
        site={site}
        onSaved={(saved) => {
          onUpdated(saved);
          setIsEditing(false);
        }}
        onCancel={() => setIsEditing(false)}
      />
    );
  }

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <Building2 size={18} aria-hidden="true" className="text-accent" />
          {site.name}
        </h3>
        <button
          onClick={() => setIsEditing(true)}
          aria-label={`Muokkaa: ${site.name}`}
          className="flex items-center gap-1 rounded px-2 py-1 text-sm text-muted hover:bg-page"
        >
          <Pencil size={14} aria-hidden="true" /> Muokkaa
        </button>
      </div>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
        <MapPin size={14} aria-hidden="true" />
        {site.address}
      </p>
      {/* whitespace-pre-line keeps the line breaks the manager typed */}
      <p className="mt-3 whitespace-pre-line border-t border-line pt-3 text-sm">
        {site.instructions ?? <span className="text-muted">Ei työohjeita.</span>}
      </p>
    </>
  );
}
