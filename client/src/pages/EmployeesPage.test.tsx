import { render, screen, within } from "@testing-library/react";
import { getEmployees, type Employee } from "../api/employees";
import EmployeesPage from "./EmployeesPage";

vi.mock("../api/employees", () => ({ getEmployees: vi.fn() }));
const mockGetEmployees = vi.mocked(getEmployees);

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
