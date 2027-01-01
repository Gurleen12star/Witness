import {
  isPlay,
  LAB_IDS,
  type Block,
  type CodeLanguage,
  type DiagramEdge,
  type DiagramNode,
  type LabId,
  type Lesson,
  type EngineLanguage,
  type LessonDepth,
} from "@witness/shared";
import { parseBoardBlock, parseNetwork } from "../boards.js";
import { mixed } from "../drills/kit.js";
import { isTextbookFence, readTextbook } from "./textbook.js";
import { cell, formula, h, lab, lesson, list, p, py, quiz, steps, tip, warn } from "../kit.js";

/**
 * Lesson notes are written as plain text in `packages/content/notes/<course>.txt` and turned into
 * lessons by `pnpm gen:desk`. One file holds one course:
 *
 *   # 4                         a module of the outline, by its number
 *   # 10 | Title | Summary      a module that isn't in the outline: added at the end
 *   tasks: pb-one pb-two        its graded problems, from the problem bank
 *   ## 12 | Title               a lesson; its minutes are worked out, the number is only a guess
 *   ### Heading      > tip      ! warning     $ formula | caption
 *   - item           1. item    : Step | what to do
 *   ~ lab-id | goal | caption
 *   & cosine softmax           playgrounds, by their ids in shared/play.ts, in one window
 *   ```run What to try          Python the student can change and run
 *   ```excel What to try        formulas to change and work out (or dax, shell); under a line “---”
 *                               the sheet, or the files as “==> name” and their text
 *   ```py caption               Python to read (or text, sql, cpp, java…)
 *   ```query What to try        PostgreSQL the student can change and run, its tables included
 *   ```network Title            a small network to repair: see boards.ts for its lines
 *   ```board tables Task        a whiteboard (tables, classes or system): see boards.ts
 *   ```diagram Caption          boxes and arrows, a chain on each line: A -> {B?} : yes -> (C)
 *   | a | b |                   a table: the first line is its header, “^ text” under it a caption
 *   @ Term | formal | simple | example       a definition three ways
 *   ```sim …                    and the other parts of a textbook chapter: see textbook.ts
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
    if (["tryit", "lab", "network", "board", "sim", "play"].includes(block.type)) minutes += 3;
    else if (block.type === "check") minutes += 1;
    else if (block.type === "code") words += block.code.split(/\s+/).length;
    else words += JSON.stringify(block).split(/\s+/).length;
  }
  return Math.max(3, Math.round(minutes + words / 130));
}

/** Languages a cell to read is coloured in; anything else is plain text. */
const SHOWN = [
  "sql",
  "cpp",
  "c",
  "java",
  "javascript",
  "shell",
  "html",
  "css",
  "jsx",
  "go",
  "csharp",
] as const;

const SHAPES: [RegExp, DiagramNode["shape"]][] = [
  [/^\((.+)\)$/, "round"],
  [/^\{(.+)\}$/, "choice"],
  [/^\[\[(.+)\]\]$/, "store"],
  [/^\[(.+)\]$/, "box"],
];

/** `(Start) -> {Enough data?} : yes -> Clean` becomes boxes and arrows; a box is named by its text. */
export function parseDiagram(lines: string[], caption: string): Block {
  const nodes = new Map<string, DiagramNode>();
  const edges: DiagramEdge[] = [];
  const box = (raw: string) => {
    const found = SHAPES.find(([test]) => test.test(raw));
    const text = found ? (found[0].exec(raw)?.[1] ?? raw) : raw;
    const known = nodes.get(text);
    if (!known) nodes.set(text, { id: text, text, shape: found?.[1] ?? "box" });
    else if (found) known.shape = found[1];
    return text;
  };
  // `{Enough data?} : yes -> Clean`: the words after a box are written on the arrow that leaves it.
  // At the end of a line no arrow leaves, so they're written on the one that came in.
  const worded = /^(\(.+?\)|\{.+?\}|\[\[.+?\]\]|\[.+?\]) : (.+)$/;
  for (const line of lines.map((entry) => entry.trim()).filter(Boolean)) {
    const pieces = line.split(/ (?=<?-> )/);
    let from = "";
    let said: string | undefined;
    pieces.forEach((entry, at) => {
      const raw = entry.replace(/^<?-> /, "").trim();
      const last = at === pieces.length - 1;
      const words = worded.exec(raw) ?? (last ? /^(.+?) : (.+)$/.exec(raw) : null);
      const to = box((words?.[1] ?? raw).trim());
      const own = words?.[2]?.trim();
      if (last && said && own) throw new Error(`two words for one arrow: ${line}`);
      const label = last ? (said ?? own) : said;
      if (at > 0)
        edges.push({
          from,
          to,
          ...(label ? { label } : {}),
          ...(entry.startsWith("<") ? { both: true as const } : {}),
        });
      from = to;
      said = own;
    });
  }
  if (nodes.size < 2 || !edges.length || !caption)
    throw new Error(`a diagram needs a caption and two joined boxes: ${lines.join(" / ")}`);
  return { type: "diagram", nodes: [...nodes.values()], edges, caption };
}

