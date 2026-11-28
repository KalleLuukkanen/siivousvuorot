import { useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { createEmployee, type Employee } from "../../api/employees";

const inputClass = "mt-1 block w-full rounded border border-line bg-page px-3 py-2 font-normal";
// Same as the server (and Better Auth's default)
const MIN_PASSWORD = 8;

type Props = {
  onCreated: (employee: Employee) => void;
  onCancel: () => void;
};

// Manager adds a cleaner. The manager gives the starting password to the employee.
export default function AddEmployeeForm({ onCreated, onCancel }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      onCreated(await createEmployee({ name, email, password }));
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? "Sähköpostiosoite on jo käytössä."
          : "Lisäys epäonnistui. Tarkista tiedot ja yritä uudelleen.",
      );
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Lisää työntekijä"
      className="mb-4 max-w-lg space-y-3 rounded-lg border border-line bg-card p-5"
    >
      <label className="block text-sm font-medium">
        Nimi
        <input required maxLength={255} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        Sähköposti
        <input
          type="email"
          required
          maxLength={255}
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
      </label>
      <div>
        <label className="block text-sm font-medium">
          Aloitussalasana
          <input
            type="password"
            required
            minLength={MIN_PASSWORD}
            maxLength={128}
            // The manager is setting someone else's password, so don't offer to save it
            autoComplete="new-password"
            // The hint is read as the field's description, not as part of its name
            aria-describedby="new-employee-password-hint"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>
        <p id="new-employee-password-hint" className="mt-1 text-sm text-muted">
          Vähintään {MIN_PASSWORD} merkkiä. Anna salasana työntekijälle, niin hän voi kirjautua.
        </p>
      </div>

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
          {isSubmitting ? "Lisätään…" : "Lisää"}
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
