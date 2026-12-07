import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reportError, resetErrorReports } from "./errors";

describe("reportError", () => {
  const beacon = vi.fn(() => true);

  beforeEach(() => {
    resetErrorReports();
    beacon.mockClear();
    vi.stubGlobal("navigator", { ...navigator, sendBeacon: beacon });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("does nothing without an endpoint", () => {
    reportError(new Error("boom"), { where: "test" }, undefined);
    expect(beacon).not.toHaveBeenCalled();
  });

  it("sends what failed, where, and on which page", () => {
    reportError(new TypeError("boom"), { where: "section:paths" }, "/errors");
    expect(beacon).toHaveBeenCalledOnce();
    const [url, body] = beacon.mock.calls[0] as unknown as [string, string];
    expect(url).toBe("/errors");
    expect(JSON.parse(body)).toMatchObject({
      name: "TypeError",
      message: "boom",
      where: "section:paths",
      path: window.location.pathname,
    });
  });

  it("sends each distinct error once and stops after ten", () => {
    reportError(new Error("same"), { where: "a" }, "/errors");
    reportError(new Error("same"), { where: "a" }, "/errors");
    expect(beacon).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 20; i += 1) reportError(new Error(`e${i}`), { where: "a" }, "/errors");
    expect(beacon).toHaveBeenCalledTimes(10);
  });

  it("describes values that aren't errors and cuts long messages", () => {
    reportError("x".repeat(2000), { where: "a" }, "/errors");
    const body = JSON.parse((beacon.mock.calls[0] as unknown as [string, string])[1]);
    expect(body.name).toBe("NonError");
    expect(body.message).toHaveLength(500);
  });

  it("never throws, even when sending does", () => {
    beacon.mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => reportError(new Error("boom"), { where: "a" }, "/errors")).not.toThrow();
  });
});
