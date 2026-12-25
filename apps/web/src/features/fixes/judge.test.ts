import { flowOf, loadFixes, piecesOf, withLine } from "@witness/content/fixes";
import { describe, expect, it } from "vitest";
import { judge, scoreFor, versionFor } from "./judge";

describe("a quick fix", () => {
  it("takes the lesson's line however it's spaced, and any other line that does the same", async () => {
    const all = await loadFixes("dsa_arrays");
    const fix = all.find(
      (one) => one.kind === "write" && one.title === "Best profit from one purchase and one sale",
    );
    if (!fix) throw new Error("The textbook's best profit has no quick fix");
    const version = versionFor(fix, "cpp");
    expect(version.language).toBe("cpp");
    expect((await judge(version, "cheapest=min(cheapest,price)")).right).toBe(true);
    expect((await judge(version, "if (price < cheapest) cheapest = price;")).right).toBe(true);
    const wrong = await judge(version, "cheapest = max(cheapest, price);");
    expect(wrong.right).toBe(false);
    expect(wrong.trace?.steps.length).toBeGreaterThan(3);
    const broken = await judge(version, "cheapest = ;");
    expect(broken.why).toMatch(/Line \d+/);
  });
  it("shows the program as boxes and the line's pieces in another order", () => {
    const code = "a = [1, 2]\nfor x in a:\n    if x > 1:\n        print(x)";
    expect(flowOf(code, "python").map((box) => box.kind)).toEqual([
      "data",
      "loop",
      "check",
      "output",
    ]);
    expect(piecesOf("total += x").sort()).toEqual(["+=", "total", "x"]);
    expect(
      withLine({ language: "python", code, line: 2, out: "2" }, "if x == 2:").split("\n")[2],
    ).toBe("    if x == 2:");
  });
  it("counts down with hints and tries, and never to nothing", () => {
    expect(scoreFor(0, 0)).toBe(100);
    expect(scoreFor(3, 9)).toBe(20);
  });
});
