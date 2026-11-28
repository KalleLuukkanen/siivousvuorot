import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";
import LoginForm from "../features/auth/LoginForm";
import { COMPANY_NAME } from "../config";

export default function LoginPage() {
  const { user, isPending } = useAuth();

  if (isPending) return <Loading />;
  // Already logged in (or just logged in): continue to the role-based home page
  if (user) return <Navigate to="/" replace />;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8">
      <h1 className="text-3xl font-bold">{COMPANY_NAME}</h1>
      <LoginForm />
    </main>
  );
}
