import type { Check, CheckResult, Files, RunLanguage } from "@witness/shared";
import { ENTRY_FILE } from "@witness/shared";
import { Runner, RUNNER_SRC } from "./runner";

export type Answer = { files: Files; checks: readonly Check[]; language?: RunLanguage };

/**
 * Runs several answers in the browser, one after another, in a runner frame nobody sees, and
 * returns what each one's checks said. The preview uses it to grade a test, which has no server.
 */
export async function gradeHeadless(answers: readonly Answer[]): Promise<CheckResult[][]> {
  if (typeof document === "undefined") return answers.map(() => []);
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts");
  frame.setAttribute("title", "Grading");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText =
    "position:fixed;left:-9999px;top:0;width:640px;height:480px;border:0;visibility:hidden";
  frame.src = RUNNER_SRC;
  document.body.appendChild(frame);
  const runner = new Runner();
  runner.connect();
  runner.attach(frame);
  try {
    const all: CheckResult[][] = [];
    for (const answer of answers) {
      const language = answer.language ?? "html";
      const outcome = await runner.run(
        answer.files,
        answer.checks,
        language === "html" ? "index.html" : ENTRY_FILE[language],
        language,
      );
      all.push(outcome.results);
    }
    return all;
  } finally {
    runner.dispose();
    frame.remove();
  }
}
