import { readyToRun } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { contestById, contestsAround, phaseOf, rankEntries, shortName } from "./contests.js";
import { findAnyTest, findSecret, findTask } from "./find.private.js";

const TRACKS = ["full_stack", "ai_ml", "data_science", "fundamentals", "dsa", "hft"] as const;
const WEDNESDAY = new Date("2026-12-30T06:00:00Z");

describe("contests", () => {
  it("open on Sundays and Wednesdays, midnight to midnight in India", () => {
    for (const contest of contestsAround("dsa", WEDNESDAY)) {
      const opens = new Date(Date.parse(contest.opensAt) + 5.5 * 60 * 60 * 1000);
      expect(opens.getUTCDay()).toBe(contest.kind === "weekly" ? 0 : 3);
      expect(opens.getUTCHours()).toBe(0);
    }
  });

  it("put what's open first, then the next two, then the past", () => {
    const list = contestsAround("ai_ml", WEDNESDAY);
    expect(list.map((contest) => phaseOf(contest, WEDNESDAY)).slice(0, 4)).toEqual([
      "live",
      "upcoming",
      "upcoming",
      "over",
    ]);
    expect(list[0]?.title).toBe("Sprint Contest 17");
    expect(Date.parse(list[1]?.opensAt ?? "")).toBeLessThan(Date.parse(list[2]?.opensAt ?? ""));
  });

  it("have a problem for every level, each with hidden tests, on every track", () => {
    for (const track of TRACKS)
      for (const contest of contestsAround(track, WEDNESDAY)) {
        const ids = findAnyTest(contest.id)?.test.sets[0] ?? [];
        expect(new Set(ids).size, contest.id).toBe(contest.levels.length);
        ids.forEach((id, i) => {
          expect(findTask(id)?.difficulty, `${contest.id} ${id}`).toBe(contest.levels[i]);
          const [task, secret] = [findTask(id), findSecret(id)];
          expect(
            task && secret && readyToRun(task, task.starter, secret).hidden.length,
            id,
          ).toBeGreaterThan(0);
        });
      }
  }, 60_000);

  it("are found by their name only", () => {
    expect(contestById("contest-ai-weekly-3")?.track).toBe("ai_ml");
    for (const id of ["contest-ai-weekly-0", "contest-x-weekly-1", "contest-ai-daily-1", "set-ml"])
      expect(contestById(id)).toBeUndefined();
  });

  it("rank by points, then time, and share a place when both are equal", () => {
    const row = (name: string, points: number, seconds: number) => ({
      name,
      points,
      seconds,
      max: 300,
      college: null,
      me: false,
    });
    expect(
      rankEntries([row("a", 100, 50), row("b", 300, 90), row("c", 300, 60), row("d", 300, 60)]).map(
        (entry) => [entry.name, entry.rank],
      ),
    ).toEqual([
      ["c", 1],
      ["d", 1],
      ["b", 3],
      ["a", 4],
    ]);
    expect(shortName("Asha Kumari Verma")).toBe("Asha K.");
  });
});
