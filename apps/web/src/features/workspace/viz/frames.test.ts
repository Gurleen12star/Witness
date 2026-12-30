import { describe, expect, it } from "vitest";
import { filmFor } from "./frames";

const list = [4, 9, 1, 7, 3, 8];
const last = (course: string, id: string, args: Parameters<typeof filmFor>[2]) =>
  filmFor(course, id, args)?.frames.at(-1);

describe("the films of a problem's example", () => {
  it("walk every pattern to its end, and say something at each step", () => {
    for (const course of [
      "dsa_arrays",
      "dsa_pointers",
      "dsa_search",
      "dsa_stacks",
      "dsa_hashing",
      "dsa_heaps",
      "dsa_dp",
      "dsa_lists",
      "dsa_recursion",
      "dsa_greedy",
      "dsa_strings",
      "os",
    ]) {
      const film = filmFor(course, "x", [list]);
      expect(film?.frames.length, course).toBeGreaterThan(1);
      for (const frame of film?.frames ?? []) expect(frame.say.length, course).toBeGreaterThan(10);
    }
  });

  it("work out what they show", () => {
    expect(last("dsa_arrays", "range-sum", [list])?.say).toContain("32 − 4 = 28");
    expect(last("dsa_heaps", "x", [list])?.nodes?.[0]?.text).toBe("1");
    expect(last("dsa_dp", "x", [[2, -5, 4]])?.rows[1]?.cells.map((cell) => cell.text)).toEqual([
      "2",
      "-3",
      "4",
    ]);
    expect(last("dsa_search", "x", [list])?.rows[0]?.cells.some((c) => c.tone === "hit")).toBe(
      true,
    );
    expect(last("dsa_bits", "x", [13])?.side?.items).toEqual(["3"]);
    expect(last("dsa_trees", "x", [[5, 3, null, 1]])?.nodes).toHaveLength(3);
    expect(
      filmFor("dsa_graphs", "x", [
        [
          [1, 0],
          [0, 1],
        ],
      ])?.frames,
    ).toHaveLength(3);
  });

  it("show nothing when the input is too long or isn't a list", () => {
    expect(filmFor("dsa_arrays", "x", [Array.from({ length: 40 }, (_, i) => i)])).toBeNull();
    expect(filmFor("dsa_basics", "x", [7])).toBeNull();
    expect(filmFor("dsa_strings", "x", ["a b c"])).toBeNull();
  });
});
