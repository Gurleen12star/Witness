import { getTask, WITTY_PERSONA } from "@witness/content";
import { getTaskPrivate } from "@witness/content/private";
import { getPracticeTask } from "@witness/content/practice";
import { getPracticePrivate } from "@witness/content/practice/private";
import { getSimPrivate, getSimTask } from "@witness/content/sims/private";
import {
  followUpFor,
  isFilePath,
  readFiles,
  scoreInterview,
  watchCode,
  type InterviewReport,
  type RubricLine,
  type Turn,
  type WatchReply,
} from "@witness/shared";
import { z } from "zod";
import type { Db } from "../../db/db.js";
import { badRequest } from "../../lib/errors.js";
import type { ChatMessage, CoachAi } from "./azure.js";
import { guardTaskReply, numbered, runSchema, situation } from "./service.js";

/* ---------------------------------------------------------------------- Watching the code */

const watchSchema = z.object({
  refId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  files: z.unknown(),
  activeFile: z.string().refine(isFilePath, "Unknown file."),
  cursorLine: z.number().int().min(1).max(10_000),
  run: runSchema.nullable(),
  signal: z.enum(["idle", "run", "check"]),
  idleSeconds: z
    .number()
    .int()
    .min(0)
    .max(24 * 60 * 60),
});

const watchReply = z.object({
  speak: z.boolean(),
  verdict: z.enum(["on-track", "mistake", "stuck", "done", "empty"]),
  line: z.number().int().min(1).max(10_000).nullable(),
  text: z.string().max(600),
});

const secretOf = (id: string) => getTaskPrivate(id) ?? getPracticePrivate(id) ?? getSimPrivate(id);

/**
 * Witty looks at the work so far and decides whether to say something: a mistake in a line, a
 * student who has stopped, or an answer to "is this right?". A language model judges the code
 * when there is one; the built-in checker answers otherwise, and the model sees its finding.
 * Before a task is submitted the reply is a hint, never code.
 */
export async function watch(
  db: Db,
  ai: CoachAi,
  userId: string,
  input: unknown,
  now: Date,
): Promise<WatchReply> {
  const body = watchSchema.parse(input);
  const files = readFiles(body.files);
  if (!files) throw badRequest("invalid_files", "Those files can't be read.");
  const where = await situation(db, userId, body.refId, now);
  const task = getTask(body.refId) ?? getPracticeTask(body.refId) ?? getSimTask(body.refId);
  const offline = watchCode({
    signal: body.signal,
    mode: where.mode,
    files,
    activeFile: body.activeFile,
    starter: task?.starter ?? {},
    idleSeconds: body.idleSeconds,
    run: body.run,
  });
  let reply: WatchReply = offline;
  if (ai.chat) {
    try {
      const rules =
        where.mode === "task" && !where.submitted
          ? "They have NOT submitted this task: never write code or show the solution, not even one line. Say which line is wrong and why, or ask one guiding question."
          : "You may quote one short line of code if it helps, but prefer a question that lets them find it.";
      const code = Object.entries(files)
        .map(([name, text]) => `--- ${name} ---\n${numbered(text ?? "").slice(0, 10_000)}`)
        .join("\n");
      const messages: ChatMessage[] = [
        {
          role: "system",
          content: [
            WITTY_PERSONA,
            "You are watching the student's editor live, like a mentor beside them. Judge the code written so far even if it's unfinished: is each line they wrote correct as far as it goes? Find the first real mistake and its line.",
            'Speak only when it helps: a mistake, a failed run, a student who has stopped for a while (idleSeconds ≥ 45), or when they ask (signal "check"). If they\'re typing and on track, stay quiet.',
            "Under 60 words, one idea, warm and specific. End with a question when that helps them think.",
            rules,
            'Reply only with JSON: {"speak": boolean, "verdict": "on-track"|"mistake"|"stuck"|"done"|"empty", "line": number|null, "text": string}.',
            `Task: ${where.title}. ${where.statement}`.slice(0, 1500),
          ].join("\n\n"),
        },
        {
          role: "user",
          content: [
            `signal: ${body.signal}; idleSeconds: ${body.idleSeconds}; cursor line ${body.cursorLine} of ${body.activeFile}`,
            `Their code:\n${code}`,
            body.run
              ? `Last run: ${body.run.passed}/${body.run.total} tests pass. ${body.run.failing
                  .slice(0, 3)
                  .map(
                    (test) =>
                      `Failing "${test.label}" (expected ${test.expected ?? "?"}, got ${test.got ?? "?"}).`,
                  )
                  .join(" ")} ${body.run.errors
                  .slice(0, 2)
                  .map((error) => `Error${error.line ? ` line ${error.line}` : ""}: ${error.text}`)
                  .join(" ")}`
              : "Not run yet.",
            `The built-in checker says: ${offline.verdict}${offline.text ? ` — ${offline.text}` : ""}`,
          ].join("\n\n"),
        },
      ];
      const parsed = watchReply.safeParse(JSON.parse(await ai.chat(messages)));
      if (parsed.success) reply = parsed.data;
    } catch {
      // The model is down or answered badly: the built-in checker's finding stands.
    }
  }
  if (where.mode === "task" && !where.submitted && reply.text) {
    reply = { ...reply, text: guardTaskReply(reply.text, secretOf(body.refId)?.solution ?? null) };
  }
  return reply;
}

