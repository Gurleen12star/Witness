type Props = {
  table: { columns: string[]; rows: unknown[][] } | null | undefined;
  /** What to say before there is a result. */
  empty: string;
  error?: string | undefined;
};

const MAX_ROWS = 100;

const cell = (value: unknown): string => {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

/** The rows a query gave, as PostgreSQL's own client would print them. */
export function ResultTable({ table, empty, error }: Props) {
  if (error)
    return (
      <div className="p-3">
        <p
          role="alert"
          className="font-mono text-[0.8125rem] break-words whitespace-pre-wrap text-signal"
        >
          {error}
        </p>
      </div>
    );
  if (!table) return <p className="p-3 text-[0.875rem] text-muted">{empty}</p>;
  return (
    <div className="min-h-0 overflow-auto p-3">
      <table className="min-w-full border-collapse font-mono text-[0.8125rem]">
        <thead>
          <tr>
            {table.columns.map((name, index) => (
              <th
                key={`${index}-${name}`}
                scope="col"
                className="border-b border-line-strong px-3 py-1.5 text-left font-semibold whitespace-nowrap"
              >
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.slice(0, MAX_ROWS).map((row, index) => (
            <tr key={index} className="border-b border-line/60">
              {row.map((value, column) => (
                <td
                  key={column}
                  className={`px-3 py-1 whitespace-nowrap ${value === null ? "text-muted italic" : ""}`}
                >
                  {cell(value)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 font-sans text-[0.75rem] text-muted">
        {table.rows.length === 0
          ? "0 rows"
          : table.rows.length > MAX_ROWS
            ? `Showing ${MAX_ROWS} of ${table.rows.length} rows`
            : `${table.rows.length} ${table.rows.length === 1 ? "row" : "rows"}`}
      </p>
    </div>
  );
}
