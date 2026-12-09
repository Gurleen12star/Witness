import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { GitTerminal } from "./GitTerminal";

describe("the Git terminal", () => {
  it("runs what the student types and ticks the goals off", async () => {
    const user = userEvent.setup();
    render(
      <GitTerminal
        prompt="Make your first commit."
        files={{ "index.html": "<h1>Hi</h1>" }}
        goals={[
          { kind: "initialised", label: "Start a repository" },
          { kind: "commits", label: "Make your first commit", min: 1 },
        ]}
      />,
    );
    const command = screen.getByLabelText("Command");
    await user.type(command, "git status{Enter}");
    expect(screen.getByRole("log")).toHaveTextContent("fatal: not a git repository");
    await user.type(command, "git init{Enter}");
    expect(screen.getByText(/Start a repository/)).toHaveTextContent("(done)");
    await user.type(command, "git add .{Enter}");
    await user.type(command, 'git commit -m "First"{Enter}');
    expect(screen.getByRole("log")).toHaveTextContent("(root-commit)");
    expect(screen.getByRole("status")).toHaveTextContent("Done.");
    // Up brings back the last command.
    await user.type(command, "{ArrowUp}");
    expect(command).toHaveValue('git commit -m "First"');
    await user.clear(command);
    await user.type(command, "clear{Enter}");
    expect(screen.getByRole("log")).toHaveTextContent("Type a command");
  });

  it("opens with the history its setup made", () => {
    render(
      <GitTerminal
        prompt="Look at the history."
        files={{ "index.html": "<h1>Hi</h1>" }}
        setup={["git init", "git add .", 'git commit -m "Start"']}
        goals={[{ kind: "commits", label: "Two commits", min: 2 }]}
      />,
    );
    expect(screen.getByText("~/project (main)")).toBeInTheDocument();
    expect(screen.getByText(/Two commits/)).toHaveTextContent("(not yet)");
  });
});
