import { Routes, Route, Navigate } from "react-router-dom";
import RequireAuth from "./features/auth/RequireAuth";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import ShiftPlanningPage from "./pages/ShiftPlanningPage";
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
            <Route path="/vuorosuunnittelu" element={<ShiftPlanningPage />} />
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
