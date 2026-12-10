import {
  addDays,
  ATTENDANCE_DAYS,
  ATTENDANCE_ZONE,
  attendanceFrom,
  bundlesFor,
  COURSES,
  coursePath,
  dayOf,
  isCourseId,
  outlineOf,
  type Attendance,
  type Bundle,
  type CourseOutline,
  type PracticeStatus,
} from "@witness/content";
import { PRACTICE, type PracticeEntry } from "@witness/content/practice";
import type { CourseId } from "@witness/shared";
import { sql } from "kysely";
import type { Db } from "../../db/db.js";
import { notFound } from "../../lib/errors.js";
import { enrolledCourses, stackOf } from "./service.js";

/**
 * The days a student learned on: every run of their code, every lesson finished and every test
 * handed in, counted by India's calendar. Read from what's already kept, so attendance can never
 * disagree with the work itself.
 */
export async function readAttendance(db: Db, userId: string, now: Date): Promise<Attendance> {
  const today = dayOf(now);
  const since = new Date(`${addDays(today, -ATTENDANCE_DAYS)}T00:00:00Z`);
  const zone = sql.lit(ATTENDANCE_ZONE);
  const rows = await sql<{ day: string; count: number }>`
    select to_char(moment at time zone ${zone}, 'YYYY-MM-DD') as day, count(*)::int as count
    from (
      select created_at as moment from runs where user_id = ${userId} and created_at >= ${since}
      union all
      select completed_at from lesson_progress where user_id = ${userId} and completed_at >= ${since}
      union all
      select submitted_at from test_sessions
        where user_id = ${userId} and submitted_at is not null and submitted_at >= ${since}
    ) activity
    group by day
  `.execute(db);
  return attendanceFrom(
    rows.rows.map((row) => ({ date: row.day, count: row.count })),
    today,
  );
}

export type Catalog = {
  /** Every course of the track, as the course map outlines it. */
  courses: CourseOutline[];
  /** The courses of the student's plan, in order. */
  path: CourseId[];
  /** Courses they added themselves. */
  enrolled: CourseId[];
  bundles: Bundle[];
};

/** The Learn tab: every course of the full stack track, and which are the student's. */
export async function readCatalog(db: Db, userId: string): Promise<Catalog> {
  const stack = await stackOf(db, userId);
  const enrolled = (await enrolledCourses(db, userId)).filter(isCourseId);
  return {
    courses: COURSES.map(outlineOf),
    path: coursePath(stack),
    enrolled,
    bundles: bundlesFor(stack),
  };
}

/**
 * Adds courses to the student's workspace, from a course's or a path's "Start" in the Learn tab.
 * Courses already in their plan or already added are left as they are.
 */
export async function enrol(db: Db, userId: string, courseIds: string[], now: Date) {
  const stack = await stackOf(db, userId);
  const unknown = courseIds.find((id) => !isCourseId(id));
  if (unknown !== undefined || courseIds.length === 0) throw notFound("That course doesn't exist.");
  const path = new Set<string>(coursePath(stack));
  const fresh = [...new Set(courseIds)].filter((id) => !path.has(id));
  if (fresh.length > 0) {
    await db
      .insertInto("course_enrolments")
      .values(
        fresh.map((id, index) => ({
          user_id: userId,
          course_id: id,
          // Kept in the order given, so a path's courses appear in its order.
          enrolled_at: new Date(now.getTime() + index),
        })),
      )
      .onConflict((oc) => oc.columns(["user_id", "course_id"]).doNothing())
      .execute();
  }
  return { enrolled: (await enrolledCourses(db, userId)).filter(isCourseId) };
}

export type PracticeList = { problems: PracticeEntry[]; status: PracticeStatus };

/** The Practice tab: every problem, and how the student has done on the ones they've tried. */
export async function readPractice(db: Db, userId: string): Promise<PracticeList> {
  await stackOf(db, userId);
  const rows = await db
    .selectFrom("task_progress")
    .select(["task_id", "best_points", "solved_at"])
    .where("user_id", "=", userId)
    .where("task_id", "like", "p-%")
    .execute();
  const status: PracticeStatus = {};
  for (const row of rows) {
    status[row.task_id] = { solved: row.solved_at !== null, points: row.best_points };
  }
  return { problems: PRACTICE, status };
}
