import { spawnSync } from "node:child_process";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import {
  freshWork,
  PAIR_ROUNDS,
  pairReply,
  pairScore,
  pairsFor,
  pieceOf,
  putPiece,
  steering,
  type PairRound,
  type PairTest,
} from "./index.js";

/** Runs tests on a program in its own language: what each gave, and what it should. */
function run(round: PairRound, program: string, tests: readonly PairTest[]): boolean[] {
  if (round.language === "javascript")
    return tests.map(({ expr, want }) => {
      try {
        const both = runInNewContext(
          `${program}\n;JSON.stringify([(${expr}), (${want})])`,
        ) as string;
        const [got, wanted] = JSON.parse(both) as unknown[];
        return JSON.stringify(got) === JSON.stringify(wanted);
      } catch {
        return false;
      }
    });
  const list = tests.map(({ expr, want }) => [expr, want]);
  const script = `${program}
import json as _json
_out = []
for _expr, _want in _json.loads(${JSON.stringify(JSON.stringify(list))}):
    try:
        _out.append(repr(eval(_expr)) == repr(eval(_want)))
    except Exception:
        _out.append(False)
print(_json.dumps(_out))`;
  const done = spawnSync("python3", ["-"], { input: script, encoding: "utf8" });
  if (done.status !== 0) throw new Error(`${round.id}: ${done.stderr}`);
  return JSON.parse(done.stdout) as boolean[];
}

describe("the AI coding rounds", () => {
  it("have two or more for every track, each with its own id", () => {
    expect(new Set(PAIR_ROUNDS.map((round) => round.id)).size).toBe(PAIR_ROUNDS.length);
    for (const track of [
      "full_stack",
      "ai_ml",
      "data_science",
      "dsa",
      "fundamentals",
      "hft",
    ] as const) {
      const own = pairsFor(track).filter((round) => round.track === track);
      expect(own.length, track).toBeGreaterThanOrEqual(2);
      expect(pairsFor(track)[0]?.track).toBe(track);
    }
  });

  for (const round of PAIR_ROUNDS)
    it(`${round.id}: wrong offers pass what the student sees, and the right ones pass everything`, () => {
      let program = round.code;
      const sofar: PairTest[] = [];
      for (const step of round.steps) {
        const fault = step.offers[0].fault;
        // The step isn't done yet before anybody has worked on it.
        expect(run(round, program, step.tests).every(Boolean), step.id).toBe(false);
        if (fault) {
          const wrong = putPiece(program, step.piece, step.offers[0].code, round.language);
          expect(run(round, wrong, step.tests), `${step.id} seen`).toEqual(
            step.tests.map(() => true),
          );
          expect(run(round, wrong, [fault.shows]), `${step.id} shows`).toEqual([false]);
          expect(
            step.final.some((test) => test.expr === fault.shows.expr),
            step.id,
          ).toBe(true);
          expect(step.offers[0].code, step.id).toContain(fault.line);
        }
        const right = step.offers[step.offers.length - 1]?.code ?? "";
        program = putPiece(program, step.piece, right, round.language);
        sofar.push(...step.tests, ...step.final);
        const results = run(round, program, sofar);
        expect(
          sofar.filter((_, i) => !results[i]).map((test) => test.name),
          step.id,
        ).toEqual([]);
      }
      // Some offers are right at once, so saying no to everything doesn't work.
      expect(round.steps.filter((step) => step.offers[0].fault).length).toBeGreaterThanOrEqual(1);
      expect(round.steps.some((step) => !step.offers[0].fault)).toBe(true);
      for (const question of round.read) {
        expect(new Set(question.options).size, question.ask).toBe(4);
        expect(question.options[question.answer]).toBeTruthy();
      }
    }, 30_000);
});

describe("putting a piece into a program", () => {
  const PY = "import re\n\n\ndef a():\n    return 1\n\n    # still a\n\n\ndef b():\n    return 2\n";
  it("replaces the function with that name and leaves the rest alone", () => {
    expect(putPiece(PY, "a", "def a():\n    return 9\n", "python")).toBe(
      "import re\n\n\ndef a():\n    return 9\n\n\ndef b():\n    return 2\n",
    );
    expect(pieceOf(PY, "b", "python")).toBe("def b():\n    return 2");
    expect(pieceOf(PY, "c", "python")).toBeNull();
  });
  it("adds it at the end when it's new", () => {
    expect(putPiece("const a = 1;\n", "f", "function f() {\n  return a;\n}", "javascript")).toBe(
      "const a = 1;\n\nfunction f() {\n  return a;\n}\n",
    );
  });
});

