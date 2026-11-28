import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getShifts } from "../api/shifts";
import { shift } from "../test/shiftFixtures";
import ShiftPlanningPage from "./ShiftPlanningPage";

vi.mock("../api/shifts", () => ({ getShifts: vi.fn() }));
const mockGetShifts = vi.mocked(getShifts);

beforeEach(() => {
  vi.resetAllMocks();
  // Fake only Date, so timers used by user-event keep working. Wed 7.1.2099 12.00 Finnish time.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2099-01-07T10:00:00Z") });
});

afterEach(() => {
  vi.useRealTimers();
});

test("shows every day of the current week, with shifts under their day", async () => {
  mockGetShifts.mockResolvedValue([
    shift({ id: 1 }), // Mon 5.1. 17.00–20.00, Sami
    shift({
      id: 2,
      startsAt: "2099-01-07T12:00:00Z",
      endsAt: "2099-01-07T14:00:00Z",
      cleaner: null,
      needsCover: true,
    }),
  ]);
  render(<ShiftPlanningPage />);

  expect(await screen.findByText("Viikko 2 · Ma 5.1.–Su 11.1.")).toBeInTheDocument();
  const monday = within(screen.getByRole("list", { name: "Vuorot Ma 5.1." })).getByRole("listitem");
  expect(monday).toHaveTextContent("17.00–20.00 · Toimisto Kuusikko");
  expect(monday).toHaveTextContent("Sami Siivooja");
  const wednesday = within(screen.getByRole("list", { name: "Vuorot Ke 7.1." })).getByRole("listitem");
  expect(wednesday).toHaveTextContent("Ei siivoojaa");
  expect(wednesday).toHaveTextContent("Avoin vuoro – tarvitsee sijaisen");
  // The other five days are shown as empty
  expect(screen.getAllByText("Ei vuoroja.")).toHaveLength(5);
});

test("shows statuses: done, absent cleaner and ended without marking", async () => {
  mockGetShifts.mockResolvedValue([
    shift({ id: 1, completedAt: "2099-01-05T18:00:00Z" }),
    shift({ id: 2, startsAt: "2099-01-06T15:00:00Z", endsAt: "2099-01-06T18:00:00Z" }),
    shift({
      id: 3,
      startsAt: "2099-01-08T15:00:00Z",
      endsAt: "2099-01-08T18:00:00Z",
      needsCover: true,
      absenceReason: "sick",
    }),
  ]);
  render(<ShiftPlanningPage />);

  expect(await screen.findByText("Tehty")).toBeInTheDocument();
  expect(screen.getByText("Merkitsemättä")).toBeInTheDocument();
  expect(screen.getByText("Poissa (sairaus) – tarvitsee sijaisen")).toBeInTheDocument();
});

test("moves between weeks and asks the server for the right period", async () => {
  mockGetShifts.mockResolvedValue([]);
  render(<ShiftPlanningPage />);
  await screen.findByText(/viikko 2/i);
  expect(screen.getByRole("button", { name: "Tämä viikko" })).toBeDisabled();

  await userEvent.click(screen.getByRole("button", { name: /seuraava/i }));
  expect(await screen.findByText("Viikko 3 · Ma 12.1.–Su 18.1.")).toBeInTheDocument();
  expect(mockGetShifts).toHaveBeenLastCalledWith({
    from: new Date("2099-01-12T00:00"),
    to: new Date("2099-01-19T00:00"),
  });

  await userEvent.click(screen.getByRole("button", { name: "Tämä viikko" }));
  expect(await screen.findByText(/viikko 2 ·/i)).toBeInTheDocument();
});

test("shows an error if loading fails", async () => {
  mockGetShifts.mockRejectedValue(new Error("network"));
  render(<ShiftPlanningPage />);

  expect(await screen.findByRole("alert")).toHaveTextContent(/vuorojen haku epäonnistui/i);
});
