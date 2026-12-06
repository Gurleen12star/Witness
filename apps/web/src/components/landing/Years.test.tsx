import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Years } from "./Years";

describe("Years", () => {
  it("starts on first year and moves the highlight to the year that is clicked", async () => {
    const user = userEvent.setup();
    render(<Years />);
    const first = screen.getByRole("button", { name: "First year" });
    const final = screen.getByRole("button", { name: "Final year" });
    expect(first).toHaveAttribute("aria-pressed", "true");
    expect(final).toHaveAttribute("aria-pressed", "false");

    await user.click(final);
    expect(final).toHaveAttribute("aria-pressed", "true");
    expect(first).toHaveAttribute("aria-pressed", "false");
    expect(final.closest("li")).toHaveAttribute("data-active", "true");
  });

  it("keeps each year a heading that reads as plain text", () => {
    render(<Years />);
    expect(screen.getByRole("heading", { name: "Third year", level: 3 })).toBeInTheDocument();
  });
});
