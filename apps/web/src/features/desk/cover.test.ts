import { LAB_CARDS } from "@witness/content";
import { describe, expect, it } from "vitest";
import { coverOf, STUDIOS } from "../labs/studio/registry";
import { PLACES } from "./covers.generated";

describe("the pictures on Visualization cards", () => {
  it("exist for every module and every studio", () => {
    for (const card of LAB_CARDS) expect(PLACES[card.sim], card.sim).toBeDefined();
    for (const studio of STUDIOS) expect(PLACES[coverOf(studio)], studio.id).toBeDefined();
  });
});
