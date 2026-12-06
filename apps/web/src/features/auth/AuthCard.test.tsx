import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthCard } from "./AuthCard";

beforeEach(() => window.history.replaceState(null, "", "/auth/"));
afterEach(() => vi.unstubAllGlobals());

async function fillSignUp(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Full name"), "Priya Sharma");
  await user.type(screen.getByLabelText("Email"), "priya@college.edu");
  await user.type(screen.getByLabelText("Password"), "loops2026");
}

describe("AuthCard", () => {
  it("starts on sign-up and switches to log in, keeping the email and the choice in the URL", async () => {
    const user = userEvent.setup();
    render(<AuthCard config={{}} />);
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Email"), "priya@college.edu");
    await user.type(screen.getByLabelText("Password"), "secret");

    await user.click(screen.getByRole("tab", { name: "Log in" }));
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("priya@college.edu");
    expect(screen.getByLabelText("Password")).toHaveValue("");
    expect(window.location.search).toBe("?mode=login");

    await user.click(screen.getByRole("button", { name: "Create an account" }));
    expect(window.location.search).toBe("");
  });

  it("opens on log in from a link", () => {
    window.history.replaceState(null, "", "/auth/?mode=login");
    render(<AuthCard config={{}} />);
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("explains every problem on submit, focuses the first, and updates as the student types", async () => {
    const user = userEvent.setup();
    render(<AuthCard config={{}} />);
    await user.click(screen.getByRole("button", { name: "Create account" }));

    const name = screen.getByLabelText("Full name");
    expect(name).toHaveFocus();
    expect(name).toHaveAccessibleDescription("Enter your name.");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");

    await user.type(name, "Priya");
    expect(name).not.toHaveAttribute("aria-invalid");
  });

  it("ticks off the password rules and can reveal the password", async () => {
    const user = userEvent.setup();
    render(<AuthCard config={{}} />);
    const password = screen.getByLabelText("Password");
    await user.type(password, "loops2026");
    expect(screen.getByText(/At least 8 characters/)).toHaveTextContent("done");
    expect(password).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();
  });

  it("says plainly that nothing was sent while accounts aren't open", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<AuthCard config={{}} />);
    await fillSignUp(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("status")).toHaveTextContent(/nothing was sent yet/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("puts the student on the early access list when that is connected", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 200 })),
    );
    render(<AuthCard config={{ earlyAccessEndpoint: "https://api.example/early" }} />);
    await fillSignUp(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(
      await screen.findByRole("heading", { name: "You're on the list, Priya." }),
    ).toBeInTheDocument();
    expect(screen.getByText(/priya@college.edu/)).toBeInTheDocument();
  });

  it("shows a wrong password on the field and an outage as a retryable alert", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/auth/?mode=login");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 401 })),
    );
    render(<AuthCard config={{ authEndpoint: "https://api.example" }} />);
    await user.type(screen.getByLabelText("Email"), "priya@college.edu");
    await user.type(screen.getByLabelText("Password"), "wrong-one1");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    const password = screen.getByLabelText("Password");
    expect(password).toHaveAccessibleDescription(/don't match/);
    expect(password).toHaveFocus();

    await user.type(password, "2");
    expect(password).not.toHaveAttribute("aria-invalid");

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new TypeError("offline"))),
    );
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't reach Witness/);
  });
});
