import type { ExecResult } from "@witness/content";
import { judgeCall, judgeOutput, type Check, type CheckResult, type Files } from "@witness/shared";
import { bundle } from "./bundle";
import { runMini } from "./engine";

const lines = (text: string) => text.replace(/\r/g, "").split("\n");
/** As the server compares: no spaces at the ends of lines, no blank lines at the end. */
const tidy = (text: string) =>
  lines(text)
    .map((line) => line.trimEnd())
    .join("\n")
    .trimEnd();

/** Runs a C++ or Java task's files and checks in the browser, as the server's Run button does. */
export async function execMini(
  files: Files,
  checks: readonly Check[],
  language: "cpp" | "java",
): Promise<ExecResult> {
  const { code, place } = bundle(files, language);
  const typed = checks.map((check) => {
    const first = check.kind === "call" ? check.args[0] : undefined;
    return typeof first === "string" ? first : "";
  });
  const inputs = [...new Set(typed)];
  if (inputs.length === 0) inputs.push("");
  const answers = await runMini({ do: "run", language, code, inputs });
  const read = answers.map(({ out, err, error }) => {
    if (!error) return { out, err, error: null };
    const at = place(error.line);
    return { out, err, error: `${at.file}, line ${String(at.line)}: ${error.message}` };
  });
  const of = (input: string) => read[inputs.indexOf(input)] ?? { out: "", err: "", error: "" };
  const syntax = answers[0]?.error?.kind === "syntax" ? read[0]?.error : null;
  const results = checks.map((check, i): CheckResult => {
    const { out, error } = of(typed[i] ?? "");
    if (check.kind === "output")
      return error
        ? {
            label: check.label,
            passed: false,
            expected: check.expected.join("\n"),
            got: `error: ${error}`,
          }
        : judgeOutput(check, lines(out));
    if (check.kind === "call")
      return judgeCall(check, error ? { ok: false, error } : { ok: true, value: tidy(out) });
    return { label: check.label, passed: false, got: "This check needs Witness's servers." };
  });
  const first = read[0];
  return {
    results,
    printed: [
      ...(first?.out ? tidy(first.out).split("\n") : []),
      ...(first?.err ? tidy(first.err).split("\n") : []),
      ...(first?.error && !syntax ? [first.error] : []),
    ],
    problems: syntax ? [syntax] : [],
    table: null,
  };
}
