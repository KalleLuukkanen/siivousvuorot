import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiError } from "../api/client";
import { createEmployee, getEmployees, type Employee } from "../api/employees";
import EmployeesPage from "./EmployeesPage";

vi.mock("../api/employees", () => ({ getEmployees: vi.fn(), createEmployee: vi.fn() }));
const mockGetEmployees = vi.mocked(getEmployees);
const mockCreateEmployee = vi.mocked(createEmployee);

const employee = (overrides: Partial<Employee>): Employee => ({
  id: "1",
  name: "Aino Laine",
  email: "aino.laine@siivousyritys.example",
  upcomingShiftCount: 5,
  absences: [],
  ...overrides,
});

beforeEach(() => {
  vi.resetAllMocks();
});

test("lists cleaners with email and the coming week's shifts", async () => {
  mockGetEmployees.mockResolvedValue([employee({}), employee({ id: "2", name: "Pekka Heikkinen", upcomingShiftCount: 1 })]);
  render(<EmployeesPage />);

  const items = within(await screen.findByRole("list", { name: "Siivoojat" })).getAllByRole("listitem");
  expect(items[0]).toHaveTextContent("Aino Laine");
  expect(items[0]).toHaveTextContent("5 vuoroa seuraavan 7 päivän aikana");
  expect(within(items[0]).getByRole("link", { name: /aino\.laine@/ })).toHaveAttribute(
    "href",
    "mailto:aino.laine@siivousyritys.example",
  );
  // Singular for one shift
  expect(items[1]).toHaveTextContent("1 vuoro seuraavan 7 päivän aikana");
});

test("shows current and upcoming absences, marking the ones going on now", async () => {
  mockGetEmployees.mockResolvedValue([
    employee({
      name: "Jussi Koskinen",
      absences: [
        { id: 1, startDate: "2099-01-05", endDate: null, reason: "sick", hasStarted: true },
        { id: 2, startDate: "2099-02-02", endDate: "2099-02-04", reason: "other", hasStarted: false },
      ],
    }),
  ]);
  render(<EmployeesPage />);

  const absences = within(await screen.findByRole("list", { name: "Poissaolot: Jussi Koskinen" })).getAllByRole(
    "listitem",
  );
  expect(absences[0]).toHaveTextContent("Sairaus · Ma 5.1. alkaen, toistaiseksi");
  expect(absences[0]).toHaveTextContent("Poissa nyt");
  expect(absences[1]).toHaveTextContent("Muu syy · Ma 2.2.–Ke 4.2.");
  expect(absences[1]).not.toHaveTextContent("Poissa nyt");
});

test("has no absence section for someone without absences", async () => {
  mockGetEmployees.mockResolvedValue([employee({})]);
  render(<EmployeesPage />);

  await screen.findByText("Aino Laine");
  expect(screen.queryByRole("list", { name: /poissaolot/i })).not.toBeInTheDocument();
});

test("shows an error if loading fails", async () => {
  mockGetEmployees.mockRejectedValue(new Error("network"));
  render(<EmployeesPage />);

  expect(await screen.findByRole("alert")).toHaveTextContent(/työntekijöiden haku epäonnistui/i);
});

describe("adding an employee", () => {
  const fillForm = async (form: HTMLElement) => {
    await userEvent.type(within(form).getByLabelText("Nimi"), "Mikko Mallikas");
    await userEvent.type(within(form).getByLabelText("Sähköposti"), "mikko.mallikas@siivousyritys.example");
    const password = within(form).getByLabelText("Aloitussalasana");
    expect(password).toHaveAccessibleDescription(/vähintään 8 merkkiä/i);
    await userEvent.type(password, "salasana1");
  };

  test("adds the new cleaner to the list in alphabetical order", async () => {
    mockGetEmployees.mockResolvedValue([employee({}), employee({ id: "2", name: "Pekka Heikkinen" })]);
    mockCreateEmployee.mockResolvedValue(
      employee({ id: "9", name: "Mikko Mallikas", email: "mikko.mallikas@siivousyritys.example", upcomingShiftCount: 0 }),
    );
    render(<EmployeesPage />);

    await userEvent.click(await screen.findByRole("button", { name: /lisää työntekijä/i }));
    const form = screen.getByRole("form", { name: "Lisää työntekijä" });
    await fillForm(form);
    await userEvent.click(within(form).getByRole("button", { name: "Lisää" }));

    expect(mockCreateEmployee).toHaveBeenCalledWith({
      name: "Mikko Mallikas",
      email: "mikko.mallikas@siivousyritys.example",
      password: "salasana1",
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Mikko Mallikas lisätty.");
    const names = within(screen.getByRole("list", { name: "Siivoojat" }))
      .getAllByRole("heading")
      .map((heading) => heading.textContent);
    expect(names).toEqual(["Aino Laine", "Mikko Mallikas", "Pekka Heikkinen"]);
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  test("tells when the email is already in use", async () => {
    mockGetEmployees.mockResolvedValue([employee({})]);
    mockCreateEmployee.mockRejectedValue(new ApiError(409, "Email is already in use"));
    render(<EmployeesPage />);

    await userEvent.click(await screen.findByRole("button", { name: /lisää työntekijä/i }));
    const form = screen.getByRole("form", { name: "Lisää työntekijä" });
    await fillForm(form);
    await userEvent.click(within(form).getByRole("button", { name: "Lisää" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Sähköpostiosoite on jo käytössä.");
    // The form stays open with what was typed
    expect(within(form).getByLabelText("Nimi")).toHaveValue("Mikko Mallikas");
  });

  test("cancel closes the form without saving", async () => {
    mockGetEmployees.mockResolvedValue([employee({})]);
    render(<EmployeesPage />);

    await userEvent.click(await screen.findByRole("button", { name: /lisää työntekijä/i }));
    await userEvent.click(screen.getByRole("button", { name: "Peruuta" }));

    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(mockCreateEmployee).not.toHaveBeenCalled();
  });
});
