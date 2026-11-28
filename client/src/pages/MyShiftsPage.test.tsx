import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { completeShift, getShifts, type Shift } from "../api/shifts";
import MyShiftsPage from "./MyShiftsPage";

// Replace the API module: tests control what the API functions return
vi.mock("../api/shifts", () => ({ getShifts: vi.fn(), completeShift: vi.fn() }));
const mockGetShifts = vi.mocked(getShifts);
const mockCompleteShift = vi.mocked(completeShift);

const site = { id: 1, name: "Toimisto Kuusikko", address: "Mallitie 4, Espoo", instructions: "Roskat lajitellaan." };
const cleaner = { id: "2", name: "Sami Siivooja" };

// Times in UTC; Finnish winter time is UTC+2
const shift = (overrides: Partial<Shift>): Shift => ({
  id: 1,
  startsAt: "2026-11-30T15:00:00Z", // Mon 17.00 Finnish time
  endsAt: "2026-11-30T18:00:00Z",
  completedAt: null,
  site,
  cleaner,
  needsCover: false,
  ...overrides,
});

test("shows own shifts grouped by day in Finnish time", async () => {
  mockGetShifts.mockResolvedValue([
    shift({ id: 1 }),
    shift({ id: 2, startsAt: "2026-12-01T15:00:00Z", endsAt: "2026-12-01T18:00:00Z" }),
  ]);
  render(<MyShiftsPage />);

  expect(await screen.findByRole("heading", { name: "Ma 30.11." })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Ti 1.12." })).toBeInTheDocument();
  expect(screen.getAllByText("17.00–20.00")).toHaveLength(2);
  expect(screen.getAllByText("Mallitie 4, Espoo")).toHaveLength(2);
  expect(screen.getAllByText("Roskat lajitellaan.")).toHaveLength(2);
});

test("marks completed shifts and shifts during an absence", async () => {
  mockGetShifts.mockResolvedValue([
    shift({ id: 1, completedAt: "2026-11-30T18:00:00Z" }),
    shift({ id: 2, startsAt: "2026-12-01T15:00:00Z", endsAt: "2026-12-01T18:00:00Z", needsCover: true }),
  ]);
  render(<MyShiftsPage />);

  expect(await screen.findByText("Tehty")).toBeInTheDocument();
  expect(screen.getByText(/poissa – etsitään sijaista/i)).toBeInTheDocument();
});

test("tells when there are no shifts", async () => {
  mockGetShifts.mockResolvedValue([]);
  render(<MyShiftsPage />);

  expect(await screen.findByText(/ei vuoroja/i)).toBeInTheDocument();
});

test("shows an error if loading fails", async () => {
  mockGetShifts.mockRejectedValue(new Error("network"));
  render(<MyShiftsPage />);

  expect(await screen.findByRole("alert")).toHaveTextContent(/epäonnistui/i);
});

describe("marking a shift done", () => {
  // The button depends on the current time, so these shifts are relative to now
  const HOUR = 60 * 60 * 1000;
  const startedShift = () =>
    shift({
      id: 7,
      startsAt: new Date(Date.now() - HOUR).toISOString(),
      endsAt: new Date(Date.now() + HOUR).toISOString(),
    });

  test("marks a started shift done", async () => {
    mockGetShifts.mockResolvedValue([startedShift()]);
    mockCompleteShift.mockResolvedValue({ id: 7, completedAt: new Date().toISOString() });
    render(<MyShiftsPage />);

    await userEvent.click(await screen.findByRole("button", { name: /merkitse tehdyksi/i }));

    expect(mockCompleteShift).toHaveBeenCalledWith(7);
    expect(await screen.findByText("Tehty")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /merkitse tehdyksi/i })).not.toBeInTheDocument();
  });

  test("has no button for future, completed or absence shifts", async () => {
    const tomorrow = Date.now() + 24 * HOUR;
    mockGetShifts.mockResolvedValue([
      shift({ id: 1, startsAt: new Date(tomorrow).toISOString(), endsAt: new Date(tomorrow + HOUR).toISOString() }),
      { ...startedShift(), id: 2, completedAt: new Date().toISOString() },
      { ...startedShift(), id: 3, needsCover: true },
    ]);
    render(<MyShiftsPage />);

    expect(await screen.findByText("Tehty")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /merkitse tehdyksi/i })).not.toBeInTheDocument();
  });

  test("shows an error and lets the user retry if saving fails", async () => {
    mockGetShifts.mockResolvedValue([startedShift()]);
    mockCompleteShift.mockRejectedValue(new Error("409"));
    render(<MyShiftsPage />);

    await userEvent.click(await screen.findByRole("button", { name: /merkitse tehdyksi/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/merkintä epäonnistui/i);
    expect(screen.getByRole("button", { name: /merkitse tehdyksi/i })).toBeEnabled();
  });
});
