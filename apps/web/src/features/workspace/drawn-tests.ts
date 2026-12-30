import type { DeskCourseId, TestDefinition } from "@witness/shared";
import type { TestCard } from "@witness/content/tests";

/**
 * The timed tests that are drawn from practice, for the preview without a server. They're made by
 * the same code as on the server, from the lists the website downloads anyway.
 */
const drawn = new Map<string, TestDefinition>();

/** A drawn test that's ready, or undefined before `readyTest` and for any other test. */
export const drawnTest = (id: string): TestDefinition | undefined => drawn.get(id);

/** Draws a test if that's what the id names. Anything else is left to the written tests. */
export async function readyTest(id: string): Promise<void> {
  if (!/^(?:set|oa|contest)-/.test(id) || drawn.has(id)) return;
  if (id.startsWith("contest-")) return readyContest(id);
  const { deskTestPlan, drawTest } = await import("@witness/content/tests");
  const plan = deskTestPlan(id);
  if (!plan) return;
  const [{ BANK_CARDS }, { loadFoundryCards, loadSheet }] = await Promise.all([
    import("@witness/content/bank"),
    import("@witness/content/foundry"),
  ]);
  const only = plan.sheet ? new Set(await loadSheet(plan.sheet)) : null;
  const cardsOf = async (course: DeskCourseId): Promise<TestCard[]> => {
    const foundry = await loadFoundryCards(course);
    return only
      ? foundry.filter((card) => only.has(card.id))
      : [...BANK_CARDS.filter((card) => card.course === course), ...foundry];
  };
  drawn.set(id, drawTest(plan, await Promise.all(plan.courses.map(cardsOf))));
}

async function readyContest(id: string): Promise<void> {
  const { contestById, contestPool, contestTest } = await import("@witness/content/contests");
  const contest = contestById(id);
  if (!contest) return;
  const pool = contestPool(contest.track);
  if ("web" in pool) {
    const { PRACTICE_LIST } = await import("@witness/content/practice/list");
    drawn.set(
      id,
      contestTest(
        contest,
        pool.web.map((course) => PRACTICE_LIST.filter((entry) => entry.courseId === course)),
      ),
    );
    return;
  }
  const [{ BANK_CARDS }, { loadFoundryCards }] = await Promise.all([
    import("@witness/content/bank"),
    import("@witness/content/foundry"),
  ]);
  const cards = pool.desk.map(async (course) => [
    ...BANK_CARDS.filter((card) => card.course === course),
    ...(await loadFoundryCards(course)),
  ]);
  drawn.set(id, contestTest(contest, await Promise.all(cards)));
}