/* ---------------------------------------------------------------------- The interviewer */

const kindSchema = z.enum([
  "technical",
  "machine-coding",
  "system-design",
  "behavioural",
  "depth",
  "hr",
  "project",
]);

const turnSchema = z.object({
  question: z.string().max(1000),
  answer: z.string().max(4000),
  code: z.string().max(8000).optional(),
  followUp: z.boolean().optional(),
  verdict: z.enum(["right", "partly", "wrong"]).nullable().optional(),
});

const interviewTurnSchema = z.object({
  kind: kindSchema,
  /** "Microsoft: Coding interview 1", for the model's framing. */
  round: z.string().max(120),
  question: z.string().min(1).max(1000),
  answer: z.string().max(4000),
  code: z.string().max(8000).optional(),
  /** Whether this answer was already to a follow-up: then no further follow-up. */
  followUp: z.boolean(),
  history: z.array(turnSchema).max(20),
});

export type InterviewTurnReply = {
  verdict: "right" | "partly" | "wrong" | null;
  why: string;
  followUp: string | null;
  /** For practice: one coaching line about how to answer better. */
  coach: string;
};

const turnReply = z.object({
  verdict: z.enum(["right", "partly", "wrong"]).nullable(),
  why: z.string().max(400),
  followUp: z.string().max(400).nullable(),
  coach: z.string().max(400),
});

const INTERVIEWER = [
  "You are Witty, interviewing a student in India for a software role, the way a fair, experienced interviewer would. You run one round. You never give the answer.",
  'For the latest answer: judge whether it is technically right ("right", "partly", "wrong"; null for questions with no right answer, such as behavioural or HR) and say why in one sentence.',
  "Then decide on a follow-up that adapts to exactly what they said: probe a gap, a wrong claim, a vague part, or push one level deeper if it was strong. Ask at most one follow-up per question; if the answer was complete and right, use null.",
  '"coach" is one short line on how to answer better next time (structure, precision, trade-offs), written to the student.',
  "If they wrote code, read it: check it runs as described, its complexity and its edge cases.",
  'Reply only with JSON: {"verdict": "right"|"partly"|"wrong"|null, "why": string, "followUp": string|null, "coach": string}.',
].join("\n");

