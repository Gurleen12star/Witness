import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { newId } from "../lib/ids.js";
import { createHarness, type Harness } from "../test/harness.js";
import type { Kysely } from "kysely";
import { migrations } from "./migrations/index.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());

const user = (overrides: Record<string, unknown> = {}) => ({
  id: newId(),
  email: `s${Math.random().toString(36).slice(2)}@college.edu`,
  display_name: "Priya",
  status: "active" as const,
  ...overrides,
});

describe("schema", () => {
  it("stores dates of birth exactly as given, whatever the server's time zone", async () => {
    const row = user({ date_of_birth: "2008-12-08" });
    await h.db.insertInto("users").values(row).execute();
    const stored = await h.db
      .selectFrom("users")
      .select("date_of_birth")
      .where("id", "=", row.id)
      .executeTakeFirstOrThrow();
    expect(stored.date_of_birth).toBe("2008-12-08");
  });

  it("keeps emails unique and normalised", async () => {
    const row = user({ email: "same@college.edu" });
    await h.db.insertInto("users").values(row).execute();
    await expect(
      h.db
        .insertInto("users")
        .values(user({ email: "same@college.edu" }))
        .execute(),
    ).rejects.toThrow(/users_email_unique/);
    await expect(
      h.db
        .insertInto("users")
        .values(user({ email: "Upper@College.edu" }))
        .execute(),
    ).rejects.toThrow(/users_email_normalised/);
  });

  it("only accepts known statuses and Argon2id hashes", async () => {
    await expect(
      h.db
        .insertInto("users")
        .values(user({ status: "admin" }))
        .execute(),
    ).rejects.toThrow(/users_status/);
    const row = user();
    await h.db.insertInto("users").values(row).execute();
    await expect(
      h.db
        .insertInto("password_credentials")
        .values({ user_id: row.id, hash: "plaintext" })
        .execute(),
    ).rejects.toThrow(/argon2id/);
  });

  it("deletes everything tied to an account with it, but keeps the audit trail", async () => {
    const row = user();
    await h.db.insertInto("users").values(row).execute();
    await h.db
      .insertInto("sessions")
      .values({
        id: newId(),
        token_hash: Buffer.alloc(32, 1),
        user_id: row.id,
        expires_at: new Date(),
      })
      .execute();
    await h.db.insertInto("audit_events").values({ user_id: row.id, event: "test" }).execute();
    await h.db.deleteFrom("users").where("id", "=", row.id).execute();

    const sessions = await h.db
      .selectFrom("sessions")
      .where("user_id", "=", row.id)
      .selectAll()
      .execute();
    expect(sessions).toEqual([]);
    const audit = await h.db
      .selectFrom("audit_events")
      .where("event", "=", "test")
      .selectAll()
      .execute();
    expect(audit).toHaveLength(1);
    expect(audit[0]?.user_id).toBeNull();
  });

  it("updates updated_at on every change", async () => {
    const row = user();
    await h.db.insertInto("users").values(row).execute();
    const before = await h.db
      .selectFrom("users")
      .select("updated_at")
      .where("id", "=", row.id)
      .executeTakeFirstOrThrow();
    await sql`select pg_sleep(0.01)`.execute(h.db);
    await h.db
      .updateTable("users")
      .set({ display_name: "Ravi" })
      .where("id", "=", row.id)
      .execute();
    const after = await h.db
      .selectFrom("users")
      .select("updated_at")
      .where("id", "=", row.id)
      .executeTakeFirstOrThrow();
    expect(after.updated_at.getTime()).toBeGreaterThan(before.updated_at.getTime());
  });

  it("can roll every migration back and forward again", async () => {
    const db = h.db as unknown as Kysely<unknown>;
    const names = Object.keys(migrations).reverse();
    for (const name of names) await migrations[name]?.down?.(db);
    const { rows } = await sql<{ n: number }>`
      select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_name <> 'kysely_migration' and table_name <> 'kysely_migration_lock'
    `.execute(h.db);
    expect(rows[0]?.n).toBe(0);
    for (const name of Object.keys(migrations)) await migrations[name]?.up(db);
  });
});
