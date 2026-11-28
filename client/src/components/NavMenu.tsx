import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Building2,
  CalendarClock,
  CalendarX,
  ClipboardList,
  History,
  Menu,
  TriangleAlert,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth, type Role } from "../context/AuthContext";
import DemoResetButton from "./DemoResetButton";

type MenuItem = { to: string; label: string; icon: LucideIcon };

// What each role sees in the menu. RequireAuth in App.tsx still guards the routes themselves.
const MENU_BY_ROLE: Record<Role, MenuItem[]> = {
  manager: [
    { to: "/toimenpiteet", label: "Vaatii toimenpiteitä", icon: TriangleAlert },
    { to: "/vuorosuunnittelu", label: "Vuorosuunnittelu", icon: ClipboardList },
    { to: "/tyontekijat", label: "Työntekijät", icon: Users },
    { to: "/kohteet", label: "Kohteet", icon: Building2 },
  ],
  cleaner: [
    { to: "/vuorot", label: "Tulevat vuorot", icon: CalendarClock },
    { to: "/vuorot/menneet", label: "Menneet vuorot", icon: History },
    { to: "/poissaolo", label: "Ilmoita poissaolo", icon: CalendarX },
  ],
};

// Menu button in the top bar and the dropdown it opens
export default function NavMenu() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // While open: close on Escape or on a click anywhere outside the menu
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setIsOpen(false);
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    // Cleanup removes the listeners when the menu closes or the component unmounts
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isOpen]);

  if (!user) return null;
  const items = MENU_BY_ROLE[user.role];

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setIsOpen((open) => !open)}
        aria-label="Valikko"
        aria-expanded={isOpen}
        aria-controls="nav-menu"
        className="rounded p-1.5 hover:bg-page"
      >
        {isOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      </button>

      {isOpen && (
        <nav
          id="nav-menu"
          aria-label="Päävalikko"
          className="absolute left-0 top-full z-10 mt-2 w-56 rounded-lg border border-line bg-card py-1 shadow-lg"
        >
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              // "end": /vuorot is not marked active while on /vuorot/menneet
              end
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2 text-sm hover:bg-page ${isActive ? "text-accent" : ""}`
              }
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
          {/* Demo maintenance, kept apart from the real features */}
          {user.role === "manager" && <DemoResetButton />}
        </nav>
      )}
    </div>
  );
}
