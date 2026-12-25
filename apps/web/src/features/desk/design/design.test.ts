import { DESIGN_CARDS, DESIGN_SECTION_IDS, loadDesign } from "@witness/content/designs";
import { EMPTY_BOARD } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { scoreDesign } from "./design-score";
import { bestShare, NO_WORK, readDesigns } from "./design-store";

describe("the design room", () => {
  it("gives a perfect answer full marks and an empty one none, on every problem", async () => {
    expect(DESIGN_CARDS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(DESIGN_CARDS.map((card) => card.id)).size).toBe(DESIGN_CARDS.length);
    for (const { id } of DESIGN_CARDS) {
      const design = await loadDesign(id);
      if (!design) throw new Error(`${id} isn't there`);
      const perfect = scoreDesign(design, design.model, {
        sheet: Object.fromEntries(DESIGN_SECTION_IDS.map((s) => [s, design.sheet[s].model])),
        whys: design.whys.map((why) => why.model),
        tries: [],
      });
      expect(perfect.share, id).toBeCloseTo(1);
      expect(perfect.next, id).toEqual([]);
      const empty = scoreDesign(design, EMPTY_BOARD, NO_WORK);
      expect(empty.share, id).toBe(0);
      expect(empty.strengths, id).toEqual([]);
      expect(empty.next.length, id).toBe(3);
    }
  });
  it("survives a broken store", () => {
    expect(readDesigns("nonsense")).toEqual({});
    expect(readDesigns("[1]")).toEqual({});
    const read = readDesigns(
      JSON.stringify({
        a: { sheet: { must: "x", numbers: 3 }, whys: ["y", null], tries: [{ at: "t", share: 9 }] },
        b: null,
      }),
    );
    expect(read).toEqual({ a: { sheet: { must: "x" }, whys: ["y", ""], tries: [] } });
    expect(bestShare(read.a)).toBeNull();
  });
});