/** A cell that runs in the page: a sheet's formulas, DAX measures or terminal commands. */
function engineCell(language: EngineLanguage, code: string[], prompt: string): Block {
  const cut = code.indexOf("---");
  return {
    type: "tryit",
    language,
    code: `${(cut < 0 ? code : code.slice(0, cut)).join("\n")}\n`,
    prompt,
    ...(cut < 0 ? {} : { data: code.slice(cut + 1).join("\n") }),
  };
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((entry) => entry.trim());

const parts = (text: string) => text.split("|").map((part) => part.trim());

/**
 * `mark` stands before a lesson's number in its id: `l` for the notes, `t` for the textbook's
 * chapters, so the two never share an id.
 */
export function parseNotes(text: string, prefix: string, mark = "l"): NotesModule[] {
  const modules: NotesModule[] = [];
  const lines = text.replace(/\r/g, "").split("\n");
  let i = 0;
  let blocks: Block[] | null = null;
  let id = "";
  let questions = 0;
  let boards = 0;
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
      id = `${prefix}-${now?.number}-${mark}${(now?.lessons.length ?? 0) + 1}`;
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
      else if (language === "excel" || language === "dax" || language === "shell")
        add(engineCell(language, code, note || fail("a runnable cell needs a prompt")));
      else if (language === "query")
        add({ type: "tryit", language: "sql", code: text, prompt: note || fail("a prompt") });
      else if (isTextbookFence(language))
        add(
          readTextbook(
            language,
            note,
            code,
            id,
            (answer) => parseNotes(`# 1\n## 1 | A\n${answer}`, id)[0]?.lessons[0]?.blocks ?? [],
            fail,
          ),
        );
      else if (language === "network") add(parseNetwork(code, note));
      else if (language === "board") add(parseBoardBlock(code, note, `${id}-b${++boards}`));
      else if (language === "py") add(py(text, note || undefined));
      else if (language === "diagram") add(parseDiagram(code, note));
      else
        add({
          type: "code",
          language: (SHOWN as readonly string[]).includes(language)
            ? (language as CodeLanguage)
            : "text",
          code: text,
          ...(note ? { caption: note } : {}),
        });
    } else if (line.startsWith("% ")) {
      const [title = "", text = ""] = parts(line.slice(2));
      if (!text) fail("an example from life is “% Title | text”");
      add({ type: "life", title, text });
    } else if (line.startsWith("& ")) {
      const ids = line.slice(2).trim().split(/\s+/).filter(isPlay);
      if (!ids.length) fail(`“${line}” names no playground: see shared/play.ts`);
      add({ type: "play", ids });
    } else if (line.startsWith("> ")) add(tip(line.slice(2)));
    else if (line.startsWith("! ")) add(warn(line.slice(2)));
    else if (line.startsWith("$ ")) {
      const [text = "", caption, more] = parts(line.slice(2));
      // “P(a | b)” would be cut in two: a condition is written with ∣.
      if (more !== undefined || text.split("(").length !== text.split(")").length)
        fail("a formula with “|” inside it: write ∣ there");
      add(formula(text, caption));
    } else if (line.startsWith("~ ")) {
      const [which = "", goal = "", caption = ""] = parts(line.slice(2));
      if (!(LAB_IDS as readonly string[]).includes(which) || !caption) fail(`no lab “${which}”`);
      add(lab(which as LabId, goal, caption));
    } else if (line.startsWith("| ")) {
      const table: string[][] = [];
      for (; (lines[i] ?? "").startsWith("|"); i++) table.push(cells(lines[i] ?? ""));
      const caption = (lines[i] ?? "").startsWith("^ ") ? (lines[i++] ?? "").slice(2) : undefined;
      i--;
      const [head = [], ...rows] = table;
      if (!rows.length || rows.some((row) => row.length !== head.length))
        fail(`every row of a table needs ${head.length} cells`);
      add({ type: "table", head, rows, ...(caption ? { caption } : {}) });
    } else if (line.startsWith("@ ")) {
      const [term = "", formal = "", simple = "", example] = parts(line.slice(2));
      if (!simple) fail("a definition needs a term, a formal and a simple text");
      add({ type: "define", term, formal, simple, ...(example ? { example } : {}) });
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
      while (
        (lines[i + 1] ?? "").trim() &&
        !/^([#>!$~?:%&-] |#|```|\d+\. )/.test(lines[i + 1] ?? "")
      )
        words.push((lines[++i] ?? "").trim());
      add(p(words.join(" ")));
    }
  }
  for (const module of modules)
    for (const entry of module.lessons) entry.minutes = minutesFor(entry.blocks);
  return modules;
}

/**
 * The longer lessons: one file for each course in `packages/content/deep`, a lesson for beginners
 * (`== start | Title`), one for people at work (`core`) and one for people who read papers
 * (`deep`) under each module's `# number`. Inside, the notes' own marks.
 */
export type DeepLesson = { module: number; depth: LessonDepth; lesson: Lesson };
export function parseDeep(text: string, prefix: string): DeepLesson[] {
  const found: DeepLesson[] = [];
  let module = 0;
  let open: { depth: LessonDepth; title: string; lines: string[] } | null = null;
  const close = () => {
    if (!open) return;
    const id = `${prefix}-${module}-${open.depth}`;
    const [made] = parseNotes(`# 1\n## 1 | ${open.title}\n${open.lines.join("\n")}`, id);
    const blocks = (made?.lessons[0]?.blocks ?? []).map((block) =>
      block.type === "check" ? { ...block, id: block.id.replace(/^.*-q/, `${id}-q`) } : block,
    );
    found.push({
      module,
      depth: open.depth,
      lesson: { ...lesson(id, open.title, 1, blocks), minutes: minutesFor(blocks) },
    });
    open = null;
  };
  let fenced = false;
  for (const line of text.replace(/\r/g, "").split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    const number = !fenced && /^# (\d+)$/.exec(line);
    const start = !fenced && /^== (start|core|deep) \| (.+)$/.exec(line);
    if (number) {
      close();
      module = Number(number[1]);
    } else if (start) {
      close();
      open = { depth: start[1] as LessonDepth, title: start[2] ?? "", lines: [] };
    } else open?.lines.push(line);
  }
  close();
  return found;
}
