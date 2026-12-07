import { afterEach, describe, expect, it, vi } from "vitest";
import { postJson, sameSitePath } from "./http";

describe("sameSitePath", () => {
  const base = "https://witness.example/auth/";

  it("keeps paths on this site", () => {
    expect(sameSitePath("/app/", base)).toBe("/app/");
    expect(sameSitePath("/app/?tab=runs#latest", base)).toBe("/app/?tab=runs#latest");
  });

  it.each([
    "https://evil.example/",
    "//evil.example/",
    "/\\evil.example/",
    "app/",
    "javascript:alert(1)",
    "",
  ])("refuses %j", (target) => {
    expect(sameSitePath(target, base)).toBeNull();
  });
});

describe("postJson", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("sends JSON with a signal, and credentials only when asked", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    await postJson("/x", { a: 1 }, { credentials: "include" });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init).toMatchObject({ method: "POST", body: '{"a":1}', credentials: "include" });
    expect(init.signal).toBeInstanceOf(AbortSignal);
    await postJson("/x", {});
    expect((fetchMock.mock.calls[1] as [string, RequestInit])[1]).not.toHaveProperty("credentials");
  });

  it("gives up on a request that never answers", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
          }),
      ),
    );
    await expect(postJson("/x", {}, { timeoutMs: 20 })).rejects.toBeDefined();
  });
});
