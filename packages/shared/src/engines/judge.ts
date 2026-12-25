import type { Check, CheckResult, Files, JsonValue, RunLanguage } from "../curriculum.js";
import { evaluate, type DaxCell } from "./dax.js";
import { daxModel } from "./models.js";
import {
  columnName,
  readWork,
  sameScalar,
  sheetFrom,
  showCell,
  workOut,
  type Scalar,
} from "./sheet.js";
import { runShell, shellFacts, startShell } from "./shell.js";

/**
 * Languages that need no compiler and no database: a spreadsheet's formulas, DAX measures and a
 * Linux terminal. One function runs them and judges their checks, in the browser and on the server.
 */
export const ENGINE_LANGUAGES = ["excel", "dax", "shell"] as const;
export type EngineLanguage = (typeof ENGINE_LANGUAGES)[number];
export const isEngineLanguage = (language: RunLanguage): language is EngineLanguage =>
  (ENGINE_LANGUAGES as readonly string[]).includes(language);

export const ENGINE_FILE: Record<EngineLanguage, string> = {
  excel: "formulas.xl",
  dax: "measures.dax",
  shell: "script.sh",
};

/** Beside a lesson's cell or lab: the sheet or the files it starts from. No test reads it. */
export const ENGINE_GIVEN = "given.txt";

export type EngineRun = {
  results: CheckResult[];
  /** What a terminal printed, and what couldn't be read. */
  output: string[];
  problems: string[];
  /** The sheet or the report after the first check, to show as a table. */
  table: { columns: string[]; rows: unknown[][] } | null;
};

const showDax = (value: DaxCell | { error: string } | undefined): string =>
  value === null || value === undefined
    ? "(blank)"
    : typeof value === "object"
      ? value.error
      : typeof value === "number"
        ? String(Number(value.toFixed(4)))
        : String(value);
const near = (a: unknown, b: unknown) =>
  typeof a === "number" && typeof b === "number"
    ? Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b))
    : (a ?? null) === (b ?? null);

type Found = {
  result: CheckResult;
  output?: string;
  problems?: string[];
  table?: EngineRun["table"];
};

function judgeCells(text: string, check: Extract<Check, { kind: "cells" }>): Found {
  const given = sheetFrom(check.data);
  const { cells: work, problems } = readWork(text);
  const sheet = workOut({ ...given, ...work });
  const at = (name: string): Scalar => {
    const found = /^([A-Z]+)(\d+)$/.exec(name);
    const col = [...(found?.[1] ?? "A")].reduce((sum, c) => sum * 26 + c.charCodeAt(0) - 64, 0) - 1;
    return sheet.cells[Number(found?.[2] ?? 1) - 1]?.[col] ?? null;
  };
  const wrong = Object.entries(check.expected).filter(
    ([name, want]) => !sameScalar(at(name), want as Scalar),
  );
  // The first few cells are enough to see what went wrong.
  const list = (wrong.length ? wrong : Object.entries(check.expected)).slice(0, 6);
  const width = sheet.cells[0]?.length ?? 0;
  return {
    result: {
      label: check.label,
      passed: !wrong.length,
      expected: list.map(([name, want]) => `${name}: ${showCell(want as Scalar)}`).join("\n"),
      got: list.map(([name]) => `${name}: ${showCell(at(name)) || "(empty)"}`).join("\n"),
    },
    problems: [
      ...problems,
      ...Object.entries(sheet.problems).map(([name, why]) => `${name}: ${why}`),
    ],
    table: {
      columns: ["", ...Array.from({ length: width }, (_, i) => columnName(i))],
      rows: sheet.cells.map((row, i) => [i + 1, ...row.map(showCell)]),
    },
  };
}

/** The report a DAX check asks for, as rows of text and numbers. */
export function daxRows(
  text: string,
  check: Pick<Extract<Check, { kind: "dax" }>, "model" | "by" | "measures">,
) {
  const { rows, total, problem } = evaluate(daxModel(check.model), text, {
    by: check.by,
    measures: check.measures,
  });
  return {
    problem,
    rows: [
      ...rows.map((row) => [...row.keys, ...row.values]),
      [...check.by.map((_, i) => (i ? "" : "Total")), ...total.values],
    ],
  };
}

