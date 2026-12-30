import type { InterviewKind, SolveIn, Verdict, WrittenPoint } from "@witness/shared";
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
  /** Minutes for the work, when the question is a problem or a repository. */
  minutes?: number;
  /** The language the editor opens in until the student has chosen one. */
  language?: SolveIn;
  /** Answered at the whiteboard, with Witty beside it. */
  board?: boolean;
};

/** How long the work of a question may take when it doesn't say. */
export const workMinutes = (asked: StudioQuestion): number =>
  asked.minutes ?? (asked.repo ? 30 : 20);
/** What Witty says before it goes quiet and the editor opens. */
export const codingIntro = (minutes: number, again = false) =>
  `${again ? "Time for another problem." : "Now it's time to write some code."} I'll open an editor with the whole problem: the examples, the constraints and the test cases. You have ${String(minutes)} minutes. I'll stop speaking while you work. Run your code as often as you like, and submit it when it passes. Then we'll talk about it.`;
export const repoIntro = (minutes: number) =>
  `Next, a real repository with a ticket. You have ${String(minutes)} minutes. Read first, make a plan, and use the assistant if it helps, but you answer for every line it writes. I'll stop speaking while you work. Run the tests, submit, and then we'll talk about what you did.`;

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
