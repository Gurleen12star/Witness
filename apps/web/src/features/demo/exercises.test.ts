import { describe, expect, it } from "vitest";
import { exercises, normalise, runExercise, type TrackId } from "./exercises";

const exercise = (track: TrackId) => {
  const found = exercises.find((item) => item.track === track);
  if (!found) throw new Error(`no exercise for ${track}`);
  return found;
};

describe("exercises", () => {
  it("has one exercise per track, each with three hints", () => {
    expect(exercises.map((item) => item.track)).toEqual([
      "web",
      "ai-ml",
      "dsa",
      "fundamentals",
      "hft",
      "data",
    ]);
    for (const item of exercises) expect(item.hints).toHaveLength(3);
  });

  it("accepts every track's own answer hint as correct", () => {
    for (const item of exercises) {
      expect(runExercise(item, item.hints[2]).verdict, item.track).toBe("correct");
    }
  });

  it.each<[TrackId, string]>([
    ["web", "total = total + price"],
    ["web", "  total+=price  "],
    ["ai-ml", "average = sum(marks)/len(marks)"],
    ["fundamentals", "return cache[user_id]"],
    ["hft", "const OrderBook &book)"],
    ["data", "group by city;"],
  ])("accepts %s answer %j", (track, answer) => {
    expect(runExercise(exercise(track), answer).verdict).toBe("correct");
  });

  it("marks answers that work but could be better as almost", () => {
    const result = runExercise(exercise("ai-ml"), "average = sum(marks) / 4");
    expect(result.verdict).toBe("almost");
    expect(result.explanation).toMatch(/len\(marks\)/);
  });

  it("explains common mistakes with what actually happened", () => {
    const web = runExercise(exercise("web"), "total = price");
    expect(web.verdict).toBe("wrong");
    expect(web.output).toEqual(["Total: ₹99"]);

    const hft = runExercise(exercise("hft"), "OrderBook book)");
    expect(hft.output[0]).toMatch(/4\.2 ms/);
  });

  it("falls back to a general explanation for anything else", () => {
    const result = runExercise(exercise("fundamentals"), "print('hi')");
    expect(result.verdict).toBe("wrong");
    expect(result.explanation.length).toBeGreaterThan(10);
  });

  it("asks for a line when the answer is empty", () => {
    expect(runExercise(exercise("web"), "   ").verdict).toBe("empty");
  });

  it("ignores spacing, a trailing semicolon and quote style, and case only for SQL", () => {
    expect(normalise(" total += price; ", {})).toBe("total+=price");
    expect(normalise("GROUP BY city", { ignoreCase: true })).toBe("groupbycity");
    expect(normalise("Return X", {})).toBe("ReturnX");
  });
});
