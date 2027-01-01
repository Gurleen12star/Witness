import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createDb } from "./db/db.js";
import { systemClock } from "./lib/clock.js";
import { scheduleSweep } from "./lib/housekeeping.js";
import { createPasswordHasher } from "./lib/passwords.js";
import { createBreachCheck, noBreachCheck } from "./lib/pwned.js";
import { createMailer } from "./mail/create.js";
import { createLanguage } from "./azure/language.js";
import { withShield } from "./azure/shield.js";
import { createCoachAi } from "./modules/coach/openai.js";
import { githubClient } from "./modules/github/client.js";
import { GITHUB_CALLBACK_PATH } from "./modules/github/routes.js";
import { createWorkerGrader } from "./modules/grading/pool.js";
import { secretBox } from "./lib/secretbox.js";
import { createProviders } from "./modules/oauth/providers.js";
import { registerRoutes } from "./routes.js";

const config = loadConfig();
const db = createDb({ connectionString: config.DATABASE_URL, max: config.DATABASE_POOL_MAX });

const grader = createWorkerGrader({
  ...(config.GRADER_WORKERS ? { size: config.GRADER_WORKERS } : {}),
  timeoutMs: config.GRADER_TIMEOUT_MS,
});

const app = await buildApp(
  {
    config,
    db,
    clock: systemClock,
    passwords: createPasswordHasher(),
    breachCheck: config.BREACH_CHECK ? createBreachCheck() : noBreachCheck,
    providers: createProviders(config, systemClock),
    grader,
    ai: withShield(createCoachAi(config), config),
    language: createLanguage(config),
    github:
      config.GITHUB_CLIENT_ID && config.GITHUB_CLIENT_SECRET && config.GITHUB_TOKEN_KEY
        ? {
            api: githubClient(
              config.GITHUB_CLIENT_ID,
              config.GITHUB_CLIENT_SECRET,
              `${config.API_ORIGIN}${config.API_PATH}${GITHUB_CALLBACK_PATH}`,
            ),
            box: secretBox(config.GITHUB_TOKEN_KEY),
          }
        : null,
    // Filled in below, once the app's logger exists.
    mailer: { send: () => Promise.reject(new Error("mailer not ready")) },
  },
  registerRoutes,
);
app.deps.mailer = createMailer(config, app.log);
// Expired sessions, tokens and rate-limit counters are swept every ten minutes.
const stopSweep = scheduleSweep(
  db,
  () => systemClock.now(),
  (error) => {
    app.log.error({ err: error }, "housekeeping sweep failed");
  },
);

/*
 * Graceful shutdown: on SIGTERM (a deploy or scale-in) stop taking new requests, let the ones in
 * flight finish, then close the database pool. A second signal, or 25 seconds, forces the exit.
 */
let closing = false;
async function shutdown(signal: string) {
  if (closing) process.exit(1);
  closing = true;
  stopSweep();
  app.log.info({ signal }, "shutting down");
  const force = setTimeout(() => process.exit(1), 25_000);
  force.unref();
  try {
    await app.close();
    await grader.close();
    await db.destroy();
    process.exit(0);
  } catch (error) {
    app.log.error({ err: error }, "shutdown failed");
    process.exit(1);
  }
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
  app.log.fatal({ err: reason }, "unhandled rejection");
  void shutdown("unhandledRejection");
});

await app.listen({ port: config.PORT, host: config.HOST });
