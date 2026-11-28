import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiError } from "../api/client";
import { createAbsence, endAbsence, getMyAbsences, type Absence } from "../api/absences";
import { todayKey } from "../utils/dates";
import AbsencePage from "./AbsencePage";

vi.mock("../api/absences", () => ({ getMyAbsences: vi.fn(), createAbsence: vi.fn(), endAbsence: vi.fn() }));
const mockGetMyAbsences = vi.mocked(getMyAbsences);
const mockCreateAbsence = vi.mocked(createAbsence);
const mockEndAbsence = vi.mocked(endAbsence);

const absence = (overrides: Partial<Absence>): Absence => ({
  id: 1,
  startDate: "2026-11-30",
  endDate: null,
  reason: "sick",
  hasStarted: true,
  ...overrides,
});

const submitButton = () => screen.findByRole("button", { name: /ilmoita poissaolo/i });

beforeEach(() => {
  vi.resetAllMocks();
});

test("reports a sick day from today until further notice by default", async () => {
  // First load: no absences. Reload after saving: the new absence.
  mockGetMyAbsences.mockResolvedValueOnce([]).mockResolvedValueOnce([absence({ startDate: todayKey() })]);
  mockCreateAbsence.mockResolvedValue({ id: 1 });
  render(<AbsencePage />);

  await userEvent.click(await submitButton());

  expect(mockCreateAbsence).toHaveBeenCalledWith({ reason: "sick", startDate: todayKey(), endDate: null });
  expect(await screen.findByText(/alkaen, toistaiseksi/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /palasin töihin/i })).toBeInTheDocument();
});

test("sends the chosen reason and dates", async () => {
  mockGetMyAbsences.mockResolvedValue([]);
  mockCreateAbsence.mockResolvedValue({ id: 1 });
  render(<AbsencePage />);

  await userEvent.click(await screen.findByLabelText(/muu syy/i));
  fireEvent.change(screen.getByLabelText(/ensimmäinen poissaolopäivä/i), { target: { value: "2099-01-05" } });
  fireEvent.change(screen.getByLabelText(/viimeinen poissaolopäivä/i), { target: { value: "2099-01-07" } });
  await userEvent.click(await submitButton());

  expect(mockCreateAbsence).toHaveBeenCalledWith({ reason: "other", startDate: "2099-01-05", endDate: "2099-01-07" });
});

test("tells when the absence overlaps an existing one", async () => {
  mockGetMyAbsences.mockResolvedValue([]);
  mockCreateAbsence.mockRejectedValue(new ApiError(409, "Overlaps an existing absence"));
  render(<AbsencePage />);

  await userEvent.click(await submitButton());

  expect(await screen.findByRole("alert")).toHaveTextContent(/jo poissaolo/i);
});

test("shows a reported absence instead of the form", async () => {
  mockGetMyAbsences.mockResolvedValue([absence({ startDate: "2099-01-05", endDate: "2099-01-07", hasStarted: false })]);
  render(<AbsencePage />);

  expect(await screen.findByText("Sairaus")).toBeInTheDocument();
  expect(screen.getByText("Ma 5.1.–Ke 7.1.")).toBeInTheDocument();
  // Not started yet, so it can be cancelled instead of ended
  expect(screen.getByRole("button", { name: /peru poissaolo/i })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /ilmoita poissaolo/i })).not.toBeInTheDocument();
});

test("'Palasin töihin' ends the absence and brings the form back", async () => {
  mockGetMyAbsences.mockResolvedValueOnce([absence({})]).mockResolvedValueOnce([]);
  mockEndAbsence.mockResolvedValue({ id: 1, result: "ended" });
  render(<AbsencePage />);

  await userEvent.click(await screen.findByRole("button", { name: /palasin töihin/i }));

  expect(mockEndAbsence).toHaveBeenCalledWith(1);
  expect(await submitButton()).toBeInTheDocument();
});
