import { createHmac } from "node:crypto";
import {
  PROJECTS,
  generateProject,
  higherIsBetter,
  meetsTarget,
  projectById,
  projectCsv,
  readPredictions,
  scoreProject,
  type ProjectData,
  type ProjectSpec,
} from "@witness/shared";
import { sql } from "kysely";
import type { Db } from "../../db/db.js";
import { badRequest, notFound } from "../../lib/errors.js";

/**
 * The AI projects: datasets students train on anywhere (a free Colab or Kaggle GPU) and score by
 * uploading predictions. Test labels come from a secret seed and never leave the server.
 */

const DEV_SEED = "witness-dev-project-seed";

/** The secret seed of one project: the same for everyone, unknown to the website. */
export const projectSeed = (secret: string | undefined, id: string) =>
  createHmac("sha256", secret ?? DEV_SEED)
    .update(`project:${id}`)
    .digest("hex");

const cache = new Map<string, ProjectData>();
function dataFor(project: ProjectSpec, secret: string | undefined): ProjectData {
  const key = `${secret ?? ""}:${project.id}`;
  let data = cache.get(key);
  if (!data) {
    data = generateProject(project, projectSeed(secret, project.id));
    cache.set(key, data);
  }
  return data;
}

function find(id: string): ProjectSpec {
  const project = projectById(id);
  if (!project) throw notFound("There's no such project.");
  return project;
}

export type ProjectSummary = {
  id: string;
  best: number | null;
  attempts: number;
  done: boolean;
};

export async function listProjects(db: Db, userId: string): Promise<ProjectSummary[]> {
  const rows = await db
    .selectFrom("ai_project_scores")
    .select(["project_id", "best", "attempts"])
    .where("user_id", "=", userId)
    .execute();
  const mine = new Map(rows.map((r) => [r.project_id, r]));
  return PROJECTS.map((project) => {
    const row = mine.get(project.id);
    return {
      id: project.id,
      best: row ? row.best : null,
      attempts: row ? row.attempts : 0,
      done: row ? meetsTarget(project, row.best) : false,
    };
  });
}

export function projectFile(id: string, part: string, secret: string | undefined): string {
  const project = find(id);
  if (part !== "train" && part !== "test") throw notFound("There's no such file.");
  return projectCsv(project, dataFor(project, secret), part);
}

export type ProjectResult = {
  score: number;
  best: number;
  attempts: number;
  done: boolean;
  rank: number;
};

export async function submitProject(
  db: Db,
  userId: string,
  id: string,
  body: unknown,
  secret: string | undefined,
): Promise<ProjectResult> {
  const project = find(id);
  const csv =
    typeof body === "object" && body && "csv" in body ? (body).csv : null;
  if (typeof csv !== "string")
    throw badRequest("invalid_predictions", "Send the predictions file's text.");
  const data = dataFor(project, secret);
  const read = readPredictions(csv, data.test.length);
  if (!read.ok) throw badRequest("invalid_predictions", read.message);
  const score = scoreProject(
    project.metric,
    data.test.map((row) => row.label),
    read.values,
  );
  const better = higherIsBetter(project.metric);
  const row = await db
    .insertInto("ai_project_scores")
    .values({ user_id: userId, project_id: id, best: score, last: score, attempts: 1 })
    .onConflict((oc) =>
      oc.columns(["user_id", "project_id"]).doUpdateSet({
        last: score,
        attempts: sql`ai_project_scores.attempts + 1`,
        best: better
          ? sql`greatest(ai_project_scores.best, ${score})`
          : sql`least(ai_project_scores.best, ${score})`,
      }),
    )
    .returning(["best", "attempts"])
    .executeTakeFirstOrThrow();
  const ahead = await db
    .selectFrom("ai_project_scores")
    .select((eb) => eb.fn.countAll<string>().as("n"))
    .where("project_id", "=", id)
    .where("best", better ? ">" : "<", row.best)
    .executeTakeFirstOrThrow();
  return {
    score,
    best: row.best,
    attempts: row.attempts,
    done: meetsTarget(project, row.best),
    rank: Number(ahead.n) + 1,
  };
}

export type BoardEntry = {
  rank: number;
  name: string;
  best: number;
  attempts: number;
  me: boolean;
};

/** The top 20, with first names and an initial only. */
export async function leaderboard(db: Db, userId: string, id: string): Promise<BoardEntry[]> {
  const project = find(id);
  const better = higherIsBetter(project.metric);
  const rows = await db
    .selectFrom("ai_project_scores as s")
    .innerJoin("users as u", "u.id", "s.user_id")
    .select(["s.user_id", "s.best", "s.attempts", "u.display_name"])
    .where("s.project_id", "=", id)
    .orderBy("s.best", better ? "desc" : "asc")
    .orderBy("s.updated_at", "asc")
    .limit(20)
    .execute();
  let rank = 0;
  let previous: number | null = null;
  return rows.map((r, i) => {
    if (r.best !== previous) rank = i + 1;
    previous = r.best;
    const [first = "Student", last = ""] = r.display_name.trim().split(/\s+/);
    return {
      rank,
      name: last ? `${first} ${last[0]}.` : first,
      best: r.best,
      attempts: r.attempts,
      me: r.user_id === userId,
    };
  });
}
