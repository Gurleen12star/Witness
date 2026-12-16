import type { FilePath, Files } from "@witness/shared";

/**
 * Witty's rules (its built-in brain is in offline-coach.ts). The rules are the same whichever brain answers: in
 * lessons Witty may write and fix code; in tasks it gives hints only until the student has
 * submitted, then it may write too; in tests it's off.
 *
 * The built-in brain answers without any AI service: it explains errors, failing tests and
 * words, points at the next step, and in lessons can write small pieces of code. With Azure
 * OpenAI configured, the API uses a model instead, under the same rules.
 */
export type CoachMode = "lesson" | "task" | "test" | "repo";

/** In a repo round, how the student is using Witty, like the modes of a real round's AI. */
export type RepoAssist = "ask" | "plan" | "agent";
export const REPO_ASSISTS: readonly RepoAssist[] = ["ask", "plan", "agent"];

export type CoachRun = {
  /** Errors the code hit, with where. */
  errors: { text: string; file?: string | undefined; line?: number | undefined }[];
  /** Tests that failed, as the student saw them. */
  failing: { label: string; expected?: string | undefined; got?: string | undefined }[];
  printed: string[];
  passed: number;
  total: number;
};

export type CoachContext = {
  mode: CoachMode;
  /** For tasks: submitted at least once, so Witty may write code. */
  submitted: boolean;
  title: string;
  files: Files;
  activeFile: FilePath;
  cursorLine: number;
  run: CoachRun | null;
  /** The last few messages of this conversation, so Witty can follow up on what was said. */
  earlier?: { role: "student" | "witty"; text: string }[];
  /** Repo rounds: Ask, Plan or Agent, and the round's plan for Plan mode. */
  assist?: RepoAssist;
  plan?: string[];
};

export type CoachEdit = { file: FilePath; content: string; lines: number[]; summary: string };

export type CoachReply = {
  text: string;
  edit: CoachEdit | null;
  mood: "idle" | "happy" | "thinking";
  /** Something worth remembering about how this student learns. */
  note: string | null;
};

/** The lines of `after` that are new or changed compared with `before`. */
export function changedLines(before: string, after: string): number[] {
  const a = before.split("\n");
  const b = after.split("\n");
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length - 1;
  let endB = b.length - 1;
  while (endA >= start && endB >= start && a[endA] === b[endB]) {
    endA -= 1;
    endB -= 1;
  }
  const lines: number[] = [];
  for (let line = start; line <= endB; line += 1) lines.push(line + 1);
  return lines.slice(0, 200);
}

/** Whether Witty may change the student's code here. */
export const mayWrite = (context: Pick<CoachContext, "mode" | "submitted">) =>
  context.mode === "lesson" ||
  context.mode === "repo" ||
  (context.mode === "task" && context.submitted);

/** What Witty may do, said to the student. */
export function coachRule(mode: CoachMode, submitted: boolean): string {
  if (mode === "test") return "Witty is off during tests. You've got this.";
  if (mode === "repo") {
    return "Like a real round's AI: Ask about the code, Plan the change, or let Agent draft it for you to review.";
  }
  if (mode === "task") {
    return submitted
      ? "You've submitted, so Witty can now fix code with you."
      : "Hints only until you submit. Then Witty can fix code with you.";
  }
  return "Ask anything. Witty can write and fix code with you here.";
}
