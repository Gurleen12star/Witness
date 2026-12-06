import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LoopDemo } from "./LoopDemo";

// Play recordings instantly, as for visitors who prefer reduced motion.
vi.mock("@/lib/motion", () => ({ prefersReducedMotion: () => true }));

describe("LoopDemo", () => {
  it("locks later steps until the earlier ones are done", () => {
    render(<LoopDemo />);
    expect(screen.getByRole("button", { name: /Ask why/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("button", { name: /Run checkout\.py/ })).toBeInTheDocument();
  });

  it("goes through the whole loop: run, ask why, understand, defend", async () => {
    const user = userEvent.setup();
    render(<LoopDemo />);

    await user.click(screen.getByRole("button", { name: /Run checkout\.py/ }));
    expect(screen.getByText("Returned 1200.")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Time travel through the run" })).toHaveValue("4");

    await user.click(screen.getByRole("button", { name: "Next: Ask why" }));
    await user.click(screen.getByRole("button", { name: "Why didn't the discount apply?" }));
    expect(screen.getByText(/Python compares text letter by letter/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Line 8: code was lower case" }));
    expect(screen.getByRole("slider", { name: "Time travel through the run" })).toHaveValue("0");

    await user.click(screen.getByRole("button", { name: "Next: Understand" }));
    await user.click(screen.getByRole("button", { name: "1200" }));
    expect(screen.getByText(/line 4 would be True and line 5 would run/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "1080" }));
    await user.click(screen.getByRole("button", { name: 'if code.upper() == "STUDENT10":' }));
    expect(screen.getByText("your fix")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Run it with your fix" }));
    expect(screen.getByText("Returned 1080.0.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next: Defend" }));
    await user.click(
      screen.getByRole("button", { name: /Customers can type the code in any case/ }),
    );
    expect(screen.getByText("Loop complete.")).toBeInTheDocument();
    expect(screen.getAllByLabelText("understood")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Start the loop again" }));
    expect(screen.getByRole("button", { name: /Run checkout\.py/ })).toBeInTheDocument();
  });

  it("asks for the key question before moving on", async () => {
    const user = userEvent.setup();
    render(<LoopDemo />);
    await user.click(screen.getByRole("button", { name: /Run checkout\.py/ }));
    await user.click(screen.getByRole("button", { name: "Next: Ask why" }));
    await user.click(screen.getByRole("button", { name: "Why is the total 1200?" }));
    expect(screen.getByText(/Now ask about the discount itself/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next: Understand" })).not.toBeInTheDocument();
  });
});
