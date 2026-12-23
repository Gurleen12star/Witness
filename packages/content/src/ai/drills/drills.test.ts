import { describe, expect, it } from "vitest";
import {
  BUG_DRILLS,
  CONCEPT_DRILLS,
  DRILLS,
  DRILL_TOPICS,
  GRAPH_DRILLS,
  HAND_DRILLS,
  PAPER_STYLES,
  markHand,
  paper,
  rngOf,
} from "./index.js";

describe("the drills", () => {
  it("have ids of their own and known topics", () => {
    expect(new Set(DRILLS.map((d) => d.id)).size).toBe(DRILLS.length);
    for (const drill of DRILLS) expect(DRILL_TOPICS[drill.topic]).toBeDefined();
  });
  it("offer different options, an answer among them, and a reason", () => {
    for (const drill of [...GRAPH_DRILLS, ...CONCEPT_DRILLS, ...BUG_DRILLS]) {
      expect(new Set(drill.options).size, drill.id).toBe(drill.options.length);
      expect(drill.options[drill.answer], drill.id).toBeDefined();
      expect(drill.why.length, drill.id).toBeGreaterThan(40);
    }
  });
  it("don't give the answer away by its place", () => {
    const places = [...GRAPH_DRILLS, ...CONCEPT_DRILLS, ...BUG_DRILLS].map((d) => d.answer);
    for (const place of [0, 1, 2, 3]) {
      const share = places.filter((p) => p === place).length / places.length;
      expect(share).toBeGreaterThan(0.1);
      expect(share).toBeLessThan(0.45);
    }
  });
  it("point at a real line of short programs, not at a comment", () => {
    expect(BUG_DRILLS.length).toBeGreaterThanOrEqual(30);
    for (const { id, code, line } of BUG_DRILLS) {
      const lines = code.split("\n");
      expect(lines.length, id).toBeLessThanOrEqual(12);
      expect(lines[line - 1]?.trim(), id).toMatch(/^[^#\s]/);
      for (const text of lines) expect(text.length, `${id}: ${text}`).toBeLessThanOrEqual(76);
    }
  });
  it("draw charts from finite numbers, with a description", () => {
    for (const { chart, id } of GRAPH_DRILLS) {
      expect(chart.alt.length, id).toBeGreaterThan(40);
      for (const series of chart.series)
        for (const [x, y] of series.points)
          expect(Number.isFinite(x) && Number.isFinite(y), id).toBe(true);
    }
  });
});

describe("working out by hand", () => {
  for (const drill of HAND_DRILLS)
    it(`${drill.id} makes sound numbers for any seed`, () => {
      const asked = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const question = drill.make(rngOf(seed));
        asked.add(question.ask);
        const text = [question.ask, ...question.steps].join(" ");
        expect(Number.isFinite(question.answer), text).toBe(true);
        expect(text).not.toMatch(/NaN|undefined|Infinity|--/);
        expect(question.steps.length).toBeGreaterThanOrEqual(2);
        expect(markHand(String(question.answer), question), text).toBe(true);
        // The last step must arrive at the answer it's marked against.
        const last = question.steps.at(-1)?.replace(/(?<=\d),(?=\d{3})/g, "") ?? "";
        expect(last, text).toContain(String(Math.abs(question.answer)));
      }
      expect(asked.size).toBeGreaterThanOrEqual(3);
    });
  it("accepts the ways people write numbers, and tells nonsense from a wrong answer", () => {
    const question = { ask: "", answer: 1200, within: 0.5, digits: 0, steps: [] };
    for (const text of ["1200", " 1,200 ", "₹1200", "1200.0"])
      expect(markHand(text, question)).toBe(true);
    expect(markHand("1300", question)).toBe(false);
    for (const text of ["", "abc", "1.2.3", "12e2"]) expect(markHand(text, question)).toBeNull();
    expect(markHand("0,75", { ...question, answer: 0.75, within: 0.015 })).toBe(true);
    expect(markHand("45%", { ...question, answer: 45 })).toBe(true);
  });
});

describe("the papers", () => {
  it("are complete, the same each time, and without repeats inside", () => {
    for (const style of PAPER_STYLES)
      for (let n = 1; n <= style.papers; n++) {
        const one = paper(style.id, n);
        const size = Object.values(style.mix).reduce<number>((sum, k) => sum + k, 0);
        expect(one?.items.length, `${style.id} ${n}`).toBe(size);
        expect(new Set(one?.items.map((item) => item.id)).size).toBe(size);
        expect(JSON.stringify(paper(style.id, n))).toBe(JSON.stringify(one));
      }
  });
  it("differ from their neighbours", () => {
    for (const style of PAPER_STYLES)
      for (let n = 2; n <= style.papers; n++)
        expect(JSON.stringify(paper(style.id, n)?.items)).not.toBe(
          JSON.stringify(paper(style.id, n - 1)?.items),
        );
  });
  it("on one subject ask about that subject", () => {
    for (let n = 1; n <= 20; n++)
      for (const item of paper("llm", n)?.items ?? [])
        expect(item.kind !== "aloud" && item.topic).toBe("llm");
  });
  it("number more than two hundred", () => {
    expect(PAPER_STYLES.reduce((sum, style) => sum + style.papers, 0)).toBeGreaterThanOrEqual(240);
  });
  it("don't exist outside their range", () => {
    expect([paper("placement", 0), paper("placement", 41), paper("placement", 1.5)]).toEqual([
      null,
      null,
      null,
    ]);
  });
});
