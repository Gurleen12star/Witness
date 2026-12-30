import type { InterviewKind, Verdict, WrittenPoint } from "@witness/shared";
import type { VivaQuestion } from "@witness/shared/viva";

/** One question of an interview, with what a good answer holds where that's known. */
export type StudioQuestion = {
  text: string;
  points?: WrittenPoint[];
  model?: string;
  /** What the question belongs to: a round's section, or the part of a viva. */
  part?: string;
  /** Lines the question is about, shown beside it. */
  code?: { file: string; line: number; text: string };
  /** A problem to solve in the editor instead of an answer in words. */
  task?: string;
  /** A repository to work in, by its room's id: `fs-…` or `sim-…`. */
  repo?: string;
};

/** The kinds of round with an editor, and with a whiteboard. */
export const HAS_CODE: InterviewKind[] = ["technical", "machine-coding", "project", "depth"];
export const HAS_BOARD: InterviewKind[] = ["system-design", "project"];

export const fromViva = (questions: readonly VivaQuestion[]): StudioQuestion[] =>
  questions.map(({ text, points, model, part, code }) => ({
    text,
    points,
    model,
    part,
    ...(code ? { code } : {}),
  }));

/** The prompts of a round with their answer keys, loaded only when a round begins. */
export async function withAnswers(prompts: readonly string[]): Promise<StudioQuestion[]> {
  const { answerFor } = await import("@witness/content/answers");
  return prompts.map((text) => {
    const key = answerFor(text);
    return key ? { text, points: key.points, model: key.model } : { text };
  });
}

export const VERDICT_STYLE: Record<NonNullable<Verdict>, { label: string; className: string }> = {
  right: { label: "Right", className: "bg-success-soft text-success" },
  partly: { label: "Partly right", className: "bg-signal-soft text-signal" },
  wrong: { label: "Not yet", className: "bg-signal-soft text-signal" },
};
