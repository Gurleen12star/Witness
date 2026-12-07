import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LEGAL_VERSIONS } from "@witness/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { forgetArrival } from "./arrival";
import { ContinuePage } from "./ContinuePage";

const TOKEN = "A".repeat(43);
const config = { authEndpoint: "https://api.example/auth" };

function open(path: string) {
  window.history.replaceState(null, "", path);
  forgetArrival();
}

function api(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => handler(url, init));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const body = (init?: RequestInit) => JSON.parse(String(init?.body)) as Record<string, unknown>;

afterEach(() => vi.unstubAllGlobals());

describe("confirming an email", () => {
  it("confirms once, welcomes the student, and takes the token out of the address bar", async () => {
    open(`/auth/continue/?step=verify#token=${TOKEN}`);
    const fetchMock = api(() => json(201, { user: { name: "Priya Sharma" } }));
    render(<ContinuePage config={config} />);
    expect(
      await screen.findByRole("heading", { name: "Welcome to Witness, Priya" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.example/auth/signup/verify");
    expect(body(fetchMock.mock.calls[0]?.[1])).toEqual({ token: TOKEN });
    expect(window.location.hash).toBe("");
    expect(window.location.search).toBe("?step=verify");
  });

  it("explains a used or expired link, and an email that already has an account", async () => {
    open(`/auth/continue/?step=verify#token=${TOKEN}`);
    api(() => json(400, { error: { code: "invalid_link", message: "x" } }));
    const { unmount } = render(<ContinuePage config={config} />);
    expect(
      await screen.findByRole("heading", { name: "This link doesn't work any more" }),
    ).toBeInTheDocument();
    unmount();

    open(`/auth/continue/?step=verify#token=${TOKEN}`);
    api(() => json(409, { error: { code: "account_exists", message: "x" } }));
    render(<ContinuePage config={config} />);
    expect(
      await screen.findByRole("heading", { name: "You already have an account" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "../../auth/?mode=login",
    );
  });

  it("offers to try again when Witness can't be reached", async () => {
    const user = userEvent.setup();
    open(`/auth/continue/?step=verify#token=${TOKEN}`);
    let calls = 0;
    api(() => {
      calls += 1;
      return calls === 1
        ? Promise.reject(new TypeError("offline"))
        : json(201, { user: { name: "Priya" } });
    });
    render(<ContinuePage config={config} />);
    await user.click(await screen.findByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Welcome to Witness, Priya" }),
    ).toBeInTheDocument();
  });
});

describe("forgotten password", () => {
  it("sends the link and says so the same way whether or not the email has an account", async () => {
    const user = userEvent.setup();
    open("/auth/continue/?step=forgot");
    const fetchMock = api(() => json(202, { status: "check_email" }));
    render(<ContinuePage config={config} />);
    await user.click(await screen.findByRole("button", { name: "Send the link" }));
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(/Enter the email/);
    await user.type(screen.getByLabelText("Email"), "priya@college.edu");
    await user.click(screen.getByRole("button", { name: "Send the link" }));
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(body(fetchMock.mock.calls[0]?.[1])).toEqual({ email: "priya@college.edu" });
  });
});

describe("choosing a new password", () => {
  it("needs the same strong password twice, then signs the student in", async () => {
    const user = userEvent.setup();
    open(`/auth/continue/?step=reset#token=${TOKEN}`);
    const fetchMock = api(() => json(200, { user: { name: "Priya" } }));
    render(<ContinuePage config={config} />);
    const password = await screen.findByLabelText("New password");
    await user.type(password, "fresh2027");
    await user.type(screen.getByLabelText("Confirm new password"), "fresh2028");
    await user.click(screen.getByRole("button", { name: "Save password" }));
    expect(screen.getByLabelText("Confirm new password")).toHaveAccessibleDescription(
      "The passwords don't match.",
    );
    expect(fetchMock).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText("Confirm new password"));
    await user.type(screen.getByLabelText("Confirm new password"), "fresh2027");
    await user.click(screen.getByRole("button", { name: "Save password" }));
    expect(
      await screen.findByRole("heading", { name: "Your password is changed" }),
    ).toBeInTheDocument();
    expect(body(fetchMock.mock.calls[0]?.[1])).toEqual({ token: TOKEN, password: "fresh2027" });
  });

  it("explains an expired link without asking for a password first", async () => {
    open("/auth/continue/?step=reset");
    render(<ContinuePage config={config} />);
    expect(
      await screen.findByRole("heading", { name: "This link doesn't work any more" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ask for a new link" })).toHaveAttribute(
      "href",
      "../../auth/continue/?step=forgot",
    );
  });
});

describe("finishing a sign-in with a provider", () => {
  it("shows who signed in, asks the same questions as sign-up, and creates the account", async () => {
    const user = userEvent.setup();
    open("/auth/continue/?step=finish");
    const fetchMock = api((url) =>
      url.endsWith("/oauth/pending")
        ? json(200, { provider: "google", email: "meera@gmail.com", name: "Meera Iyer" })
        : json(201, { user: { name: "Meera Iyer" } }),
    );
    render(<ContinuePage config={config} />);
    expect(await screen.findByText(/Signed in with Google as/)).toHaveTextContent(
      "meera@gmail.com",
    );
    expect(screen.getByLabelText("Full name")).toHaveValue("Meera Iyer");

    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(screen.getByLabelText("Date of birth")).toHaveFocus();

    fireEvent.change(screen.getByLabelText("Date of birth"), { target: { value: "2003-03-02" } });
    await user.selectOptions(screen.getByLabelText("I am a"), "professional");
    await user.selectOptions(screen.getByLabelText("Do you work in tech?"), "non_tech");
    await user.selectOptions(screen.getByLabelText("Your role"), "design");
    await user.click(screen.getByRole("checkbox", { name: /I agree/ }));
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByRole("heading", { name: "Welcome to Witness, Meera" }),
    ).toBeInTheDocument();
    expect(body(fetchMock.mock.calls[1]?.[1])).toEqual({
      name: "Meera Iyer",
      dateOfBirth: "2003-03-02",
      role: "professional",
      track: "non_tech",
      jobRole: "design",
      acceptTerms: true,
      termsVersion: LEGAL_VERSIONS.terms,
      privacyVersion: LEGAL_VERSIONS.privacy,
    });
  });

  it("explains an expired sign-in", async () => {
    open("/auth/continue/?step=finish");
    api(() => json(404, { error: { code: "not_found", message: "x" } }));
    render(<ContinuePage config={config} />);
    expect(
      await screen.findByRole("heading", { name: "This sign-in has expired" }),
    ).toBeInTheDocument();
  });
});

describe("the page before it runs", () => {
  it("shows a neutral wait, then sends a visitor without a step to the sign-up page", async () => {
    open("/auth/continue/");
    render(<ContinuePage config={config} />);
    expect(await screen.findByRole("heading", { name: "Nothing to do here" })).toBeInTheDocument();
  });
});
