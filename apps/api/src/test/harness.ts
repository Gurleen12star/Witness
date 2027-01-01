import { randomBytes } from "node:crypto";
import type { FastifyInstance } from "fastify";
import pg from "pg";
import { buildApp, type Deps } from "../app.js";
import { loadConfig } from "../config.js";
import { createDb, type Db } from "../db/db.js";
import type { Clock } from "../lib/clock.js";
import { createPasswordHasher } from "../lib/passwords.js";
import { noBreachCheck } from "../lib/pwned.js";
import { MemoryMailer } from "../mail/mailer.js";
import { quickjsGrader } from "../modules/grading/grader.js";
import { registerRoutes } from "../routes.js";
import { adminUrl, TEMPLATE, urlFor } from "./global-setup.js";

export const APP_ORIGIN = "https://witness.test";

/** A clock tests can move forward. */
export class TestClock implements Clock {
  static readonly START = new Date("2026-12-07T06:00:00Z");
  private current = new Date(TestClock.START);
  now = () => new Date(this.current);
  reset() {
    this.current = new Date(TestClock.START);
  }
  advance(seconds: number) {
    this.current = new Date(this.current.getTime() + seconds * 1000);
  }
}

export type Harness = {
  app: FastifyInstance;
  db: Db;
  mailer: MemoryMailer;
  clock: TestClock;
  close: () => Promise<void>;
};

/**
 * A fresh, migrated database copied from the template, and an app wired to it with an
 * in-memory mailer and a controllable clock. Hashing uses light Argon2 settings to keep tests
 * fast; production settings are checked separately.
 */
export async function createHarness(
  overrides: Partial<Deps> = {},
  /** Extra routes for testing the app's own behaviour. */
  extraRoutes?: (app: FastifyInstance) => void,
): Promise<Harness> {
  const name = `witness_test_${randomBytes(6).toString("hex")}`;
  const admin = new pg.Client({ connectionString: adminUrl() });
  await admin.connect();
  await admin.query(`create database ${name} template ${TEMPLATE}`);
  await admin.end();

  const db = createDb({ connectionString: urlFor(name), max: 4 });
  const config = loadConfig({
    NODE_ENV: "test",
    DATABASE_URL: urlFor(name),
    APP_ORIGIN,
    API_ORIGIN: "https://api.witness.test",
  });
  const mailer = new MemoryMailer();
  const clock = new TestClock();
  const app = await buildApp(
    {
      config,
      db,
      clock,
      mailer,
      passwords: createPasswordHasher({ memoryCost: 1024, timeCost: 1, parallelism: 1 }),
      breachCheck: noBreachCheck,
      providers: {},
      grader: quickjsGrader,
      ai: {},
      language: {},
      github: null,
      ...overrides,
    },
    async (instance) => {
      await registerRoutes(instance);
      extraRoutes?.(instance);
    },
  );
  await app.ready();

  return {
    app,
    db,
    mailer,
    clock,
    close: async () => {
      await app.close();
      await db.destroy();
      const cleanup = new pg.Client({ connectionString: adminUrl() });
      await cleanup.connect();
      await cleanup.query(`drop database if exists ${name} with (force)`);
      await cleanup.end();
    },
  };
}
