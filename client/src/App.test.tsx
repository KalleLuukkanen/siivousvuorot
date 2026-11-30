import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { AuthContext, type AuthContextValue, type User } from "./context/AuthContext";
import { resetDemoData } from "./api/demo";
import { reloadPage } from "./utils/reloadPage";
import { getShifts } from "./api/shifts";
import { shift } from "./test/shiftFixtures";

// These tests are about routing; pages that load data get an empty list instead of a real request
vi.mock("./api/shifts", () => ({ getShifts: vi.fn().mockResolvedValue([]) }));
vi.mock("./api/absences", () => ({ getMyAbsences: vi.fn().mockResolvedValue([]) }));
vi.mock("./api/demo", () => ({ resetDemoData: vi.fn() }));
vi.mock("./utils/reloadPage", () => ({ reloadPage: vi.fn() }));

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

test("sends manager from / to the actions page when a shift needs cover", async () => {
  // Once for the home page's check, once for the actions page. "Once" keeps other tests' empty list.
  const openShift = shift({ cleaner: null, needsCover: true });
  vi.mocked(getShifts).mockResolvedValueOnce([openShift]).mockResolvedValueOnce([openShift]);
  renderAt("/", manager);
  expect(await screen.findByRole("heading", { name: /^vaatii toimenpiteitä$/i })).toBeInTheDocument();
  // Wait for the page's data load to finish, so no state update happens after the test
  expect(await screen.findByText(/toimisto kuusikko/i)).toBeInTheDocument();
});

test("sends manager from / to shift planning when nothing needs cover", async () => {
  renderAt("/", manager);
  expect(await screen.findByRole("heading", { name: /^vuorosuunnittelu$/i })).toBeInTheDocument();
  // Wait for the page's data load to finish, so no state update happens after the test
  expect(await screen.findAllByText(/ei vuoroja/i)).not.toHaveLength(0);
});

test("sends cleaner from / to the cleaner page", async () => {
  renderAt("/", cleaner);
  expect(screen.getByRole("heading", { name: /^tulevat vuorot$/i })).toBeInTheDocument();
  // Wait for the page's data load to finish, so no state update happens after the test
  expect(await screen.findByText(/ei tulevia vuoroja/i)).toBeInTheDocument();
});

test.each(["/toimenpiteet", "/vuorosuunnittelu", "/tyontekijat", "/kohteet"])(
  "cleaner cannot open the manager page %s",
  async (path) => {
    renderAt(path, cleaner);
    expect(screen.getByRole("heading", { name: /^tulevat vuorot$/i })).toBeInTheDocument();
    expect(await screen.findByText(/ei tulevia vuoroja/i)).toBeInTheDocument();
  },
);

test("logged-in user visiting /login goes to their own page", async () => {
  renderAt("/login", manager);
  // Nothing needs cover in these tests, so the manager's home is shift planning
  expect(await screen.findByRole("heading", { name: /^vuorosuunnittelu$/i })).toBeInTheDocument();
  expect(await screen.findAllByText(/ei vuoroja/i)).not.toHaveLength(0);
});

test("top bar shows company name and user name but not the role", async () => {
  renderAt("/", manager);
  await screen.findAllByText(/ei vuoroja/i);
  expect(screen.getByRole("link", { name: /siivousyritys oy/i })).toBeInTheDocument();
  expect(screen.getByText("Maija Johtaja")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /kirjaudu ulos/i })).toBeInTheDocument();
  expect(screen.queryByText(/työnjohtaja$/i)).not.toBeInTheDocument();
});

describe("menu", () => {
  const openMenu = () => userEvent.click(screen.getByRole("button", { name: /valikko/i }));

  test("is closed until the menu button is clicked", async () => {
    renderAt("/vuorot", cleaner);
    expect(screen.queryByRole("navigation", { name: /päävalikko/i })).not.toBeInTheDocument();

    await openMenu();
    expect(screen.getByRole("navigation", { name: /päävalikko/i })).toBeInTheDocument();
  });

  test("shows the cleaner's pages to a cleaner", async () => {
    renderAt("/vuorot", cleaner);
    await openMenu();

    expect(screen.getByRole("link", { name: /tulevat vuorot/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /menneet vuorot/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /ilmoita poissaolo/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /vuorosuunnittelu/i })).not.toBeInTheDocument();
  });

  test("shows only manager pages to a manager", async () => {
    renderAt("/vuorosuunnittelu", manager);
    await openMenu();

    for (const name of [/vaatii toimenpiteitä/i, /vuorosuunnittelu/i, /työntekijät/i, /kohteet/i]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole("link", { name: /ilmoita poissaolo/i })).not.toBeInTheDocument();
  });

  test("navigates and closes when an item is clicked", async () => {
    renderAt("/vuorot", cleaner);
    await openMenu();
    await userEvent.click(screen.getByRole("link", { name: /ilmoita poissaolo/i }));

    expect(screen.getByRole("heading", { name: /^ilmoita poissaolo$/i })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: /päävalikko/i })).not.toBeInTheDocument();
    // Let the page finish loading (the form appears when there are no absences)
    expect(await screen.findByRole("button", { name: /ilmoita poissaolo/i })).toBeInTheDocument();
  });

  test("closes with Escape and with a click outside", async () => {
    renderAt("/vuorot", cleaner);
    await openMenu();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("navigation", { name: /päävalikko/i })).not.toBeInTheDocument();

    await openMenu();
    await userEvent.click(screen.getByRole("heading", { name: /^tulevat vuorot$/i }));
    expect(screen.queryByRole("navigation", { name: /päävalikko/i })).not.toBeInTheDocument();
  });
});

describe("Palauta demodata", () => {
  const openMenu = () => userEvent.click(screen.getByRole("button", { name: /valikko/i }));
  const resetButton = () => screen.getByRole("button", { name: /palauta demodata/i });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.mocked(resetDemoData).mockReset();
    vi.mocked(reloadPage).mockReset();
  });

  test("is in the manager's menu only", async () => {
    renderAt("/vuorot", cleaner);
    await openMenu();
    expect(screen.queryByRole("button", { name: /palauta demodata/i })).not.toBeInTheDocument();
  });

  test("does nothing if the manager cancels", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    renderAt("/vuorosuunnittelu", manager);
    await openMenu();
    await userEvent.click(resetButton());

    expect(resetDemoData).not.toHaveBeenCalled();
  });

  test("resets and reloads after confirming", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(resetDemoData).mockResolvedValue({ ok: true });
    renderAt("/vuorosuunnittelu", manager);
    await openMenu();
    await userEvent.click(resetButton());

    expect(resetDemoData).toHaveBeenCalledTimes(1);
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  test("shows an error if the reset fails", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(resetDemoData).mockRejectedValue(new Error("500"));
    renderAt("/vuorosuunnittelu", manager);
    await openMenu();
    await userEvent.click(resetButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(/palautus epäonnistui/i);
    expect(reloadPage).not.toHaveBeenCalled();
  });
});
