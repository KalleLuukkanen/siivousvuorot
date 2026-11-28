import { Routes, Route, Navigate } from "react-router-dom";
import RequireAuth from "./features/auth/RequireAuth";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import ActionsPage from "./pages/ActionsPage";
import ShiftPlanningPage from "./pages/ShiftPlanningPage";
import EmployeesPage from "./pages/EmployeesPage";
import SitesPage from "./pages/SitesPage";
import MyShiftsPage from "./pages/MyShiftsPage";
import PastShiftsPage from "./pages/PastShiftsPage";
import AbsencePage from "./pages/AbsencePage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Everything below requires login and shares the top bar */}
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />

          <Route element={<RequireAuth role="manager" />}>
            <Route path="/toimenpiteet" element={<ActionsPage />} />
            <Route path="/vuorosuunnittelu" element={<ShiftPlanningPage />} />
            <Route path="/tyontekijat" element={<EmployeesPage />} />
            <Route path="/kohteet" element={<SitesPage />} />
          </Route>

          <Route element={<RequireAuth role="cleaner" />}>
            <Route path="/vuorot" element={<MyShiftsPage />} />
            <Route path="/vuorot/menneet" element={<PastShiftsPage />} />
            <Route path="/poissaolo" element={<AbsencePage />} />
          </Route>
        </Route>
      </Route>

      {/* Unknown URL: let "/" decide where the user belongs */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
