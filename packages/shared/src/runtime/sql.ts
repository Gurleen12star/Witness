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

/** Removes every role except the built-in ones and the one running the checks. */
const DROP_ROLES = `do $$
declare r record;
begin
  for r in select rolname from pg_roles where rolname !~ '^pg_' and rolname <> current_user loop
    execute format('drop owned by %I cascade', r.rolname);
    execute format('drop role %I', r.rolname);
  end loop;
end $$;`;

const message = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === "string" ? error : "SQL failed";

/**
 * Answers one SQL check, in the browser and on the server alike: the database is cleared, the
 * check's `setup` runs, then the student's script, and the rows of the check's `query` (any number of statements; the
 * last one that gave rows) or, without one, of the script's last statement that gave rows are what's
 * judged. A mistake comes back as
 * PostgreSQL's own message.
 */
export async function answerSqlCheck(
  pg: PgLike,
  script: string,
  check: SqlCheck,
): Promise<SqlOutcome> {
  try {
    // A clean start: no leftover session settings (such as `set role`), no tables, and none of the
    // roles an earlier check's script made, because roles belong to the whole server.
    await pg.exec(
      "reset role; drop schema if exists public cascade; create schema public; grant usage on schema public to public;",
    );
    await pg.exec(DROP_ROLES);
    if (check.setup) await pg.exec(check.setup);
    // The rows of the last statement that gave any: of the script, or of the check's own query.
    const lastRows = (results: Awaited<ReturnType<PgLike["exec"]>>) => {
      for (let i = results.length - 1; i >= 0; i -= 1) {
        const result = results[i];
        if (result && result.fields.length > 0)
          return { rows: result.rows, columns: result.fields.map((field) => field.name) };
      }
      return null;
    };
    const ran = script.trim() === "" ? [] : await pg.exec(script, { rowMode: "array" });
    let found = lastRows(ran);
    if (check.query) found = lastRows(await pg.exec(check.query, { rowMode: "array" }));
    const rows = found?.rows ?? null;
    const columns = found?.columns ?? [];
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
