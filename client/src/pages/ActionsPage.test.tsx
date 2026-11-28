import { render, screen } from "@testing-library/react";
import { getShifts } from "../api/shifts";
import { shift } from "../test/shiftFixtures";
import ActionsPage from "./ActionsPage";

vi.mock("../api/shifts", () => ({ getShifts: vi.fn() }));
const mockGetShifts = vi.mocked(getShifts);

beforeEach(() => {
  vi.resetAllMocks();
});

test("asks the server for shifts that need cover", async () => {
  mockGetShifts.mockResolvedValue([]);
  render(<ActionsPage />);

  expect(await screen.findByText(/ei toimenpiteitä/i)).toBeInTheDocument();
  expect(mockGetShifts).toHaveBeenCalledWith(expect.objectContaining({ scope: "needs-cover" }));
});

test("lists open shifts and shifts of absent cleaners with the reason", async () => {
  mockGetShifts.mockResolvedValue([
    shift({ id: 1, cleaner: null, needsCover: true }),
    shift({
      id: 2,
      startsAt: "2099-01-06T15:00:00Z",
      endsAt: "2099-01-06T18:00:00Z",
      cleaner: { id: "4", name: "Jussi Koskinen" },
      needsCover: true,
      absenceReason: "sick",
    }),
  ]);
  render(<ActionsPage />);

  expect(await screen.findByText("2 vuoroa tarvitsee sijaisen seuraavan 7 päivän aikana.")).toBeInTheDocument();
  expect(screen.getByText(/avoin vuoro – ei siivoojaa/i)).toBeInTheDocument();
  expect(screen.getByText("Jussi Koskinen poissa (sairaus)")).toBeInTheDocument();
  // Grouped by day like the cleaner's lists
  expect(screen.getByRole("heading", { name: "Ma 5.1." })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Ti 6.1." })).toBeInTheDocument();
});

test("uses singular for one shift", async () => {
  mockGetShifts.mockResolvedValue([shift({ cleaner: null, needsCover: true })]);
  render(<ActionsPage />);

  expect(await screen.findByText(/^1 vuoro tarvitsee sijaisen/)).toBeInTheDocument();
});
