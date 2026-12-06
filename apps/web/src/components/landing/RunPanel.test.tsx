import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RunPanel } from "./RunPanel";

function answer() {
  return document.querySelector("[data-answer]");
}

describe("RunPanel", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("plays the recorded run, then reveals the answer", () => {
    render(<RunPanel />);
    expect(answer()).toHaveClass("opacity-0");

    act(() => vi.advanceTimersByTime(700));
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText("Step 5 of 5")).toBeInTheDocument();
    expect(answer()).toHaveClass("opacity-100");
    expect(screen.getByText("never ran")).toBeInTheDocument();
  });

  it("jumps straight to the answer when motion is reduced", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    render(<RunPanel />);
    act(() => vi.advanceTimersByTime(0));
    expect(answer()).toHaveClass("opacity-100");
  });

  it("highlights the cited line when a citation is focused", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    render(<RunPanel />);
    act(() => vi.advanceTimersByTime(0));
    fireEvent.focus(screen.getByRole("button", { name: "Show line 4 in the code" }));
    const line4 = screen
      .getByText('if code == "STUDENT10":', { exact: false })
      .closest("span.flex");
    expect(line4).toHaveClass("bg-signal-soft");
  });
});
