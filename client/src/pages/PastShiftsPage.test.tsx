import { render, screen } from "@testing-library/react";
import { getShifts } from "../api/shifts";
import { endedShift } from "../test/shiftFixtures";
import PastShiftsPage from "./PastShiftsPage";

vi.mock("../api/shifts", () => ({ getShifts: vi.fn() }));
const mockGetShifts = vi.mocked(getShifts);

beforeEach(() => {
  vi.resetAllMocks();
});

test("asks the server for past shifts only", async () => {
  mockGetShifts.mockResolvedValue([]);
  render(<PastShiftsPage />);

  expect(await screen.findByText(/ei vuoroja viimeisen/i)).toBeInTheDocument();
  expect(mockGetShifts).toHaveBeenCalledWith(expect.objectContaining({ scope: "past" }));
});

test("shows done shifts and shifts missed because of an absence, without buttons", async () => {
  mockGetShifts.mockResolvedValue([
    endedShift({ id: 1, completedAt: new Date().toISOString() }),
    endedShift({ id: 2, needsCover: true }),
  ]);
  render(<PastShiftsPage />);

  expect(await screen.findByText("Tehty")).toBeInTheDocument();
  // Past tense: no "etsitään sijaista" for a shift that is already over
  expect(screen.getByText("Poissa")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /merkitse tehdyksi/i })).not.toBeInTheDocument();
});