function judgeDax(text: string, check: Extract<Check, { kind: "dax" }>): Found {
  const { rows, problem } = daxRows(text, check);
  const same =
    rows.length === check.expected.length &&
    rows.every((row, r) => row.every((cell, c) => near(cell, check.expected[r]?.[c] ?? null)));
  const show = (list: readonly (readonly (DaxCell | { error: string } | JsonValue)[])[]) =>
    list
      .slice(0, 8)
      .map((row) => row.map((cell) => showDax(cell as DaxCell)).join(" | "))
      .join("\n") + (list.length > 8 ? "\n…" : "");
  const broken = rows
    .flat()
    .find((cell): cell is { error: string } => typeof cell === "object" && cell !== null);
  return {
    result: {
      label: check.label,
      passed: same && !broken,
      expected: show(check.expected),
      got: broken ? `error: ${broken.error}` : show(rows),
    },
    problems: [...(problem ? [problem] : []), ...(broken ? [broken.error] : [])],
    table: {
      columns: [...check.by.map(([, column]) => column), ...check.measures],
      rows: rows.map((row) =>
        row.map((cell) =>
          typeof cell === "number"
            ? Number(cell.toFixed(4))
            : typeof cell === "object" && cell
              ? "error"
              : cell,
        ),
      ),
    },
  };
}

function judgeShell(text: string, check: Extract<Check, { kind: "shell" }>): Found {
  const state = startShell(check.setup);
  const run = runShell(state, text);
  const after = check.after ? runShell(state, check.after) : null;
  const tidy = (out: string) => out.replace(/[ \t]+$/gm, "").replace(/\n+$/, "");
  const wants: { what: string; want: string; got: string }[] = [];
  if (check.stdout !== undefined)
    wants.push({ what: "", want: tidy(check.stdout), got: tidy((after ?? run).stdout) });
  const facts = shellFacts(state);
  for (const [path, want] of Object.entries(check.facts ?? {})) {
    const got = facts[path];
    wants.push({
      what: `${path.replace(/^\/home\/student/, "~")}: `,
      want: want ?? "(gone)",
      got: got ?? "(gone)",
    });
  }
  const wrong = wants.find(({ want, got }) => want !== got);
  const shown = wrong ?? wants[0];
  return {
    result: {
      label: check.label,
      passed: !wrong,
      expected: shown ? shown.what + shown.want : "",
      got: shown ? shown.what + (shown.got || "(nothing printed)") : "",
    },
    output: run.output,
  };
}

/** A run with nothing to check: the sheet, a report of every measure, or what the terminal prints. */
function freeRun(text: string, given: string, language: EngineLanguage): EngineRun {
  if (language === "excel") {
    const found = judgeCells(text, { kind: "cells", label: "", data: given, expected: {} });
    return { results: [], output: [], problems: found.problems ?? [], table: found.table ?? null };
  }
  if (language === "dax") {
    const measures = [...text.matchAll(/^([A-Za-z][\w %.#-]*?)\s*=(?!=)/gm)]
      .map((found) => found[1] ?? "")
      .filter((name) => !/^(VAR|RETURN)\b/i.test(name));
    // “-- by Dates[Year], Stores[City]” on a line of its own chooses the report's rows.
    const rows = /^--\s*by\s+(.+)$/m.exec(text)?.[1] ?? "Products[Category]";
    const by = [...rows.matchAll(/(\w+)\[([^\]]+)\]/g)].map((found): [string, string] => [
      found[1] ?? "",
      found[2] ?? "",
    ]);
    const found = judgeDax(text, {
      kind: "dax",
      label: "",
      model: "shops",
      by,
      measures,
      expected: [],
    });
    return { results: [], output: [], problems: found.problems ?? [], table: found.table ?? null };
  }
  const files = given
    .split(/^==> /m)
    .slice(1)
    .map((file) => [file.split("\n")[0]?.trim() ?? "", file.split("\n").slice(1).join("\n")]);
  const { output } = runShell(startShell({ files: Object.fromEntries(files) }), text);
  return { results: [], output: output.replace(/\n$/, "").split("\n"), problems: [], table: null };
}

export function runEngine(
  files: Files,
  checks: readonly Check[],
  language: EngineLanguage,
): EngineRun {
  const text = files[ENGINE_FILE[language]] ?? "";
  const run: EngineRun = { results: [], output: [], problems: [], table: null };
  if (!checks.length) return freeRun(text, files[ENGINE_GIVEN] ?? "", language);
  checks.forEach((check, i) => {
    const found =
      check.kind === "cells"
        ? judgeCells(text, check)
        : check.kind === "dax"
          ? judgeDax(text, check)
          : check.kind === "shell"
            ? judgeShell(text, check)
            : null;
    if (!found) return;
    run.results.push(found.result);
    if (i) return;
    // What the student sees on Run is the first example.
    if (found.output) run.output = found.output.replace(/\n$/, "").split("\n");
    run.problems = found.problems ?? [];
    run.table = found.table ?? null;
  });
  return run;
}
