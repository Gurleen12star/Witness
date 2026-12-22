import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createHarness, type Harness } from "../test/harness.js";
import { limit } from "./rate-limit.js";
import { sweepExpired } from "./housekeeping.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(async () => {
  await h.close();
});

describe("sweepExpired", () => {
  it("removes expired rate-limit counters and keeps live ones", async () => {
    const now = new Date("2026-12-22T10:00:00Z");
    await limit(h.db, "old", { max: 5, windowSeconds: 60 }, new Date("2026-12-22T09:00:00Z"));
    await limit(h.db, "live", { max: 5, windowSeconds: 3600 }, now);
    const removed = await sweepExpired(h.db, now);
    expect(removed.rate_limits).toBe(1);
    const left = await h.db.selectFrom("rate_limits").select("key").execute();
    expect(left.map((row) => row.key)).toEqual(["live"]);
  });
  it("is safe to run again and on empty tables", async () => {
    const removed = await sweepExpired(h.db, new Date("2026-12-22T10:00:00Z"));
    expect(Object.values(removed).every((count) => count === 0)).toBe(true);
  });
});
