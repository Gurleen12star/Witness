import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useIntentLoading } from "./intent";

describe("loading a tab's code ahead of the click", () => {
  it("loads it once, when the student points at a link that leads there", () => {
    const loaders = { learn: vi.fn(async () => null), practice: vi.fn(async () => null) };
    render(
      <a href="?tab=learn&course=ml">
        <span>Learn</span>
      </a>,
    );
    const { rerender } = renderHook(({ ready }) => useIntentLoading(loaders, ready), {
      initialProps: { ready: false },
    });
    fireEvent.pointerOver(screen.getByText("Learn"));
    expect(loaders.learn).not.toHaveBeenCalled();
    rerender({ ready: true });
    fireEvent.pointerOver(screen.getByText("Learn"));
    fireEvent.pointerOver(screen.getByText("Learn"));
    expect(loaders.learn).toHaveBeenCalledTimes(1);
    expect(loaders.practice).not.toHaveBeenCalled();
  });

  it("tries again after a download failed", async () => {
    const learn = vi.fn(() => Promise.reject(new Error("offline")));
    render(<a href="?tab=learn">Learn</a>);
    renderHook(() => useIntentLoading({ learn }, true));
    fireEvent.pointerOver(screen.getByText("Learn"));
    await Promise.resolve();
    await Promise.resolve();
    fireEvent.pointerOver(screen.getByText("Learn"));
    expect(learn).toHaveBeenCalledTimes(2);
  });
});
