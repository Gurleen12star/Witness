import type { Check, CheckResult } from "./curriculum.js";
import { judgeCall } from "./grading.js";

/**
 * Tasks whose answer is a server: each check is a request, and what must come back. The server
 * boots the student's program and asks it; the browser does the same for the languages it can run.
 */
export const REQUEST_FN = "__request";
export const EVAL_FN = "__eval";

export const isServerTask = (checks: readonly Check[]): boolean =>
  checks.some(
    (check) => check.kind === "call" && (check.fn === REQUEST_FN || check.fn === EVAL_FN),
  );

export type ServerAnswer = { ok: boolean; value?: unknown; error?: string };

/** Asks the running program every check, in order, and judges what came back. */
export async function askServer(
  checks: readonly Check[],
  ask: (request: unknown, index: number) => Promise<ServerAnswer>,
): Promise<CheckResult[]> {
  const results: CheckResult[] = [];
  // Values one request hands to the next: a token from a login, an ETag from a read.
  const saved = new Map<string, string>();
  const fill = (text: string) =>
    text.replace(/\{\{([a-z][a-z0-9_]*)\}\}/gi, (_, name: string) => saved.get(name) ?? "");
  for (const [index, check] of checks.entries()) {
    if (check.kind !== "call") {
      results.push({
        label: check.label,
        passed: false,
        expected: "",
        got: "error: This check does not apply here.",
      });
      continue;
    }
    try {
      const spec = check.args[0] as Record<string, unknown> | undefined;
      const request: unknown =
        check.fn === EVAL_FN
          ? { exec: check.args[0] }
          : (JSON.parse(fill(JSON.stringify(spec))) as unknown);
      const answer = await ask(request, index);
      if (!answer.ok) {
        results.push(judgeCall(check, { ok: false, error: answer.error ?? "The server failed." }));
        continue;
      }
      let value = check.fn === EVAL_FN ? (answer.value as { value: unknown }).value : answer.value;
      if (check.fn === REQUEST_FN) {
        value = tidyResponse(value);
        const keep =
          spec && typeof spec["save"] === "object"
            ? (spec["save"] as { name?: string; from?: string })
            : null;
        if (keep?.name && keep.from) {
          const found = pick(value, keep.from);
          saved.set(keep.name, typeof found === "string" ? found : JSON.stringify(found ?? ""));
        }
        value = shape(value, check.expected);
      }
      results.push(judgeCall(check, { ok: true, value: value as never }));
    } catch (failure) {
      const why = failure instanceof Error ? failure.message : "The server failed.";
      results.push(judgeCall(check, { ok: false, error: why }));
    }
  }
  return results;
}

/** A text body without the newline a framework may add; headers by lower-case name. */
function tidyResponse(value: unknown): unknown {
  if (value && typeof value === "object" && "body" in value) {
    const out = { ...(value as Record<string, unknown>) };
    if (typeof out["body"] === "string") out["body"] = out["body"].replace(/\r?\n+$/, "");
    return out;
  }
  return value;
}

/** The value at a dotted path: `body.token`, `headers.etag`. */
function pick(value: unknown, path: string): unknown {
  let here: unknown = value;
  for (const part of path.split(".")) {
    if (here && typeof here === "object") here = (here as Record<string, unknown>)[part];
    else return undefined;
  }
  return here;
}

/**
 * Cuts what came back down to what the check asks about: a check that expects only a status
 * ignores the body, and an expected "<string>" matches any non-empty string, such as a token.
 */
function shape(actual: unknown, expected: unknown): unknown {
  if (typeof expected === "string" && expected.startsWith("contains:"))
    return typeof actual === "string" && actual.includes(expected.slice(9)) ? expected : actual;
  if (expected === "<string>")
    return typeof actual === "string" && actual !== "" ? "<string>" : actual;
  if (Array.isArray(expected) && Array.isArray(actual))
    return actual.map((item, index) => shape(item, expected[index]));
  if (
    expected &&
    typeof expected === "object" &&
    actual &&
    typeof actual === "object" &&
    !Array.isArray(actual)
  ) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(expected)) {
      out[key] = shape(
        (actual as Record<string, unknown>)[key],
        (expected as Record<string, unknown>)[key],
      );
    }
    return out;
  }
  return actual;
}
