import type { Files } from "@witness/shared";
import { runPython } from "../python/runtime";
import type { LearnSource } from "../workspace/source";

/** One thing an agent did: thought, used a tool, was stopped by a rule, or answered. */
export type AgentStep = {
  kind: "model" | "tool" | "check" | "answer" | "error";
  title: string;
  text: string;
  tokens: number;
  ms: number;
  bad?: boolean;
};
export type AgentRun = { steps: AgentStep[]; error: string | null; printed: string[] };
export type Whose = "given" | "yours";

const MARK = "@@agent@@";
const KINDS: readonly string[] = ["model", "tool", "check", "answer", "error"];
const text = (value: unknown) =>
  typeof value === "string" ? value : value === undefined ? "" : JSON.stringify(value);
const number = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;

/** The steps a run printed. Student code may print anything, so every field is checked. */
export function readSteps(printed: readonly string[]): AgentStep[] {
  const line = printed.find((entry) => entry.startsWith(MARK));
  if (!line) return [];
  try {
    const found: unknown = JSON.parse(line.slice(MARK.length));
    if (!Array.isArray(found)) return [];
    return found.slice(0, 60).flatMap((entry: unknown): AgentStep[] => {
      if (!entry || typeof entry !== "object") return [];
      const step = entry as Record<string, unknown>;
      return [
        {
          kind: (KINDS.includes(String(step["kind"])) ? step["kind"] : "tool") as AgentStep["kind"],
          title: text(step["title"]).slice(0, 160) || "Step",
          text: text(step["text"]).slice(0, 1200),
          tokens: number(step["tokens"]),
          ms: number(step["ms"]),
          ...(step["bad"] === true ? { bad: true } : {}),
        },
      ];
    });
  } catch {
    return [];
  }
}

/** Runs one message through the agent the round came with, or the student's own, in the browser. */
export async function playAgent(
  files: Files,
  whose: Whose,
  message: string,
  source: LearnSource,
): Promise<AgentRun> {
  const main = `import json\nfrom play import play\nprint(${JSON.stringify(MARK)} + json.dumps(play(${JSON.stringify(whose)}, ${JSON.stringify(message)}), default=str))\n`;
  const run = await runPython({ ...files, "main.py": main }, [], { limitMs: 30_000 });
  if (run.unavailable && !source.local) {
    const done = await source.snippet("python", { ...files, "main.py": main });
    return {
      steps: readSteps(done.printed),
      error: done.problems.join("\n") || null,
      printed: done.printed.filter((line) => !line.startsWith(MARK)),
    };
  }
  return {
    steps: readSteps(run.printed),
    error: run.timedOut ? "The agent didn't stop within half a minute." : run.error,
    printed: run.printed.filter((line) => !line.startsWith(MARK)),
  };
}
