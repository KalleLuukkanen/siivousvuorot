import { Navigate } from "react-router-dom";
import { useAuth, type Role } from "../context/AuthContext";

const HOME_BY_ROLE: Record<Role, string> = {
    manager: "/vuorosuunnittelu",
    cleaner: "/vuorot",
};

// "/" has no content of its own: it sends each user to their role's page.
// Always rendered inside <RequireAuth>, so user is set here.
export default function HomePage() {
    const { user } = useAuth();
    if (!user) return <Navigate to="/login" replace />;
    return <Navigate to={HOME_BY_ROLE[user.role]} replace />;
}
