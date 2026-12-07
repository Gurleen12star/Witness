import pg from "pg";
import { createDb } from "../db/db.js";
import { migrateToLatest } from "../db/migrate.js";

export const TEMPLATE = "witness_test_template";

/** Admin connection that may create databases. */
export const adminUrl = () =>
  process.env.TEST_DATABASE_URL ?? "postgres://witness:witness@localhost:5432/postgres";

export const urlFor = (database: string) => {
  const url = new URL(adminUrl());
  url.pathname = `/${database}`;
  return url.toString();
};

/** Builds a migrated template database once; each test file copies it (see app.ts in test/). */
export default async function setup() {
  const admin = new pg.Client({ connectionString: adminUrl() });
  await admin.connect();
  try {
    await admin.query(`drop database if exists ${TEMPLATE} with (force)`);
    await admin.query(`create database ${TEMPLATE}`);
  } finally {
    await admin.end();
  }
  const db = createDb({ connectionString: urlFor(TEMPLATE), max: 1 });
  try {
    await migrateToLatest(db);
  } finally {
    await db.destroy();
  }
}
