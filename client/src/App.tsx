import { Routes, Route } from "react-router-dom";
import { LogOut, Sparkles } from "lucide-react";
import { useAuth, type Role } from "./context/AuthContext";
import Loading from "./components/Loading";
import AuthForm from "./features/auth/AuthForm";
import { COMPANY_NAME } from "./config";

const ROLE_LABELS: Record<Role, string> = {
  manager: "Työnjohtaja",
  cleaner: "Siivooja",
};

function Home() {
  const { user, isPending, signOut } = useAuth();

  if (isPending) return <Loading />;
  if (!user) return <AuthForm />;

  return (
    <div className="flex flex-col items-center gap-4">
      <p>Hei, {user.name}!</p>
      <p className="text-sm text-muted">Rooli: {ROLE_LABELS[user.role]}</p>
      <button className="flex items-center gap-2 rounded border border-line px-3 py-2 hover:bg-card" onClick={signOut}>
        <LogOut size={16} /> Kirjaudu ulos
      </button>
    </div>
  );
}

export default function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8">
      <h1 className="flex items-center gap-2 text-3xl font-bold">
        {COMPANY_NAME}
      </h1>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </main>
  );
}
