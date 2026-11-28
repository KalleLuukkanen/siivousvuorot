import { useState, type FormEvent } from "react";
import { authClient } from "../../utils/auth";

// Login only: accounts are created by a manager, there is no public sign-up.
export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const { error } = await authClient.signIn.email({ email, password });
    setIsSubmitting(false);
    // On success the session updates and LoginPage redirects; only errors need handling here
    if (error) setError("Väärä sähköposti tai salasana");
  };

  const inputClass =
    "rounded border border-line bg-card p-2 placeholder:text-muted focus:border-accent focus:outline-none";

  return (
    <form onSubmit={onSubmit} className="flex w-80 flex-col gap-3">
      <h2 className="text-xl font-semibold">Kirjaudu sisään</h2>
      <input
        className={inputClass}
        type="email"
        placeholder="Sähköposti"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        className={inputClass}
        type="password"
        placeholder="Salasana"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      <button
        className="rounded bg-accent p-2 font-semibold text-page hover:bg-sky-300 disabled:opacity-50"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Kirjaudutaan…" : "Kirjaudu"}
      </button>
    </form>
  );
}
