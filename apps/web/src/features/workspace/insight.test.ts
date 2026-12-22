import { describe, expect, it } from "vitest";
import { diagnose, paceOf, ticks, timeline } from "./insight";

const fail = (expected: string, got: string) => ({ label: "a test", passed: false, expected, got });

describe("diagnose", () => {
  it.each([
    [fail("5", "undefined"), "no-return"],
    [fail("5", "None"), "no-return"],
    [fail("5", "TypeError: x is not a function"), "crashed"],
    [fail("5", "'5'"), "wrong-type"],
    [fail("5", "[5]"), "wrong-type"],
    [fail("5", "4"), "off-by-one"],
    [fail("5", "6"), "off-by-one"],
    [fail("[1, 2, 3]", "[3, 2, 1]"), "order"],
    [fail("[1, 2, 3]", "[1, 2]"), "partial"],
    [fail('"a b"', '"a  b"'), "spacing"],
    [fail('"Hello"', '"hello"'), "case"],
    [fail("10", "20"), "value"],
  ] as const)("reads %j as %s", (result, kind) => {
    expect(diagnose(result).kind).toBe(kind);
  });

  it("says only that a hidden test failed", () => {
    const found = diagnose({ label: "x", passed: false, hidden: true, got: "4", expected: "5" });
    expect(found.kind).toBe("hidden");
    expect(found.tip).not.toContain("4");
  });

  it("never offers code", () => {
    for (const result of [fail("5", "undefined"), fail("[1]", "[2]"), fail("a", "b")]) {
      expect(diagnose(result).tip).not.toMatch(/[{};]|=>|def \w/);
    }
  });
});

describe("paceOf", () => {
  it("compares with the usual time", () => {
    expect(paceOf(5 * 60, "easy").tone).toBe("quick");
    expect(paceOf(15 * 60, "easy").tone).toBe("steady");
    expect(paceOf(60 * 60, "easy").tone).toBe("long");
  });
});

describe("timeline", () => {
  it("orders oldest first and counts minutes from the first", () => {
    const points = timeline([
      { id: "b", createdAt: "2026-01-01T10:10:00Z", points: 80, passed: true },
      { id: "a", createdAt: "2026-01-01T10:00:00Z", points: null, passed: false },
    ]);
    expect(points.map((p) => [p.id, p.minute, p.points, p.attempt])).toEqual([
      ["a", 0, 0, 1],
      ["b", 10, 80, 2],
    ]);
  });
  it("is empty for no submissions", () => expect(timeline([])).toEqual([]));
});

describe("ticks", () => {
  it("makes round steps", () => {
    expect(ticks(100)).toEqual([0, 25, 50, 75, 100]);
    expect(ticks(300)).toEqual([0, 100, 200, 300]);
    expect(ticks(0)).toEqual([0]);
  });
});
