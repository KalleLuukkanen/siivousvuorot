import { Navigate } from "react-router-dom";
import Loading from "../components/Loading";
import { useAuth } from "../context/AuthContext";
import { useShifts } from "../features/shifts/useShifts";

// "/" has no content of its own: it sends each user to their role's page.
// Always rendered inside <RequireAuth>, so user is set here.
export default function HomePage() {
    const { user } = useAuth();
    if (!user) return <Navigate to="/login" replace />;
    return user.role === "manager" ? <ManagerHome /> : <Navigate to="/vuorot" replace />;
}

// What needs reacting to comes first: the actions page if some shift needs cover, otherwise planning.
// Uses the same data as the actions page. If loading fails, the actions page shows the error.
function ManagerHome() {
    const { shifts, error } = useShifts("needs-cover");
    if (error || (shifts && shifts.length > 0)) return <Navigate to="/toimenpiteet" replace />;
    if (shifts) return <Navigate to="/vuorosuunnittelu" replace />;
    return <Loading />;
}
