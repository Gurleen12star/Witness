import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { algorithm } from "./experiment";
import { LabManual } from "./LabManual";

describe("LabManual", () => {
  it("walks a student through writing the whole practical, unlocking each part in turn", async () => {
    const user = userEvent.setup();
    render(<LabManual />);
    const nav = screen.getByRole("navigation", { name: "Parts of the practical file" });
    expect(within(nav).getByRole("button", { name: /Algorithm/ })).toBeDisabled();

    // Aim: a wrong word gets a nudge back to the problem.
    await user.click(screen.getByRole("button", { name: "Python" }));
    await user.click(screen.getByRole("button", { name: "average" }));
    expect(screen.getByText(/Read the problem on the left again/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "largest" }));
    await user.click(screen.getByRole("button", { name: "Next: Algorithm" }));

    // Algorithm: tapping out of order explains what has to come first.
    await user.click(screen.getByRole("button", { name: "Stop." }));
    expect(screen.getByText(/Every algorithm begins the same way/)).toBeInTheDocument();
    for (const step of algorithm) await user.click(screen.getByRole("button", { name: step.text }));
    expect(screen.getByText(/All seven steps, in order/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next: Flowchart" }));

    // Flowchart: the right shape for each dashed box.
    await user.click(screen.getByRole("button", { name: /^Rectangle/ }));
    expect(screen.getByText(/A rectangle is for: work something out/)).toBeInTheDocument();
    for (const shape of [/^Parallelogram/, /^Diamond/, /^Oval/]) {
      await user.click(screen.getByRole("button", { name: shape }));
    }
    expect(screen.getByText(/Your flowchart is complete/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next: Program" }));

    // Program: the Python version, because the aim chose Python.
    expect(screen.getByText("elif").closest("pre")).toHaveTextContent("a = int(input())");
    await user.click(screen.getByRole("button", { name: "b < c" }));
    expect(screen.getByText(/picks b when it is smaller/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "b > c" }));
    await user.click(screen.getByRole("button", { name: "Next: Output and result" }));

    // Output and result.
    const a = screen.getByLabelText("a");
    await user.clear(a);
    await user.type(a, "1.5");
    expect(screen.getByRole("button", { name: "Run" })).toBeDisabled();
    expect(a).toHaveAccessibleDescription(/whole numbers/i);
    await user.clear(a);
    await user.type(a, "99");
    expect(a).not.toHaveAttribute("aria-invalid");
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(screen.getByText("Largest is 99", { selector: "pre" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /written, run and its output verified/ }));

    const file = screen.getByRole("article", { name: "Your practical file" });
    expect(file).toHaveTextContent(
      "To write a program in Python to find the largest of three numbers.",
    );
    expect(file).toHaveTextContent("elif b > c:");
    expect(file).toHaveTextContent("Largest is 99");
    expect(screen.getByRole("link", { name: "Upload your own lab manual" })).toBeInTheDocument();
  });
});
