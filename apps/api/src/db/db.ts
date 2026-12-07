import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
import type { Database } from "./schema.js";

// Read Postgres `date` columns as plain YYYY-MM-DD strings. The default turns them into a Date at
// local midnight, which shifts a date of birth by a day depending on the server's time zone.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

export type Db = Kysely<Database>;

export type DbOptions = {
  connectionString: string;
  max?: number;
  /** Name shown in pg_stat_activity, to tell the API's connections from others. */
  applicationName?: string;
};

export function createDb({
  connectionString,
  max = 10,
  applicationName = "witness-api",
}: DbOptions): Db {
  const pool = new pg.Pool({
    connectionString,
    max,
    application_name: applicationName,
    // Fail fast instead of queueing forever when the database is unreachable.
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    // A runaway query can't hold a connection for long; auth queries take milliseconds.
    statement_timeout: 10_000,
    query_timeout: 15_000,
  });
  return new Kysely<Database>({ dialect: new PostgresDialect({ pool }) });
}
