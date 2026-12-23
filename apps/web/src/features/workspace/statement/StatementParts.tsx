import { ScrollPre } from "@/components/ui/ScrollPre";
import type { Check, JsonValue } from "@witness/shared";
import type { ReactNode } from "react";
import { describeCheck, listIn } from "./describe-check";

/** A value written as code, in a box: what goes in or comes out. */
function CodeBox({
  label,
  children,
  tone = "plain",
}: {
  label: string;
  children: ReactNode;
  tone?: "plain" | "out";
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-[0.6875rem] font-semibold text-muted">{label}</p>
      <ScrollPre
        label={label}
        className={`overflow-x-auto rounded-lg border px-3 py-2 font-mono text-[0.8125rem] leading-relaxed break-words whitespace-pre-wrap ${
          tone === "out" ? "border-success/40 bg-success-soft/50" : "border-line bg-surface"
        }`}
      >
        {children}
      </ScrollPre>
    </div>
  );
}

/** A list drawn as boxes with their indexes, under the example that holds it. */
function ListStrip({ items }: { items: JsonValue[] }) {
  return (
    <div className="mt-2" aria-hidden="true">
      <div className="flex flex-wrap gap-1">
        {items.map((item, index) => (
          <div
            key={index}
            className="statement-cell flex flex-col items-center"
            style={{ animationDelay: `${index * 40}ms` }}
          >
            <span className="grid h-8 min-w-8 place-items-center rounded-md border border-line-strong bg-canvas px-1.5 font-mono text-[0.75rem] font-semibold">
              {typeof item === "string" ? `"${item}"` : String(item)}
            </span>
            <span className="mt-0.5 font-mono text-[0.625rem] text-muted">{index}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Worked examples as cards: input and output side by side, the list drawn, and why. */
export function ExampleCards({
  examples,
}: {
  examples: { input: string; output: string; explanation?: string }[];
}) {
  if (examples.length === 0) return null;
  return (
    <section aria-labelledby="examples-title" className="mt-6">
      <h2 id="examples-title" className="flex items-center gap-2 text-[0.9375rem] font-semibold">
        <span aria-hidden="true" className="h-4 w-1 rounded-full bg-signal" />
        Examples
      </h2>
      <div className="mt-3 grid gap-3">
        {examples.map((example, index) => {
          const list = listIn(example.input);
          return (
            <article
              key={index}
              className="statement-example min-w-0 rounded-xl border border-line bg-canvas p-3.5"
              aria-label={`Example ${index + 1}`}
            >
              <p className="mb-2 inline-flex rounded-full bg-surface px-2 py-0.5 text-[0.6875rem] font-semibold ring-1 ring-line">
                Example {index + 1}
              </p>
              <div className="grid gap-2.5 @md:grid-cols-2">
                <div className="min-w-0">
                  <CodeBox label="Input">{example.input}</CodeBox>
                  {list && <ListStrip items={list} />}
                </div>
                <CodeBox label="Output" tone="out">
                  {example.output}
                </CodeBox>
              </div>
              {example.explanation && (
                <p className="mt-2.5 flex gap-2 rounded-lg bg-signal-soft/60 px-3 py-2 text-[0.8125rem] leading-snug">
                  <span className="shrink-0 font-semibold">Why:</span>
                  <span className="min-w-0 break-words">{example.explanation}</span>
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** The visible tests, each with what goes in, what must come out and what it checks. */
export function TestCases({ checks }: { checks: readonly Check[] }) {
  return (
    <section aria-labelledby="tests-title" className="mt-6">
      <h2 id="tests-title" className="flex items-center gap-2 text-[0.9375rem] font-semibold">
        <span aria-hidden="true" className="h-4 w-1 rounded-full bg-success" />
        Tests
      </h2>
      <p className="mt-0.5 text-[0.8125rem] text-muted">
        Run checks your code against these. Submit adds hidden tests too.
      </p>
      <ol className="mt-3 grid gap-2">
        {checks.map((check, index) => {
          const test = describeCheck(check);
          return (
            <li
              key={`${check.label}-${index}`}
              className="min-w-0 rounded-xl border border-line bg-surface/50 p-3"
            >
              <p className="flex items-start gap-2.5 text-[0.875rem] font-medium">
                <span
                  aria-hidden="true"
                  className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-canvas font-mono text-[0.6875rem] text-muted ring-1 ring-line"
                >
                  {index + 1}
                </span>
                <span className="min-w-0 break-words">{test.label}</span>
              </p>
              {(test.input || test.expected) && (
                <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 pl-7.5 font-mono text-[0.75rem]">
                  {test.input && (
                    <>
                      <dt className="font-sans font-semibold text-muted">Input</dt>
                      <dd className="break-words whitespace-pre-wrap">{test.input}</dd>
                    </>
                  )}
                  {test.expected && (
                    <>
                      <dt className="font-sans font-semibold text-muted">Expected</dt>
                      <dd className="break-words whitespace-pre-wrap">{test.expected}</dd>
                    </>
                  )}
                </dl>
              )}
              <p className="mt-1.5 pl-7.5 text-[0.75rem] text-muted">{test.what}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
