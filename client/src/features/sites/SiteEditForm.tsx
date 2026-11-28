import { useState, type FormEvent } from "react";
import { updateSite, type Site } from "../../api/sites";

const inputClass = "mt-1 block w-full rounded border border-line bg-page px-3 py-2 font-normal";

type Props = {
  site: Site;
  onSaved: (site: Site) => void;
  onCancel: () => void;
};

// Edit form for one site. maxLength values match the server's limits.
export default function SiteEditForm({ site, onSaved, onCancel }: Props) {
  const [name, setName] = useState(site.name);
  const [address, setAddress] = useState(site.address);
  const [instructions, setInstructions] = useState(site.instructions ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      // Empty instructions become null on the server
      onSaved(await updateSite(site.id, { name, address, instructions }));
    } catch {
      setError("Tallennus epäonnistui. Tarkista, että nimi ja osoite on täytetty.");
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3" aria-label={`Muokkaa kohdetta ${site.name}`}>
      <label className="block text-sm font-medium">
        Nimi
        <input required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        Osoite
        <input
          required
          maxLength={300}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className={inputClass}
        />
      </label>
      <label className="block text-sm font-medium">
        Työohjeet
        <textarea
          rows={4}
          maxLength={2000}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          className={inputClass}
        />
      </label>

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
