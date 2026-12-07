import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EarlyAccess } from "./EarlyAccess";

describe("EarlyAccess", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("says sign-ups open soon when no endpoint is configured", () => {
    render(<EarlyAccess endpoint={undefined} />);
    expect(screen.getByText("Sign-ups open soon.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("rejects an invalid email without sending it", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<EarlyAccess endpoint="https://example.test/signup" />);
    await user.type(screen.getByLabelText("Email address"), "student@college");
    await user.click(screen.getByRole("button", { name: "Request access" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter an email address");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("confirms a successful request", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200 }));
    const user = userEvent.setup();
    render(<EarlyAccess endpoint="https://example.test/signup" />);
    await user.type(screen.getByLabelText("Email address"), "student@college.in");
    await user.click(screen.getByRole("button", { name: "Request access" }));
    expect(await screen.findByRole("status")).toHaveTextContent("You're on the list");
  });
});
