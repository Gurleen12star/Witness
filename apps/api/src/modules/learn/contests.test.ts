import type { ContestBoard, ContestHome } from "@witness/content/contests";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { client, signUpAndVerify } from "../../test/client.js";
import { createHarness, type Harness } from "../../test/harness.js";
import { newId } from "../../lib/ids.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());
beforeEach(async () => {
  await h.db.deleteFrom("users").execute();
  await h.db.deleteFrom("rate_limits").execute();
});

const ANSWERS = {
  intent: "learn",
  track: "full_stack",
  experience: "copied",
  webLevel: "new",
  goals: ["placement"],
  target: "product",
  style: "code",
  daily: "min_60",
  deadline: "months_6",
  stackMode: "decide",
};
const minutes = (n: number) => n * 60_000;

/** A finished attempt, as the test room leaves it. */
async function attempt(email: string, testId: string, startedAt: Date, points: number, took = 10) {
  const { id } = await h.db
    .selectFrom("users")
    .select("id")
    .where("email", "=", email)
    .executeTakeFirstOrThrow();
  await h.db
    .insertInto("test_sessions")
    .values({
      id: newId(),
      user_id: id,
      test_id: testId,
      set_index: 0,
      task_ids: [],
      started_at: startedAt,
      deadline_at: new Date(startedAt.getTime() + minutes(90)),
      submitted_at: new Date(startedAt.getTime() + minutes(took)),
      points,
      max_points: 800,
      passed: false,
    })
    .execute();
}

describe("contests", () => {
  it("need a session, and a track that has them", async () => {
    expect((await client(h).get("/learn/contests/dsa")).statusCode).toBe(401);
    const c = client(h);
    await signUpAndVerify(h, c, { email: "c0@college.edu" });
    expect((await c.get("/learn/contests/cooking")).statusCode).toBe(404);
    expect((await c.get("/learn/contests/dsa/contest-dsa-daily-1")).statusCode).toBe(404);
  });

  it("rank everyone by their first try while the contest was open", async () => {
    const [a, b] = [client(h), client(h)];
    await signUpAndVerify(h, a, { email: "c1@college.edu" });
    await signUpAndVerify(h, b, { email: "c2@college.edu" });
    const home: ContestHome = (await a.get("/learn/contests/dsa")).json();
    const past = home.contests.find((contest) => contest.phase === "over");
    if (!past) throw new Error("no past contest");
    const opened = new Date(past.opensAt);
    const at = (n: number) => new Date(opened.getTime() + minutes(n));
    await attempt("c1@college.edu", past.id, at(60), 300);
    // A better second try doesn't count, and neither does one after closing.
    await attempt("c1@college.edu", past.id, at(200), 800);
    await attempt("c2@college.edu", past.id, at(90), 500, 40);
    const board: ContestBoard = (await a.get(`/learn/contests/dsa/${past.id}`)).json();
    expect(board.entries.map((entry) => [entry.rank, entry.points, entry.me])).toEqual([
      [1, 500, false],
      [2, 300, true],
    ]);
    expect(board.me).toMatchObject({ rank: 2, seconds: 600 });
    expect(board.contest).toMatchObject({ entrants: 2, mine: { points: 300, rank: 2 } });
    expect(JSON.stringify(board)).not.toContain("userId");
  });

  it("keep a try after closing as practice", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "c3@college.edu" });
    const home: ContestHome = (await c.get("/learn/contests/ai_ml")).json();
    const past = home.contests.find((contest) => contest.phase === "over");
    if (!past) throw new Error("no past contest");
    await attempt("c3@college.edu", past.id, new Date(Date.parse(past.closesAt) + 1000), 700);
    const board: ContestBoard = (await c.get(`/learn/contests/ai_ml/${past.id}`)).json();
    expect(board.entries).toEqual([]);
    expect(board.contest).toMatchObject({ mine: null, practice: { points: 700, max: 800 } });
  });

  it("stay shut until they open", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "c4@college.edu" });
    await c.post("/me/onboarding/complete", { answers: ANSWERS });
    const home: ContestHome = (await c.get("/learn/contests/full_stack")).json();
    const next = home.contests.find((contest) => contest.phase === "upcoming");
    const past = home.contests.find((contest) => contest.phase === "over");
    const early = await c.post(`/learn/tests/${next?.id ?? ""}/start`);
    expect(early.statusCode).toBe(409);
    expect(early.json().error.code).toBe("contest_not_open");
    const started = await c.post(`/learn/tests/${past?.id ?? ""}/start`);
    expect(started.json()).toHaveProperty("session");
    expect(started.json().session.questions).toHaveLength(past?.levels.length ?? 0);
  });
});
