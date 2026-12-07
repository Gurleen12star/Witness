/* Runs pending migrations: `pnpm --filter @witness/api migrate`. */
import { pino } from "pino";
import { createDb } from "./db.js";
import { migrateToLatest } from "./migrate.js";

const log = pino({ name: "migrate" });
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  log.fatal("DATABASE_URL is not set");
  process.exit(1);
}

const db = createDb({ connectionString, max: 1, applicationName: "witness-migrate" });
try {
  const { results = [] } = await migrateToLatest(db);
  for (const result of results) log.info({ migration: result.migrationName }, result.status);
  if (results.length === 0) log.info("already up to date");
} catch (error) {
  log.fatal({ err: error }, "migration failed");
  process.exitCode = 1;
} finally {
  await db.destroy();
}
