import { randomInt, randomUUID } from "node:crypto";
import { addDays, ATTENDANCE_ZONE, dayOf } from "@witness/content";
import { taskPlace } from "@witness/content/campus";
import {
  CAMPUS_LIMITS,
  type CampusBatch,
  type CampusInvite,
  type CampusMembership,
  type CampusReport,
  type CampusStudent,
  type CampusTopic,
  type TrackId,
} from "@witness/shared";
import { sql } from "kysely";
import type { Db } from "../../db/db.js";
import { conflict, notFound } from "../../lib/errors.js";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
const GONE = "That batch doesn't exist, or it isn't yours.";

/** Runs `work` with a fresh code, and again with another if somebody has it already. */
async function withCode<T>(work: (code: string) => Promise<T>): Promise<T> {
  for (let round = 0; ; round++) {
    try {
      return await work(newCode());
    } catch (error) {
      const taken = (error as { code?: string; constraint?: string }).constraint;
      if (taken !== "campus_batches_code_key" || round >= 4) throw error;
    }
  }
}

const batchQuery = (db: Db) =>
  db
    .selectFrom("campus_batches as b")
    .leftJoin("campus_members as m", "m.batch_id", "b.id")
    .select(({ fn }) => [
      "b.id",
      "b.name",
      "b.college",
      "b.code",
      "b.open",
      "b.created_at",
      fn.count<string>("m.id").as("students"),
    ])
    .groupBy("b.id");
const toBatch = (row: {
  id: string;
  name: string;
  college: string;
  code: string;
  open: boolean;
  created_at: Date;
  students: string;
}): CampusBatch => ({
  id: row.id,
  name: row.name,
  college: row.college,
  code: row.code,
  open: row.open,
  createdAt: row.created_at.toISOString(),
  students: Number(row.students),
});

export async function myBatches(db: Db, ownerId: string): Promise<CampusBatch[]> {
  const rows = await batchQuery(db)
    .where("b.owner_id", "=", ownerId)
    .orderBy("b.created_at", "desc")
    .execute();
  return rows.map(toBatch);
}

async function ownBatch(db: Db, ownerId: string, id: string): Promise<CampusBatch> {
  const row = await batchQuery(db)
    .where("b.owner_id", "=", ownerId)
    .where("b.id", "=", id)
    .executeTakeFirst();
  if (!row) throw notFound(GONE);
  return toBatch(row);
}

export async function makeBatch(
  db: Db,
  ownerId: string,
  { name, college }: { name: string; college: string },
  now: Date,
): Promise<CampusBatch> {
  const held = await db
    .selectFrom("campus_batches")
    .select(({ fn }) => fn.countAll<string>().as("count"))
    .where("owner_id", "=", ownerId)
    .executeTakeFirstOrThrow();
  if (Number(held.count) >= CAMPUS_LIMITS.batches)
    throw conflict(
      "too_many_batches",
      `You have ${String(CAMPUS_LIMITS.batches)} batches. Delete an old one first.`,
    );
  const id = randomUUID();
  await withCode((code) =>
    db
      .insertInto("campus_batches")
      .values({ id, owner_id: ownerId, name, college, code, created_at: now })
      .execute(),
  );
  return ownBatch(db, ownerId, id);
}

/** Renames a batch, closes it for new students, or gives it a new code. */
export async function changeBatch(
  db: Db,
  ownerId: string,
  id: string,
  changes: { name?: string | undefined; open?: boolean | undefined; newCode?: boolean | undefined },
): Promise<CampusBatch> {
  await ownBatch(db, ownerId, id);
  const set = {
    ...(changes.name === undefined ? {} : { name: changes.name }),
    ...(changes.open === undefined ? {} : { open: changes.open }),
  };
  const update = (values: typeof set & { code?: string }) =>
    db
      .updateTable("campus_batches")
      .set(values)
      .where("id", "=", id)
      .where("owner_id", "=", ownerId)
      .execute();
  if (changes.newCode) await withCode((code) => update({ ...set, code }));
  else if (Object.keys(set).length) await update(set);
  return ownBatch(db, ownerId, id);
}

export async function deleteBatch(db: Db, ownerId: string, id: string): Promise<void> {
  const done = await db
    .deleteFrom("campus_batches")
    .where("id", "=", id)
    .where("owner_id", "=", ownerId)
    .executeTakeFirst();
  if (!done.numDeletedRows) throw notFound(GONE);
}

