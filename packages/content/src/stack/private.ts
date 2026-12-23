import type { TaskPrivate } from "@witness/shared";
import { FRONT_SECRETS } from "./front.private.js";
import { FULL_SECRETS } from "./full.private.js";
import { stackEntry } from "./index.js";

/** Server only: a stack round's hidden checks and reference answer. */
export function stackSecret(id: string): TaskPrivate | undefined {
  const entry = stackEntry(id);
  const secret = entry && (FULL_SECRETS[entry.family.id] ?? FRONT_SECRETS[entry.family.id]);
  if (!entry || !secret) return undefined;
  return {
    hiddenChecks: secret.hidden(entry.domain),
    solution: secret.solution(entry.domain),
    commonMistakes: secret.mistakes,
  };
}
