import { describe, expect, it } from "vitest";
import { markWritten, WRITTEN_MAX } from "./written.js";

const points = [
  { label: "Steps are too big", any: ["learning rate too high", "step* too big", "overshoot*"] },
  { label: "Lower it", any: ["smaller learning rate", "lower the learning rate", "reduce*"] },
];

describe("marking a written answer", () => {
  it("finds an idea however the student words it", () => {
    const mark = markWritten(
      "The loss explodes because each step overshoots the valley, so I'd use a much smaller learning rate.",
      points,
    );
    expect(mark).toMatchObject({ score: 2, max: 2, tooShort: false });
  });

  it("allows a few words between the words of a phrase, but not a whole sentence", () => {
    expect(
      markWritten("I think that the steps are simply far too big for this valley here", points)
        .points[0]?.found,
    ).toBe(true);
    expect(
      markWritten(
        "steps matter and we should look at everything else first because the data is too big",
        points,
      ).points[0]?.found,
    ).toBe(false);
  });

  it("won't mark a few keywords as an explanation", () => {
    expect(markWritten("overshoot, reduce", points)).toMatchObject({ score: 0, tooShort: true });
  });

  it("copes with empty, huge and odd text", () => {
    expect(markWritten("", points).score).toBe(0);
    expect(markWritten("overshoot ".repeat(5000), points).score).toBe(1);
    expect(WRITTEN_MAX).toBe(2000);
    expect(markWritten("(((( [a-z] $^ \\\\ why would this ever match a thing", points).score).toBe(
      0,
    );
  });

  it("treats special characters in a phrase as text", () => {
    const odd = [{ label: "O(n)", any: ["o(n)"] }];
    expect(() =>
      markWritten("it takes o(n) time because we look at each item once", odd),
    ).not.toThrow();
  });
});
