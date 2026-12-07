import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CampusMap } from "./CampusMap";

describe("CampusMap", () => {
  it("shows the student exactly the AI help the faculty allows", async () => {
    const user = userEvent.setup();
    render(<CampusMap />);
    // The wide layout and the list both render here; check the first.
    const [faculty] = screen.getAllByRole("group", { name: "AI help in this lab" });
    if (!faculty) throw new Error("No AI help setting");
    expect(within(faculty).getByRole("button", { name: "Hints" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getAllByText("Once curr moves on, what should it point back to?"),
    ).not.toHaveLength(0);

    await user.click(within(faculty).getByRole("button", { name: "Off" }));
    expect(screen.getAllByText("No AI help in this lab")).not.toHaveLength(0);
    expect(screen.getAllByText("your line")).not.toHaveLength(0);

    await user.click(within(faculty).getByRole("button", { name: "Full help" }));
    expect(screen.getAllByText("curr.next = prev")).not.toHaveLength(0);
    expect(screen.queryByText("your line")).not.toBeInTheDocument();
  });

  it("shows class patterns as counts, never names", () => {
    render(<CampusMap />);
    expect(screen.getAllByText(/Patterns, never names/)).not.toHaveLength(0);
    expect(screen.getAllByText("Lost the rest of the list")).not.toHaveLength(0);
  });
});
