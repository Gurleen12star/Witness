import { describe, expect, it } from "vitest";
import { isOverText, type CaretDocument } from "./text-hit";

/** A document whose caret hit-test returns the given node, with text boxes at the given rects. */
function fakeDocument(
  node: Node | null,
  rects: { left: number; right: number; top: number; bottom: number }[],
) {
  return {
    caretRangeFromPoint: () => (node ? ({ startContainer: node } as unknown as Range) : null),
    createRange: () =>
      ({
        selectNodeContents: () => {},
        getClientRects: () => rects,
      }) as unknown as Range,
  } as unknown as CaretDocument;
}

describe("isOverText", () => {
  const word = document.createTextNode("Witness");
  const box = { left: 10, right: 90, top: 20, bottom: 40 };

  it("is true on the letters", () => {
    expect(isOverText(50, 30, fakeDocument(word, [box]))).toBe(true);
  });

  it("is false beside the text, even inside the same element", () => {
    expect(isOverText(150, 30, fakeDocument(word, [box]))).toBe(false);
  });

  it("is false for whitespace-only text and for non-text nodes", () => {
    expect(isOverText(50, 30, fakeDocument(document.createTextNode("   "), [box]))).toBe(false);
    expect(isOverText(50, 30, fakeDocument(document.createElement("div"), [box]))).toBe(false);
    expect(isOverText(50, 30, fakeDocument(null, []))).toBe(false);
  });
});
