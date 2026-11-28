import { useState, type FormEvent } from "react";
import { authClient } from "../../utils/auth";

export default function AuthForm() {
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const { error } =
      mode === "signUp"
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });
    if (error) setError(error.message ?? "Something went wrong");
  };

  return (
    <form onSubmit={onSubmit} className="flex w-80 flex-col gap-3">
      <h2 className="text-xl font-semibold">
        {mode === "signUp" ? "Rekisteröidy" : "Kirjaudu sisään"}
      </h2>
      {mode === "signUp" && (
        <input className="rounded border border-line bg-card p-2 placeholder:text-muted focus:border-accent focus:outline-none" placeholder="Nimi" value={name} onChange={(e) => setName(e.target.value)} />
      )}
      <input className="rounded border border-line bg-card p-2 placeholder:text-muted focus:border-accent focus:outline-none" type="email" placeholder="Sähköposti" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="rounded border border-line bg-card p-2 placeholder:text-muted focus:border-accent focus:outline-none" type="password" placeholder="Salasana" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button className="rounded bg-accent p-2 font-semibold text-page hover:bg-sky-300" type="submit">
        {mode === "signUp" ? "Rekisteröidy" : "Kirjaudu"}
      </button>
      <button type="button" className="text-sm text-accent underline" onClick={() => setMode(mode === "signUp" ? "signIn" : "signUp")}>
        {mode === "signUp" ? "Onko sinulla jo tili? Kirjaudu" : "Ei tiliä? Rekisteröidy"}
      </button>
    </form>
  );
}
