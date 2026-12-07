import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { createBreachCheck } from "./pwned.js";

const sha1 = (text: string) => createHash("sha1").update(text).digest("hex").toUpperCase();

describe("breach check", () => {
  it("sends only the first five characters of the hash, and finds a match in the rest", async () => {
    const digest = sha1("password1");
    const fetchMock = vi.fn((_url: string) =>
      Promise.resolve(
        new Response(`0000000000000000000000000000000000A:0\r\n${digest.slice(5)}:2413945\r\n`),
      ),
    );
    const check = createBreachCheck({ fetch: fetchMock as unknown as typeof fetch });
    expect(await check("password1")).toBe(true);
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe(`https://api.pwnedpasswords.com/range/${digest.slice(0, 5)}`);
    expect(url).not.toContain(digest.slice(5));
  });

  it("ignores padding entries with a count of zero", async () => {
    const digest = sha1("padding-only");
    const check = createBreachCheck({
      fetch: (() =>
        Promise.resolve(new Response(`${digest.slice(5)}:0`))) as unknown as typeof fetch,
    });
    expect(await check("padding-only")).toBe(false);
  });

  it("lets sign-up continue when the service is down or slow", async () => {
    const down = createBreachCheck({
      fetch: (() => Promise.reject(new Error("offline"))) as unknown as typeof fetch,
    });
    expect(await down("anything")).toBe(false);
    const error = createBreachCheck({
      fetch: (() => Promise.resolve(new Response("", { status: 503 }))) as unknown as typeof fetch,
    });
    expect(await error("anything")).toBe(false);
  });
});
