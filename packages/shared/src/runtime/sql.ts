import type { Check } from "../curriculum.js";
import { plainCell, type SqlOutcome } from "../grading.js";

/** What of PGlite's database the checks need: the browser's and the server's both fit. */
export type PgLike = {
  exec(
    sql: string,
    options?: { rowMode?: "array" },
  ): Promise<{ rows: unknown[]; fields: { name: string }[] }[]>;
  query(
    sql: string,
    params: unknown[],
    options?: { rowMode?: "array" },
  ): Promise<{ rows: unknown[]; fields: { name: string }[] }>;
};

type SqlCheck = Extract<Check, { kind: "sql" }>;

const message = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === "string" ? error : "SQL failed";

/**
 * Answers one SQL check, in the browser and on the server alike: the database is cleared, the
 * check's `setup` runs, then the student's script, and the rows of the check's `query` (or of the
 * script's last statement that returned rows) are what's judged. A mistake comes back as
 * PostgreSQL's own message.
 */
export async function answerSqlCheck(
  pg: PgLike,
  script: string,
  check: SqlCheck,
): Promise<SqlOutcome> {
  try {
    await pg.exec("drop schema if exists public cascade; create schema public;");
    if (check.setup) await pg.exec(check.setup);
    const ran = script.trim() === "" ? [] : await pg.exec(script, { rowMode: "array" });
    let rows: unknown[] | null = null;
    let columns: string[] = [];
    for (let i = ran.length - 1; i >= 0; i -= 1) {
      const result = ran[i];
      if (result && result.fields.length > 0) {
        rows = result.rows;
        columns = result.fields.map((field) => field.name);
        break;
      }
    }
    if (check.query) {
      const answer = await pg.query(check.query, [], { rowMode: "array" });
      rows = answer.rows;
      columns = answer.fields.map((field) => field.name);
    }
    if (rows === null) {
      return {
        ok: false,
        error:
          script.trim() === ""
            ? "answer.sql is empty. Write your SQL there."
            : "Your SQL ran, but it didn't return any rows. Did you write a SELECT?",
      };
    }
    return { ok: true, rows: (rows as unknown[][]).map((row) => row.map(plainCell)), columns };
  } catch (failure) {
    return { ok: false, error: message(failure) };
  }
}