/** One turn of an interview: the verdict on the answer, an adaptive follow-up and a coaching line. */
export async function interviewTurn(ai: CoachAi, input: unknown): Promise<InterviewTurnReply> {
  const body = interviewTurnSchema.parse(input);
  const fallback: InterviewTurnReply = {
    verdict: null,
    why: "",
    followUp: body.followUp ? null : followUpFor(body.kind, body.question, body.answer),
    coach: "",
  };
  if (!ai.chat) return fallback;
  try {
    const transcript = body.history
      .slice(-8)
      .map(
        (turn) =>
          `Q: ${turn.question}\nA: ${turn.answer}${turn.code ? `\nCode:\n${turn.code}` : ""}`,
      )
      .join("\n\n");
    const messages: ChatMessage[] = [
      { role: "system", content: `${INTERVIEWER}\n\nRound: ${body.round} (${body.kind}).` },
      {
        role: "user",
        content: [
          transcript ? `Earlier in this round:\n${transcript}` : "",
          `Question: ${body.question}`,
          `Answer: ${body.answer || "(no answer)"}`,
          body.code ? `Their code:\n${body.code}` : "",
          body.followUp ? "This was already the follow-up: followUp must be null." : "",
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
    ];
    const parsed = turnReply.safeParse(JSON.parse(await ai.chat(messages)));
    if (!parsed.success) return fallback;
    return { ...parsed.data, followUp: body.followUp ? null : parsed.data.followUp };
  } catch {
    return fallback;
  }
}

const reportSchema = z.object({
  kind: kindSchema,
  round: z.string().max(120),
  turns: z.array(turnSchema).max(30),
});

const RUBRIC_NAMES = ["Problem solving", "Communication", "Depth", "Judgment"] as const;

const reportReply = z.object({
  rubric: z
    .array(
      z.object({
        name: z.enum(RUBRIC_NAMES),
        score: z.number().int().min(1).max(5),
        evidence: z.string().max(240).nullable(),
        tip: z.string().max(240),
      }),
    )
    .length(4),
  summary: z.string().max(800),
});

/**
 * The report at the end: the same four rubric lines for everyone, each with a quote from the
 * student's answers and one tip, plus how many answers were right. The model scores when there is
 * one, and the built-in rubric otherwise; the overall number is worked out the same way for both.
 */
export async function interviewReport(ai: CoachAi, input: unknown): Promise<InterviewReport> {
  const body = reportSchema.parse(input);
  const turns: Turn[] = body.turns.map((turn) => ({
    question: turn.question,
    answer: turn.answer,
    ...(turn.code ? { code: turn.code } : {}),
    ...(turn.followUp ? { followUp: true } : {}),
    ...(turn.verdict !== undefined ? { verdict: turn.verdict } : {}),
  }));
  const offline = scoreInterview(body.kind, turns);
  if (!ai.chat || turns.length === 0) return offline;
  try {
    const messages: ChatMessage[] = [
      {
        role: "system",
        content: [
          "You are Witty, writing the report for one interview round, fairly and the same way for every student.",
          "Score four lines from 1 to 5: Problem solving, Communication, Depth, Judgment. For each, quote the student's own words as evidence (or null if there's nothing to quote) and give one specific tip.",
          "Then a short summary (3 sentences): the strongest moment, the biggest gap, and what to practise next.",
          'Reply only with JSON: {"rubric": [{"name": string, "score": number, "evidence": string|null, "tip": string}], "summary": string}.',
        ].join("\n"),
      },
      {
        role: "user",
        content: `Round: ${body.round} (${body.kind})\n\n${turns
          .map(
            (turn) =>
              `Q: ${turn.question}\nA: ${turn.answer || "(no answer)"}${turn.code ? `\nCode:\n${turn.code}` : ""}${turn.verdict ? `\nJudged: ${turn.verdict}` : ""}`,
          )
          .join("\n\n")}`.slice(0, 24_000),
      },
    ];
    const parsed = reportReply.safeParse(JSON.parse(await ai.chat(messages)));
    if (!parsed.success) return offline;
    const rubric: RubricLine[] = RUBRIC_NAMES.map(
      (name) =>
        parsed.data.rubric.find((line) => line.name === name) ??
        (offline.rubric.find((line) => line.name === name) as RubricLine),
    );
    const total = rubric.reduce((sum, line) => sum + line.score, 0);
    const answered = turns.filter((turn) => turn.answer.trim()).length;
    const coverage = turns.length ? answered / turns.length : 0;
    const overall = Math.round(((total - 4) / 16) * 100 * (0.5 + coverage / 2));
    return {
      ...offline,
      rubric,
      overall,
      verdict: overall >= 70 ? "Strong" : overall >= 45 ? "Promising" : "Keep practising",
      summary: parsed.data.summary,
    };
  } catch {
    return offline;
  }
}
