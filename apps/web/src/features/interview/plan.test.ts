import { loadBankTask } from "@witness/content/bank";
import { loadFoundryTask } from "@witness/content/foundry";
import type { TrackId } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { tablesIn } from "../hiring/studio/sql-tables";
import { LOOPS, loopFor, minutesOf, roundsIn, type Length } from "./loops";
import { planInterview } from "./plan";

const all = Object.entries(LOOPS).flatMap(([track, loops]) =>
  loops.map((loop) => ({ track: track as TrackId, loop, name: `${track} ${loop.id}` })),
);
const LENGTHS: Length[] = ["short", "full", "loop"];

describe("the interview of each role", () => {
  it.each(all)("$name fills every one of its rounds", async ({ track, loop }) => {
    for (const length of LENGTHS)
      for (const turn of [0, 1, 5]) {
        const plan = await planInterview({ track, loop, advert: "", length, turn });
        const titles = roundsIn(loop, length).map((round) => round.title);
        expect(plan.sections.map((entry) => entry.title)).toEqual([
          "Introduction",
          ...titles,
          "Closing",
        ]);
        for (const round of roundsIn(loop, length)) {
          const asked = plan.questions.filter((entry) => entry.part === round.title);
          expect(asked.length, `${round.title} in ${length}, turn ${String(turn)}`).toBe(
            round.kind === "talk" ? round.count : 1,
          );
          expect(new Set(asked.map((entry) => entry.text)).size).toBe(asked.length);
        }
      }
  });
  it("opens only problems that exist, and grows with the length", async () => {
    const ids = new Set(
      all.flatMap(({ loop }) => loop.rounds.flatMap((r) => (r.kind === "code" ? r.pool : []))),
    );
    for (const id of ids)
      expect(
        id.startsWith("pf-") ? await loadFoundryTask(id) : await loadBankTask(id),
      ).toBeDefined();
    for (const { loop } of all) {
      expect(minutesOf(loop, "short")).toBeLessThan(minutesOf(loop, "full"));
      expect(minutesOf(loop, "full")).toBeLessThan(minutesOf(loop, "loop"));
    }
  });
  it("takes the role from the plan, and from an advert", async () => {
    expect(loopFor("hft", "quant_researcher").id).toBe("quant_researcher");
    expect(loopFor("ai_ml", "cv_engineer").id).toBe("dl_engineer");
    expect(loopFor("data_science", "not_sure").id).toBe("data_analyst");
    const plan = await planInterview({
      track: "data_science",
      loop: loopFor("data_science", null),
      advert: "Data Engineer\nYou know Python, Power BI and airflow, and you write good SQL.",
      length: "full",
      turn: 0,
    });
    expect(plan.role).toBe("Data Engineer");
    expect(plan.sections.map((entry) => entry.title)).toContain("Pipelines");
  });
  it("draws the tables of a SQL problem", async () => {
    const task = await loadBankTask("pb-sch-best");
    const check = task?.visibleChecks.find((entry) => entry.kind === "sql");
    const tables = tablesIn(check?.kind === "sql" ? (check.setup ?? "") : "");
    const enrolment = tables.find((table) => table.name === "enrolment");
    expect(enrolment?.columns).toEqual(["student_id", "course_id", "marks"]);
    expect(enrolment?.rows[0]).toEqual(["1", "10", "82"]);
    expect(tables.find((table) => table.name === "student")?.rows[5]?.[2]).toBe("NULL");
  });
});