/** Takes a student out of a batch. They may join again while it's open. */
export async function removeStudent(db: Db, ownerId: string, batchId: string, memberId: string) {
  await ownBatch(db, ownerId, batchId);
  const done = await db
    .deleteFrom("campus_members")
    .where("id", "=", memberId)
    .where("batch_id", "=", batchId)
    .executeTakeFirst();
  if (!done.numDeletedRows) throw notFound("That student isn't in this batch.");
}

/* ------------------------------------------------------------------------------- The student */

const NO_CODE = "No open batch has this code. Check it with your placement cell.";

/** What a code leads to, for the student to read before they join. */
export async function inviteFor(db: Db, code: string): Promise<CampusInvite> {
  const row = await db
    .selectFrom("campus_batches as b")
    .innerJoin("users as u", "u.id", "b.owner_id")
    .select(["b.name", "b.college", "u.display_name as by"])
    .where("b.code", "=", code)
    .where("b.open", "=", true)
    .executeTakeFirst();
  if (!row) throw notFound(NO_CODE);
  return row;
}

export async function joinBatch(
  db: Db,
  userId: string,
  { code, roll }: { code: string; roll: string },
  now: Date,
): Promise<CampusMembership[]> {
  await db.transaction().execute(async (trx) => {
    // Locked, so that two students at once can't both take the last place.
    const batch = await trx
      .selectFrom("campus_batches")
      .select("id")
      .where("code", "=", code)
      .where("open", "=", true)
      .forUpdate()
      .executeTakeFirst();
    if (!batch) throw notFound(NO_CODE);
    const held = await trx
      .selectFrom("campus_members")
      .select(({ fn }) => fn.countAll<string>().as("count"))
      .where("batch_id", "=", batch.id)
      .where("user_id", "!=", userId)
      .executeTakeFirstOrThrow();
    if (Number(held.count) >= CAMPUS_LIMITS.students)
      throw conflict("batch_full", "This batch is full. Ask your placement cell for another one.");
    await trx
      .insertInto("campus_members")
      .values({ id: randomUUID(), batch_id: batch.id, user_id: userId, roll, joined_at: now })
      .onConflict((oc) => oc.columns(["batch_id", "user_id"]).doUpdateSet({ roll }))
      .execute();
  });
  return memberships(db, userId);
}

export async function memberships(db: Db, userId: string): Promise<CampusMembership[]> {
  const rows = await db
    .selectFrom("campus_members as m")
    .innerJoin("campus_batches as b", "b.id", "m.batch_id")
    .select(["m.id", "b.name", "b.college", "m.roll", "m.joined_at"])
    .where("m.user_id", "=", userId)
    .orderBy("m.joined_at", "desc")
    .execute();
  return rows.map((row) => ({
    id: row.id,
    batch: row.name,
    college: row.college,
    roll: row.roll,
    joinedAt: row.joined_at.toISOString(),
  }));
}

export async function leaveBatch(db: Db, userId: string, id: string): Promise<CampusMembership[]> {
  const done = await db
    .deleteFrom("campus_members")
    .where("id", "=", id)
    .where("user_id", "=", userId)
    .executeTakeFirst();
  if (!done.numDeletedRows) throw notFound("You aren't in this batch.");
  return memberships(db, userId);
}

/* -------------------------------------------------------------------------------- The report */

const WEEKS = 8;
const mondayOf = (day: string) =>
  addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

