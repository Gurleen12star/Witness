import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StudentStory } from "./StudentStory";

afterEach(() => vi.useRealTimers());

describe("StudentStory", () => {
  it("plays from before to after by itself, describing each moment", () => {
    vi.useFakeTimers();
    render(<StudentStory />);
    expect(screen.getByRole("img", { name: /^Before Witness/ })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(4600));
    expect(screen.getByRole("img", { name: /^After Witness/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "After Witness" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("stays on the moment the visitor picks", () => {
    vi.useFakeTimers();
    render(<StudentStory />);
    act(() => screen.getByRole("button", { name: "After Witness" }).click());
    act(() => vi.advanceTimersByTime(20_000));
    expect(screen.getByRole("img", { name: /^After Witness/ })).toBeInTheDocument();
  });
});
