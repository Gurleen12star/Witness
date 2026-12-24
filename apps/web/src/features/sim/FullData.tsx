import { useDeferredValue, useMemo, useState } from "react";

type Row = Record<string, unknown>;
export type Table = { columns: string[]; rows: Row[] };

function splitCsv(line: string): string[] {
  const out: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      out.push(cell);
      cell = "";
    } else cell += char;
  }
  return [...out, cell];
}

/** A data file as rows: a CSV, a list of records in JSON, or records by their id. Null for others. */
export function readTable(path: string, text: string): Table | null {
  try {
    if (path.endsWith(".csv")) {
      const [head, ...lines] = text.trim().split(/\r?\n/);
      const columns = splitCsv(head ?? "");
      if (columns.length < 2) return null;
      return {
        columns,
        rows: lines.map((line) => {
          const cells = splitCsv(line);
          return Object.fromEntries(columns.map((name, i) => [name, cells[i] ?? ""]));
        }),
      };
    }
    if (!path.endsWith(".json") && !path.endsWith(".jsonl")) return null;
    const value: unknown = path.endsWith(".jsonl")
      ? text
          .trim()
          .split("\n")
          .map((line) => JSON.parse(line) as unknown)
      : JSON.parse(text);
    const isRow = (entry: unknown): entry is Row =>
      Boolean(entry) && typeof entry === "object" && !Array.isArray(entry);
    const rows: unknown[] = Array.isArray(value)
      ? value
      : isRow(value)
        ? Object.entries(value).map(([id, entry]) => (isRow(entry) ? { id, ...entry } : null))
        : [];
    if (rows.length < 2 || !rows.every(isRow)) return null;
    const columns = [...new Set((rows as Row[]).flatMap((row) => Object.keys(row)))];
    return { columns, rows: rows as Row[] };
  } catch {
    return null;
  }
}

const say = (value: unknown) =>
  value === null || value === undefined
    ? ""
    : typeof value === "object"
      ? JSON.stringify(value)
      : String(value as string | number | boolean);
const PAGE = 25;

/** Every row of a data file: search it, sort it by a column and page through it. */
export function FullData({ path, table }: { path: string; table: Table }) {
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim().toLowerCase());
  const [sort, setSort] = useState<{ column: string; down: boolean } | null>(null);
  const [page, setPage] = useState(0);
  const rows = useMemo(() => {
    const found = search
      ? table.rows.filter((row) =>
          table.columns.some((column) => say(row[column]).toLowerCase().includes(search)),
        )
      : table.rows;
    if (!sort) return found;
    const sign = sort.down ? -1 : 1;
    return [...found].sort((a, b) => {
      const [x, y] = [say(a[sort.column]), say(b[sort.column])];
      const [n, m] = [Number(x), Number(y)];
      return sign * (x && y && !isNaN(n) && !isNaN(m) ? n - m : x.localeCompare(y));
    });
  }, [table, search, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const at = Math.min(page, pages - 1);
  const shown = rows.slice(at * PAGE, (at + 1) * PAGE);
  return (
    <div className="mt-4 min-w-0">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setPage(0);
          }}
          placeholder="Search every row"
          aria-label={`Search ${path}`}
          className="h-10 min-w-0 flex-1 basis-48 rounded-lg border border-line-strong bg-canvas px-3 text-[0.875rem] outline-none focus:border-ink sm:max-w-xs"
        />
        <p role="status" className="text-[0.8125rem] text-muted tabular-nums">
          {rows.length.toLocaleString("en-IN")} {rows.length === 1 ? "row" : "rows"},{" "}
          {table.columns.length} columns
        </p>
      </div>
      <div
        role="group"
        aria-label={`Rows of ${path}`}
        className="mt-3 max-h-[32rem] overflow-auto rounded-xl border border-line"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        <table className="w-full text-left text-[0.8125rem]">
          <thead className="sticky top-0 z-10 bg-surface">
            <tr>
              {table.columns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  aria-sort={
                    sort?.column === column ? (sort.down ? "descending" : "ascending") : undefined
                  }
                  className="border-b border-line p-0 font-medium whitespace-nowrap [font-family:var(--font-code)]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSort((now) =>
                        now?.column !== column
                          ? { column, down: false }
                          : now.down
                            ? null
                            : { column, down: true },
                      )
                    }
                    className="flex w-full items-center gap-1.5 px-3 py-2.5 hover:text-signal"
                  >
                    {column}
                    <span aria-hidden="true" className="text-[0.625rem]">
                      {sort?.column === column ? (sort.down ? "▼" : "▲") : ""}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {shown.map((row, i) => (
              <tr
                key={at * PAGE + i}
                className="border-b border-line last:border-b-0 hover:bg-surface"
              >
                {table.columns.map((column) => (
                  <td key={column} className="max-w-80 px-3 py-2 align-top break-words">
                    {say(row[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="mt-3 flex items-center gap-3 text-[0.8125rem]">
          <button
            type="button"
            disabled={at === 0}
            onClick={() => setPage(at - 1)}
            className="h-9 rounded-lg border border-line-strong px-3 font-medium hover:border-ink disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-muted tabular-nums">
            Page {at + 1} of {pages}
          </span>
          <button
            type="button"
            disabled={at + 1 >= pages}
            onClick={() => setPage(at + 1)}
            className="h-9 rounded-lg border border-line-strong px-3 font-medium hover:border-ink disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
