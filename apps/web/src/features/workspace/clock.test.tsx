import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDLE_MS, useActiveSeconds } from "./clock";
import { useIntegrityWatch } from "./watch";

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const visible = (state: "visible" | "hidden") =>
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);

describe("active time", () => {
  it("counts seconds from where it started, only while the page is in use", () => {
    visible("visible");
    const ticks: number[] = [];
    const { result } = renderHook(() => useActiveSeconds(100, false, (s) => ticks.push(s)));
    act(() => void vi.advanceTimersByTime(3000));
    expect(result.current).toBe(103);
    expect(ticks).toEqual([101, 102, 103]);

    // A hidden tab doesn't count.
    visible("hidden");
    act(() => void vi.advanceTimersByTime(5000));
    expect(result.current).toBe(103);
    visible("visible");

    // Nor does a window that has lost focus.
    vi.spyOn(document, "hasFocus").mockReturnValue(false);
    act(() => void vi.advanceTimersByTime(5000));
    expect(result.current).toBe(103);
  });

  it("stops after the student has been idle, and starts again when they type", () => {
    visible("visible");
    vi.spyOn(document, "hasFocus").mockReturnValue(true);
    const { result } = renderHook(() => useActiveSeconds(0, false));
    act(() => void vi.advanceTimersByTime(IDLE_MS + 5000));
    const stopped = result.current;
    expect(stopped).toBeLessThanOrEqual(IDLE_MS / 1000);
    act(() => void vi.advanceTimersByTime(5000));
    expect(result.current).toBe(stopped);
    act(() => {
      window.dispatchEvent(new Event("keydown"));
      vi.advanceTimersByTime(2000);
    });
    expect(result.current).toBe(stopped + 2);
  });

  it("stops when paused (the task is solved)", () => {
    visible("visible");
    const { result } = renderHook(() => useActiveSeconds(10, true));
    act(() => void vi.advanceTimersByTime(4000));
    expect(result.current).toBe(10);
  });
});

describe("integrity watch", () => {
  it("notes leaving the tab, switching windows and copying the task out, and skips what it's told", () => {
    const signals: string[] = [];
    const { rerender } = renderHook(
      ({ skip }: { skip: "tab_hidden"[] }) =>
        useIntegrityWatch({ enabled: true, skip, onSignal: (kind) => signals.push(kind) }),
      { initialProps: { skip: [] as "tab_hidden"[] } },
    );

    visible("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(signals).toEqual(["tab_hidden"]);

    // The window loses focus while the tab is still showing: another window was used.
    visible("visible");
    vi.spyOn(document, "hasFocus").mockReturnValue(false);
    window.dispatchEvent(new Event("blur"));
    act(() => void vi.advanceTimersByTime(500));
    expect(signals).toEqual(["tab_hidden", "window_blur"]);

    // A hidden tab also blurs the window, which isn't counted twice.
    visible("hidden");
    window.dispatchEvent(new Event("blur"));
    act(() => void vi.advanceTimersByTime(500));
    expect(signals).toHaveLength(2);

    rerender({ skip: ["tab_hidden"] });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(signals).toHaveLength(2);
  });

  it("notes developer tools opening once, and does nothing when it's off", () => {
    visible("visible");
    const signals: string[] = [];
    const { unmount } = renderHook(() =>
      useIntegrityWatch({ enabled: true, onSignal: (kind) => signals.push(kind) }),
    );
    vi.stubGlobal("outerWidth", 1500);
    vi.stubGlobal("innerWidth", 1000);
    act(() => void vi.advanceTimersByTime(2000));
    act(() => void vi.advanceTimersByTime(2000));
    expect(signals).toEqual(["devtools"]);
    unmount();

    const quiet: string[] = [];
    renderHook(() => useIntegrityWatch({ enabled: false, onSignal: (kind) => quiet.push(kind) }));
    act(() => void vi.advanceTimersByTime(4000));
    expect(quiet).toEqual([]);
    vi.unstubAllGlobals();
  });
});
