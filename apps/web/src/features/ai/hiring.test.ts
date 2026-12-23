import { SIM_CARDS, type AiTrackState } from "@witness/content";
import { SIM_ROLES } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { planDay, readNotes, today } from "./hiring-store";
import { readyFor } from "./ready";

const state = (progress: Partial<AiTrackState["progress"]> = {}): AiTrackState => ({
  available: true,
  answers: {},
  completedAt: null,
  plan: null,
  progress: { lessons: [], labs: [], tasks: {}, ...progress },
});
const result = (best: number) => ({
  best,
  decision: "hire" as const,
  at: "2026-12-20T00:00:00Z",
  attempts: best < 0 ? 0 : 1,
  practised: 1,
});

describe("the ready score", () => {
  it("starts at 0 for every role, and its parts add up to 100", () => {
    for (const role of SIM_ROLES) {
      const ready = readyFor(role.id, state(), {}, []);
      expect(ready.parts.reduce((sum, part) => sum + part.max, 0)).toBe(100);
      expect(ready.total).toBeLessThanOrEqual(10);
      expect(ready.word).toBe("Just starting");
    }
  });
  it("counts timed rounds only, and one good round isn't enough", () => {
    const [first] = SIM_CARDS.filter((card) => card.role === "ml_engineer");
    const id = first?.id ?? "";
    expect(readyFor("ml_engineer", state(), { [id]: result(-1) }, []).parts[0]?.points).toBe(0);
    expect(readyFor("ml_engineer", state(), { [id]: result(100) }, []).parts[0]?.points).toBe(9);
  });
  it("is full after five perfect rounds: nobody has to take them all", () => {
    const five = SIM_CARDS.filter((card) => card.role === "ml_engineer").slice(0, 5);
    const results = Object.fromEntries(five.map((card) => [card.id, result(100)]));
    expect(readyFor("ml_engineer", state(), results, []).parts[0]?.points).toBe(45);
  });
  it("counts the final questions of this role only", () => {
    const said = ["ml_engineer-0", "ml_engineer-1", "ml_engineer-2", "ai_quality-0"];
    expect(readyFor("ml_engineer", state(), {}, said).parts.at(-1)?.points).toBe(10);
    expect(readyFor("ai_quality", state(), {}, said).parts.at(-1)?.points).toBe(3);
  });
});

describe("what Hiring keeps", () => {
  it("survives anything in storage", () => {
    for (const raw of [null, "", "{", "[]", "5", "null", '{"said":5,"check":{"days":8}}'])
      expect(readNotes(raw)).toEqual({ said: [], check: null });
  });
  it("keeps a sound check and drops what isn't", () => {
    const check = {
      company: "Acme",
      advert: "text",
      role: "astronaut",
      kind: "fintech",
      days: 30,
      made: "2026-12-01",
      done: ["a", 5],
    };
    expect(readNotes(JSON.stringify({ said: ["x", 1], check }))).toEqual({
      said: ["x"],
      check: {
        company: "Acme",
        advert: "text",
        kind: "fintech",
        days: 30,
        made: "2026-12-01",
        done: ["a"],
      },
    });
  });
  it("knows which day of the plan it is", () => {
    expect(planDay("2026-12-20", 7, "2026-12-20")).toBe(1);
    expect(planDay("2026-12-28", 30, "2027-01-02")).toBe(6);
    expect(planDay("2026-01-01", 7, "2026-12-20")).toBe(7);
    expect(planDay("2026-12-25", 7, "2026-12-20")).toBe(1);
    expect(today(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});
