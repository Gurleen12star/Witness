import {
  ENGINE_FILE,
  ENGINE_GIVEN,
  ENTRY_FILE,
  runEngine,
  type EngineLanguage,
} from "@witness/shared";
import { useEffect, useRef, useState } from "react";
import { ScrollPre } from "@/components/ui/ScrollPre";
import { PlainEditor } from "../editor/PlainEditor";
import { ResultTable } from "../output/ResultTable";
import { SqlEngine } from "../run/sql";
import { RichText } from "./RichText";

type Table = { columns: string[]; rows: unknown[][] };
type Output = { table: Table | null; lines: string[]; problems: string[] };
type CellLanguage = Exclude<EngineLanguage, "shell"> | "sql";

const NAMES: Record<CellLanguage, string> = {
  excel: "Formulas",
  dax: "Measures",
  sql: "PostgreSQL",
};
/** One database for every SQL cell of the page: starting it downloads PostgreSQL once. */
let database: SqlEngine | null = null;

/**
 * A cell that runs in the page: a sheet's formulas, DAX measures on a small shop, or SQL in a real
 * PostgreSQL. Nothing is graded here, so mistakes are free.
 */
export function EngineCell({
  language,
  code,
  data = "",
  prompt,
}: {
  language: CellLanguage;
  code: string;
  data?: string | undefined;
  prompt: string;
}) {
  const [text, setText] = useState(code);
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState<Output | null>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  async function run() {
    if (language !== "sql") {
      const done = runEngine({ [ENGINE_FILE[language]]: text, [ENGINE_GIVEN]: data }, [], language);
      setOutput({ table: done.table, lines: done.output, problems: done.problems });
      return;
    }
    setBusy(true);
    database ??= new SqlEngine();
    const [outcome] = await database.run(text, [{ kind: "sql", label: "", rows: [] }]);
    if (!live.current) return;
    setBusy(false);
    setOutput(
      outcome?.ok
        ? { table: { columns: outcome.columns ?? [], rows: outcome.rows }, lines: [], problems: [] }
        : { table: null, lines: [], problems: [outcome?.error ?? "It could not run."] },
    );
  }

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-line bg-canvas">
      <div className="flex min-w-0 items-center justify-between gap-2 border-b border-line bg-surface px-3 py-1.5">
        <p className="min-w-0 truncate text-[0.8125rem] font-medium">{NAMES[language]}</p>
        <div className="flex shrink-0 items-center gap-1">
          {text !== code && (
            <button
              type="button"
              onClick={() => {
                setText(code);
                setOutput(null);
              }}
              className="h-7 rounded-md px-2 text-[0.78rem] font-medium text-muted hover:text-ink"
            >
              Undo my edits
            </button>
          )}
          <button
            type="button"
            onClick={() => void run()}
            disabled={busy}
            className="inline-flex h-7 items-center gap-1.5 rounded-md bg-ink px-2.5 text-[0.78rem] font-semibold text-canvas transition-opacity disabled:opacity-60"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="currentColor">
              <path d="M4.5 3v10l8-5z" />
            </svg>
            {busy ? "Running" : "Run"}
          </button>
        </div>
      </div>
      {data && language === "excel" && (
        <details className="border-b border-line text-[0.8125rem]">
          <summary className="cursor-pointer px-3 py-2 font-medium text-muted hover:text-ink">
            The sheet it starts from
          </summary>
          <ScrollPre
            label="The sheet"
            className="max-h-48 overflow-auto px-3 pb-3 font-mono text-[0.78rem] whitespace-pre"
          >
            {data}
          </ScrollPre>
        </details>
      )}
      <div className="max-h-[36rem] overflow-auto">
        <PlainEditor
          value={text}
          onChange={setText}
          label={`${NAMES[language]} cell, ${ENTRY_FILE[language]}`}
          fontSize={14}
          indent={2}
        />
      </div>
      {(busy || output) && (
        <div className="min-w-0 border-t border-line bg-surface" aria-live="polite">
          {busy ? (
            <p className="px-3 py-2.5 text-[0.8125rem] text-muted">
              Running. The first query downloads PostgreSQL, about ten megabytes.
            </p>
          ) : output ? (
            <>
              {output.problems.map((problem) => (
                <p
                  key={problem}
                  className="px-3 pt-2.5 font-mono text-[0.8125rem] break-words whitespace-pre-wrap text-signal last:pb-2.5"
                >
                  {problem}
                </p>
              ))}
              {output.lines.length > 0 && (
                <ScrollPre
                  label="Output"
                  className="px-3 py-2.5 font-mono text-[0.8125rem] whitespace-pre-wrap"
                >
                  {output.lines.join("\n")}
                </ScrollPre>
              )}
              {output.table && (
                <div className="max-h-96 min-w-0 overflow-auto">
                  <ResultTable table={output.table} empty="No rows." />
                </div>
              )}
            </>
          ) : null}
        </div>
      )}
      <p className="border-t border-line px-3 py-2 text-[0.8125rem] text-muted">
        <span className="font-medium text-ink">Your turn: </span>
        <RichText text={prompt} />
      </p>
    </div>
  );
}
