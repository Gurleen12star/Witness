import type { Block } from "@witness/shared";
import { RichText } from "./RichText";

/** A term three ways: the textbook's words, everyday words, and something to picture. */
export function Definition({ block }: { block: Extract<Block, { type: "define" }> }) {
  const rows = [
    { name: "Definition", text: block.formal },
    { name: "In simple words", text: block.simple },
    ...(block.example ? [{ name: "Example", text: block.example }] : []),
  ];
  return (
    <div
      role="group"
      aria-label={block.term}
      className="min-w-0 overflow-hidden rounded-2xl border border-line bg-canvas"
    >
      <h3 className="border-b border-line bg-surface px-4 py-3 text-[1.0625rem] font-semibold break-words text-ink sm:px-5">
        <RichText text={block.term} />
      </h3>
      <dl className="divide-y divide-line">
        {rows.map((row) => (
          <div
            key={row.name}
            className="grid min-w-0 gap-x-5 gap-y-1 px-4 py-3 sm:px-5 @[34rem]:grid-cols-[8.5rem_minmax(0,1fr)]"
          >
            <dt
              className={`text-[0.8125rem] leading-7 font-medium ${row.name === "In simple words" ? "text-signal" : "text-muted"}`}
            >
              {row.name}
            </dt>
            <dd className="min-w-0 leading-7 break-words text-ink">
              <RichText text={row.text} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** A table that scrolls inside itself when it's wider than the page. */
export function LessonTable({ block }: { block: Extract<Block, { type: "table" }> }) {
  return (
    <figure className="min-w-0">
      <div
        role="group"
        aria-label={block.caption ?? `Table: ${block.head.filter(Boolean).join(", ")}`}
        className="overflow-x-auto rounded-xl border border-line"
        // Wider than a phone, so the keyboard has to reach it to scroll.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        <table className="w-full border-collapse text-left text-[0.9375rem]">
          <thead className="bg-surface">
            <tr>
              {block.head.map((cell, at) =>
                // The corner over the names of the rows has nothing to say, so it's no heading.
                cell.trim() ? (
                  <th key={at} scope="col" className="px-3.5 py-2.5 align-bottom font-semibold">
                    <RichText text={cell} />
                  </th>
                ) : (
                  <td key={at} />
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, at) => (
              <tr key={at} className="border-t border-line">
                {row.map((cell, column) =>
                  column === 0 ? (
                    <th
                      key={column}
                      scope="row"
                      className="min-w-[7.5rem] px-3.5 py-2.5 align-top font-medium"
                    >
                      <RichText text={cell} />
                    </th>
                  ) : (
                    <td
                      key={column}
                      className="min-w-[8.5rem] px-3.5 py-2.5 align-top leading-relaxed text-ink/85"
                    >
                      <RichText text={cell} />
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {block.caption && (
        <figcaption className="mt-2 text-[0.8125rem] text-muted">
          <RichText text={block.caption} />
        </figcaption>
      )}
    </figure>
  );
}
