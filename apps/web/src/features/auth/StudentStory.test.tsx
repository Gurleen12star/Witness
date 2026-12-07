import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StudentStory } from "./StudentStory";
import { BEATS } from "./timeline";

afterEach(() => vi.useRealTimers());

const fakeFrames = () =>
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });

/** Plays the story forward in ordinary 16 ms frames. */
function play(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

describe("StudentStory", () => {
  it("tells the whole story by itself, with no buttons to switch moments", () => {
    fakeFrames();
    render(<StudentStory />);
    expect(screen.getByRole("img")).toHaveAccessibleName(/before and after Witness/);
    expect(screen.queryByRole("button", { name: /Witness/ })).not.toBeInTheDocument();
    expect(screen.getByText("Before Witness.")).toBeInTheDocument();

    play(BEATS.before + BEATS.change + 200);
    expect(screen.getByText("After Witness.")).toBeInTheDocument();

    play(BEATS.after + BEATS.rewind + 200);
    expect(screen.getByText("Before Witness.")).toBeInTheDocument();
  });

  it("can be paused and played again", async () => {
    fakeFrames();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<StudentStory />);
    await user.click(screen.getByRole("button", { name: "Pause the story" }));
    play(BEATS.before + BEATS.change + 500);
    expect(screen.getByText("Before Witness.")).toBeInTheDocument();
    expect(screen.getByRole("img")).toHaveAttribute("data-paused", "true");

    await user.click(screen.getByRole("button", { name: "Play the story" }));
    play(BEATS.before + BEATS.change + 500);
    expect(screen.getByText("After Witness.")).toBeInTheDocument();
  });
});
