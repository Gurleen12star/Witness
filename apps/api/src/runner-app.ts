import { createHash, timingSafeEqual } from "node:crypto";
import type { Check } from "@witness/shared";
import { NATIVE_LANGUAGES } from "@witness/shared";
import Fastify, { type FastifyInstance } from "fastify";
import { z } from "zod";
import { MysqlBusyError, runMysql } from "./modules/grading/native/mysql.js";
import { NativeBusyError, runNative } from "./modules/grading/native/run.js";

const files = z.record(z.string().max(200), z.string().max(400_000));
const job = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("native"),
    files,
    checks: z.array(z.looseObject({ kind: z.string() })).max(200),
    language: z.enum(NATIVE_LANGUAGES),
  }),
  z.object({
    kind: z.literal("mysql"),
    files,
    checks: z.array(z.looseObject({ kind: z.string() })).max(200),
  }),
]);
const hash = (text: string) => createHash("sha256").update(text).digest();

/** The runner: takes a student's program and its checks, runs them, and answers what happened. */
export function buildRunner(token: string, options: { logger?: boolean } = {}): FastifyInstance {
  if (token.length < 16) throw new Error("RUNNER_TOKEN must be at least 16 characters");
  const app = Fastify({ logger: options.logger ?? false, bodyLimit: 4 * 1024 * 1024 });
  const expected = hash(`Bearer ${token}`);
  app.get("/healthz", () => ({ status: "ok" }));
  app.post("/run", async (request, reply) => {
    if (!timingSafeEqual(hash(request.headers.authorization ?? ""), expected))
      return reply.status(401).send({ error: "unauthorized" });
    const parsed = job.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: "bad job" });
    try {
      // The API wrote these from its own lessons; here they only need to be lists of the right size.
      return parsed.data.kind === "native"
        ? await runNative(
            parsed.data.files,
            parsed.data.checks as unknown as Check[],
            parsed.data.language,
          )
        : await runMysql(
            parsed.data.files,
            parsed.data.checks as unknown as Extract<Check, { kind: "sql" }>[],
          );
    } catch (error) {
      if (error instanceof NativeBusyError || error instanceof MysqlBusyError)
        return reply.status(429).send({ error: "busy" });
      throw error;
    }
  });
  return app;
}
