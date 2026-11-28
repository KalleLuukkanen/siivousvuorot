import { useState } from "react";
import { Check } from "lucide-react";

type Props = {
  // Does the request and updates the list; throws if it fails
  onComplete: () => Promise<void>;
};

// "Merkitse tehdyksi" button with its own pending and error state
export default function CompleteShiftButton({ onComplete }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      await onComplete();
      // On success the card shows "Tehty" instead of this button, so nothing else to do
    } catch {
      setError("Merkintä epäonnistui. Päivitä sivu ja yritä uudelleen.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <button
        onClick={handleClick}
        disabled={isSubmitting}
        className="flex items-center gap-1.5 rounded bg-accent px-3 py-1.5 text-sm font-medium text-page hover:bg-sky-300 disabled:opacity-60"
      >
        <Check size={16} aria-hidden="true" />
        {isSubmitting ? "Tallennetaan…" : "Merkitse tehdyksi"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
