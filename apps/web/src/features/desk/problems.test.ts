import { DESK_TRACK_IDS } from "@witness/shared";
import { BANK_CARDS, loadBankTask } from "@witness/content/bank";
import { loadFoundryTask, loadSheet, SHEET_PLANS } from "@witness/content/foundry";
import { describe, expect, it } from "vitest";
import { coursesForTrack } from "./model";
import { loadProblems, problemsNow } from "./problems";

describe("the practice list", () => {
  it.each(DESK_TRACK_IDS)("lists every problem of %s once", async (track) => {
    const list = await loadProblems(track);
    expect(new Set(list.map((problem) => problem.id)).size).toBe(list.length);
    expect(new Set(list.map((problem) => problem.code)).size).toBe(list.length);
    expect(list.length).toBeGreaterThan(150);
    for (const course of coursesForTrack(track))
      expect(
        list.filter((problem) => problem.courseId === course.id).length,
        course.id,
      ).toBeGreaterThanOrEqual(40);
    expect(problemsNow(track)).toBe(list);
  });

  it("opens every problem of the bank", async () => {
    for (const card of BANK_CARDS) expect((await loadBankTask(card.id))?.title).toBe(card.title);
    expect(await loadBankTask("pb-nothing")).toBeUndefined();
  });

  it("opens the problems of every sheet, all of them from the DSA list", async () => {
    const titles = new Map((await loadProblems("dsa")).map((entry) => [entry.id, entry.title]));
    for (const plan of SHEET_PLANS) {
      const ids = await loadSheet(plan.id);
      expect(ids.length, plan.id).toBeGreaterThan(90);
      expect(ids.every((id) => titles.has(id) || id.startsWith("pf-"))).toBe(true);
      const [first = ""] = ids;
      const task = await loadFoundryTask(first);
      expect(task?.solve?.cases.length).toBeGreaterThan(1);
    }
    expect(await loadFoundryTask("pf-dsa-arrays-nothing")).toBeUndefined();
    expect(await loadFoundryTask("pb-nothing")).toBeUndefined();
  });
});
