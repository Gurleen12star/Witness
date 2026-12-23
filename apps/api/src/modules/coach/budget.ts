import type { Db } from "../../db/db.js";
import { limit } from "../../lib/rate-limit.js";
import type { CoachAi } from "./azure.js";

const DAY = 24 * 60 * 60;

type Log = { warn: (details: object, message: string) => void };
type Deps = {
  db: Db;
  ai: CoachAi;
  clock: { now: () => Date };
  config: { AI_DAILY_CALLS: number; AI_DAILY_VOICE: number };
};

/**
 * The model as one student may use it today. Past the day's share it fails like a model that's
 * down, so every caller falls back to Witty's built-in brain: the student never sees an error,
 * and one busy account can't spend everybody's money. Failures are logged without their words.
 */
export function aiFor(deps: Deps, userId: string, log: Log): CoachAi {
  const { db, ai, clock, config } = deps;
  const guarded = async <T>(kind: string, max: number, call: () => Promise<T>): Promise<T> => {
    await limit(db, `ai:${kind}:${userId}`, { max, windowSeconds: DAY }, clock.now());
    try {
      return await call();
    } catch (error) {
      log.warn({ kind, reason: error instanceof Error ? error.message : "unknown" }, "ai failed");
      throw error;
    }
  };
  const { chat, realtime } = ai;
  return {
    ...(chat
      ? { chat: (messages) => guarded("chat", config.AI_DAILY_CALLS, () => chat(messages)) }
      : {}),
    ...(realtime
      ? { realtime: (session) => guarded("voice", config.AI_DAILY_VOICE, () => realtime(session)) }
      : {}),
  };
}
