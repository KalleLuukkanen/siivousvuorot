import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";

vi.mock("./utils/auth", () => ({
  authClient: {
    useSession: () => ({ data: null, isPending: false }),
  },
}));

test("renders heading and login form when signed out", () => {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  expect(screen.getByRole("heading", { name: /siivousvuorot/i })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: /kirjaudu sisään/i })).toBeInTheDocument();
});
