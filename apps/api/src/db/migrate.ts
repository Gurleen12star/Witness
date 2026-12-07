import { Migrator, type MigrationResultSet } from "kysely/migration";
import type { Db } from "./db.js";
import { migrations } from "./migrations/index.js";

/**
 * Brings the database up to the latest schema. Kysely takes a lock first, so several API
 * instances starting at once can't run the same migration twice, and each migration runs in a
 * transaction, so a failure leaves the schema as it was.
 */
export async function migrateToLatest(db: Db): Promise<MigrationResultSet> {
  const migrator = new Migrator({
    db,
    provider: { getMigrations: () => Promise.resolve(migrations) },
  });
  const result = await migrator.migrateToLatest();
  if (result.error !== undefined) {
    throw result.error instanceof Error
      ? result.error
      : new Error("Migration failed", { cause: result.error });
  }
  return result;
}
