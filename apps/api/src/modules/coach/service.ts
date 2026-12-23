import {
  changedLines,
  coachRule,
  getLesson,
  getTask,
  mayWrite,
  offlineCoach,
  repoRoundOfTask,
  WITTY_PERSONA,
  type CoachContext,
  type CoachEdit,
  type CoachReply,
} from "@witness/content";
import { getTaskPrivate } from "@witness/content/private";
import { getPracticePrivate } from "@witness/content/practice/private";
import { getSimPrivate } from "@witness/content/sims/private";
import { isFilePath, MAX_FILE_LENGTH, readFiles, type Files } from "@witness/shared";
import { sql } from "kysely";
import { z } from "zod";
import type { Db } from "../../db/db.js";
import { badRequest, forbidden, notFound } from "../../lib/errors.js";
import { newId } from "../../lib/ids.js";
import { jsonb, lessonWithText, moduleTaskFor, requireLearner } from "../learn/service.js";
import type { ChatMessage, CoachAi, RealtimeSession } from "./azure.js";

export const runSchema = z.object({
  errors: z
    .array(
      z.object({
        text: z.string().max(500),
        file: z.string().max(20).optional(),
        line: z.number().int().min(1).max(10_000).optional(),
      }),
    )
    .max(20),
  failing: z
    .array(
      z.object({
        label: z.string().max(200),
        expected: z.string().max(500).optional(),
        got: z.string().max(500).optional(),
      }),
    )
    .max(30),
  printed: z.array(z.string().max(500)).max(50),
  passed: z.number().int().min(0).max(100),
  total: z.number().int().min(0).max(100),
});

const askSchema = z.object({
  refId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  question: z.string().trim().min(1).max(1000),
  files: z.unknown(),
  activeFile: z.string().refine(isFilePath, "Unknown file."),
  cursorLine: z.number().int().min(1).max(10_000),
  run: runSchema.nullable(),
  /** Repo rounds only: Ask, Plan or Agent. */
  assist: z.enum(["ask", "plan", "agent"]).optional(),
});

export type AskInput = z.infer<typeof askSchema>;

/** Notes Witty keeps about a student, newest last. */
export const MEMORY_SIZE = 12;

/** Where the student is, and what Witty may do there. Test time switches Witty off. */
export async function situation(db: Db, userId: string, refId: string, now: Date) {
  await requireLearner(db, userId);
  const testRunning = await db
    .selectFrom("test_sessions")
    .select("id")
    .where("user_id", "=", userId)
    .where("submitted_at", "is", null)
    .where("deadline_at", ">", now)
    .executeTakeFirst();
  if (testRunning) throw forbidden("coach_off", coachRule("test", false));

  if (getLesson(refId)) {
    const lesson = await lessonWithText(refId);
    const statement = lesson.blocks
      .flatMap((block) => (block.type === "p" ? [block.text] : []))
      .slice(0, 4)
      .join(" ");
    return { mode: "lesson" as const, submitted: false, title: lesson.title, statement };
  }
  // A test's question opens to Witty once the student has taken that test, to go through it.
  const question = getTask(refId);
  if (question?.moduleId.endsWith("-test")) {
    const taken = await db
      .selectFrom("test_sessions")
      .select("id")
      .where("user_id", "=", userId)
      .where("submitted_at", "is not", null)
      .where(sql<boolean>`${refId} = any(task_ids)`)
      .executeTakeFirst();
    if (!taken) throw notFound("That task doesn't exist.");
    const text = question.statement
      .flatMap((block) => (block.type === "p" ? [block.text] : []))
      .join(" ");
    return { mode: "task" as const, submitted: true, title: question.title, statement: text };
  }
  const task = moduleTaskFor(refId);
  // A repo round is the AI-assisted round: Witty helps the way the company's AI would.
  const round = repoRoundOfTask(refId);
  if (round) {
    const ticket = task.statement
      .flatMap((block) =>
        block.type === "p" || block.type === "list"
          ? [block.type === "p" ? block.text : block.items.join("; ")]
          : [],
      )
      .join(" ");
    return {
      mode: "repo" as const,
      submitted: true,
      title: task.title,
      statement: ticket,
      plan: round.plan,
    };
  }
  const progress = await db
    .selectFrom("task_progress")
    .select(["failed_submissions", "solved_at"])
    .where("user_id", "=", userId)
    .where("task_id", "=", refId)
    .executeTakeFirst();
  const submitted = Boolean(progress?.solved_at) || (progress?.failed_submissions ?? 0) > 0;
  const statement = task.statement
    .flatMap((block) => (block.type === "p" ? [block.text] : []))
    .join(" ");
  return { mode: "task" as const, submitted, title: task.title, statement };
}

