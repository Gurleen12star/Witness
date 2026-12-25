import {
  columnName,
  daxModel,
  daxRows,
  ENGINE_FILE,
  isSheetError,
  modeText,
  readAddress,
  readWork,
  runShell,
  sheetFrom,
  sheetRows,
  shellFacts,
  startShell,
  workOut,
  type Block,
  type Check,
  type Difficulty,
  type DeskCourseId,
  type Files,
  type JsonValue,
  type RunLanguage,
  type ShellSetup,
} from "@witness/shared";
import { p } from "../kit.js";

/**
 * Problems that aren't Python: a sheet, DAX, a terminal, PostgreSQL, C++ and Java. They're written in
 * the same files as the others, with their language at the end of the first line and their parts in
 * blocks. Every expected answer is worked out by running the solution, never typed in.
 *
 *   @ easy slug | Title | tags | excel
 *   What to do.
 *   << data                     excel: the sheet; a second one is the hidden test
 *   << file logs/app.log        shell: a file it starts from (after `--`, for the hidden test)
 *   << setup                    sql: the tables; a second one is the hidden test
 *   << start                    what the student starts from
 *   << answer                   the solution
 *   >>                          ends each block
 *   $ F2: =SUM(B2:B9)           a line of the solution, instead of its block
 *   + given orders              a sheet, tables or folder from `given/orders.txt`: what stands under
 *                               its `--` is the hidden test's
 *   + process 900 student 98.7 1.0 python loop.py     + mode run.sh 600     + after ls -l
 *   = Total Sales by Products[Category], Dates[Year]  dax: the report to compare
 *   = F2, G2                                          excel: the cells to compare
 *   > 3 4\n5 :: What this shows                       cpp and java: the input of a test
 *   ? First hint | Second hint          ! The mistake people make
 */
export const PROBLEM_LANGUAGES = ["excel", "dax", "shell", "sql", "cpp", "java"] as const;
export type ProblemLanguage = (typeof PROBLEM_LANGUAGES)[number];

export type EngineProblem = {
  course: DeskCourseId;
  module: number;
  difficulty: Difficulty;
  slug: string;
  title: string;
  tags: string[];
  language: ProblemLanguage;
  statement: string[];
  blocks: { name: string; text: string; hidden: boolean }[];
  extras: { text: string; hidden: boolean }[];
  compare: { text: string; hidden: boolean }[];
  inputs: { text: string; label: string; hidden: boolean }[];
  hints: string[];
  mistake: string;
};

/** The blocks of a shared starting point, by its name. */
export type ReadGiven = (name: string, language: ProblemLanguage) => EngineProblem["blocks"];

/** A file of `packages/content/given`: one start above its `--`, the hidden test's below. */
export function cutGiven(text: string, language: ProblemLanguage): EngineProblem["blocks"] {
  const [shown = "", hidden] = text
    .replace(/\r/g, "")
    .replace(/\n+$/, "")
    .split(/^--$\n?/m);
  const cut = (part: string, last: boolean): EngineProblem["blocks"] => {
    if (language !== "shell")
      return [
        {
          name: language === "sql" ? "setup" : "data",
          text: part.replace(/\n+$/, ""),
          hidden: last,
        },
      ];
    return part
      .split(/^==> /m)
      .slice(1)
      .map((file) => {
        const end = file.indexOf("\n");
        const name = end < 0 ? file : file.slice(0, end);
        return {
          name: `file ${name.trim()}`,
          text: end < 0 ? "" : file.slice(end + 1).replace(/\n$/, ""),
          hidden: last,
        };
      });
  };
  return [...cut(shown, false), ...(hidden === undefined ? [] : cut(hidden, true))];
}

