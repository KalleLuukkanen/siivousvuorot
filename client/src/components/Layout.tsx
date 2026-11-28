import { Link, Outlet } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { COMPANY_NAME } from "../config";
import NavMenu from "./NavMenu";

// Frame for every logged-in page: top bar + the current page via <Outlet />.
export default function Layout() {
  const { user, signOut } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <NavMenu />
            <Link to="/" className="text-lg font-bold">
              {COMPANY_NAME}
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted">{user?.name}</span>
            <button
              onClick={signOut}
              className="flex items-center gap-2 rounded border border-line px-3 py-1.5 text-sm hover:bg-page"
            >
              <LogOut size={16} aria-hidden="true" /> Kirjaudu ulos
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
