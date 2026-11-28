import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { AuthContext, type AuthContextValue, type User } from "./context/AuthContext";

const renderWithAuth = (user: User | null) => {
  const value: AuthContextValue = { user, isPending: false, signOut: vi.fn() };
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
};

test("shows login form when signed out", () => {
  renderWithAuth(null);
  expect(screen.getByRole("heading", { name: /siivousyritys oy/i })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: /kirjaudu sisään/i })).toBeInTheDocument();
});

test("shows name and role when signed in", () => {
  renderWithAuth({ id: "1", name: "Maija", email: "maija@example.com", role: "manager" });
  expect(screen.getByText(/hei, maija/i)).toBeInTheDocument();
  expect(screen.getByText(/työnjohtaja/i)).toBeInTheDocument();
});
