import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CodeDemo } from "./CodeDemo";

afterEach(() => {
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

const line5 = () => screen.getByLabelText("Line 5: type the missing code");

describe("CodeDemo", () => {
  it("starts on web development, with the first tip beside an empty line", () => {
    render(<CodeDemo />);
    expect(screen.getByRole("tab", { name: "Web dev" })).toHaveAttribute("aria-selected", "true");
    expect(line5()).toHaveValue("");
    expect(screen.getByText(/variable that keeps the sum/)).toBeInTheDocument();
    expect(screen.getByText("0 of 3 ideas in your line")).toBeInTheDocument();
  });

  it("draws the flowchart and updates the side comment as the line grows", async () => {
    const user = userEvent.setup();
    render(<CodeDemo />);
    await user.type(line5(), "total +=");
    expect(screen.getByText("2 of 3 ideas in your line")).toBeInTheDocument();
    expect(screen.getByText(/The price from this loop/)).toBeInTheDocument();
  });

  it("predicts the next characters after a pause, and accepting them costs points", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<CodeDemo />);
    await user.type(line5(), "tot");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    const accept = screen.getByRole("button", { name: /Use the faded text “al”/ });
    await user.click(accept);
    expect(line5()).toHaveValue("total");

    await user.type(line5(), " += price;{Enter}");
    expect(screen.getByText("Correct. Your code works.")).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Score" })).toHaveAttribute("aria-valuenow", "95");
  });

  it("explains a mistake with what the program printed", async () => {
    const user = userEvent.setup();
    render(<CodeDemo />);
    await user.type(line5(), "total = price");
    await user.click(screen.getByRole("button", { name: "Run code" }));
    expect(screen.getByText("Not yet. Line 5 needs a fix.")).toBeInTheDocument();
    expect(screen.getAllByText("Total: ₹99").length).toBeGreaterThan(0);
  });

  it("scores less for each hint taken", async () => {
    const user = userEvent.setup();
    render(<CodeDemo />);
    await user.click(screen.getByRole("button", { name: "Show a nudge (−20)" }));
    expect(screen.getByText(/grow by one price/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show the shape (−20)" }));
    await user.type(line5(), "total += price;{Enter}");
    expect(screen.getByRole("meter", { name: "Score" })).toHaveAttribute("aria-valuenow", "60");
    expect(screen.getByText("2 hints −40")).toBeInTheDocument();
  });

  it("scores 100 with no help, and offers the next track", async () => {
    const user = userEvent.setup();
    render(<CodeDemo />);
    await user.type(line5(), "total += price{Enter}");
    expect(screen.getByRole("meter", { name: "Score" })).toHaveAttribute("aria-valuenow", "100");
    await user.click(screen.getByRole("button", { name: "Try AI/ML" }));
    expect(screen.getByRole("tab", { name: "AI/ML" })).toHaveAttribute("aria-selected", "true");
  });

  it("keeps each track's attempt when switching, and records the track in the URL", async () => {
    const user = userEvent.setup();
    render(<CodeDemo />);
    await user.type(line5(), "total");
    await user.click(screen.getByRole("tab", { name: "Data" }));
    expect(window.location.search).toBe("?track=data");
    await user.click(screen.getByRole("tab", { name: "Web dev" }));
    expect(line5()).toHaveValue("total");
  });

  it("still switches tracks where history changes are blocked", async () => {
    const user = userEvent.setup();
    const original = window.history.replaceState.bind(window.history);
    window.history.replaceState = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
    try {
      render(<CodeDemo />);
      await user.click(screen.getByRole("tab", { name: "System design" }));
      expect(screen.getByText(/profile page load fast/)).toBeInTheDocument();
    } finally {
      window.history.replaceState = original;
    }
  });
});
