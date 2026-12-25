import { markWritten } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { HIRING, ROUND_PROMPTS } from "../../hiring.js";
import { hiringFor } from "../hiring-tracks.js";
import { GENERAL } from "./general.js";
import { allAnswers, answerFor } from "./index.js";

const PEOPLE = GENERAL.split(/^\? /m).length - 1;
const TRACKS = ["ai_ml", "data_science", "fundamentals", "dsa", "hft"] as const;
const asked = new Set(
  [...HIRING, ...TRACKS.flatMap((track) => hiringFor(track))].flatMap((journey) =>
    journey.rounds.flatMap((round) =>
      round.kind === "oa" || round.kind === "repo" || round.kind === "project"
        ? []
        : (round.prompts ?? ROUND_PROMPTS[round.kind]),
    ),
  ),
);

describe("interview answers", () => {
  it("has a key for every question a round asks", () => {
    expect([...asked].filter((question) => !answerFor(question))).toEqual([]);
  });
  it("reads every key whole", () => {
    for (const { points, model, test } of allAnswers()) {
      expect(points.length, String(test)).toBeGreaterThanOrEqual(2);
      expect(model.length, String(test)).toBeGreaterThan(40);
      for (const point of points) {
        expect(point.label.length, String(test)).toBeGreaterThan(2);
        expect(point.any.length, `${String(test)} ${point.label}`).toBeGreaterThan(1);
      }
    }
  });
  it("finds every idea in its own answer, where the answer is one", () => {
    // The keys about people give advice on how to answer; only the rest are answers themselves.
    const poor = allAnswers()
      .slice(PEOPLE)
      .map(({ points, model, test }) => {
        const mark = markWritten(model, points);
        const missing = mark.points.filter((point) => !point.found).map((point) => point.label);
        return { question: test.source, missing };
      })
      .filter(({ missing }) => missing.length > 0);
    expect(poor).toEqual([]);
  });
});
