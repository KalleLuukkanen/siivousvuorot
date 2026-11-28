import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { AuthContext, type AuthContextValue, type User } from "./context/AuthContext";

// These tests are about routing; pages that load data get an empty list instead of a real request
vi.mock("./api/shifts", () => ({ getShifts: vi.fn().mockResolvedValue([]) }));

const manager: User = { id: "1", name: "Maija Johtaja", email: "maija@example.com", role: "manager" };
const cleaner: User = { id: "2", name: "Sami Siivooja", email: "sami@example.com", role: "cleaner" };

// Render the whole app at a given URL with a given logged-in user (or none)
const renderAt = (path: string, user: User | null) => {
  const value: AuthContextValue = { user, isPending: false, signOut: vi.fn() };
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
};

test("shows company name and login form when signed out", () => {
  renderAt("/", null);
  expect(screen.getByRole("heading", { name: /siivousyritys oy/i })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: /kirjaudu sisään/i })).toBeInTheDocument();
});

test("has no sign-up option", () => {
  renderAt("/login", null);
  expect(screen.queryByText(/rekisteröidy/i)).not.toBeInTheDocument();
});

test("redirects signed-out user from a protected page to login", () => {
  renderAt("/vuorosuunnittelu", null);
  expect(screen.getByRole("heading", { name: /kirjaudu sisään/i })).toBeInTheDocument();
});

test("sends manager from / to the manager page", () => {
  renderAt("/", manager);
  expect(screen.getByRole("heading", { name: /^vuorosuunnittelu$/i })).toBeInTheDocument();
});

test("sends cleaner from / to the cleaner page", async () => {
  renderAt("/", cleaner);
  expect(screen.getByRole("heading", { name: /^omat vuorot$/i })).toBeInTheDocument();
  // Wait for the page's data load to finish, so no state update happens after the test
  expect(await screen.findByText(/ei vuoroja/i)).toBeInTheDocument();
});

test("cleaner cannot open the manager page", async () => {
  renderAt("/vuorosuunnittelu", cleaner);
  expect(screen.queryByRole("heading", { name: /^vuorosuunnittelu$/i })).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: /^omat vuorot$/i })).toBeInTheDocument();
  expect(await screen.findByText(/ei vuoroja/i)).toBeInTheDocument();
});

test("logged-in user visiting /login goes to their own page", () => {
  renderAt("/login", manager);
  expect(screen.getByRole("heading", { name: /^vuorosuunnittelu$/i })).toBeInTheDocument();
});

test("top bar shows company name and user name but not the role", () => {
  renderAt("/", manager);
  expect(screen.getByRole("link", { name: /siivousyritys oy/i })).toBeInTheDocument();
  expect(screen.getByText("Maija Johtaja")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /kirjaudu ulos/i })).toBeInTheDocument();
  expect(screen.queryByText(/työnjohtaja$/i)).not.toBeInTheDocument();
});