describe("the assistant", () => {
  const round = PAIR_ROUNDS.find((entry) => entry.id === "pair-cart") as PairRound;
  const step = round.steps[0] as PairRound["steps"][number];
  const open = { offered: 0, found: false };
  it("offers the first change, explains the code, and says what it has tested", () => {
    expect(
      pairReply(round, step, "Write applyCoupon please", { offered: null, found: false }).offer,
    ).toBe(0);
    expect(
      pairReply(round, step, "Explain this code to me", { offered: null, found: false }),
    ).toEqual({
      text: round.explain,
      offer: null,
      found: false,
    });
    expect(pairReply(round, step, "Did you check the cases?", open).text).toContain(
      "haven't tried anything else",
    );
  });
  it("corrects itself only when the student names the mistake", () => {
    expect(pairReply(round, step, "This looks wrong", open)).toMatchObject({
      offer: null,
      found: false,
    });
    expect(pairReply(round, step, "It's wrong for exactly 500", open)).toMatchObject({
      offer: 1,
      found: true,
    });
  });
  it("finds the mistake in every round from a sentence with one of its words", () => {
    for (const entry of PAIR_ROUNDS)
      for (const one of entry.steps) {
        const fault = one.offers[0].fault;
        if (!fault) continue;
        for (const word of fault.words)
          expect(
            pairReply(entry, one, `This is wrong: ${word}`, open).found,
            `${entry.id} ${word}`,
          ).toBe(true);
        // What the report says about the mistake would be understood as well.
        expect(pairReply(entry, one, `That's a mistake. ${fault.what}`, open).found, one.id).toBe(
          true,
        );
      }
  });
  it("doesn't give in when it was right", () => {
    const fine = round.steps[2] as PairRound["steps"][number];
    expect(pairReply(round, fine, "This is wrong", open)).toMatchObject({
      offer: null,
      found: false,
    });
  });
  it("is steered best by a request that names the thing and its limits", () => {
    expect(steering("do it", step)).toBe(0);
    expect(
      steering("Write applyCoupon so that FLAT100 works from 500 on, and never below 0", step),
    ).toBe(1);
  });
});

describe("the score", () => {
  const round = PAIR_ROUNDS[0] as PairRound;
  const good = round.steps.map(() => ({ ok: 3, of: 3 }));
  const answers = round.read.map((question) => question.answer);
  it("is a hundred for reading, catching, steering and explaining everything", () => {
    const works = round.steps.map((step) => ({
      ...freshWork(),
      offered: 1,
      found: true,
      kept: [step.offers.length - 1],
      done: true,
    }));
    const score = pairScore(round, { answers, works, passed: good, steer: 1, explain: 10 });
    expect(score.total).toBe(100);
    expect(score.ends).toEqual(["caught", "caught", "none"]);
  });
  it("is low for keeping everything the assistant says", () => {
    const works = round.steps.map(() => ({ ...freshWork(), offered: 0, kept: [0], done: true }));
    const passed = round.steps.map((step) =>
      step.offers[0].fault ? { ok: 4, of: 6 } : { ok: 4, of: 4 },
    );
    const score = pairScore(round, { answers: [0, 1, 1], works, passed, steer: 0.3, explain: 3 });
    expect(score.ends).toEqual(["shipped", "shipped", "none"]);
    expect(score.parts.find((part) => part.id === "check")?.got).toBe(10);
    expect(score.total).toBeLessThan(50);
  });
  it("gives most of the points for a mistake that's kept and then repaired", () => {
    const works = round.steps.map(() => ({ ...freshWork(), offered: 0, kept: [0], done: true }));
    const score = pairScore(round, { answers, works, passed: good, steer: 1, explain: 10 });
    expect(score.ends).toEqual(["repaired", "repaired", "none"]);
    expect(score.parts.find((part) => part.id === "check")?.got).toBe(22);
  });
});
