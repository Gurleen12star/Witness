import type { DeskCourseId, Difficulty } from "@witness/shared";
import { BANK_MODULE, type BankBuilt } from "../bank/kit.js";
import { p, pyTask } from "../kit.js";
import { titleCase } from "../title-case.js";
import type { EngineRow } from "./engines.js";

/** A workbook problem as it's kept in the generated files: every answer already worked out. */
export type WorkRow = {
  course: DeskCourseId;
  difficulty: Difficulty;
  slug: string;
  title: string;
  tags: string[];
  statement: string[];
  code: string;
  /** Label, call, right answer, and 1 when it may be off by a hair. */
  shown: [string, string, string, 0 | 1][];
  hidden: [string, string, string, 0 | 1][];
  hints: string[];
  mistake: string;
  /** The parts of a problem that isn't Python, answers worked out. */
  engine?: EngineRow;
};

/** The part of a solution the student starts from: its imports, and its first def or class. */
export function starterOf(code: string): string {
  const lines = code.split("\n");
  const imports = lines.filter((line) => /^(?:import|from) /.test(line));
  const tops = lines.flatMap((line, i) => (/^(?:def|class) /.test(line) ? [i] : []));
  // Helpers come first in a solution; the function that's called is the last one.
  const main = tops.at(-1) ?? 0;
  const signature: string[] = [];
  for (let i = main; i < lines.length; i++) {
    signature.push(lines[i] ?? "");
    if (/:\s*$/.test(lines[i] ?? "")) break;
  }
  const isClass = signature[0]?.startsWith("class ");
  /** What the solution tells the student to do there: its “# TODO” lines right after the def. */
  const todo = (from: number, indent: string) => {
    const said: string[] = [];
    for (let i = from; /^\s*# TODO/.test(lines[i] ?? ""); i++) said.push(lines[i] ?? "");
    return `${said.length ? said.join("\n") : `${indent}# Your code here.`}\n`;
  };
  const body = isClass
    ? lines
        .flatMap((line, i) =>
          i > main && /^ {4}def /.test(line)
            ? [`${line}\n${todo(i + 1, "        ")}        return None\n`]
            : [],
        )
        .join("\n")
        // Setting up an object never returns anything: a “return None” there would only confuse.
        .replace(/(def __init__[^\n]*\n(?: {8}#[^\n]*\n)+) {8}return None/g, "$1        pass")
    : `${todo(main + signature.length, "    ")}    return None\n`;
  return `${imports.length ? `${imports.join("\n")}\n\n\n` : ""}${signature.join("\n")}\n${body}`;
}

/** The first real line of the solution, as the last hint. */
function wayIn(code: string): string {
  const lines = code.split("\n");
  const main = lines.findLastIndex((line) => /^def /.test(line));
  const body = lines.slice(main + 1).find((line) => line.trim() && !/^\s*(?:#|""")/.test(line));
  return `One way to begin: \`${(body ?? "return None").trim()}\``;
}

/** A problem in another language than Python. */
function buildEngine(row: WorkRow, engine: EngineRow): BankBuilt {
  const first = Object.values(engine.solution)[0] ?? "";
  const begin = first
    .split("\n")
    .find((line) => line.trim() && !/^\s*(?:#|--|\/\/|using|import)/.test(line));
  return {
    course: row.course,
    task: {
      id: `pb-${row.slug}`,
      moduleId: BANK_MODULE,
      difficulty: row.difficulty,
      title: titleCase(row.title),
      language: engine.language,
      statement: engine.statement,
      examples: [],
      starter: engine.starter,
      visibleChecks: engine.visible,
      hints: [
        row.hints[0] ?? "",
        row.hints[1] ?? "",
        `One way to begin: \`${(begin ?? "").trim()}\``,
      ],
      flowchartRequired: false,
      tags: row.tags,
    },
    secret: {
      hiddenChecks: engine.hidden,
      solution: engine.solution,
      commonMistakes: [row.mistake],
    },
  };
}

export function buildRow(row: WorkRow): BankBuilt {
  if (row.engine) return buildEngine(row, row.engine);
  const checks = (rows: WorkRow["shown"]): [string, string][] =>
    rows.map(([label, call, want, close]) => [
      label,
      close ? `expect_close(${call}, ${want}, 1e-3)` : `expect_equal(${call}, ${want})`,
    ]);
  const [first] = row.shown;
  return {
    course: row.course,
    ...pyTask({
      id: `pb-${row.slug}`,
      moduleId: BANK_MODULE,
      difficulty: row.difficulty,
      title: row.title,
      statement: row.statement.map(p),
      examples: first ? [{ input: first[1], output: first[2] }] : [],
      starter: starterOf(row.code),
      visible: checks(row.shown),
      hidden: checks(row.hidden),
      hints: [row.hints[0] ?? "", row.hints[1] ?? "", wayIn(row.code)],
      solution: row.code,
      mistakes: [row.mistake],
      tags: row.tags,
    }),
  };
}
