import { PICTURE_IDS, type PictureId, type TextbookBlock } from "@witness/shared";
import { Fragment } from "react";
import one from "@/assets/pictures-1.webp";
import two from "@/assets/pictures-2.webp";
import three from "@/assets/pictures-3.webp";
import four from "@/assets/pictures-4.webp";
import { RichText } from "./RichText";

/** Twelve pictures in a row, 72 on a sheet; the last sheet is shorter. */
const SHEETS = [one, two, three, four];
const ACROSS = 12;
const ON_SHEET = 72;

export function Picture({ id, className = "size-16" }: { id: PictureId; className?: string }) {
  const at = PICTURE_IDS.indexOf(id);
  const sheet = Math.floor(at / ON_SHEET);
  const place = at % ON_SHEET;
  const rows = Math.ceil(Math.min(ON_SHEET, PICTURE_IDS.length - sheet * ON_SHEET) / ACROSS);
  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 ${className}`}
      style={{
        backgroundImage: `url(${SHEETS[sheet] ?? one})`,
        backgroundSize: `${String(ACROSS * 100)}% ${String(rows * 100)}%`,
        backgroundPosition: `${String(((place % ACROSS) / (ACROSS - 1)) * 100)}% ${String(
          rows > 1 ? (Math.floor(place / ACROSS) / (rows - 1)) * 100 : 0,
        )}%`,
      }}
    />
  );
}

/** An idea in pictures of things everybody knows, side by side or one after the other. */
export function Pictures({ block }: { block: Extract<TextbookBlock, { type: "picture" }> }) {
  return (
    <figure className="@container min-w-0 overflow-hidden rounded-2xl border border-line">
      <ol className="flex flex-col items-stretch gap-2 bg-surface p-4 @[34rem]:flex-row @[34rem]:gap-1.5 @[34rem]:p-5">
        {block.items.map((item, i) => (
          <Fragment key={`${item.icon}-${item.name}`}>
            {i > 0 && block.kind === "flow" && (
              <li
                aria-hidden="true"
                className="grid shrink-0 place-items-center text-signal @[34rem]:pt-0"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-5 rotate-90 @[34rem]:rotate-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </li>
            )}
            <li className="grid min-w-0 flex-1 grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3 rounded-xl border border-line bg-canvas p-3 @[34rem]:grid-cols-1 @[34rem]:content-start @[34rem]:justify-items-center @[34rem]:gap-y-1.5 @[34rem]:text-center">
              <Picture id={item.icon} className="size-14 @[34rem]:size-16" />
              <span className="min-w-0">
                <span className="block text-[0.9375rem] leading-snug font-semibold break-words text-ink">
                  {item.name}
                </span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug break-words text-muted">
                  <RichText text={item.text} />
                </span>
              </span>
            </li>
          </Fragment>
        ))}
      </ol>
      <figcaption className="border-t border-line px-4 py-2.5 text-[0.875rem] text-ink">
        <span className="font-semibold">Picture example. </span>
        <RichText text={block.caption} />
      </figcaption>
    </figure>
  );
}
