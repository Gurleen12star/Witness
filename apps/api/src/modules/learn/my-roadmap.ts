import { isModuleId } from "@witness/content";
import { readCustomRoadmap, type CustomRoadmap } from "@witness/shared";
import type { Db } from "../../db/db.js";
import { AppError } from "../../lib/errors.js";

/** The student's own roadmap, or null if they haven't made one. */
export async function readMyRoadmap(db: Db, userId: string): Promise<CustomRoadmap | null> {
  const row = await db
    .selectFrom("custom_roadmaps")
    .select("roadmap")
    .where("user_id", "=", userId)
    .executeTakeFirst();
  if (!row) return null;
  // Read through the checker again, so a module removed since is dropped rather than shown.
  const read = readCustomRoadmap(row.roadmap, () => true);
  if (!read.ok) return null;
  return {
    ...read.roadmap,
    steps: read.roadmap.steps.map((step) => ({
      ...step,
      moduleIds: step.moduleIds.filter(isModuleId),
    })),
  };
}

/** Saves (or replaces) the student's own roadmap. */
export async function saveMyRoadmap(
  db: Db,
  userId: string,
  input: unknown,
): Promise<CustomRoadmap> {
  const read = readCustomRoadmap(input, isModuleId);
  if (!read.ok) throw new AppError(400, "invalid_roadmap", read.message);
  const json = JSON.stringify(read.roadmap);
  await db
    .insertInto("custom_roadmaps")
    .values({ user_id: userId, roadmap: json })
    .onConflict((oc) => oc.column("user_id").doUpdateSet({ roadmap: json }))
    .execute();
  return read.roadmap;
}

export async function deleteMyRoadmap(db: Db, userId: string): Promise<void> {
  await db.deleteFrom("custom_roadmaps").where("user_id", "=", userId).execute();
}
