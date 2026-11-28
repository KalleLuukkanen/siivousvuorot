import { useState, type FormEvent } from "react";
import { Routes, Route } from "react-router-dom";
import { LogOut, Sparkles } from "lucide-react";
import { authClient } from "./utils/auth";

function AuthForm() {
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
        <input className="rounded border p-2" placeholder="Nimi" value={name} onChange={(e) => setName(e.target.value)} />
      )}
      <input className="rounded border p-2" type="email" placeholder="Sähköposti" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="rounded border p-2" type="password" placeholder="Salasana" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="rounded bg-blue-600 p-2 text-white hover:bg-blue-700" type="submit">
        {mode === "signUp" ? "Rekisteröidy" : "Kirjaudu"}
      </button>
      <button type="button" className="text-sm text-blue-600 underline" onClick={() => setMode(mode === "signUp" ? "signIn" : "signUp")}>
        {mode === "signUp" ? "Onko sinulla jo tili? Kirjaudu" : "Ei tiliä? Rekisteröidy"}
      </button>
    </form>
  );
}

function Home() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return <p>Ladataan…</p>;
  if (!session) return <AuthForm />;

  return (
    <div className="flex flex-col items-center gap-4">
      <p>Hei, {session.user.name}!</p>
      <button className="flex items-center gap-2 rounded border px-3 py-2 hover:bg-gray-100" onClick={() => authClient.signOut()}>
        <LogOut size={16} /> Kirjaudu ulos
      </button>
    </div>
  );
}

export default function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-gray-50">
      <h1 className="flex items-center gap-2 text-3xl font-bold">
        <Sparkles /> Siivousvuorot
      </h1>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </main>
  );
}
