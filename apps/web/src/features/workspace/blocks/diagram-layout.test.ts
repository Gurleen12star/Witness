import type { DiagramEdge, DiagramNode } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { layoutDiagram } from "./diagram-layout";

const box = (id: string, shape: DiagramNode["shape"] = "box"): DiagramNode => ({
  id,
  text: id,
  shape,
});
const edge = (from: string, to: string, label?: string): DiagramEdge => ({
  from,
  to,
  ...(label ? { label } : {}),
});

describe("where a diagram's boxes and arrows go", () => {
  // Two questions, and a "yes" of the first that goes past the second one.
  const nodes = [
    box("Start"),
    box("First?", "choice"),
    box("Second?", "choice"),
    box("Yes"),
    box("No"),
  ];
  const edges = [
    edge("Start", "First?"),
    edge("First?", "Yes", "yes"),
    edge("First?", "Second?", "no"),
    edge("Second?", "Yes", "yes"),
    edge("Second?", "No", "no"),
  ];

  for (const across of [true, false]) {
    const name = across ? "across" : "down";
    it(`${name}: keeps every box apart from the others`, () => {
      const { boxes } = layoutDiagram(nodes, edges, across);
      boxes.forEach((a, i) =>
        boxes.slice(i + 1).forEach((b) => {
          const apart =
            a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
          expect(apart, `${a.id} and ${b.id}`).toBe(true);
        }),
      );
    });

    it(`${name}: draws every arrow, and writes its word inside the picture`, () => {
      const { lines, left, width, height } = layoutDiagram(nodes, edges, across);
      expect(lines).toHaveLength(edges.length);
      for (const line of lines.filter((entry) => entry.label)) {
        expect(line.tx).toBeGreaterThan(left);
        expect(line.tx).toBeLessThan(left + width);
        expect(line.ty).toBeLessThan(height);
      }
    });

    it(`${name}: takes a loop round the outside`, () => {
      const loop = [edge("Start", "Yes"), edge("Yes", "No"), edge("No", "Start", "again")];
      const plain = layoutDiagram(
        nodes.slice(0, 1).concat(box("Yes"), box("No")),
        loop.slice(0, 2),
        across,
      );
      const looped = layoutDiagram(nodes.slice(0, 1).concat(box("Yes"), box("No")), loop, across);
      const side = across ? "height" : "width";
      expect(looped[side]).toBeGreaterThan(plain[side]);
    });
  }
});
