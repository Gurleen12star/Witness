import type { SimLanguage, Trace } from "../simulate/trace";

export const FILE_OF: Record<SimLanguage, string> = {
  python: "main.py",
  cpp: "main.cpp",
  java: "Main.java",
  c: "main.c",
  javascript: "script.js",
};
export const NAME_OF: Record<SimLanguage | "sql", string> = {
  python: "Python",
  cpp: "C++",
  java: "Java",
  c: "C",
  javascript: "JavaScript",
  sql: "SQL",
};
/** An empty program in each language: what everybody types first anyway. */
export const START_OF: Record<SimLanguage, string> = {
  python: "# Follow your algorithm, one step at a time.\n",
  javascript: "// Follow your algorithm, one step at a time.\n",
  c: "#include <stdio.h>\n\nint main() {\n    // Follow your algorithm, one step at a time.\n\n    return 0;\n}\n",
  cpp: "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Follow your algorithm, one step at a time.\n\n    return 0;\n}\n",
  java: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        // Follow your algorithm, one step at a time.\n\n    }\n}\n",
};

export type Ran = { out: string; problem: string | null; trace: Trace };

/** Runs a program once with what's typed at it. */
export async function runProgram(
  language: SimLanguage,
  files: Record<string, string>,
  typed: string,
): Promise<Ran> {
  const { traceProgram } = await import("../simulate/trace");
  const trace = await traceProgram({ language, files, typed });
  return {
    out: trace.out,
    problem: trace.error
      ? `Line ${String(trace.error.line)}: ${trace.error.message}`
      : trace.cut
        ? "It ran for very long. Is there a loop that never ends?"
        : null,
    trace,
  };
}

/** The same words and numbers in the same order: a lab isn't lost over a space. */
export const sameAnswer = (a: string, b: string) => {
  const tidy = (text: string) => text.trim().split(/\s+/).join(" ");
  return tidy(a) === tidy(b);
};
/** The right values with other words around them: "Largest: 45" for "The largest is 45". */
export const sameValues = (a: string, b: string) => {
  const values = (text: string) => (text.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const [x, y] = [values(a), values(b)];
  return (
    y.length > 0 && x.length === y.length && x.every((n, i) => Math.abs(n - (y[i] ?? 0)) < 0.011)
  );
};