export async function readMemory(db: Db, userId: string): Promise<string[]> {
  const row = await db
    .selectFrom("coach_memory")
    .select("notes")
    .where("user_id", "=", userId)
    .executeTakeFirst();
  return row?.notes ?? [];
}

async function remember(db: Db, userId: string, note: string) {
  const notes = await readMemory(db, userId);
  if (notes.includes(note)) return;
  const next = [...notes, note.slice(0, 200)].slice(-MEMORY_SIZE);
  await db
    .insertInto("coach_memory")
    .values({ user_id: userId, notes: jsonb(next) })
    .onConflict((oc) => oc.column("user_id").doUpdateSet({ notes: jsonb(next) }))
    .execute();
}

export async function forget(db: Db, userId: string) {
  await db.deleteFrom("coach_memory").where("user_id", "=", userId).execute();
}

export async function history(db: Db, userId: string, refId: string) {
  const rows = await db
    .selectFrom("coach_messages")
    .select(["id", "role", "text", "created_at"])
    .where("user_id", "=", userId)
    .where("ref_id", "=", refId)
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .limit(40)
    .execute();
  return rows.reverse().map((row) => ({
    id: row.id,
    role: row.role,
    text: row.text,
    at: row.created_at.toISOString(),
  }));
}

/**
 * Before a task is submitted, a reply must never hand over the answer: code blocks are removed,
 * and a reply that quotes the reference solution is replaced with a nudge.
 */
export function guardTaskReply(text: string, solution: Files | null): string {
  const withoutBlocks = text.replace(/```[\s\S]*?(```|$)/g, "").trim();
  const solutionLines = Object.values(solution ?? {})
    .flatMap((file) => (file ?? "").split("\n"))
    .map((line) => line.trim())
    .filter((line) => line.length >= 12 && /[A-Za-z]/.test(line) && !/^[{}()[\];]+$/.test(line));
  const normalised = withoutBlocks.replace(/\s+/g, " ");
  const quotes = solutionLines.some((line) => normalised.includes(line.replace(/\s+/g, " ")));
  if (quotes || withoutBlocks.length === 0) {
    return "I can't show you the answer before you submit, but here's a nudge: look at the first failing test, and check that step in your flowchart. What should happen there?";
  }
  return withoutBlocks;
}

const modelReply = z.object({
  text: z.string().min(1).max(4000),
  edit: z
    .object({
      file: z.string().refine(isFilePath, "Unknown file."),
      content: z.string().max(MAX_FILE_LENGTH),
      summary: z.string().max(200).optional(),
    })
    .nullable()
    .optional(),
  note: z.string().max(200).nullable().optional(),
});

export const numbered = (code: string) =>
  code
    .split("\n")
    .map((line, index) => `${String(index + 1).padStart(3)} | ${line}`)
    .join("\n");