export function readEngineProblem(
  head: Pick<
    EngineProblem,
    "course" | "module" | "difficulty" | "slug" | "title" | "tags" | "language"
  >,
  lines: string[],
  fail: (why: string) => never,
  given: ReadGiven,
): EngineProblem {
  const problem: EngineProblem = {
    ...head,
    statement: [],
    blocks: [],
    extras: [],
    compare: [],
    inputs: [],
    hints: [],
    mistake: "",
  };
  let hidden = false;
  let paragraph: string[] = [];
  const end = () => {
    if (paragraph.length) problem.statement.push(paragraph.join(" "));
    paragraph = [];
  };
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    if (line.startsWith("<< ")) {
      end();
      const text: string[] = [];
      for (i += 1; i < lines.length && lines[i] !== ">>"; i += 1) text.push(lines[i] ?? "");
      if (i >= lines.length) fail(`${head.slug}: the block “${line}” never ends`);
      const name = line.slice(3).trim();
      // The second sheet or set of tables is always the hidden one.
      const again =
        (name === "data" || name === "setup") &&
        problem.blocks.some((block) => block.name === name);
      problem.blocks.push({ name, text: text.join("\n"), hidden: hidden || again });
    } else if (line.startsWith("$ ") || line === "$") {
      end();
      const own = problem.blocks.find((entry) => entry.name === "answer");
      if (own) own.text += `\n${line.slice(2)}`;
      else problem.blocks.push({ name: "answer", text: line.slice(2), hidden: false });
    } else if (line.startsWith("+ given "))
      problem.blocks.push(...given(line.slice(8).trim(), head.language));
    else if (line.trim() === "--") {
      end();
      hidden = true;
    } else if (line.startsWith("+ ")) problem.extras.push({ text: line.slice(2).trim(), hidden });
    else if (line.startsWith("= ")) problem.compare.push({ text: line.slice(2).trim(), hidden });
    else if (line.startsWith("> ")) {
      const [text = "", label = ""] = line.slice(2).split(" :: ");
      problem.inputs.push({ text: text.replace(/\\n/g, "\n"), label: label.trim(), hidden });
    } else if (line.startsWith("? "))
      problem.hints = line
        .slice(2)
        .split(" | ")
        .map((hint) => hint.trim());
    else if (line.startsWith("! ")) problem.mistake = line.slice(2).trim();
    else if (line.trim()) paragraph.push(line.trim());
    else end();
  }
  end();
  if (!problem.statement.length) fail(`${head.slug}: needs a statement`);
  if (!block(problem, "answer")) fail(`${head.slug}: needs an answer`);
  if (problem.hints.length !== 2 || !problem.mistake)
    fail(`${head.slug}: needs two hints and a mistake`);
  return problem;
}

const block = (problem: EngineProblem, name: string, hidden?: boolean) =>
  problem.blocks.find(
    (entry) => entry.name === name && (hidden === undefined || entry.hidden === hidden),
  )?.text;

/** What SQL, C++ and Java answered, by test: worked out by the generator, which has them installed. */
export type RunAnswers = Record<string, string>;
export const engineRuns = (problem: EngineProblem): string[] =>
  problem.language === "sql"
    ? problem.blocks.filter((entry) => entry.name === "setup").map((entry) => entry.text)
    : problem.language === "cpp" || problem.language === "java"
      ? problem.inputs.map((input) => input.text)
      : [];

const ENTRY: Record<ProblemLanguage, string> = {
  ...ENGINE_FILE,
  sql: "answer.sql",
  cpp: "main.cpp",
  java: "Main.java",
};

const EMPTY: Record<ProblemLanguage, string> = {
  excel:
    "# One cell a line, such as  F2: =SUM(B2:B9)\n# A range copies the formula down:  D2:D9: =B2*C2\n",
  dax: "",
  shell: "# Your commands here.\n",
  sql: "-- Your query here.\n",
  cpp: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Your code here.\n}\n",
  java: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        // Your code here.\n    }\n}\n",
};

const plainCell = (value: unknown): JsonValue =>
  isSheetError(value) ? { error: value.error } : ((value ?? null) as JsonValue);

function sheetChecks(problem: EngineProblem, answer: string): [Check[], Check[], Block[]] {
  const wanted = problem.compare.flatMap((entry) =>
    entry.text.split(",").map((cell) => cell.trim()),
  );
  const { cells, problems } = readWork(answer);
  if (problems.length) throw new Error(`${problem.slug}: ${problems[0]}`);
  const compared = wanted.length ? wanted : Object.keys(cells);
  const sheets = problem.blocks.filter((entry) => entry.name === "data");
  const checks = sheets.map(({ text, hidden }): Check => {
    const done = workOut({ ...sheetFrom(text), ...cells });
    const broken = Object.entries(done.problems)[0];
    if (broken) throw new Error(`${problem.slug}: ${broken.join(": ")}`);
    const expected = Object.fromEntries(
      compared.map((name) => {
        const at = readAddress(name) ?? { row: 0, col: 0 };
        return [name, plainCell(done.cells[at.row]?.[at.col])];
      }),
    );
    if (Object.values(expected).some((value) => typeof value === "object" && value !== null))
      throw new Error(`${problem.slug}: the answer gives ${JSON.stringify(expected)}`);
    return {
      kind: "cells",
      label: hidden ? "Another sheet of the same shape" : "This sheet",
      data: text,
      expected,
    };
  });
  const first = sheets[0]?.text ?? "";
  const rows = sheetRows(first).map((row) =>
    row
      .trim()
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((cell) => cell.trim()),
  );
  const width = Math.max(...rows.map((row) => row.length));
  const shown: Block = {
    type: "table",
    head: ["", ...Array.from({ length: width }, (_, i) => columnName(i))],
    rows: rows.map((row, i) => [
      String(i + 1),
      ...Array.from({ length: width }, (_, c) => row[c] ?? ""),
    ]),
    caption: "The sheet",
  };
  return [
    checks.filter((_, i) => !sheets[i]?.hidden),
    checks.filter((_, i) => sheets[i]?.hidden),
    [shown],
  ];
}

