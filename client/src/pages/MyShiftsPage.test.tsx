import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { completeShift, getShifts } from "../api/shifts";
import { HOUR, endedShift, shift, shiftAt, startedShift } from "../test/shiftFixtures";
import MyShiftsPage from "./MyShiftsPage";

// Replace the API module: tests control what the API functions return
vi.mock("../api/shifts", () => ({ getShifts: vi.fn(), completeShift: vi.fn() }));
const mockGetShifts = vi.mocked(getShifts);
const mockCompleteShift = vi.mocked(completeShift);

// The page links to past shifts, so it needs a router
const renderPage = () =>
  render(
    <MemoryRouter>
      <MyShiftsPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.resetAllMocks();
});

test("asks the server for upcoming shifts only", async () => {
  mockGetShifts.mockResolvedValue([]);
  renderPage();

  await screen.findByText(/ei tulevia vuoroja/i);
  expect(mockGetShifts).toHaveBeenCalledWith(expect.objectContaining({ scope: "upcoming" }));
});

test("shows own shifts grouped by day in Finnish time", async () => {
  mockGetShifts.mockResolvedValue([
    shift({ id: 1 }),
    shift({ id: 2, startsAt: "2099-01-06T15:00:00Z", endsAt: "2099-01-06T18:00:00Z" }),
  ]);
  renderPage();

  expect(await screen.findByRole("heading", { name: "Ma 5.1." })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Ti 6.1." })).toBeInTheDocument();
  expect(screen.getAllByText("17.00–20.00")).toHaveLength(2);
  expect(screen.getAllByText("Mallitie 4, Espoo")).toHaveLength(2);
  expect(screen.getAllByText("Roskat lajitellaan.")).toHaveLength(2);
});

test("marks shifts during an absence", async () => {
  mockGetShifts.mockResolvedValue([shift({ needsCover: true })]);
  renderPage();

  expect(await screen.findByText(/poissa – etsitään sijaista/i)).toBeInTheDocument();
});

test("tells when there are no shifts", async () => {
  mockGetShifts.mockResolvedValue([]);
  renderPage();

  expect(await screen.findByText(/ei tulevia vuoroja/i)).toBeInTheDocument();
});

test("shows an error if loading fails", async () => {
  mockGetShifts.mockRejectedValue(new Error("network"));
  renderPage();

  expect(await screen.findByRole("alert")).toHaveTextContent(/epäonnistui/i);
});

describe("marking a shift done", () => {
  test("removes the shift from upcoming and points to past shifts", async () => {
    mockGetShifts.mockResolvedValue([startedShift({ id: 7 })]);
    mockCompleteShift.mockResolvedValue({ id: 7, completedAt: new Date().toISOString() });
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: /merkitse tehdyksi/i }));

    expect(mockCompleteShift).toHaveBeenCalledWith(7);
    expect(await screen.findByRole("status")).toHaveTextContent(/toimisto kuusikko merkitty tehdyksi/i);
    expect(screen.getByRole("link", { name: /näytä menneet vuorot/i })).toHaveAttribute("href", "/vuorot/menneet");
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  test("highlights an ended shift that was never marked done", async () => {
    mockGetShifts.mockResolvedValue([endedShift({ id: 5 })]);
    mockCompleteShift.mockResolvedValue({ id: 5, completedAt: new Date().toISOString() });
    renderPage();

    expect(await screen.findByText("Merkitsemättä")).toBeInTheDocument();
    expect(screen.getByText(/vuoro on päättynyt, mutta sitä ei ole merkitty tehdyksi/i)).toBeInTheDocument();

    // Can still be marked, after which it leaves the upcoming list
    await userEvent.click(screen.getByRole("button", { name: /merkitse tehdyksi/i }));
    expect(await screen.findByRole("status")).toHaveTextContent(/merkitty tehdyksi/i);
    expect(screen.queryByText("Merkitsemättä")).not.toBeInTheDocument();
  });

  test("has no button for future shifts or shifts during an absence", async () => {
    mockGetShifts.mockResolvedValue([
      shiftAt(24 * HOUR, 25 * HOUR, { id: 1 }),
      startedShift({ id: 2, needsCover: true }),
    ]);
    renderPage();

    expect(await screen.findByText(/poissa – etsitään sijaista/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /merkitse tehdyksi/i })).not.toBeInTheDocument();
  });

  test("shows an error and lets the user retry if saving fails", async () => {
    mockGetShifts.mockResolvedValue([startedShift()]);
    mockCompleteShift.mockRejectedValue(new Error("409"));
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: /merkitse tehdyksi/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/merkintä epäonnistui/i);
    expect(screen.getByRole("button", { name: /merkitse tehdyksi/i })).toBeEnabled();
  });
});
