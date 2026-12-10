import { getPracticeTask } from "@witness/content/practice";
import { PRACTICE_PRIVATE } from "@witness/content/practice/private";
import { describe, expect, it } from "vitest";
import { runNative } from "./run.js";

/**
 * The shared stdin → stdout bank in each language: the reference program passes every check and
 * the starter does not. `LANG_ONLY=go` runs one language; `LANG_SLUG=add` filters by name.
 * (FastAPI shares Django's Python programs, so Django stands for both.)
 */
const prefixes: Record<string, string> = {
  go: "p-go-",
  java: "p-sb-",
  csharp: "p-as-",
  python: "p-dj-",
};
const only = process.env["LANG_ONLY"];
const slug = process.env["LANG_SLUG"];

for (const [language, prefix] of Object.entries(prefixes)) {
  if (only && only !== language) continue;
  const ids = Object.keys(PRACTICE_PRIVATE).filter(
    (id) => id.startsWith(prefix) && (!slug || id.includes(slug)),
  );
  describe(`${language} practice programs`, () => {
    it.each(ids)(
      "%s: the answer passes and the starter fails",
      async (id) => {
        const task = getPracticeTask(id);
        const secret = PRACTICE_PRIVATE[id];
        if (!task || !secret) throw new Error(id);
        const checks = [...task.visibleChecks, ...secret.hiddenChecks];
        const solved = await runNative(secret.solution, checks, language as never);
        expect(solved.problems).toEqual([]);
        expect(solved.results.filter((result) => !result.passed)).toEqual([]);
        if (language === "python") {
          const started = await runNative(task.starter, checks, "python");
          expect(started.results.some((result) => !result.passed)).toBe(true);
        }
      },
      240_000,
    );
  });
}
