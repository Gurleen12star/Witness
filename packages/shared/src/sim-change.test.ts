import { describe, expect, it } from "vitest";
import { diffHunks, diffLines, placeChange } from "./sim-change.js";

const START = "import x\n\ndef run(q):\n    steps = []\n    # Your turn: the loop goes here.\n";
const LOOP = {
  code: "\n    for _ in range(8):\n        reply = ask(q)\n        result = tools[reply.tool]()\n    return steps\n",
};

describe("placing a change", () => {
  it("starts where the file says it's the student's turn", () => {
    const { after, how } = placeChange(START, LOOP);
    expect(how).toBe("started");
    expect(after).toContain("    steps = []\n    for _ in range(8):");
    expect(after).not.toContain("Your turn");
  });

  it("replaces the lines it repeats", () => {
    const { after } = placeChange(START, LOOP);
    const next = placeChange(after, {
      code: "\n        result = tools[reply.tool]()\n        if result is None:\n            return None\n",
    });
    expect(next.how).toBe("replaced");
    expect(next.after.match(/result = tools/g)).toHaveLength(1);
    expect(next.after).toContain("return steps");
  });

  it("replaces the lines it names", () => {
    const { after } = placeChange(START, LOOP);
    const next = placeChange(after, {
      code: "\n        try:\n            result = tools[reply.tool]()\n        except KeyError:\n            result = None\n",
      replaces: ["result = tools[reply.tool]()"],
    });
    expect(next.how).toBe("replaced");
    expect(next.after).toContain("        reply = ask(q)\n        try:");
  });

  it("adds to the end when there's nowhere better, and does nothing twice", () => {
    const done = placeChange("a = 1\n", { code: "\nprint(total_of_all)\n" });
    expect(done).toEqual({ after: "a = 1\nprint(total_of_all)\n", how: "added" });
    expect(placeChange(done.after, { code: "\nprint(total_of_all)\n" }).how).toBe("already");
  });

  it("stays inside the function it names", () => {
    const two =
      "def a():\n    return []\n\n\ndef b():\n    return []\n\n\ndef c():\n    return []\n";
    const { after } = placeChange(two, {
      code: "\n    return [1]\n",
      replaces: ["return []"],
      within: "b",
    });
    expect(after).toBe(two.replace("def b():\n    return []", "def b():\n    return [1]"));
  });

  it("never swallows work between two lines that are far apart", () => {
    const far = `alpha_one = 1\n${"other = 2\n".repeat(40)}beta_two = 2\n`;
    const { after } = placeChange(far, { code: "\nalpha_one = 1\nmiddle_new = 3\nbeta_two = 2\n" });
    expect(after.match(/other = 2/g)).toHaveLength(40);
  });
});

describe("the difference", () => {
  it("marks added and removed lines", () => {
    expect(diffLines("a\nb\nc", "a\nx\nc")).toEqual([
      { kind: "same", text: "a" },
      { kind: "remove", text: "b" },
      { kind: "add", text: "x" },
      { kind: "same", text: "c" },
    ]);
  });

  it("rebuilds both versions exactly", () => {
    const before = "one\ntwo\nthree\nfour\nfive";
    const after = "zero\none\nthree\n3.5\nfour\nsix";
    const lines = diffLines(before, after);
    const side = (skip: string) =>
      lines
        .filter((line) => line.kind !== skip)
        .map((line) => line.text)
        .join("\n");
    expect(side("add")).toBe(before);
    expect(side("remove")).toBe(after);
  });

  it("shows only what's near a change", () => {
    const long = Array.from({ length: 40 }, (_, i) => `line ${i}`);
    const lines = diffLines(long.join("\n"), long.with(20, "changed").join("\n"));
    const hunks = diffHunks(lines, 2);
    expect(hunks[0]).toBeNull();
    expect(hunks.at(-1)).toBeNull();
    expect(hunks.filter(Boolean)).toHaveLength(6);
  });
});
