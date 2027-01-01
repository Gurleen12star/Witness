import type { Page } from "@playwright/test";

const DESKS = [
  { track: "ai_ml", role: "ml_engineer" },
  { track: "data_science", role: "data_analyst" },
  { track: "fundamentals", role: "sde_1" },
  { track: "dsa", role: "sde_1" },
  { track: "hft", role: "quant_trader" },
];

/** A student who has answered every track's questions, so that each opens on its dashboard. */
export async function withEveryPlan(page: Page) {
  await page.addInitScript((desks) => {
    try {
      localStorage.setItem("witness-tour-done", "1");
      for (const { track, role } of desks) {
        const key = `witness-desk-${track}`;
        if (localStorage.getItem(key)) continue;
        localStorage.setItem(
          key,
          JSON.stringify({
            answers: {
              track,
              role,
              goals: ["placement"],
              companies: [],
              knows: [],
              start: "witness",
              hours: "h10",
              deadline: "m6",
              style: "logic_first",
              level: "some",
            },
            completedAt: "2026-12-01T00:00:00.000Z",
          }),
        );
      }
    } catch {
      // Frames that run code have no storage.
    }
  }, DESKS);
}
