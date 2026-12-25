import { DESK_TRACK_IDS } from "@witness/shared";
import { BANK_CARDS, loadBankTask } from "@witness/content/bank";
import { describe, expect, it } from "vitest";
import { problemsFor } from "./problems";

describe("the practice list", () => {
  it.each(DESK_TRACK_IDS)("lists every problem of %s once", (track) => {
    const ids = problemsFor(track).map((problem) => problem.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(150);
  });

  it("opens every problem of the bank", async () => {
    for (const card of BANK_CARDS) expect((await loadBankTask(card.id))?.title).toBe(card.title);
    expect(await loadBankTask("pb-nothing")).toBeUndefined();
  });
});
