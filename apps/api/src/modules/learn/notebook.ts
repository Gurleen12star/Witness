import { sql } from "kysely";
import { z } from "zod";
import type { Db } from "../../db/db.js";
import { AppError } from "../../lib/errors.js";

/**
 * A student's notebook: their answers to questions, timed tests, designs and drawings, and hiring
 * scores, so they follow the account to any device. The website keeps a copy in the browser and
 * saves each note under its key. The server reads only which track was open last, for the next log-in.
 */
export const NOTE_LIMIT = 300_000;
/** A note's text as JSON, where every quote may take two characters. */
export const NOTE_BODY_LIMIT = 1024 * 1024;
const NOTES_LIMIT = 500;
const TOTAL_LIMIT = 5_000_000;

export type Note = { key: string; value: string; rev: number };

export const noteParams = z.object({
  key: z.string().regex(/^[a-z0-9_-]{1,96}$/, "Unknown note."),
});
export const sinceQuery = z.object({
  since: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER).default(0),
});
/** `base` is the revision the browser last saw of this note: 0 when it knows of none. */
export const noteBody = z.object({
  value: z.string().max(NOTE_LIMIT),
  base: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
});

/** The notes that changed after a revision; every note from 0. */
export async function notesSince(db: Db, userId: string, since: number): Promise<Note[]> {
  const rows = await db
    .selectFrom("notebook_notes")
    .select(["key", "value", "rev"])
    .where("user_id", "=", userId)
    .where("rev", ">", String(since))
    .orderBy("rev")
    .execute();
  return rows.map((row) => ({ ...row, rev: Number(row.rev) }));
}

/**
 * Saves a note, unless another device saved it since: then nothing changes, and the note as it is
 * now comes back for the browser to join with its own.
 */
export async function saveNote(
  db: Db,
  userId: string,
  key: string,
  { value, base }: z.infer<typeof noteBody>,
): Promise<{ saved: true; rev: number } | { saved: false; note: Note }> {
  const held = await db
    .selectFrom("notebook_notes")
    .select(({ fn }) => [
      fn.countAll<string>().as("notes"),
      sql<string>`coalesce(sum(char_length(value)), 0)`.as("size"),
    ])
    .where("user_id", "=", userId)
    .where("key", "!=", key)
    .executeTakeFirstOrThrow();
  if (Number(held.notes) >= NOTES_LIMIT || Number(held.size) + value.length > TOTAL_LIMIT)
    throw new AppError(413, "notebook_full", "Your notebook is full. Clear an old drawing first.");
  const row = await db
    .insertInto("notebook_notes")
    .values({ user_id: userId, key, value })
    .onConflict((oc) =>
      oc
        .columns(["user_id", "key"])
        .doUpdateSet({ value, rev: sql`nextval('notebook_rev')` })
        .where("notebook_notes.rev", "=", String(base)),
    )
    .returning("rev")
    .executeTakeFirst();
  if (row) return { saved: true, rev: Number(row.rev) };
  const now = await db
    .selectFrom("notebook_notes")
    .select(["key", "value", "rev"])
    .where("user_id", "=", userId)
    .where("key", "=", key)
    .executeTakeFirstOrThrow();
  return { saved: false, note: { ...now, rev: Number(now.rev) } };
}
