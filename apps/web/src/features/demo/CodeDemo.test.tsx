import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { CodeDemo } from "./CodeDemo";

afterEach(() => window.history.replaceState(null, "", "/"));

describe("CodeDemo", () => {
  it("starts on web development with an empty line to fill", () => {
    render(<CodeDemo />);
    expect(screen.getByRole("tab", { name: "Web dev" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("Line 5: type the missing code")).toHaveValue("");
  });

  it("runs the student's line and explains a mistake", async () => {
    const user = userEvent.setup();
    render(<CodeDemo />);
    await user.type(screen.getByLabelText("Line 5: type the missing code"), "total = price");
    await user.click(screen.getByRole("button", { name: "Run code" }));
    expect(screen.getByText("Line 5 needs a fix.")).toBeInTheDocument();
    expect(screen.getByText("Total: ₹99")).toBeInTheDocument();
  });

  it("gives hints one step at a time, then credits the student", async () => {
    const user = userEvent.setup();
    render(<CodeDemo />);
    await user.click(screen.getByRole("button", { name: "Get a hint (3 left)" }));
    expect(screen.getByText(/Hint 1 of 3: A nudge/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Get a hint (2 left)" }));
    expect(screen.getByText(/Hint 2 of 3: The shape/)).toBeInTheDocument();

    await user.type(
      screen.getByLabelText("Line 5: type the missing code"),
      "total += price;{Enter}",
    );
    expect(screen.getByText("It works.")).toBeInTheDocument();
    expect(screen.getByText(/Written by you, with 2 hints/)).toBeInTheDocument();
  });

  it("keeps each track's attempt when switching, and records the track in the URL", async () => {
    const user = userEvent.setup();
    render(<CodeDemo />);
    await user.type(screen.getByLabelText("Line 5: type the missing code"), "total");
    await user.click(screen.getByRole("tab", { name: "Data" }));
    expect(window.location.search).toBe("?track=data");
    expect(screen.getByText(/Find which city has the most orders/)).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Web dev" }));
    expect(screen.getByLabelText("Line 5: type the missing code")).toHaveValue("total");
  });

  it("moves between tracks with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<CodeDemo />);
    screen.getByRole("tab", { name: "Web dev" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "AI/ML" })).toHaveFocus();
    expect(screen.getByText(/average marks of a class/)).toBeInTheDocument();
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
