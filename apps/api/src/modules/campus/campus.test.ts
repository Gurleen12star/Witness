import { randomUUID } from "node:crypto";
import type { CampusBatch, CampusReport } from "@witness/shared";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { client, signUpAndVerify } from "../../test/client.js";
import { createHarness, type Harness } from "../../test/harness.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());
beforeEach(async () => {
  await h.db.deleteFrom("users").execute();
  await h.db.deleteFrom("rate_limits").execute();
});

const someone = async (email: string, name = "Asha Rao") => {
  const c = client(h);
  await signUpAndVerify(h, c, { email, name });
  const { id } = await h.db
    .selectFrom("users")
    .select("id")
    .where("email", "=", email)
    .executeTakeFirstOrThrow();
  return Object.assign(c, { id });
};
const batchBy = async (c: ReturnType<typeof client>): Promise<CampusBatch> =>
  (await c.post("/campus/batches", { name: "CSE 2027", college: "Chandigarh University" })).json()
    .batch;
const join = (c: ReturnType<typeof client>, code: string, roll = "21BCS1") =>
  c.post("/campus/memberships", { code, roll, agree: true });

describe("placement batches", () => {
  it("need a signed-in person everywhere", async () => {
    const c = client(h);
    const id = randomUUID();
    for (const answer of [
      await c.get("/campus/batches"),
      await c.post("/campus/batches"),
      await c.get(`/campus/batches/${id}`),
      await c.patch(`/campus/batches/${id}`),
      await c.delete(`/campus/batches/${id}`),
      await c.delete(`/campus/batches/${id}/students/${id}`),
      await c.get("/campus/invites/ABCDEFGH"),
      await c.get("/campus/memberships"),
      await c.post("/campus/memberships"),
      await c.delete(`/campus/memberships/${id}`),
    ])
      expect(answer.statusCode).toBe(401);
  });

  it("are made with a code, renamed, closed, and deleted", async () => {
    const cell = await someone("cell@college.edu");
    expect((await cell.post("/campus/batches", { name: " ", college: "X" })).statusCode).toBe(400);
    const batch = await batchBy(cell);
    expect(batch).toMatchObject({ name: "CSE 2027", open: true, students: 0 });
    expect(batch.code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    const changed = (
      await cell.patch(`/campus/batches/${batch.id}`, { name: "CSE A", newCode: true })
    ).json().batch;
    expect(changed.name).toBe("CSE A");
    expect(changed.code).not.toBe(batch.code);
    const student = await someone("s@college.edu");
    expect((await student.get(`/campus/invites/${batch.code}`)).statusCode).toBe(404);
    expect((await student.get(`/campus/invites/${changed.code}`)).json()).toEqual({
      invite: { name: "CSE A", college: "Chandigarh University", by: "Asha Rao" },
    });
    await cell.patch(`/campus/batches/${batch.id}`, { open: false });
    expect((await join(student, changed.code)).statusCode).toBe(404);
    expect((await cell.delete(`/campus/batches/${batch.id}`)).statusCode).toBe(204);
    expect((await cell.get("/campus/batches")).json().batches).toEqual([]);
  });

  it("belong to who made them: nobody else reads, changes or empties one", async () => {
    const cell = await someone("cell@college.edu");
    const other = await someone("other@college.edu");
    const batch = await batchBy(cell);
    await join(other, batch.code);
    const report: CampusReport = (await cell.get(`/campus/batches/${batch.id}`)).json().report;
    const member = report.students[0]?.id ?? "";
    // Even a student of the batch sees nothing of it.
    expect((await other.get(`/campus/batches/${batch.id}`)).statusCode).toBe(404);
    expect((await other.patch(`/campus/batches/${batch.id}`, { name: "x" })).statusCode).toBe(404);
    expect((await other.delete(`/campus/batches/${batch.id}`)).statusCode).toBe(404);
    expect((await other.delete(`/campus/batches/${batch.id}/students/${member}`)).statusCode).toBe(
      404,
    );
    expect((await cell.get("/campus/batches")).json().batches[0].students).toBe(1);
  });

  it("are joined only after agreeing, once, and left at any time", async () => {
    const cell = await someone("cell@college.edu");
    const student = await someone("s@college.edu");
    const batch = await batchBy(cell);
    const without = await student.post("/campus/memberships", { code: batch.code, roll: "1" });
    expect(without.statusCode).toBe(400);
    expect((await join(student, "ABCD")).statusCode).toBe(400);
    const typed = `${batch.code.slice(0, 4)}-${batch.code.slice(4)}`.toLowerCase();
    expect((await join(student, typed, "1")).json().memberships).toHaveLength(1);
    const again = (await join(student, batch.code, "21BCS9")).json().memberships;
    expect(again).toMatchObject([{ batch: "CSE 2027", roll: "21BCS9" }]);
    expect((await cell.delete(`/campus/memberships/${again[0].id}`)).statusCode).toBe(404);
    const left = await student.delete(`/campus/memberships/${again[0].id}`);
    expect(left.json().memberships).toEqual([]);
    expect((await cell.get(`/campus/batches/${batch.id}`)).json().report.students).toEqual([]);
  });

  it("limits how many codes a person can try", async () => {
    const student = await someone("s@college.edu");
    const answers: number[] = [];
    for (let i = 0; i < 22; i++)
      answers.push((await student.get("/campus/invites/ABCDEFGH")).statusCode);
    expect(answers[0]).toBe(404);
    expect(answers.at(-1)).toBe(429);
  });

  it("reports what each student did, where they're stuck, and nothing private", async () => {
    const cell = await someone("cell@college.edu", "Placement Cell");
    const [asha, ravi, outsider] = [
      await someone("asha@college.edu", "Asha Rao"),
      await someone("ravi@college.edu", "Ravi Kumar"),
      await someone("out@college.edu", "Outsider"),
    ];
    const batch = await batchBy(cell);
    await join(asha, batch.code, "02");
    await join(ravi, batch.code, "01");
    const now = h.clock.now();
    const ago = (days: number) => new Date(now.getTime() - days * 86_400_000);
    await h.db
      .insertInto("lesson_progress")
      .values([
        { user_id: asha.id, lesson_id: "html-1-1", completed_at: ago(1) },
        { user_id: asha.id, lesson_id: "html-1-2", completed_at: ago(9) },
        { user_id: outsider.id, lesson_id: "html-1-1", completed_at: ago(1) },
      ])
      .execute();
    await h.db
      .insertInto("task_progress")
      .values([
        { user_id: asha.id, task_id: "html-1-easy", best_points: 10, solved_at: ago(1) },
        { user_id: asha.id, task_id: "html-2-easy", failed_submissions: 3, solved_at: null },
        { user_id: ravi.id, task_id: "html-2-easy", failed_submissions: 1, solved_at: null },
        { user_id: outsider.id, task_id: "html-2-easy", failed_submissions: 9, solved_at: null },
      ])
      .execute();
    await h.db
      .insertInto("test_sessions")
      .values({
        id: randomUUID(),
        user_id: ravi.id,
        test_id: "html-test",
        set_index: 0,
        task_ids: ["html-1-easy"],
        started_at: ago(30.5),
        deadline_at: ago(30),
        submitted_at: ago(30),
        points: 30,
        max_points: 40,
        passed: true,
      })
      .execute();
    const body = (await cell.get(`/campus/batches/${batch.id}`)).body;
    const report = (JSON.parse(body) as { report: CampusReport }).report;
    expect(report.today).toBe("2026-12-07");
    expect(report.students.map((student) => student.roll)).toEqual(["01", "02"]);
    expect(report.students[1]).toMatchObject({
      name: "Asha Rao",
      lastDay: "2026-12-06",
      days: 2,
      lessons: 2,
      solved: 1,
      points: 10,
      tracks: { full_stack: 1 },
      tests: { taken: 0, average: null },
    });
    expect(report.students[0]).toMatchObject({
      solved: 0,
      lastDay: "2026-11-07",
      tests: { taken: 1, average: 75 },
    });
    expect(report.topics).toMatchObject([{ module: "html-2", tried: 2, stuck: 2 }]);
    expect(report.weeks).toHaveLength(8);
    // 7 December is a Monday: yesterday was last week.
    expect(report.weeks.at(-1)).toEqual({ week: "2026-12-07", active: 0, solved: 0 });
    expect(report.weeks.at(-2)).toEqual({ week: "2026-11-30", active: 1, solved: 1 });
    expect(body).not.toContain("@college.edu");
    expect(body).not.toContain(asha.id);
    expect(body).not.toContain("Outsider");
  });
});
