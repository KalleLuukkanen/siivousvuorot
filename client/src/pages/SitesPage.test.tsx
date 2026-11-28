import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getSites, updateSite, type Site } from "../api/sites";
import SitesPage from "./SitesPage";

vi.mock("../api/sites", () => ({ getSites: vi.fn(), updateSite: vi.fn() }));
const mockGetSites = vi.mocked(getSites);
const mockUpdateSite = vi.mocked(updateSite);

beforeEach(() => {
  vi.resetAllMocks();
});

test("lists sites with address and instructions, in server order", async () => {
  mockGetSites.mockResolvedValue([
    { id: 2, name: "Hammaslääkäriasema Hymy", address: "Testikatu 7, Helsinki", instructions: "Hoitohuoneet ensin." },
    { id: 1, name: "Kauppakeskus Itäkulma", address: "Esimerkkikatu 10, Helsinki", instructions: null },
  ]);
  render(<SitesPage />);

  const items = within(await screen.findByRole("list", { name: "Kohteet" })).getAllByRole("listitem");
  expect(items).toHaveLength(2);
  expect(items[0]).toHaveTextContent("Hammaslääkäriasema Hymy");
  expect(items[0]).toHaveTextContent("Testikatu 7, Helsinki");
  expect(items[0]).toHaveTextContent("Hoitohuoneet ensin.");
  // A site without instructions says so instead of leaving an empty box
  expect(items[1]).toHaveTextContent("Ei työohjeita.");
});

test("tells when there are no sites", async () => {
  mockGetSites.mockResolvedValue([]);
  render(<SitesPage />);

  expect(await screen.findByText("Ei kohteita.")).toBeInTheDocument();
});

test("shows an error if loading fails", async () => {
  mockGetSites.mockRejectedValue(new Error("network"));
  render(<SitesPage />);

  expect(await screen.findByRole("alert")).toHaveTextContent(/kohteiden haku epäonnistui/i);
});

describe("editing a site", () => {
  const site: Site = {
    id: 3,
    name: "Päiväkoti Satakieli",
    address: "Leikkikuja 2, Vantaa",
    instructions: "Vain hajusteettomat aineet.",
  };

  const startEditing = async () => {
    await userEvent.click(await screen.findByRole("button", { name: "Muokkaa: Päiväkoti Satakieli" }));
    return screen.getByRole("form", { name: /muokkaa kohdetta päiväkoti satakieli/i });
  };

  test("saves the new instructions and shows the saved site", async () => {
    mockGetSites.mockResolvedValue([site]);
    mockUpdateSite.mockResolvedValue({ ...site, instructions: "Vain hajusteettomat aineet.\nOvi lukitaan." });
    render(<SitesPage />);

    const form = await startEditing();
    // The form starts with the current values
    expect(within(form).getByLabelText("Nimi")).toHaveValue("Päiväkoti Satakieli");
    const instructions = within(form).getByLabelText("Työohjeet");
    await userEvent.clear(instructions);
    await userEvent.type(instructions, "Vain hajusteettomat aineet.{enter}Ovi lukitaan.");
    await userEvent.click(within(form).getByRole("button", { name: "Tallenna" }));

    expect(mockUpdateSite).toHaveBeenCalledWith(3, {
      name: "Päiväkoti Satakieli",
      address: "Leikkikuja 2, Vantaa",
      instructions: "Vain hajusteettomat aineet.\nOvi lukitaan.",
    });
    // Back to the card, showing what the server saved
    expect(await screen.findByText(/ovi lukitaan/i)).toBeInTheDocument();
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  test("cancel throws the changes away", async () => {
    mockGetSites.mockResolvedValue([site]);
    render(<SitesPage />);

    const form = await startEditing();
    await userEvent.type(within(form).getByLabelText("Työohjeet"), " Muutos");
    await userEvent.click(within(form).getByRole("button", { name: "Peruuta" }));

    expect(mockUpdateSite).not.toHaveBeenCalled();
    expect(screen.getByText("Vain hajusteettomat aineet.")).toBeInTheDocument();
  });

  test("keeps the form open with an error if saving fails", async () => {
    mockGetSites.mockResolvedValue([site]);
    mockUpdateSite.mockRejectedValue(new Error("400"));
    render(<SitesPage />);

    const form = await startEditing();
    await userEvent.click(within(form).getByRole("button", { name: "Tallenna" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/tallennus epäonnistui/i);
    expect(screen.getByRole("form")).toBeInTheDocument();
  });
});
