import { lineOf, sameOutput, withLine, type Fix, type FixVersion } from "@witness/content/fixes";
import type { Trace } from "../simulate/trace";

export type Verdict = {
  right: boolean;
  /** What the student's program printed. */
  out: string;
  /** Why it stopped, when it did. */
  why?: string;
  trace?: Trace;
};
const FILE = {
  python: "main.py",
  cpp: "main.cpp",
  java: "Main.java",
  c: "main.c",
  javascript: "script.js",
} as const;

export const traceOf = async (language: FixVersion["language"], code: string): Promise<Trace> => {
  const { traceProgram } = await import("../simulate/trace");
  return traceProgram({ language, files: { [FILE[language]]: code } });
};

const bare = (text: string) => text.replace(/\s+/g, "").replace(/;$/, "");
/**
 * Whether the student's line does the job. The lesson's own line is known to be right, and the
 * wrong one it started from is known to be wrong; anything else is run, and what counts is what the
 * program prints.
 */
export async function judge(version: FixVersion, text: string): Promise<Verdict> {
  if (bare(text) === bare(lineOf(version))) return { right: true, out: version.out };
  if (version.wrong && bare(text) === bare(version.wrong.text))
    return { right: false, out: version.wrong.out };
  const trace = await traceOf(version.language, withLine(version, text));
  if (trace.error)
    return {
      right: false,
      out: trace.out,
      why: `Line ${String(trace.error.line)}: ${trace.error.message}`,
      trace,
    };
  return { right: !trace.cut && sameOutput(trace.out, version.out), out: trace.out, trace };
}

/** A hundred points, less twenty for each hint and ten for each wrong try. */
export const scoreFor = (hints: number, tries: number) =>
  Math.max(20, 100 - hints * 20 - tries * 10);

export const versionFor = (fix: Fix, language: string): FixVersion =>
  fix.versions.find((version) => version.language === language) ?? (fix.versions[0] as FixVersion);
