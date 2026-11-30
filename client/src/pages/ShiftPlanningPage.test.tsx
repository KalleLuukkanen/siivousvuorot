import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiError } from "../api/client";
import { getEmployees, type Employee } from "../api/employees";
import { createShifts, getShifts, updateShift } from "../api/shifts";
import { createSite, getSites } from "../api/sites";
import { shift } from "../test/shiftFixtures";
import ShiftPlanningPage from "./ShiftPlanningPage";

vi.mock("../api/shifts", () => ({ getShifts: vi.fn(), createShifts: vi.fn(), updateShift: vi.fn() }));
vi.mock("../api/sites", () => ({ getSites: vi.fn(), createSite: vi.fn() }));
vi.mock("../api/employees", () => ({ getEmployees: vi.fn() }));
const mockGetShifts = vi.mocked(getShifts);
const mockCreateShifts = vi.mocked(createShifts);
const mockUpdateShift = vi.mocked(updateShift);
const mockGetSites = vi.mocked(getSites);
const mockCreateSite = vi.mocked(createSite);
const mockGetEmployees = vi.mocked(getEmployees);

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

describe("creating shifts", () => {
  const sami: Employee = {
    id: "2",
    name: "Sami Siivooja",
    email: "sami@siivousyritys.example",
    upcomingShiftCount: 0,
    absences: [],
  };

  beforeEach(() => {
    mockGetShifts.mockResolvedValue([]);
    mockGetSites.mockResolvedValue([
      { id: 1, name: "Toimisto Kuusikko", address: "Mallitie 4, Espoo", instructions: null },
    ]);
    mockGetEmployees.mockResolvedValue([sami]);
  });

  // Opens the form and fills in site, cleaner and 18.00-21.00 on today (Wed 7.1.2099)
  const openAndFill = async () => {
    render(<ShiftPlanningPage />);
    await userEvent.click(await screen.findByRole("button", { name: /uusi vuoro/i }));
    const form = await screen.findByRole("form", { name: "Uusi vuoro" });
    await userEvent.selectOptions(within(form).getByLabelText("Kohde"), "Toimisto Kuusikko");
    await userEvent.selectOptions(within(form).getByLabelText("Siivooja"), "Sami Siivooja");
    await userEvent.type(within(form).getByLabelText("Alkaa"), "18:00");
    await userEvent.type(within(form).getByLabelText("Päättyy"), "21:00");
    return form;
  };

  test("creates one shift and loads the week again", async () => {
    mockCreateShifts.mockResolvedValue({ ids: [10] });
    const form = await openAndFill();
    await userEvent.click(within(form).getByRole("button", { name: "Luo vuoro" }));

    expect(mockCreateShifts).toHaveBeenCalledWith({
      siteId: 1,
      cleanerId: "2",
      date: "2099-01-07",
      startTime: "18:00",
      endTime: "21:00",
      repeat: null,
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Vuoro luotu: Toimisto Kuusikko, Ke 7.1.");
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(mockGetShifts).toHaveBeenCalledTimes(2);
  });

  test("opens the form in a dialog, and Peruuta closes it", async () => {
    render(<ShiftPlanningPage />);
    await userEvent.click(await screen.findByRole("button", { name: /uusi vuoro/i }));
    const dialog = await screen.findByRole("dialog", { name: "Uusi vuoro" });
    expect(within(dialog).getByRole("form", { name: "Uusi vuoro" })).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "Peruuta" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  // Opens the form, chooses "+ Uusi kohde…" and fills in the site and an open shift 18.00–21.00
  const openAndFillWithNewSite = async () => {
    render(<ShiftPlanningPage />);
    await userEvent.click(await screen.findByRole("button", { name: /uusi vuoro/i }));
    const form = await screen.findByRole("form", { name: "Uusi vuoro" });
    await userEvent.selectOptions(within(form).getByLabelText("Kohde"), "+ Uusi kohde…");
    await userEvent.type(within(form).getByLabelText("Kohteen nimi"), "Varasto Lahti");
    await userEvent.type(within(form).getByLabelText("Osoite"), "Teollisuustie 1, Lahti");
    await userEvent.type(within(form).getByLabelText("Alkaa"), "18:00");
    await userEvent.type(within(form).getByLabelText("Päättyy"), "21:00");
    return form;
  };
  const newSite = { id: 7, name: "Varasto Lahti", address: "Teollisuustie 1, Lahti", instructions: null };

  test("creates a new site first, then the shift for it", async () => {
    mockCreateSite.mockResolvedValue(newSite);
    mockCreateShifts.mockResolvedValue({ ids: [10] });
    const form = await openAndFillWithNewSite();
    await userEvent.click(within(form).getByRole("button", { name: "Luo vuoro" }));

    expect(mockCreateSite).toHaveBeenCalledWith({
      name: "Varasto Lahti",
      address: "Teollisuustie 1, Lahti",
      instructions: "",
    });
    expect(mockCreateShifts).toHaveBeenCalledWith(expect.objectContaining({ siteId: 7, cleanerId: null }));
    expect(await screen.findByRole("status")).toHaveTextContent("Vuoro luotu: Varasto Lahti, Ke 7.1.");
  });

  test("keeps the new site selected if the shifts fail, so a retry doesn't create it twice", async () => {
    mockCreateSite.mockResolvedValue(newSite);
    mockCreateShifts.mockRejectedValueOnce(new ApiError(500, "Internal server error", null));
    mockCreateShifts.mockResolvedValueOnce({ ids: [10] });
    const form = await openAndFillWithNewSite();
    await userEvent.click(within(form).getByRole("button", { name: "Luo vuoro" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Kohde Varasto Lahti tallennettiin, ja se on nyt valittuna.",
    );
    expect(within(form).getByLabelText("Kohde")).toHaveDisplayValue("Varasto Lahti");
    expect(within(form).queryByLabelText("Kohteen nimi")).not.toBeInTheDocument();

    await userEvent.click(within(form).getByRole("button", { name: "Luo vuoro" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Vuoro luotu: Varasto Lahti");
    expect(mockCreateSite).toHaveBeenCalledTimes(1);
    expect(mockCreateShifts).toHaveBeenLastCalledWith(expect.objectContaining({ siteId: 7 }));
  });

  test("repeat suggests the first day's weekday and four weeks, and sends the chosen days", async () => {
    mockCreateShifts.mockResolvedValue({ ids: [10, 11, 12, 13, 14, 15, 16, 17] });
    const form = await openAndFill();
    await userEvent.click(within(form).getByLabelText("Toista viikoittain"));

    expect(within(form).getByLabelText("Ke")).toBeChecked();
    expect(within(form).getByLabelText("Viimeinen päivä")).toHaveValue("2099-02-03");
    await userEvent.click(within(form).getByLabelText("Pe"));
    await userEvent.click(within(form).getByRole("button", { name: "Luo vuorot" }));

    expect(mockCreateShifts).toHaveBeenCalledWith(
      expect.objectContaining({ repeat: { weekdays: [3, 5], untilDate: "2099-02-03" } }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "8 vuoroa luotu kohteeseen Toimisto Kuusikko, ensimmäinen Ke 7.1.",
    );
  });

  test("tells when a shift ends the next day", async () => {
    render(<ShiftPlanningPage />);
    await userEvent.click(await screen.findByRole("button", { name: /uusi vuoro/i }));
    const form = await screen.findByRole("form", { name: "Uusi vuoro" });
    await userEvent.type(within(form).getByLabelText("Alkaa"), "22:00");
    await userEvent.type(within(form).getByLabelText("Päättyy"), "06:00");

    expect(within(form).getByLabelText("Päättyy")).toHaveAccessibleDescription("Vuoro päättyy seuraavana päivänä.");
  });

  test("shows the days on which the cleaner is already busy, and keeps the form", async () => {
    mockCreateShifts.mockRejectedValue(
      new ApiError(409, "Cleaner already has overlapping shifts", {
        conflictDates: ["2099-01-07", "2099-01-14"],
      }),
    );
    const form = await openAndFill();
    await userEvent.click(within(form).getByRole("button", { name: "Luo vuoro" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Siivoojalla on jo päällekkäinen vuoro: Ke 7.1., Ke 14.1. Vuoroja ei luotu.",
    );
    expect(within(form).getByLabelText("Alkaa")).toHaveValue("18:00");
  });
});

describe("editing shifts", () => {
  const sami: Employee = {
    id: "2",
    name: "Sami Siivooja",
    email: "sami@siivousyritys.example",
    upcomingShiftCount: 1,
    absences: [],
  };
  // Thu 8.1. 17.00–20.00 Finnish time: tomorrow, so it can still be changed
  const futureShift = shift({ id: 2, startsAt: "2099-01-08T15:00:00Z", endsAt: "2099-01-08T18:00:00Z" });

  beforeEach(() => {
    // shift() defaults to Mon 5.1., which has already passed
    mockGetShifts.mockResolvedValue([shift({ id: 1 }), futureShift]);
    mockGetEmployees.mockResolvedValue([sami]);
  });

  // Only the future shift is a button: its accessible name is the row's text
  const openEdit = async () => {
    render(<ShiftPlanningPage />);
    const rows = await screen.findAllByRole("button", { name: /toimisto kuusikko/i });
    expect(rows).toHaveLength(1);
    await userEvent.click(rows[0]);
    return screen.findByRole("form", { name: "Muokkaa vuoroa" });
  };

  test("a shift that hasn't started opens in a dialog with its current values", async () => {
    const form = await openEdit();
    expect(screen.getByRole("dialog", { name: "Muokkaa vuoroa" })).toContainElement(form);
    expect(within(form).getByLabelText("Siivooja")).toHaveDisplayValue("Sami Siivooja");
    expect(within(form).getByLabelText("Päivä")).toHaveValue("2099-01-08");
    expect(within(form).getByLabelText("Alkaa")).toHaveValue("17:00");
    expect(within(form).getByLabelText("Päättyy")).toHaveValue("20:00");
  });

  test("saves the changes and loads the week again", async () => {
    mockUpdateShift.mockResolvedValue({ id: 2 });
    const form = await openEdit();
    await userEvent.selectOptions(within(form).getByLabelText("Siivooja"), "Ei siivoojaa (avoin vuoro)");
    await userEvent.clear(within(form).getByLabelText("Päättyy"));
    await userEvent.type(within(form).getByLabelText("Päättyy"), "21:00");
    await userEvent.click(within(form).getByRole("button", { name: "Tallenna" }));

    expect(mockUpdateShift).toHaveBeenCalledWith(2, {
      cleanerId: null,
      date: "2099-01-08",
      startTime: "17:00",
      endTime: "21:00",
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Vuoro tallennettu: Toimisto Kuusikko, To 8.1.");
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(mockGetShifts).toHaveBeenCalledTimes(2);
  });

  test("tells why the server refused the change, and keeps the form", async () => {
    mockUpdateShift.mockRejectedValue(new ApiError(409, "Cleaner is absent at that time", { reason: "absent" }));
    const form = await openEdit();
    await userEvent.click(within(form).getByRole("button", { name: "Tallenna" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Siivooja on poissa tuona aikana.");
    expect(within(form).getByLabelText("Siivooja")).toHaveDisplayValue("Sami Siivooja");
  });
});
