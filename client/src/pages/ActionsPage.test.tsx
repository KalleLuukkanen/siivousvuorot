import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiError } from "../api/client";
import { assignSubstitute, getShifts, getSubstitutes, type Substitute } from "../api/shifts";
import { shift } from "../test/shiftFixtures";
import ActionsPage from "./ActionsPage";

vi.mock("../api/shifts", () => ({ getShifts: vi.fn(), getSubstitutes: vi.fn(), assignSubstitute: vi.fn() }));
const mockGetShifts = vi.mocked(getShifts);
const mockGetSubstitutes = vi.mocked(getSubstitutes);
const mockAssignSubstitute = vi.mocked(assignSubstitute);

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

describe("choosing a substitute", () => {
  // Jussi is sick on Mon 5.1.2099 17.00–20.00
  const jussisShift = shift({
    id: 16,
    site: { id: 3, name: "Päiväkoti Satakieli", address: "Leikkikuja 2, Vantaa", instructions: null },
    cleaner: { id: "4", name: "Jussi Koskinen" },
    needsCover: true,
    absenceReason: "sick",
  });
  // Server order (best first) is kept as is
  const substitutes: Substitute[] = [
    {
      id: "1",
      name: "Sami Siivonen",
      fit: "same-day",
      previousShift: {
        siteName: "Kauppakeskus Itäkulma",
        startsAt: "2099-01-05T04:00:00Z", // 06.00 Finnish time
        endsAt: "2099-01-05T08:00:00Z",
        gapMinutes: 420,
        sameDay: true,
      },
      nextShift: null,
    },
    { id: "5", name: "Pekka Heikkinen", fit: "free-day", previousShift: null, nextShift: null },
    { id: "3", name: "Liisa Niemi", fit: "tight", previousShift: null, nextShift: null },
  ];

  const openPicker = async () => {
    await userEvent.click(await screen.findByRole("button", { name: /valitse sijainen/i }));
    return screen.findByRole("list", { name: /vapaat siivoojat/i });
  };

  test("lists free cleaners best first with their fit", async () => {
    mockGetShifts.mockResolvedValue([jussisShift]);
    mockGetSubstitutes.mockResolvedValue(substitutes);
    render(<ActionsPage />);

    const list = await openPicker();
    const rows = within(list).getAllByRole("button");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Sami SiivonenSopii päivään",
      "Pekka HeikkinenVapaa päivä",
      "Liisa NiemiTiukka siirtymä",
    ]);
    expect(mockGetSubstitutes).toHaveBeenCalledWith(16);
  });

  test("shows a cleaner's previous and next shift when clicked", async () => {
    mockGetShifts.mockResolvedValue([jussisShift]);
    mockGetSubstitutes.mockResolvedValue(substitutes);
    render(<ActionsPage />);

    await openPicker();
    await userEvent.click(screen.getByRole("button", { name: /sami siivonen/i }));

    expect(screen.getByText(/edellinen vuoro/i)).toHaveTextContent(
      "Edellinen vuoro: Kauppakeskus Itäkulma, Ma 5.1. 06.00–10.00 (väli 7 h)",
    );
    expect(screen.getByText(/seuraava vuoro/i)).toHaveTextContent("Seuraava vuoro: ei vuoroja");
  });

  test("assigning removes the shift from the list and confirms it", async () => {
    mockGetShifts.mockResolvedValue([jussisShift]);
    mockGetSubstitutes.mockResolvedValue(substitutes);
    mockAssignSubstitute.mockResolvedValue({ id: 16, cleaner: { id: "1", name: "Sami Siivonen" } });
    render(<ActionsPage />);

    await openPicker();
    await userEvent.click(screen.getByRole("button", { name: /sami siivonen/i }));
    await userEvent.click(screen.getByRole("button", { name: /aseta sami siivonen sijaiseksi/i }));

    expect(mockAssignSubstitute).toHaveBeenCalledWith(16, "1");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Sami Siivonen asetettu vuoroon: Päiväkoti Satakieli, Ma 5.1. 17.00–20.00.",
    );
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByText(/ei toimenpiteitä/i)).toBeInTheDocument();
  });

  test("explains when the situation changed meanwhile", async () => {
    mockGetShifts.mockResolvedValue([jussisShift]);
    mockGetSubstitutes.mockResolvedValue(substitutes);
    mockAssignSubstitute.mockRejectedValue(new ApiError(409, "Shift no longer needs cover"));
    render(<ActionsPage />);

    await openPicker();
    await userEvent.click(screen.getByRole("button", { name: /sami siivonen/i }));
    await userEvent.click(screen.getByRole("button", { name: /aseta sami siivonen sijaiseksi/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/tilanne ehti muuttua/i);
    expect(screen.getByRole("article")).toBeInTheDocument();
  });

  test("tells when nobody is free", async () => {
    mockGetShifts.mockResolvedValue([jussisShift]);
    mockGetSubstitutes.mockResolvedValue([]);
    render(<ActionsPage />);

    await userEvent.click(await screen.findByRole("button", { name: /valitse sijainen/i }));
    expect(await screen.findByText(/ei vapaita siivoojia/i)).toBeInTheDocument();
  });
});
