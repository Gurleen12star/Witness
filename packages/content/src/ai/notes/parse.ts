import { LAB_IDS, type Block, type LabId, type Lesson } from "@witness/shared";
import { mixed } from "../drills/kit.js";
import { cell, formula, h, lab, lesson, list, p, py, quiz, steps, tip, warn } from "../kit.js";

/**
 * Lesson notes are written as plain text in `packages/content/notes/<course>.txt` and turned into
 * lessons by `pnpm gen:ai`. One file holds one course:
 *
 *   # 4                         a module of the outline, by its number
 *   # 10 | Title | Summary      a module that isn't in the outline: added at the end
 *   tasks: pb-one pb-two        its graded problems, from the problem bank
 *   ## 12 | Title               a lesson; its minutes are worked out, the number is only a guess
 *   ### Heading      > tip      ! warning     $ formula | caption
 *   - item           1. item    : Step | what to do
 *   ~ lab-id | goal | caption
 *   ```run What to try          Python the student can change and run
 *   ```py caption               Python to read (or text, sql, bash…)
 *   ? Question                  then "* right", "- wrong" lines, and "= why"
 */
export type NotesModule = {
  number: number;
  title?: string;
  summary?: string;
  tasks: string[];
  lessons: Lesson[];
};

/**
 * How long a lesson takes: reading at a learner's pace, then three minutes for each program and
 * each lab, and one for each question.
 */
export function minutesFor(blocks: Block[]): number {
  let words = 0;
  let minutes = 0;
  for (const block of blocks) {
    if (block.type === "tryit" || block.type === "lab") minutes += 3;
    else if (block.type === "check") minutes += 1;
    else if (block.type === "code") words += block.code.split(/\s+/).length;
    else words += JSON.stringify(block).split(/\s+/).length;
  }
  return Math.max(3, Math.round(minutes + words / 130));
}

const parts = (text: string) => text.split("|").map((part) => part.trim());

export function parseNotes(text: string, prefix: string): NotesModule[] {
  const modules: NotesModule[] = [];
  const lines = text.replace(/\r/g, "").split("\n");
  let i = 0;
  let blocks: Block[] | null = null;
  let id = "";
  let questions = 0;
  const fail = (why: string): never => {
    throw new Error(`${prefix}, line ${i + 1}: ${why}`);
  };
  const add = (block: Block) => (blocks ?? fail("text before the first lesson")).push(block);
  /** Takes the following lines while they start the same way. */
  const run = (test: RegExp) => {
    const out: string[] = [];
    for (; i < lines.length && test.test(lines[i] ?? ""); i++)
      out.push((lines[i] ?? "").replace(test, ""));
    i--;
    return out;
  };

  for (; i < lines.length; i++) {
    const line = (lines[i] ?? "").trimEnd();
    const now = modules.at(-1);
    if (!line) continue;
    if (line.startsWith("### ")) add(h(line.slice(4)));
    else if (line.startsWith("## ")) {
      if (!now) fail("a lesson before the first module");
      const [minutes, title] = parts(line.slice(3));
      if (!title || !Number(minutes)) fail("a lesson needs minutes and a title");
      blocks = [];
      questions = 0;
      id = `${prefix}-${now?.number}-l${(now?.lessons.length ?? 0) + 1}`;
      now?.lessons.push(lesson(id, title ?? "", Number(minutes), blocks));
    } else if (line.startsWith("# ")) {
      const [number, title, summary] = parts(line.slice(2));
      if (!Number(number)) fail("a module needs its number");
      modules.push({
        number: Number(number),
        ...(title && summary ? { title, summary } : {}),
        tasks: [],
        lessons: [],
      });
      blocks = null;
    } else if (line.startsWith("tasks:")) {
      now?.tasks.push(...line.slice(6).trim().split(/\s+/).filter(Boolean));
    } else if (line.startsWith("```")) {
      const [, language = "", note = ""] = /^```(\w+)\s*(.*)$/.exec(line) ?? [];
      const code: string[] = [];
      for (i++; i < lines.length && lines[i] !== "```"; i++) code.push(lines[i] ?? "");
      const text = `${code.join("\n")}\n`;
      if (language === "run") add(cell(text, note || fail("a runnable cell needs a prompt")));
      else if (language === "py") add(py(text, note || undefined));
      else
        add({
          type: "code",
          language: language === "sql" ? "sql" : "text",
          code: text,
          ...(note ? { caption: note } : {}),
        });
    } else if (line.startsWith("> ")) add(tip(line.slice(2)));
    else if (line.startsWith("! ")) add(warn(line.slice(2)));
    else if (line.startsWith("$ ")) {
      const [text = "", caption] = parts(line.slice(2));
      add(formula(text, caption));
    } else if (line.startsWith("~ ")) {
      const [which = "", goal = "", caption = ""] = parts(line.slice(2));
      if (!(LAB_IDS as readonly string[]).includes(which) || !caption) fail(`no lab “${which}”`);
      add(lab(which as LabId, goal, caption));
    } else if (line.startsWith("- ")) add(list(run(/^- /)));
    else if (/^\d+\. /.test(line)) add(list(run(/^\d+\. /), true));
    else if (line.startsWith(": "))
      add(
        steps(
          ...run(/^: /).map((step): [string, string] => {
            const [title = "", text = ""] = parts(step);
            return [title, text];
          }),
        ),
      );
    else if (line.startsWith("? ")) {
      i++;
      const [right = ""] = run(/^\* /);
      i++;
      const wrong = run(/^- /);
      i++;
      const why = /^= (.+)$/.exec(lines[i] ?? "")?.[1];
      if (!right || wrong.length < 2 || !why) fail("a question needs an answer, others and a why");
      questions += 1;
      const key = `${id}-q${questions}`;
      const { options, answer } = mixed(key, [right, ...wrong], 0);
      add(quiz(key, line.slice(2), options, answer, why ?? ""));
    } else {
      // A paragraph goes on until an empty line.
      const words = [line];
      while ((lines[i + 1] ?? "").trim() && !/^([#>!$~?:-] |#|```|\d+\. )/.test(lines[i + 1] ?? ""))
        words.push((lines[++i] ?? "").trim());
      add(p(words.join(" ")));
    }
  }
  for (const module of modules)
    for (const entry of module.lessons) entry.minutes = minutesFor(entry.blocks);
  return modules;
}
