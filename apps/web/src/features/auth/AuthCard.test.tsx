import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthCard } from "./AuthCard";

beforeEach(() => window.history.replaceState(null, "", "/auth/"));
afterEach(() => vi.unstubAllGlobals());

async function fillSignUp(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Full name"), "Priya Sharma");
  await user.type(screen.getByLabelText("Email"), "priya@college.edu");
  fireEvent.change(screen.getByLabelText("Date of birth"), { target: { value: "2004-05-17" } });
  await user.selectOptions(screen.getByLabelText("I am a"), "college_student");
  await user.selectOptions(screen.getByLabelText("What are you studying?"), "be_btech");
  await user.type(screen.getByLabelText("Password"), "loops2026");
  await user.type(screen.getByLabelText("Confirm password"), "loops2026");
  await user.click(screen.getByRole("checkbox", { name: /I agree to the Terms of Use/ }));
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

    await user.click(screen.getByRole("tab", { name: "Sign up" }));
    expect(window.location.search).toBe("");
  });

  it("keeps phone keyboards from changing emails and passwords, and caps their length", () => {
    render(<AuthCard config={{}} />);
    const email = screen.getByLabelText(/email/i);
    const password = screen.getByLabelText(/^password/i);
    for (const input of [email, password]) {
      expect(input).toHaveAttribute("autocapitalize", "none");
      expect(input).toHaveAttribute("autocorrect", "off");
      expect(input).toHaveAttribute("spellcheck", "false");
    }
    expect(email).toHaveAttribute("maxlength", "254");
    expect(password).toHaveAttribute("maxlength", "128");
    expect(screen.getByLabelText(/name/i)).toHaveAttribute("maxlength", "100");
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
    const [show] = screen.getAllByRole("button", { name: "Show password" });
    await user.click(show as HTMLElement);
    expect(password).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();
  });

  it("asks the one follow-up question for each role", async () => {
    const user = userEvent.setup();
    render(<AuthCard config={{}} />);
    const role = screen.getByLabelText("I am a");
    expect(screen.queryByLabelText("What are you studying?")).not.toBeInTheDocument();

    expect(within(role).queryByRole("option", { name: /faculty/i })).not.toBeInTheDocument();
    await user.selectOptions(role, "school_student");
    expect(screen.getByLabelText("Which class are you in?")).toBeInTheDocument();
    await user.selectOptions(role, "college_student");
    expect(screen.queryByLabelText("Which class are you in?")).not.toBeInTheDocument();
    expect(screen.getByLabelText("What are you studying?")).toBeInTheDocument();

    await user.selectOptions(role, "professional");
    expect(screen.queryByLabelText("What are you studying?")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Do you work in tech?"), "tech");
    const jobRole = screen.getByLabelText("Your role");
    expect(
      within(jobRole).getByRole("option", { name: "Data, AI or machine learning" }),
    ).toBeInTheDocument();
    await user.selectOptions(jobRole, "data_ai");
    // Switching to non-tech offers non-tech roles and clears the tech one.
    await user.selectOptions(screen.getByLabelText("Do you work in tech?"), "non_tech");
    expect(screen.getByLabelText("Your role")).toHaveValue("");
    expect(
      within(screen.getByLabelText("Your role")).getByRole("option", { name: "Marketing" }),
    ).toBeInTheDocument();
  });

  it("says the age back as the date of birth is entered", () => {
    render(<AuthCard config={{}} />);
    const dob = screen.getByLabelText("Date of birth");
    fireEvent.change(dob, { target: { value: "2004-05-17" } });
    expect(dob).toHaveAccessibleDescription(/^You're \d+\.$/);
    fireEvent.change(dob, { target: { value: `${new Date().getFullYear() - 15}-01-01` } });
    expect(dob).toHaveAccessibleDescription(/need a parent's permission/);
  });

  it("checks the password is typed the same twice, and the Terms are accepted", async () => {
    const user = userEvent.setup();
    render(<AuthCard config={{}} />);
    await fillSignUp(user);
    await user.type(screen.getByLabelText("Confirm password"), "x");
    await user.click(screen.getByRole("checkbox", { name: /I agree/ }));
    await user.click(screen.getByRole("button", { name: "Create account" }));
    const confirm = screen.getByLabelText("Confirm password");
    expect(confirm).toHaveFocus();
    expect(confirm).toHaveAccessibleDescription("The passwords don't match.");
    expect(screen.getByRole("checkbox", { name: /I agree/ })).toHaveAccessibleDescription(
      /Accept the Terms/,
    );
  });

  it("links the Terms and Privacy Notice in a new tab, so the form keeps its answers", () => {
    render(<AuthCard config={{}} />);
    const terms = screen.getByRole("link", { name: "Terms of Use" });
    expect(terms).toHaveAttribute("href", "../legal/#terms");
    expect(terms).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "Privacy Notice" })).toHaveAttribute(
      "href",
      "../legal/#privacy",
    );
  });

  it("asks the student to check their email once the API accepts the sign-up", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ status: "verify_email" }), { status: 202 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<AuthCard config={{ authEndpoint: "https://api.example/auth" }} />);
    await fillSignUp(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByText("priya@college.edu")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Use a different email" }));
    expect(screen.getByLabelText("Email")).toHaveValue("priya@college.edu");
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("puts the API's reasons on the right fields", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: {
                code: "role_needs_adult",
                message: "x",
                fields: { role: "Professionals must be 18 or over." },
              },
            }),
            { status: 400 },
          ),
      ),
    );
    render(<AuthCard config={{ authEndpoint: "https://api.example/auth" }} />);
    await fillSignUp(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    const role = await screen.findByLabelText("I am a");
    expect(role).toHaveAccessibleDescription("Professionals must be 18 or over.");
    expect(role).toHaveFocus();
  });

  it("explains a sign-in with a provider that came back without signing in, until the student moves on", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/auth/?mode=login&error=email_unverified");
    render(<AuthCard config={{}} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/email isn't verified/);
    await user.click(screen.getByRole("tab", { name: "Sign up" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(window.location.search).toBe("");
  });

  it("offers a way back in for a forgotten password", () => {
    window.history.replaceState(null, "", "/auth/?mode=login");
    render(<AuthCard config={{}} />);
    expect(screen.getByRole("link", { name: "Forgot your password?" })).toHaveAttribute(
      "href",
      "../auth/continue/?step=forgot",
    );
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

  it("offers Google, Microsoft and GitHub, and says so plainly when they aren't connected", async () => {
    const user = userEvent.setup();
    render(<AuthCard config={{}} />);
    for (const name of ["Google", "Microsoft", "GitHub"]) {
      expect(screen.getByRole("button", { name: `Sign up with ${name}` })).toBeInTheDocument();
    }
    await user.click(screen.getByRole("button", { name: "Sign up with GitHub" }));
    expect(screen.getByRole("status")).toHaveTextContent(/GitHub sign-in isn't connected yet/);
  });

  it("sends the browser to the accounts API to sign in with a provider", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/auth/?mode=login");
    // jsdom can't navigate, so catch where the card sends the browser.
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    render(<AuthCard config={{ authEndpoint: "https://api.example/auth/" }} />);
    await user.click(screen.getByRole("button", { name: "Log in with Microsoft" }));
    expect(assign).toHaveBeenCalledWith("https://api.example/auth/oauth/microsoft?intent=login");
    expect(screen.getByRole("button", { name: "Log in with Google" })).toBeDisabled();
  });

  it("switches to the college login, which asks for the college's details only", async () => {
    const user = userEvent.setup();
    render(<AuthCard config={{}} />);
    await user.type(screen.getByLabelText("Email"), "riya@gmail.com");
    await user.click(screen.getByRole("tab", { name: "College" }));

    expect(window.location.search).toBe("?mode=institution");
    expect(
      screen.getByRole("heading", { level: 1, name: "Log in with your college" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Sign up" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /with Google/ })).not.toBeInTheDocument();

    const email = screen.getByLabelText("College email");
    expect(email).toHaveValue("riya@gmail.com");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(email).toHaveAccessibleDescription(/not a personal one like Gmail/);
    expect(screen.getByLabelText("Password from your college")).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    // Back to the personal form that was open before.
    await user.click(screen.getByRole("tab", { name: "Personal" }));
    expect(
      screen.getByRole("heading", { level: 1, name: "Create your account" }),
    ).toBeInTheDocument();
  });

  it("logs in to a college account and explains an unknown college email", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/auth/?mode=institution");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 404 })),
    );
    render(<AuthCard config={{ authEndpoint: "https://api.example" }} />);
    const email = screen.getByLabelText("College email");
    await user.type(email, "21cse042@college.edu.in");
    await user.type(screen.getByLabelText("Password from your college"), "Temp-2026");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(email).toHaveAccessibleDescription(/no college account for this email/);
    expect(email).toHaveFocus();
  });
});