function daxChecks(problem: EngineProblem, answer: string): [Check[], Check[], Block[]] {
  const reports = problem.compare.map(({ text, hidden }) => {
    const [names = "", by = ""] = text.split(/ by /);
    return {
      hidden,
      measures: names.split(",").map((name) => name.trim()),
      by: by
        .split(",")
        .map((column) => /^\s*(\w+)\[([^\]]+)\]\s*$/.exec(column))
        .flatMap((found): [string, string][] => (found ? [[found[1] ?? "", found[2] ?? ""]] : [])),
    };
  });
  if (!reports.length)
    throw new Error(
      `${problem.slug}: say what to compare, as “= Total Sales by Products[Category]”`,
    );
  const make =
    (model: "shops" | "shops-other") =>
    (report: (typeof reports)[number]): Check => {
      const { rows, problem: wrong } = daxRows(answer, { ...report, model });
      const broken = rows.flat().find((cell) => typeof cell === "object" && cell !== null) as
        { error: string } | undefined;
      if (wrong || broken) throw new Error(`${problem.slug}: ${wrong ?? broken?.error}`);
      const over = report.by.map(([, column]) => column).join(" and ");
      return {
        kind: "dax",
        label: `${report.measures.join(", ")}${over ? ` by ${over}` : ", over everything"}${model === "shops" ? "" : ", other data"}`,
        model,
        by: report.by,
        measures: report.measures,
        expected: rows as JsonValue[][],
      };
    };
  const visible = reports.filter((report) => !report.hidden).map(make("shops"));
  const hidden = [
    ...reports.filter((report) => report.hidden).map(make("shops")),
    ...reports.map(make("shops-other")),
  ];
  const model = daxModel("shops");
  const table: Block = {
    type: "table",
    head: ["Table", "Columns", "Rows"],
    rows: Object.entries(model.tables).map(([name, { columns, rows }]) => [
      name,
      columns.join(", "),
      String(rows.length),
    ]),
    caption: "The model. Products, Stores and Dates each filter Sales",
  };
  return [visible, hidden, [table]];
}

function shellChecks(problem: EngineProblem, answer: string): [Check[], Check[], Block[]] {
  const after = problem.extras.find((extra) => extra.text.startsWith("after "))?.text.slice(6);
  const setupFor = (hidden: boolean): ShellSetup => {
    const files: Record<string, string> = {};
    for (const entry of problem.blocks) {
      const name = /^file (\S+)$/.exec(entry.name)?.[1];
      // The hidden test starts from the same files, with the ones after “--” put over them.
      if (name && (!entry.hidden || hidden))
        files[name] = name.endsWith("/") ? "" : `${entry.text}\n`;
    }
    const setup: ShellSetup = { files };
    for (const extra of problem.extras) {
      if (extra.hidden && !hidden) continue;
      const process = /^process (\d+) (\S+) ([\d.]+) ([\d.]+) (.+)$/.exec(extra.text);
      const mode = /^mode (\S+) (\d{3})$/.exec(extra.text);
      if (process)
        (setup.processes ??= []).push({
          pid: Number(process[1]),
          user: process[2] ?? "",
          cpu: Number(process[3]),
          mem: Number(process[4]),
          command: (process[5] ?? "").replace(/ !$/, ""),
          ...(process[5]?.endsWith(" !") ? { stubborn: true } : {}),
        });
      else if (mode) (setup.modes ??= {})[mode[1] ?? ""] = mode[2] ?? "";
      else if (!extra.text.startsWith("after "))
        throw new Error(`${problem.slug}: can't read “+ ${extra.text}”`);
    }
    return setup;
  };
  const make = (hidden: boolean): Check => {
    const setup = setupFor(hidden);
    const before = shellFacts(startShell(setup));
    const state = startShell(setup);
    const run = runShell(state, answer);
    if (/^(?:bash|[a-z]+): /m.test(run.output) && run.status !== 0)
      throw new Error(`${problem.slug}: ${run.output}`);
    const stdout = after ? runShell(state, after).stdout : run.stdout;
    const now = shellFacts(state);
    const facts: Record<string, string | null> = {};
    for (const [path, value] of Object.entries(now))
      if (before[path] !== value) facts[path] = value;
    for (const path of Object.keys(before)) if (!(path in now)) facts[path] = null;
    if (!stdout && !Object.keys(facts).length)
      throw new Error(`${problem.slug}: the answer prints and changes nothing`);
    return {
      kind: "shell",
      label: hidden ? "The same folders with other files" : "This folder",
      setup,
      ...(after ? { after } : {}),
      ...(stdout ? { stdout } : {}),
      ...(Object.keys(facts).length ? { facts } : {}),
    };
  };
  const visible = setupFor(false);
  const listing = Object.entries(visible.files ?? {});
  const shown: Block[] = [
    ...listing
      .slice(0, 4)
      .filter(([name]) => !name.endsWith("/"))
      .map(([name, text]): Block => ({
        type: "code",
        language: "text",
        code: text.split("\n").slice(0, 14).join("\n"),
        caption: `~/${name}`,
      })),
    ...(listing.length > 4
      ? [
          p(
            `Also there: ${listing
              .slice(4)
              .map(([name]) => `\`${name}\``)
              .join(", ")}.`,
          ),
        ]
      : []),
    ...Object.entries(visible.modes ?? {}).map(([name, mode]) =>
      p(`\`${name}\` has the mode \`${mode}\`, that is \`${modeText(parseInt(mode, 8))}\`.`),
    ),
  ];
  return [
    [make(false)],
    problem.blocks.some((entry) => entry.hidden) || problem.extras.some((extra) => extra.hidden)
      ? [make(true)]
      : [],
    shown,
  ];
}