const REPO_RULES: Record<"ask" | "plan" | "agent", string> = {
  ask: "This is a repo round, the AI-assisted codebase interview. ASK mode: explain code, files and errors in this repository clearly; you may quote small pieces of code. `edit` must be null.",
  plan: "This is a repo round, the AI-assisted codebase interview. PLAN mode: give a short numbered plan in words for the ticket (which files, what to change, how to test). No code. `edit` must be null.",
  agent:
    "This is a repo round, the AI-assisted codebase interview. AGENT mode: draft the change they ask for as the whole new content of ONE file in `edit` (any file of the repository, including a new one), and in `text` say in two lines what changed and what they must check before accepting it.",
};

function systemPrompt(context: CoachContext, statement: string, memory: string[]): string {
  const rules =
    context.mode === "repo"
      ? REPO_RULES[context.assist ?? "ask"]
      : context.mode === "lesson"
        ? "This is a lesson. You may write or fix code when it helps: return the whole new file in `edit`."
        : context.submitted
          ? "This is a task the student has already submitted. You may now fix their code with them: return the whole new file in `edit`, and explain each change."
          : "This is a task the student has NOT submitted yet. Never write their code and never show the solution, not even partly or in a code block. Give one small hint at a time, or ask a guiding question. `edit` must be null.";
  const run = context.run;
  const runText = run
    ? [
        `Tests: ${run.passed} of ${run.total} pass.`,
        ...run.failing
          .slice(0, 5)
          .map(
            (test) =>
              `Failing: ${test.label}${test.expected ? ` (expected ${test.expected}, got ${test.got ?? "nothing"})` : ""}`,
          ),
        ...run.errors
          .slice(0, 3)
          .map(
            (error) =>
              `Error${error.line ? ` at ${error.file ?? ""}:${error.line}` : ""}: ${error.text}`,
          ),
        ...(run.printed.length ? [`Printed: ${run.printed.slice(0, 10).join(" | ")}`] : []),
      ].join("\n")
    : "Not run yet.";
  const files = Object.entries(context.files)
    .map(([name, code]) => `--- ${name} ---\n${numbered(code ?? "").slice(0, 12_000)}`)
    .join("\n");
  return [
    WITTY_PERSONA,
    "Keep answers under 90 words. When the message is about code, help them understand and do it themselves.",
    rules,
    'Reply only with JSON: {"text": string, "edit": null | {"file": string, "content": string, "summary": string}, "note": null | string}. "file" is the path of one of their files. "note" is one short thing worth remembering about how this student learns, or null.',
    memory.length ? `What you remember about this student:\n- ${memory.join("\n- ")}` : "",
    `They're on: ${context.title}. ${statement}`.slice(0, 1500),
    `Their cursor is on line ${context.cursorLine} of ${context.activeFile}.`,
    `Their code:\n${files}`,
    `Their last run:\n${runText}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Answers a question from the student, by the rules for where they are. */
export async function ask(
  db: Db,
  ai: CoachAi,
  userId: string,
  input: unknown,
  now: Date,
): Promise<CoachReply> {
  const body = askSchema.parse(input);
  const files = readFiles(body.files);
  if (!files) throw badRequest("invalid_files", "Those files can't be read.");
  const where = await situation(db, userId, body.refId, now);
  const context: CoachContext = {
    mode: where.mode,
    submitted: where.submitted,
    title: where.title,
    files,
    activeFile: body.activeFile,
    cursorLine: body.cursorLine,
    run: body.run,
    ...(where.mode === "repo" ? { assist: body.assist ?? "ask", plan: where.plan } : {}),
  };
  const memory = await readMemory(db, userId);
  const earlier = await history(db, userId, body.refId);
  context.earlier = earlier.slice(-6).map((message) => ({
    role: message.role === "student" ? ("student" as const) : ("witty" as const),
    text: message.text,
  }));

  let answer: CoachReply | null = null;
  if (ai.chat) {
    try {
      const messages: ChatMessage[] = [
        { role: "system", content: systemPrompt(context, where.statement, memory) },
        ...earlier.slice(-10).map((message): ChatMessage => ({
          role: message.role === "student" ? "user" : "assistant",
          content: message.text,
        })),
        { role: "user", content: body.question },
      ];
      const parsed = modelReply.safeParse(JSON.parse(await ai.chat(messages)));
      if (parsed.success) {
        const edit: CoachEdit | null =
          parsed.data.edit &&
          mayWrite(context) &&
          (context.mode !== "repo" || context.assist === "agent")
            ? {
                file: parsed.data.edit.file,
                content: parsed.data.edit.content,
                lines: changedLines(files[parsed.data.edit.file] ?? "", parsed.data.edit.content),
                summary: parsed.data.edit.summary ?? `Changed ${parsed.data.edit.file}`,
              }
            : null;
        answer = { text: parsed.data.text, edit, mood: "idle", note: parsed.data.note ?? null };
      }
    } catch {
      // The model is down or answered badly: the built-in brain answers instead.
    }
  }
  answer ??= offlineCoach(body.question, context);

  if (where.mode === "task" && !where.submitted) {
    answer = {
      ...answer,
      text: guardTaskReply(
        answer.text,
        (getTaskPrivate(body.refId) ?? getPracticePrivate(body.refId) ?? getSimPrivate(body.refId))
          ?.solution ?? null,
      ),
      edit: null,
    };
  }

  await db
    .insertInto("coach_messages")
    .values([
      {
        id: newId(),
        user_id: userId,
        ref_id: body.refId,
        role: "student",
        text: body.question,
        created_at: now,
      },
      {
        id: newId(),
        user_id: userId,
        ref_id: body.refId,
        role: "witty",
        text: answer.text.slice(0, 4000),
        created_at: new Date(now.getTime() + 1),
      },
    ])
    .execute();
  if (answer.note) await remember(db, userId, answer.note);
  return answer;
}

const sessionSchema = z.object({ refId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/) });

const WRITE_TOOL: RealtimeSession["tools"][number] = {
  type: "function",
  name: "write_code",
  description:
    "Replace one of the student's files with new content, to write or fix code with them. Explain the change out loud.",
  parameters: {
    type: "object",
    properties: {
      file: {
        type: "string",
        description: "The file's path, such as index.html, style.css or pages/about.html",
      },
      content: { type: "string", description: "The whole new file" },
      summary: { type: "string", description: "What changed, in a few words" },
    },
    required: ["file", "content", "summary"],
  },
};

/**
 * A voice session with a realtime model, with Witty's rules for this place fixed in it. Where
 * the model can't be reached or today's share is used up, the browser's own voice takes over.
 */
export async function startVoice(db: Db, ai: CoachAi, userId: string, input: unknown, now: Date) {
  const { refId } = sessionSchema.parse(input);
  const where = await situation(db, userId, refId, now);
  if (!ai.realtime) return { available: false as const };
  const memory = await readMemory(db, userId);
  const allowed = mayWrite(where);
  const instructions = [
    WITTY_PERSONA,
    "You are speaking, so keep each turn to two or three short sentences and let the student talk. Answer in the language the student speaks: English, Hindi or Hinglish.",
    "The student's current code, test results and cursor arrive as messages starting with [workspace]. Use them; never read code out character by character.",
    allowed
      ? "You may write or fix code with the write_code tool. Explain what you change."
      : "This is a task the student hasn't submitted. Never say the solution or dictate code. Give one small hint at a time, or ask a guiding question.",
    memory.length ? `What you remember about this student: ${memory.join("; ")}` : "",
    `They're on: ${where.title}. ${where.statement}`.slice(0, 1500),
  ]
    .filter(Boolean)
    .join("\n\n");
  const session = await ai
    .realtime({ instructions, tools: allowed ? [WRITE_TOOL] : [], voice: "marin" })
    .catch(() => null);
  if (!session) return { available: false as const };
  return { available: true as const, ...session, mayWrite: allowed };
}
