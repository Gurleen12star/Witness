import { Fragment } from "react";

export type BoardRow = {
  rank: number;
  name: string;
  college: string | null;
  me: boolean;
  points: number;
  value: string;
  note: string;
};
/** A pace across the board: worked out, not a student, so it has no place of its own. */
export type PaceLine = { name: string; line: string; value: string; note: string; after: number };

const MEDAL = [
  "",
  "bg-[#e0a526] text-[#1c1300]",
  "bg-[#b9c0ca] text-[#14181d]",
  "bg-[#c98450] text-[#1d0e02]",
];

/** A leaderboard: places, names, scores; the student's own row marked, wherever it stands. */
export function Board({
  rows,
  me,
  paces = [],
  empty,
  className = "",
}: {
  rows: readonly BoardRow[];
  me: BoardRow | null;
  paces?: readonly PaceLine[];
  empty: string;
  className?: string;
}) {
  const below = me && !rows.some((row) => row.me) ? me : null;
  return (
    <div className={`min-w-0 ${className}`}>
      {rows.length === 0 && <p className="mb-3 text-[0.9375rem] text-pretty">{empty}</p>}
      {paces.length > 0 && (
        <p className="mb-3 text-[0.8125rem] text-muted">
          Dashed lines are paces to measure yourself against, not students.
        </p>
      )}
      <ol className="grid min-w-0 gap-1">
        {Array.from({ length: rows.length + 1 }, (_, i) => {
          const row = rows[i];
          return (
            <Fragment key={i}>
              {paces
                .filter((pace) => pace.after === i)
                .map((pace) => (
                  <li
                    key={pace.name}
                    className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-dashed border-line-strong px-2.5 py-2 text-muted"
                  >
                    <span aria-hidden="true" className="text-center font-mono">
                      ~
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[0.875rem] font-medium">{pace.name}</span>
                      <span className="block text-[0.75rem]">{pace.line}</span>
                    </span>
                    <Score value={pace.value} note={pace.note} />
                  </li>
                ))}
              {row && <Row row={row} />}
            </Fragment>
          );
        })}
        {below && (
          <>
            <li aria-hidden="true" className="text-center text-muted">
              ⋮
            </li>
            <Row row={below} />
          </>
        )}
      </ol>
    </div>
  );
}

function Row({ row }: { row: BoardRow }) {
  return (
    <li
      aria-current={row.me ? "true" : undefined}
      className={`grid min-w-0 grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2.5 py-2 ${row.me ? "bg-signal-soft shadow-[inset_0_0_0_1px_var(--signal)]" : "odd:bg-surface"}`}
    >
      <span
        className={`grid size-7 place-items-center justify-self-center rounded-full font-mono text-[0.8125rem] font-semibold tabular-nums ${row.points ? (MEDAL[row.rank] ?? "") : ""}`}
      >
        {row.points ? row.rank : "–"}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[0.9375rem] font-medium">
          {row.name}
          {row.me && row.name !== "You" && <span className="text-muted"> (you)</span>}
        </span>
        {row.college && (
          <span className="block truncate text-[0.75rem] text-muted">{row.college}</span>
        )}
      </span>
      <Score value={row.value} note={row.note} />
    </li>
  );
}
const Score = ({ value, note }: { value: string; note: string }) => (
  <span className="text-right">
    <span className="block font-mono text-[0.875rem] font-semibold tabular-nums">{value}</span>
    <span className="block font-mono text-[0.75rem] text-muted tabular-nums">{note}</span>
  </span>
);
