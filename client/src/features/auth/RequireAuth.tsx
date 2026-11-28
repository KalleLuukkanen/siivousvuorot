import { Navigate, Outlet } from "react-router-dom";
import { useAuth, type Role } from "../../context/AuthContext";
import Loading from "../../components/Loading";

type Props = {
  /** If given, only users with this role may enter; others go back to their own home page */
  role?: Role;
};

// Route guard used as a parent route: <Route element={<RequireAuth role="manager" />}>...</Route>
// Renders the matched child route through <Outlet /> when access is allowed.
export default function RequireAuth({ role }: Props) {
  const { user, isPending } = useAuth();

  if (isPending) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;

  return <Outlet />;
}