function runChecks(problem: EngineProblem, answers: RunAnswers): [Check[], Check[], Block[]] {
  const want = (key: string) => {
    const found = answers[key];
    if (found === undefined)
      throw new Error(`No answer for ${problem.slug}: run \`pnpm gen:desk\``);
    return found;
  };
  if (problem.language === "sql") {
    const ordered = /order\s+by/i.test(block(problem, "answer") ?? "");
    const setups = problem.blocks.filter((entry) => entry.name === "setup");
    const checks = setups.map(({ text, hidden }): Check => ({
      kind: "sql",
      label: hidden ? "The same tables with other rows" : "These tables",
      setup: text,
      rows: JSON.parse(want(text)) as JsonValue[][],
      ...(ordered ? { ordered: true } : {}),
    }));
    return [
      checks.filter((_, i) => !setups[i]?.hidden),
      checks.filter((_, i) => setups[i]?.hidden),
      [{ type: "code", language: "sql", code: setups[0]?.text ?? "", caption: "The tables" }],
    ];
  }
  const make = ({ text, label }: EngineProblem["inputs"][number], i: number): Check => ({
    kind: "call",
    label: label || `Test ${i + 1}`,
    fn: "__run",
    args: [`${text}\n`],
    expected: want(text),
  });
  return [
    problem.inputs.filter((input) => !input.hidden).map(make),
    problem.inputs.filter((input) => input.hidden).map(make),
    [],
  ];
}

/** The problem as the site keeps it, with every expected answer worked out. */
export type EngineRow = {
  language: RunLanguage;
  statement: Block[];
  starter: Files;
  solution: Files;
  visible: Check[];
  hidden: Check[];
};
export function solveEngineProblem(problem: EngineProblem, answers: RunAnswers): EngineRow {
  const answer = `${block(problem, "answer")}\n`;
  const { language } = problem;
  const [visible, hidden, shown] =
    language === "excel"
      ? sheetChecks(problem, answer)
      : language === "dax"
        ? daxChecks(problem, answer)
        : language === "shell"
          ? shellChecks(problem, answer)
          : runChecks(problem, answers);
  if (!visible.length) throw new Error(`${problem.slug}: needs a test to show`);
  const start = block(problem, "start");
  const measures = problem.compare.flatMap((entry) =>
    (entry.text.split(/ by /)[0] ?? "").split(",").map((name) => `${name.trim()} = `),
  );
  return {
    language,
    statement: [...problem.statement.map(p), ...shown],
    starter: {
      [ENTRY[language]]:
        start !== undefined
          ? `${start}\n`
          : language === "dax"
            ? `${[...new Set(measures)].join("\n")}\n`
            : EMPTY[language],
    },
    solution: { [ENTRY[language]]: answer },
    visible,
    hidden,
  };
}
