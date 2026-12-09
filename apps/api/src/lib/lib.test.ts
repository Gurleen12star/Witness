import { describe, expect, it } from "vitest";
import { ageOn, todayInIndia } from "./clock.js";
import { hashToken, newToken, safeEqual, TOKEN_PATTERN } from "./crypto.js";
import { isUuid, newId } from "./ids.js";
import { createPasswordHasher } from "./passwords.js";

describe("tokens", () => {
  it("are 256-bit URL-safe strings, unique, and stored only as a 32-byte hash", () => {
    const tokens = new Set(Array.from({ length: 1000 }, newToken));
    expect(tokens.size).toBe(1000);
    for (const token of tokens) expect(token).toMatch(TOKEN_PATTERN);
    expect(hashToken(newToken())).toHaveLength(32);
    expect(hashToken("a").equals(hashToken("a"))).toBe(true);
  });

  it("compares secrets safely", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});

describe("ids", () => {
  it("are time-ordered UUIDv7s", () => {
    const ids = Array.from({ length: 50 }, newId);
    expect(ids.every(isUuid)).toBe(true);
    expect([...ids].sort()).toEqual(ids);
    expect(isUuid("not-a-uuid")).toBe(false);
  });
});

describe("ages", () => {
  it("uses the date in India, not UTC", () => {
    // 20:00 UTC on 7 December is already 8 December in India.
    expect(todayInIndia(new Date("2026-12-07T20:00:00Z"))).toBe("2026-12-08");
    expect(todayInIndia(new Date("2026-12-07T18:00:00Z"))).toBe("2026-12-07");
  });

  it("counts whole years, turning a year older on the birthday", () => {
    expect(ageOn("2008-12-08", "2026-12-07")).toBe(17);
    expect(ageOn("2008-12-08", "2026-12-08")).toBe(18);
    expect(ageOn("2008-01-31", "2026-02-01")).toBe(18);
    // Born on 29 February: 18 from 1 March in a non-leap year.
    expect(ageOn("2008-02-29", "2026-02-28")).toBe(17);
    expect(ageOn("2008-02-29", "2026-03-01")).toBe(18);
  });
});

describe("passwords", () => {
  const hasher = createPasswordHasher({ memoryCost: 1024, timeCost: 1, parallelism: 1 });

  it("hashes with Argon2id and verifies only the right password", async () => {
    const stored = await hasher.hash("loops2026");
    expect(stored).toMatch(/^\$argon2id\$/);
    expect(await hasher.verify(stored, "loops2026")).toBe(true);
    expect(await hasher.verify(stored, "Loops2026")).toBe(false);
  });

  it("treats the same text typed two ways as the same password", async () => {
    const composed = "café-2026"; // é as one character
    const decomposed = "café-2026"; // e plus a combining accent
    expect(await hasher.verify(await hasher.hash(composed), decomposed)).toBe(true);
  });

  it("never lets a malformed stored hash through", async () => {
    expect(await hasher.verify("not-a-hash", "anything")).toBe(false);
  });

  it("uses OWASP's Argon2id settings by default", async () => {
    const stored = await createPasswordHasher().hash("loops2026");
    expect(stored).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  });
});

describe("secret box", () => {
  it("seals and opens a secret, and refuses one that was changed", async () => {
    const { secretBox } = await import("./secretbox.js");
    const { randomBytes } = await import("node:crypto");
    const box = secretBox(randomBytes(32).toString("base64"));
    const sealed = box.seal("gho_example");
    expect(sealed.includes(Buffer.from("gho_example"))).toBe(false);
    expect(box.open(sealed)).toBe("gho_example");
    expect(box.seal("gho_example").equals(sealed)).toBe(false);
    const tampered = Buffer.from(sealed);
    tampered[tampered.length - 1] = (tampered[tampered.length - 1] ?? 0) ^ 1;
    expect(() => box.open(tampered)).toThrow();
    expect(() => secretBox(randomBytes(16).toString("base64"))).toThrow(/32 bytes/);
  });
});
