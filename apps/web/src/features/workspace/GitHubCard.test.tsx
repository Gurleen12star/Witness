import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GitHubCard } from "./GitHubCard";
import type { GitHubStatus, LearnSource } from "./source";

function sourceWith(status: GitHubStatus) {
  const github = {
    status: vi.fn(() => Promise.resolve(status)),
    connectUrl: () => "https://api.witness.test/github/connect",
    chooseRepo: vi.fn(() =>
      Promise.resolve({
        fullName: "asha/witness-work",
        url: "https://github.com/asha/witness-work",
      }),
    ),
    disconnect: vi.fn(() => Promise.resolve()),
    push: vi.fn(),
  };
  return { source: { github } as unknown as LearnSource, github };
}

const off = { available: true, connected: false, login: null, repo: null };

describe("the GitHub card", () => {
  it("says what an account brings where GitHub isn't available", async () => {
    render(<GitHubCard source={sourceWith({ ...off, available: false }).source} />);
    expect(await screen.findByText(/With a Witness account/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("links to connecting GitHub", async () => {
    render(<GitHubCard source={sourceWith(off).source} />);
    expect(await screen.findByRole("link", { name: "Connect GitHub" })).toHaveAttribute(
      "href",
      "https://api.witness.test/github/connect",
    );
  });

  it("makes the repository once connected, then shows where tests go", async () => {
    const user = userEvent.setup();
    const { source, github } = sourceWith({ ...off, connected: true, login: "asha" });
    render(<GitHubCard source={source} />);
    const name = await screen.findByLabelText("Repository name");
    expect(name).toHaveValue("witness-work");
    github.status.mockResolvedValue({
      ...off,
      connected: true,
      login: "asha",
      repo: { fullName: "asha/witness-work", url: "https://github.com/asha/witness-work" },
    });
    await user.click(screen.getByRole("button", { name: "Make my repository" }));
    expect(github.chooseRepo).toHaveBeenCalledWith("witness-work");
    expect(await screen.findByRole("link", { name: "asha/witness-work" })).toHaveAttribute(
      "href",
      "https://github.com/asha/witness-work",
    );
  });
});
