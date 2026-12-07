import { render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "@/components/errors/ErrorBoundary";
import { lazyWithRetry, reloadOnce } from "./lazy";

const Loaded = () => <p>loaded</p>;
const noReload = () => false;

describe("lazyWithRetry", () => {
  it("tries a failed chunk again before giving up", async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error("Failed to fetch dynamically imported module"))
      .mockResolvedValue({ default: Loaded });
    const Lazy = lazyWithRetry(load, { delayMs: 1, reload: noReload });
    render(
      <Suspense>
        <Lazy />
      </Suspense>,
    );
    expect(await screen.findByText("loaded")).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("reloads the page once the retries run out", async () => {
    const load = vi.fn().mockRejectedValue(new Error("gone"));
    const reload = vi.fn(() => true);
    const Lazy = lazyWithRetry(load, { retries: 1, delayMs: 1, reload });
    render(
      <ErrorBoundary where="test" fallback={<p>fallback</p>}>
        <Suspense fallback={<p>waiting</p>}>
          <Lazy />
        </Suspense>
      </ErrorBoundary>,
    );
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce());
    expect(screen.queryByText("fallback")).not.toBeInTheDocument();
  });

  it("hands the error to the nearest boundary when it can't reload", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const load = vi.fn().mockRejectedValue(new Error("offline"));
    const Lazy = lazyWithRetry(load, { retries: 1, delayMs: 1, reload: noReload });
    render(
      <ErrorBoundary where="test" fallback={<p>fallback</p>}>
        <Suspense>
          <Lazy />
        </Suspense>
      </ErrorBoundary>,
    );
    expect(await screen.findByText("fallback")).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });
});

describe("reloadOnce", () => {
  const reload = vi.fn();

  beforeEach(() => {
    window.sessionStorage.clear();
    reload.mockClear();
    vi.stubGlobal("location", { ...window.location, reload });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("reloads once, then not again within a minute", () => {
    expect(reloadOnce(1_000_000)).toBe(true);
    expect(reloadOnce(1_030_000)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reloadOnce(1_070_000)).toBe(true);
  });

  it("doesn't reload when storage is unavailable, so it can never loop", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(reloadOnce()).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