/** How a batch is doing: each student, each week, and the modules where most get stuck. */
export async function batchReport(
  db: Db,
  ownerId: string,
  id: string,
  now: Date,
): Promise<CampusReport> {
  const batch = await ownBatch(db, ownerId, id);
  const today = dayOf(now);
  const monday = mondayOf(today);
  const first = addDays(monday, -7 * (WEEKS - 1));
  const zone = sql.lit(ATTENDANCE_ZONE);
  const inBatch = sql`(select user_id from campus_members where batch_id = ${id})`;
  const [members, lessons, tests, days, tasks] = await Promise.all([
    db
      .selectFrom("campus_members as m")
      .innerJoin("users as u", "u.id", "m.user_id")
      .select(["m.id", "m.user_id", "m.roll", "m.joined_at", "u.display_name"])
      .where("m.batch_id", "=", id)
      .orderBy("m.roll")
      .execute(),
    sql<{ user_id: string; count: number }>`
      select user_id, count(*)::int as count from lesson_progress
      where user_id in ${inBatch} group by user_id
    `.execute(db),
    sql<{ user_id: string; taken: number; average: number | null }>`
      select user_id, count(*)::int as taken,
             round(avg(points * 100.0 / nullif(max_points, 0)))::int as average
      from test_sessions
      where user_id in ${inBatch} and submitted_at is not null group by user_id
    `.execute(db),
    sql<{ user_id: string; day: string }>`
      select distinct user_id, to_char(moment at time zone ${zone}, 'YYYY-MM-DD') as day
      from (
        select user_id, created_at as moment from runs where user_id in ${inBatch}
        union all
        select user_id, completed_at from lesson_progress where user_id in ${inBatch}
        union all
        select user_id, submitted_at from test_sessions
          where user_id in ${inBatch} and submitted_at is not null
      ) activity
    `.execute(db),
    db
      .selectFrom("task_progress")
      .select(["user_id", "task_id", "best_points", "failed_submissions", "solved_at"])
      .where("user_id", "in", sql<string>`${inBatch}`)
      .where((eb) => eb.or([eb("solved_at", "is not", null), eb("failed_submissions", ">", 0)]))
      .execute(),
  ]);

  const byUser = <T extends { user_id: string }>(rows: readonly T[]) => {
    const map = new Map<string, T[]>();
    for (const row of rows) {
      const list = map.get(row.user_id);
      if (list) list.push(row);
      else map.set(row.user_id, [row]);
    }
    return map;
  };
  const lessonsOf = new Map(lessons.rows.map((row) => [row.user_id, row.count]));
  const testsOf = new Map(tests.rows.map((row) => [row.user_id, row]));
  const daysOf = byUser(days.rows);
  const tasksOf = byUser(tasks);
  const month = addDays(today, -29);

  const students = members.map((member): CampusStudent => {
    const own = tasksOf.get(member.user_id) ?? [];
    const active = (daysOf.get(member.user_id) ?? []).map((row) => row.day);
    const tracks: Partial<Record<TrackId, number>> = {};
    for (const task of own) {
      const track = task.solved_at ? taskPlace(task.task_id)?.track : undefined;
      if (track) tracks[track] = (tracks[track] ?? 0) + 1;
    }
    const test = testsOf.get(member.user_id);
    return {
      id: member.id,
      name: member.display_name,
      roll: member.roll,
      joinedAt: member.joined_at.toISOString(),
      lastDay: active.reduce<string | null>((top, day) => (!top || day > top ? day : top), null),
      days: active.filter((day) => day >= month).length,
      lessons: lessonsOf.get(member.user_id) ?? 0,
      solved: own.filter((task) => task.solved_at).length,
      points: own.reduce((sum, task) => sum + task.best_points, 0),
      tests: { taken: test?.taken ?? 0, average: test?.average ?? null },
      tracks,
    };
  });

  const topics = new Map<string, CampusTopic & { who: Set<string>; stuckWho: Set<string> }>();
  for (const task of tasks) {
    const place = taskPlace(task.task_id);
    if (!place?.module) continue;
    const topic = topics.get(place.module) ?? {
      course: place.course,
      courseTitle: place.courseTitle,
      module: place.module,
      title: place.title,
      track: place.track,
      tried: 0,
      stuck: 0,
      who: new Set<string>(),
      stuckWho: new Set<string>(),
    };
    topic.who.add(task.user_id);
    if (!task.solved_at) topic.stuckWho.add(task.user_id);
    topics.set(place.module, topic);
  }

  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const week = addDays(first, 7 * i);
    const next = addDays(week, 7);
    const within = (day: string) => day >= week && day < next;
    return {
      week,
      active: new Set(days.rows.filter((row) => within(row.day)).map((row) => row.user_id)).size,
      solved: tasks.filter((task) => task.solved_at && within(dayOf(task.solved_at))).length,
    };
  });

  return {
    batch,
    students,
    topics: [...topics.values()]
      .map(({ who, stuckWho, ...topic }) => ({ ...topic, tried: who.size, stuck: stuckWho.size }))
      .filter((topic) => topic.stuck > 0)
      .sort((a, b) => b.stuck - a.stuck || b.stuck / b.tried - a.stuck / a.tried)
      .slice(0, 30),
    weeks,
    today,
  };
}
