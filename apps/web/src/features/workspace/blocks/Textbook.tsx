import type { Block, TextbookBlock } from "@witness/shared";
import { lazy, Suspense, useId, useState, type CSSProperties, type ReactNode } from "react";
import type { Trace } from "../../simulate/trace";
import { CodeBlock } from "./CodeBlock";
import { Pictures } from "./Pictures";
import { MathText } from "./MathText";
import { RichText } from "./RichText";

const Simulation = lazy(() =>
  import("../../simulate/Simulation").then((m) => ({ default: m.Simulation })),
);

type Of<T extends TextbookBlock["type"]> = Extract<TextbookBlock, { type: T }>;

/** Something wider than a phone, that scrolls inside itself: the keyboard has to reach it too. */
function Sideways({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div role="group" aria-label={label} tabIndex={0} className={`overflow-x-auto ${className}`}>
      {children}
    </div>
  );
}

/** The parts of a textbook chapter: each drawn as a good book would draw it. */
export default function Textbook({
  block,
  inner,
}: {
  block: TextbookBlock;
  /** Draws an answer written in ordinary lesson blocks. */
  inner: (blocks: Block[]) => ReactNode;
}) {
  switch (block.type) {
    case "sim":
      return (
        <div className="my-2 min-w-0 leading-normal">
          <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-surface" />}>
            <Simulation
              title={block.title}
              codes={block.codes.map(({ language, code, typed, trace }) => ({
                language,
                code,
                ...(typed === undefined ? {} : { typed }),
                ...(trace
                  ? {
                      trace: {
                        code,
                        language,
                        steps: trace.steps as Trace["steps"],
                        out: trace.out,
                        error: null,
                        cut: false,
                      },
                    }
                  : {}),
              }))}
            />
          </Suspense>
        </div>
      );
    case "syntax":
      return <Syntax block={block} />;
    case "algorithm":
      return <Algorithm block={block} />;
    case "worked":
      return <Worked block={block} />;
    case "compare":
      return <Compare block={block} />;
    case "life":
      return (
        <aside className="grid min-w-0 grid-cols-[2.5rem_minmax(0,1fr)] gap-3 rounded-xl border border-line bg-surface p-4">
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-lg bg-canvas text-signal"
          >
            <svg
              viewBox="0 0 20 20"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              <path d="M3 9.500 10 3.500l7 6M5 8.500V16.500h10V8.500M8.500 16.500v-4.500h3v4.500" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-ink">In real life: {block.title}</p>
            <p className="mt-0.5 break-words">
              <RichText text={block.text} />
            </p>
          </div>
        </aside>
      );
    case "tabs":
      return <CodeTabs block={block} />;
    case "exam":
      return <Exam block={block} inner={inner} />;
    case "fields":
      return <Fields block={block} />;
    case "gantt":
      return <Gantt block={block} />;
    case "sequence":
      return <Sequence block={block} />;
    case "layers":
      return (
        <Figure caption={block.caption}>
          <ol className="mx-auto grid max-w-xl gap-1">
            {block.items.map((item, i) => (
              <li
                key={item.name}
                className="grid gap-x-4 rounded-lg border border-line-strong bg-canvas px-4 py-2.5 @lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
                style={
                  {
                    backgroundColor: `color-mix(in srgb, var(--signal) ${String(Math.max(0, 14 - i * 2))}%, var(--canvas))`,
                  } as CSSProperties
                }
              >
                <span className="font-semibold text-ink">{item.name}</span>
                <span className="text-[0.875rem] break-words">
                  <RichText text={item.text} />
                </span>
              </li>
            ))}
          </ol>
        </Figure>
      );
    case "plot":
      return <Plot block={block} />;
    case "picture":
      return <Pictures block={block} />;
    case "recap":
      return (
        <section
          aria-label="Revision"
          className="min-w-0 overflow-hidden rounded-xl border border-line-strong"
        >
          <h4 className="border-b border-line bg-surface px-4 py-2.5 font-semibold text-ink">
            Know this by heart
          </h4>
          <ul className="grid list-disc gap-1.5 py-3.5 pr-4 pl-9 marker:text-signal">
            {block.points.map((point) => (
              <li key={point} className="break-words">
                <RichText text={point} />
              </li>
            ))}
          </ul>
          {block.formulas.length > 0 && (
            <dl className="border-t border-line">
              {block.formulas.map((f) => (
                <div
                  key=<MathText text={f.text} />
                  className="grid gap-x-5 gap-y-0.5 border-b border-line px-4 py-2.5 last:border-b-0 sm:grid-cols-2"
                >
                  <dt className="min-w-0 font-serif text-[1.0625rem] italic break-words text-ink">
                    {f.text}
                  </dt>
                  <dd className="min-w-0 text-[0.875rem] break-words text-muted">
                    <RichText text={f.means} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      );
  }
}

function Figure({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="@container min-w-0 rounded-2xl border border-line bg-surface p-3 sm:p-4">
      {children}
      <figcaption className="mt-2.5 text-center text-[0.8125rem] text-muted">
        <RichText text={caption} />
      </figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------------ Syntax, taken apart */

type Piece = { from: number; to: number; means: string; n: number };

/** Where each piece stands: line by line, each searched for after the one before it. */
function place(code: string, parts: { text: string; means: string }[]) {
  const lines = code.replace(/\n$/, "").split("\n");
  const pieces: Piece[][] = lines.map(() => []);
  let line = 0;
  let after = 0;
  parts.forEach(({ text, means }, n) => {
    for (let round = 0; round < 2; round++) {
      for (let l = round === 0 ? line : 0; l < lines.length; l++) {
        const at = (lines[l] ?? "").indexOf(text, l === line && round === 0 ? after : 0);
        if (at < 0) continue;
        pieces[l]?.push({ from: at, to: at + text.length, means, n: n + 1 });
        line = l;
        after = at + text.length;
        return;
      }
    }
  });
  for (const row of pieces) row.sort((a, b) => a.from - b.from);
  return { lines, pieces };
}

/**
 * Code with a line from each piece down to what it means. On a narrow screen the lines have no
 * room, so the pieces carry numbers and the meanings stand in a list.
 */
function Syntax({ block }: { block: Of<"syntax"> }) {
  const { lines, pieces } = place(block.code, block.parts);
  return (
    <figure className="@container min-w-0 rounded-2xl border border-line-strong bg-[var(--code-bg)] p-4">
      <Sideways
        label={block.caption}
        className="[font-family:var(--font-code)] text-[0.9375rem] leading-[1.7] text-ink @xl:text-[1rem]"
      >
        {lines.map((text, l) => {
          const row = pieces[l] ?? [];
          return (
            <div key={l}>
              <p className="w-max whitespace-pre">
                {cutText(text, row).map((part, i) =>
                  part.piece ? (
                    <span
                      key={i}
                      className="rounded-[3px] bg-signal-soft shadow-[0_2px_0_var(--signal)]"
                    >
                      {part.text}
                      <sup className="px-0.5 font-sans text-[0.625rem] font-semibold text-signal @xl:hidden">
                        {part.piece.n}
                      </sup>
                    </span>
                  ) : (
                    <span key={i}>{part.text || " "}</span>
                  ),
                )}
              </p>
              {row.length > 0 && (
                <div aria-hidden="true" className="mb-3 hidden pt-1 @xl:block">
                  {[...row].reverse().map((piece, k) => {
                    const before = row.slice(0, row.length - 1 - k);
                    return (
                      <div key={piece.n} className="relative min-h-7">
                        {before.map((other) => (
                          <span
                            key={other.n}
                            className="absolute inset-y-0 w-px bg-line-strong"
                            style={{ left: `${String(middle(other))}ch` }}
                          />
                        ))}
                        <span
                          className="absolute top-0 h-3.5 w-3 rounded-bl-[4px] border-b border-l border-signal"
                          style={{ left: `${String(middle(piece))}ch` }}
                        />
                        <p
                          className="max-w-[34rem] pb-1 font-sans text-[0.875rem] leading-snug whitespace-normal"
                          style={{ marginLeft: `calc(${String(middle(piece))}ch + 1.125rem)` }}
                        >
                          <RichText text={piece.means} />
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </Sideways>
      <ol className="mt-3 grid gap-1.5 border-t border-line pt-3 @xl:sr-only">
        {block.parts.map((part, i) => (
          <li key={i} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-1.5 text-[0.875rem]">
            <span aria-hidden="true" className="font-semibold text-signal">
              {i + 1}
            </span>
            <span className="break-words">
              <code className="font-mono text-[0.8125rem] font-semibold">{part.text}</code>{" "}
              <RichText text={part.means} />
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="mt-2 text-[0.8125rem] text-muted">
        <RichText text={block.caption} />
      </figcaption>
    </figure>
  );
}
const middle = (piece: Piece) => (piece.from + piece.to) / 2;
function cutText(text: string, row: Piece[]) {
  const out: { text: string; piece?: Piece }[] = [];
  let at = 0;
  for (const piece of row) {
    if (piece.from < at) continue;
    if (piece.from > at) out.push({ text: text.slice(at, piece.from) });
    out.push({ text: text.slice(piece.from, piece.to), piece });
    at = piece.to;
  }
  if (at < text.length || out.length === 0) out.push({ text: text.slice(at) });
  return out;
}

/* ----------------------------------------------------------------- Algorithms and numericals */

function Algorithm({ block }: { block: Of<"algorithm"> }) {
  const facts = [
    ["Input", block.input],
    ["Output", block.output],
  ] as const;
  const costs = [
    ["Time", block.time],
    ["Space", block.space],
  ] as const;
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-line-strong">
      <h4 className="border-b border-line bg-surface px-4 py-2.5 font-semibold text-ink">
        Algorithm: {block.title}
      </h4>
      <div className="px-4 py-3.5">
        {facts.map(
          ([name, text]) =>
            text && (
              <p key={name} className="break-words">
                <span className="font-semibold text-ink">{name}: </span>
                <RichText text={text} />
              </p>
            ),
        )}
        <ol className="mt-2.5 grid gap-1.5">
          {block.steps.map((step, i) => (
            <li
              key={i}
              className="grid grid-cols-[1.75rem_minmax(0,1fr)]"
              style={{ marginLeft: `${String(step.indent * 1.5)}rem` }}
            >
              <span className="font-mono text-[0.8125rem] leading-[1.9] text-signal">{i + 1}</span>
              <span className="break-words">
                <RichText text={step.text.replace(/^\d+\.\s+/, "")} />
              </span>
            </li>
          ))}
        </ol>
      </div>
      {(block.time ?? block.space) && (
        <dl className="grid gap-x-6 gap-y-1 border-t border-line bg-surface px-4 py-2.5 text-[0.875rem]">
          {costs.map(
            ([name, text]) =>
              text && (
                <div key={name} className="flex min-w-0 gap-2">
                  <dt className="shrink-0 font-semibold text-ink">{name}</dt>
                  <dd className="min-w-0 break-words">
                    <RichText text={text} />
                  </dd>
                </div>
              ),
          )}
        </dl>
      )}
    </section>
  );
}

/** A solved numerical. Its steps can be opened one by one, so the student may try each first. */
function Worked({ block }: { block: Of<"worked"> }) {
  const [open, setOpen] = useState(0);
  const all = block.steps.length;
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-line-strong">
      <h4 className="border-b border-line bg-surface px-4 py-2.5 font-semibold text-ink">
        Solved problem: {block.title}
      </h4>
      <div className="grid gap-2.5 px-4 py-3.5">
        <div>
          <p className="font-semibold text-ink">Given</p>
          <ul className="list-disc pl-5 marker:text-muted">
            {block.given.map((g) => (
              <li key={g} className="break-words">
                <RichText text={g} />
              </li>
            ))}
          </ul>
        </div>
        <p className="break-words">
          <span className="font-semibold text-ink">Find: </span>
          <RichText text={block.find} />
        </p>
        {open > 0 && (
          <ol className="grid gap-2 border-l-2 border-signal pl-4">
            {block.steps.slice(0, open).map((step, i) => (
              <li key={i} className="animate-fade-in min-w-0">
                <p className="break-words">
                  <span className="font-semibold text-ink">Step {i + 1}. </span>
                  <RichText text={step.text} />
                </p>
                {step.sum && (
                  <p className="mt-0.5 overflow-x-auto font-mono text-[0.9375rem] text-ink">
                    {step.sum}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
        {open > all && (
          <p className="animate-fade-in rounded-lg bg-success-soft px-3.5 py-2.5 break-words">
            <span className="font-semibold text-ink">Answer: </span>
            <RichText text={block.answer} />
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {open <= all && (
            <button
              type="button"
              onClick={() => setOpen(open + 1)}
              className="h-9 rounded-lg bg-ink px-3.5 text-[0.8125rem] font-semibold text-canvas"
            >
              {open === 0 ? "Show the first step" : open < all ? "Next step" : "Show the answer"}
            </button>
          )}
          {open <= all && (
            <button
              type="button"
              onClick={() => setOpen(all + 1)}
              className="h-9 rounded-lg border border-line-strong px-3.5 text-[0.8125rem] font-medium hover:border-ink"
            >
              Show all of it
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function Compare({ block }: { block: Of<"compare"> }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-line-strong">
      <Sideways label="Comparison">
        <table className="w-full min-w-[30rem] text-left text-[0.9rem]">
          <thead className="bg-surface">
            <tr>
              <th scope="col" className="w-1/4 px-4 py-2.5 font-medium text-muted">
                Compared by
              </th>
              {block.names.map((name) => (
                <th key={name} scope="col" className="px-4 py-2.5 font-semibold text-ink">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row) => (
              <tr key={row.point} className="border-t border-line align-top">
                <th scope="row" className="px-4 py-2.5 font-medium text-ink">
                  <RichText text={row.point} />
                </th>
                {row.cells.map((cell, i) => (
                  <td key={i} className="px-4 py-2.5">
                    <RichText text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Sideways>
      {block.same.length > 0 && (
        <div className="border-t border-line bg-surface px-4 py-3 text-[0.9rem]">
          <p className="font-semibold text-ink">
            The same in {block.names.length > 2 ? "all" : "both"}
          </p>
          <ul className="mt-1 list-disc pl-5 marker:text-muted">
            {block.same.map((text) => (
              <li key={text} className="break-words">
                <RichText text={text} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

const LANGUAGE: Record<string, string> = {
  cpp: "C++",
  c: "C",
  java: "Java",
  python: "Python",
  javascript: "JavaScript",
  sql: "SQL",
  shell: "Terminal",
  html: "HTML",
  text: "Pseudocode",
};
function CodeTabs({ block }: { block: Of<"tabs"> }) {
  const [pick, setPick] = useState(0);
  const now = block.codes[pick] ?? block.codes[0];
  if (!now) return null;
  return (
    <section className="grid min-w-0 gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        <h4 className="min-w-0 flex-1 basis-40 font-semibold text-ink">{block.title}</h4>
        <div
          role="group"
          aria-label="Language"
          className="flex flex-wrap rounded-lg border border-line-strong p-0.5"
        >
          {block.codes.map((c, i) => (
            <button
              key={c.language}
              type="button"
              aria-pressed={i === pick}
              onClick={() => setPick(i)}
              className="h-8 rounded-md px-3 text-[0.8125rem] font-medium text-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-canvas"
            >
              {LANGUAGE[c.language] ?? c.language}
            </button>
          ))}
        </div>
      </div>
      <CodeBlock code={now.code} language={now.language} caption={LANGUAGE[now.language]} />
      {now.note && (
        <p className="text-[0.875rem] break-words text-muted">
          <RichText text={now.note} />
        </p>
      )}
    </section>
  );
}

/* --------------------------------------------------------------------------- Exam questions */

const marksName = (marks: number) =>
  marks <= 3 ? "Short answers" : marks <= 6 ? "Middle answers" : "Long answers";

function Exam({ block, inner }: { block: Of<"exam">; inner: (blocks: Block[]) => ReactNode }) {
  const kinds = [...new Set(block.items.map((item) => marksName(item.marks)))];
  return (
    <div className="grid min-w-0 gap-5">
      {kinds.map((kind) => (
        <section key={kind} className="min-w-0">
          <h4 className="mb-2 font-semibold text-ink">{kind}</h4>
          <ul className="grid min-w-0 overflow-hidden rounded-xl border border-line-strong">
            {block.items
              .filter((item) => marksName(item.marks) === kind)
              .map((item) => (
                <li key={item.id} className="min-w-0 border-t border-line first:border-t-0">
                  <details className="group min-w-0">
                    <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3 hover:bg-surface [&::-webkit-details-marker]:hidden">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        className="mt-1.5 size-3.5 shrink-0 text-muted transition-transform group-open:rotate-90"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="m6 3.500 4.500 4.500L6 12.500" />
                      </svg>
                      <span className="min-w-0 flex-1 font-medium break-words text-ink">
                        <RichText text={item.question} />
                      </span>
                      <span className="shrink-0 text-[0.8125rem] text-muted tabular-nums">
                        {item.marks} marks
                      </span>
                    </summary>
                    <div className="border-t border-line bg-surface px-4 py-3.5 sm:pl-10">
                      {inner(item.answer)}
                    </div>
                  </details>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------------- Pictures */

function Fields({ block }: { block: Of<"fields"> }) {
  const wide = Math.max(...block.rows.map((row) => row.reduce((n, f) => n + f.size, 0)));
  return (
    <Figure caption={block.caption}>
      <Sideways label={block.caption}>
        <div className="min-w-[32rem]">
          <p className="mb-1 flex justify-between font-mono text-[0.6875rem] text-muted">
            <span>0</span>
            <span>
              {wide} {block.unit}
            </span>
          </p>
          {block.rows.map((row, r) => (
            <div key={r} className="flex">
              {row.map((field, i) => (
                <div
                  key={i}
                  className="-mt-px -ml-px min-w-0 border border-line-strong bg-canvas px-1.5 py-2 text-center"
                  style={{ width: `${String((field.size / wide) * 100)}%` }}
                >
                  <p className="text-[0.75rem] leading-tight font-medium break-words text-ink">
                    {field.name}
                  </p>
                  <p className="font-mono text-[0.6875rem] text-muted">{field.size}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Sideways>
    </Figure>
  );
}

const TONES = [
  "color-mix(in srgb, var(--signal) 24%, var(--canvas))",
  "color-mix(in srgb, #2563eb 24%, var(--canvas))",
  "color-mix(in srgb, #0f766e 26%, var(--canvas))",
  "color-mix(in srgb, #7c3aed 24%, var(--canvas))",
  "color-mix(in srgb, #b45309 30%, var(--canvas))",
  "color-mix(in srgb, #be185d 22%, var(--canvas))",
];
function Gantt({ block }: { block: Of<"gantt"> }) {
  const end = Math.max(...block.lanes.flatMap((lane) => lane.bars.map((bar) => bar.to)));
  const names = [
    ...new Set(block.lanes.flatMap((lane) => lane.bars.map((bar) => bar.label))),
  ].filter((name) => !/^(idle|-)$/i.test(name));
  const cuts = [...new Set(block.lanes.flatMap((l) => l.bars.flatMap((b) => [b.from, b.to])))].sort(
    (a, b) => a - b,
  );
  const share = (n: number) => `${String((n / end) * 100)}%`;
  return (
    <Figure caption={block.caption}>
      <Sideways label={block.caption}>
        <div className="min-w-[30rem] px-2">
          {block.lanes.map((lane) => (
            <div
              key={lane.name}
              className="mb-1 grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-2"
            >
              <span className="truncate text-right text-[0.8125rem] font-medium text-ink">
                {lane.name}
              </span>
              <div className="relative h-10">
                {lane.bars.map((bar) => (
                  <span
                    key={`${bar.label}-${String(bar.from)}`}
                    className="absolute inset-y-0 grid place-items-center overflow-hidden rounded-[3px] border border-line-strong font-mono text-[0.8125rem] text-ink"
                    style={{
                      left: share(bar.from),
                      width: share(bar.to - bar.from),
                      background: names.includes(bar.label)
                        ? TONES[names.indexOf(bar.label) % TONES.length]
                        : "transparent",
                    }}
                  >
                    {bar.label}
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div className="grid grid-cols-[4rem_minmax(0,1fr)] gap-2">
            <span />
            <div className="relative h-5">
              {cuts.map((t) => (
                <span
                  key={t}
                  className="absolute -translate-x-1/2 font-mono text-[0.6875rem] text-muted"
                  style={{ left: share(t) }}
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Sideways>
    </Figure>
  );
}

function Sequence({ block }: { block: Of<"sequence"> }) {
  const arrow = useId();
  const { actors, messages } = block;
  const gap = Math.max(150, Math.min(230, 620 / actors.length));
  const width = gap * actors.length;
  const x = (name: string) => gap * actors.indexOf(name) + gap / 2;
  const row = 46;
  const height = 60 + messages.length * row + 14;
  return (
    <Figure caption={block.caption}>
      <Sideways label={block.caption}>
        <svg
          role="img"
          aria-label={messages.map((m) => `${m.from} to ${m.to}: ${m.text}`).join(". ")}
          viewBox={`0 0 ${String(width)} ${String(height)}`}
          width={width}
          height={height}
          className="mx-auto block max-w-none"
        >
          <defs>
            <marker
              id={arrow}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="8"
              markerHeight="8"
              orient="auto-start-reverse"
            >
              <path d="M0 1 9 5 0 9Z" className="fill-signal" />
            </marker>
          </defs>
          {actors.map((name) => (
            <g key={name}>
              <line
                x1={x(name)}
                x2={x(name)}
                y1={38}
                y2={height}
                className="stroke-line-strong"
                strokeDasharray="3 4"
              />
              <rect
                x={x(name) - gap / 2 + 10}
                y={4}
                width={gap - 20}
                height={32}
                rx={8}
                className="fill-canvas stroke-line-strong"
              />
              <text
                x={x(name)}
                y={25}
                textAnchor="middle"
                className="fill-ink text-[13px] font-semibold"
              >
                {name}
              </text>
            </g>
          ))}
          {messages.map((m, i) => {
            const y = 72 + i * row;
            const from = x(m.from);
            const to = x(m.to);
            const self = from === to;
            return (
              <g key={i}>
                <path
                  d={
                    self
                      ? `M${String(from)} ${String(y - 8)}h34v18h-32`
                      : `M${String(from)} ${String(y)}H${String(to - Math.sign(to - from) * 2)}`
                  }
                  fill="none"
                  className="stroke-signal"
                  strokeWidth="1.6"
                  strokeDasharray={m.back ? "5 4" : undefined}
                  markerEnd={`url(#${arrow})`}
                />
                <text
                  x={self ? from + 40 : (from + to) / 2}
                  y={self ? y + 5 : y - 7}
                  textAnchor={self ? "start" : "middle"}
                  className="fill-ink stroke-surface text-[12.5px] [paint-order:stroke] [stroke-width:4px]"
                >
                  {m.text}
                </text>
              </g>
            );
          })}
        </svg>
      </Sideways>
    </Figure>
  );
}

const LINES = [
  "var(--signal)",
  "light-dark(#1d4ed8, #7fb0ff)",
  "light-dark(#0f766e, #4fc7b4)",
  "light-dark(#7c3aed, #b79bff)",
  "light-dark(#a16207, #eab308)",
  "var(--ink)",
];
function Plot({ block }: { block: Of<"plot"> }) {
  const all = block.lines.flatMap((line) => line.points);
  const maxX = Math.max(...all.map(([a]) => a));
  const minX = Math.min(0, ...all.map(([a]) => a));
  const maxY = Math.max(...all.map(([, b]) => b)) || 1;
  const minY = Math.min(0, ...all.map(([, b]) => b));
  const [w, h] = [560, 280];
  const [left, right, top, bottom] = [52, 14, 14, 40];
  const px = (v: number) => left + ((v - minX) / (maxX - minX || 1)) * (w - left - right);
  const py = (v: number) => h - bottom - ((v - minY) / (maxY - minY || 1)) * (h - top - bottom);
  const ticks = (from: number, to: number, whole: boolean) => {
    const raw = Math.max((to - from) / 4, whole ? 1 : 0);
    const ten = 10 ** Math.floor(Math.log10(raw || 1));
    const step =
      (whole && ten <= 1 ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10])
        .map((n) => n * ten)
        .find((n) => n >= raw) ?? raw;
    const out: number[] = [];
    for (let v = Math.ceil(from / step) * step; v <= to + step / 1000; v += step)
      out.push(Number(v.toPrecision(6)));
    return out;
  };
  return (
    <Figure caption={block.caption}>
      <svg
        role="img"
        aria-label={`${block.caption}. ${block.lines.map((l) => l.name).join(", ")}, ${block.y} against ${block.x}.`}
        viewBox={`0 0 ${String(w)} ${String(h)}`}
        className="mx-auto block w-full max-w-[40rem]"
      >
        {ticks(
          minY,
          maxY,
          all.every(([, b]) => Number.isInteger(b)),
        ).map((v) => (
          <g key={`y${String(v)}`}>
            <line x1={left} x2={w - right} y1={py(v)} y2={py(v)} className="stroke-line" />
            <text x={left - 7} y={py(v) + 4} textAnchor="end" className="fill-muted text-[11px]">
              {v.toLocaleString("en-IN")}
            </text>
          </g>
        ))}
        {ticks(
          minX,
          maxX,
          all.every(([a]) => Number.isInteger(a)),
        ).map((v) => (
          <text
            key={`x${String(v)}`}
            x={px(v)}
            y={h - bottom + 16}
            textAnchor="middle"
            className="fill-muted text-[11px]"
          >
            {v.toLocaleString("en-IN")}
          </text>
        ))}
        <text
          x={(left + w - right) / 2}
          y={h - 6}
          textAnchor="middle"
          className="fill-ink text-[12px]"
        >
          {block.x}
        </text>
        <text
          x={12}
          y={(top + h - bottom) / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${String((top + h - bottom) / 2)})`}
          className="fill-ink text-[12px]"
        >
          {block.y}
        </text>
        {block.lines.map((line, i) => (
          <g key={line.name} style={{ color: LINES[i % LINES.length] }}>
            <polyline
              points={line.points.map(([a, b]) => `${String(px(a))},${String(py(b))}`).join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {line.points.length <= 12 &&
              line.points.map(([a, b]) => (
                <circle
                  key={`${String(a)}-${String(b)}`}
                  cx={px(a)}
                  cy={py(b)}
                  r="3"
                  fill="currentColor"
                >
                  <title>{`${line.name}: ${String(a)}, ${String(b)}`}</title>
                </circle>
              ))}
          </g>
        ))}
      </svg>
      {block.lines.length > 1 && (
        <ul className="mt-1.5 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[0.8125rem]">
          {block.lines.map((line, i) => (
            <li key={line.name} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-0.5 w-4 rounded"
                style={{ background: LINES[i % LINES.length] }}
              />
              {line.name}
            </li>
          ))}
        </ul>
      )}
    </Figure>
  );
}
