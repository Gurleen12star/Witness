import { afterEach, describe, expect, it, vi } from "vitest";
import { isValidEmail, requestEarlyAccess } from "./early-access";

describe("isValidEmail", () => {
  it("accepts normal addresses and rejects malformed ones", () => {
    expect(isValidEmail("student@college.edu.in")).toBe(true);
    expect(isValidEmail("  student@college.in  ")).toBe(true);
    expect(isValidEmail("student@college")).toBe(false);
    expect(isValidEmail("not an email")).toBe(false);
  });
});

describe("requestEarlyAccess", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("posts the trimmed email as JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchMock);
    await requestEarlyAccess("https://example.test/signup", " a@b.co ");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.test/signup",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ email: "a@b.co" }) }),
    );
  });

  it("throws when the endpoint rejects the request", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    await expect(requestEarlyAccess("https://example.test/signup", "a@b.co")).rejects.toThrow();
  });
});
