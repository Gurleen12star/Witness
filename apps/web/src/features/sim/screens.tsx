import { ScrollPre } from "@/components/ui/ScrollPre";
import {
  askClient,
  markWritten,
  WRITTEN_MAX,
  type Defence,
  type Files,
  type SimRound,
  type WrittenPoint,
} from "@witness/shared";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { LessonBlocks } from "../workspace/blocks/LessonBlocks";
import { RichText } from "../workspace/blocks/RichText";
import { FullData, readTable } from "./FullData";
import { WittyOrb } from "../workspace/coach/WittyOrb";
import { primaryButton, quietButton } from "../desk/styles";
import type { Session, Update } from "./session";

/** The screens around the code: reading, asking, trying and explaining. */

type ScreenProps = { round: SimRound; session: Session; update: Update };

const NONE: ReadonlySet<string> = new Set();

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="min-w-0">
      <h2 className="text-[1.125rem] font-semibold">{title}</h2>
      <div className="mt-2 min-w-0 text-[0.9375rem] leading-[1.7]">{children}</div>
    </section>
  );
}

function Bullets({ items, tone = "plain" }: { items: string[]; tone?: "plain" | "must" | "warn" }) {
  return (
    <ul className="grid gap-2">
      {items.map((item) => (
        <li key={item} className="flex min-w-0 gap-2.5">
          <span
            aria-hidden="true"
            className={`mt-[0.6em] size-1.5 shrink-0 rounded-full ${tone === "plain" ? "bg-line-strong" : "bg-signal"}`}
          />
          <span className="min-w-0 break-words">
            <RichText text={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/* --------------------------------------------------------------------------- Question */

export function QuestionScreen({ round, session, update }: ScreenProps) {
  const { question } = round;
  return (
    <div className="grid min-w-0 gap-8 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start">
      <article className="grid min-w-0 max-w-[74ch] gap-7">
        <div className="grid gap-3 text-[1rem] leading-[1.75]">
          {question.story.map((text) => (
            <p key={text} className="break-words">
              <RichText text={text} />
            </p>
          ))}
        </div>
        <Part title="What success looks like">
          <Bullets items={question.goals} />
        </Part>
        <Part title="It must">
          <Bullets items={question.must} tone="must" />
        </Part>
        {question.nice.length > 0 && (
          <Part title="Nice to have">
            <Bullets items={question.nice} />
          </Part>
        )}
        {question.theory.length > 0 && (
          <details className="sim-theory group min-w-0 rounded-2xl border border-line" open>
            <summary className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-5 py-4 text-[1.0625rem] font-semibold">
              What you need to know first
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-5 text-muted transition-transform group-open:rotate-180"
                fill="currentColor"
              >
                <path d="M5.5 8 10 12.5 14.5 8Z" />
              </svg>
            </summary>
            <div className="border-t border-line px-5 py-5">
              <LessonBlocks
                blocks={question.theory}
                answered={NONE}
                onAnswered={() => undefined}
                onTry={() => undefined}
              />
            </div>
          </details>
        )}
      </article>
      <ClientChat round={round} session={session} update={update} />
    </div>
  );
}

/** Witty plays the client: it answers what it's asked, and only that. */
function ClientChat({ round, session, update }: ScreenProps) {
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const facts = round.question.client;
  const over = Boolean(session.finished);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [session.client.length, typing]);

  const send = () => {
    const question = text.trim();
    if (!question || typing || over) return;
    setText("");
    update((s) => ({ client: [...s.client, { from: "you", text: question }] }), {
      kind: "client",
      text: `Asked the client: “${question}”`,
    });
    setTyping(true);
    timer.current = window.setTimeout(() => {
      const reply = askClient(question, facts);
      setTyping(false);
      update((s) => ({
        client: [...s.client, { from: "client", text: reply.answer }],
        facts: reply.topic && !s.facts.includes(reply.topic) ? [...s.facts, reply.topic] : s.facts,
      }));
    }, 650);
  };

  return (
    <section
      aria-label="Talk to the client"
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface xl:sticky xl:top-4 xl:max-h-[calc(100dvh-8rem)]"
    >
      <header className="flex items-center gap-3 border-b border-line bg-canvas px-4 py-3">
        <WittyOrb mood={typing ? "thinking" : "idle"} size={40} />
        <div className="min-w-0">
          <h2 className="text-[0.9375rem] font-semibold">Talk to the client</h2>
          <p className="text-[0.8125rem] text-muted">Witty plays the client from {round.company}</p>
        </div>
      </header>
      <div
        ref={log}
        role="log"
        aria-live="polite"
        className="grid min-h-48 flex-1 auto-rows-max content-start gap-2.5 overflow-y-auto p-4 text-[0.9375rem]"
      >
        <p className="max-w-[90%] justify-self-start rounded-2xl rounded-bl-sm bg-canvas px-3.5 py-2.5 leading-snug">
          Hi! You&apos;ve read what we wrote. I expect we left things out. What would you like to
          ask?
        </p>
        {session.client.map((message, i) => (
          <p
            key={i}
            className={`sim-say max-w-[90%] rounded-2xl px-3.5 py-2.5 leading-snug break-words ${
              message.from === "you"
                ? "justify-self-end rounded-br-sm bg-ink text-canvas"
                : "justify-self-start rounded-bl-sm bg-canvas"
            }`}
          >
            <span className="sr-only">{message.from === "you" ? "You: " : "Client: "}</span>
            {message.text}
          </p>
        ))}
        {typing && (
          <p className="justify-self-start rounded-2xl rounded-bl-sm bg-canvas px-3.5 py-3">
            <span className="sim-dots" aria-label="The client is typing">
              <i />
              <i />
              <i />
            </span>
          </p>
        )}
      </div>
      <form
        className="border-t border-line bg-canvas p-3"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <div className="flex items-end gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Your question to the client</span>
            <textarea
              value={text}
              rows={2}
              maxLength={400}
              disabled={over}
              onChange={(event) => setText(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
              placeholder="What happens today when this goes wrong?"
              className="block w-full resize-none rounded-lg border border-line-strong bg-canvas px-3 py-2 text-[0.9375rem] leading-snug placeholder:text-muted focus:border-ink"
            />
          </label>
          <button type="submit" className={primaryButton} disabled={!text.trim() || typing || over}>
            Ask
          </button>
        </div>
        <p className="mt-2 text-[0.8125rem] text-muted">
          {session.facts.length === 0
            ? "The brief leaves things out on purpose."
            : `You've uncovered ${session.facts.length} ${session.facts.length === 1 ? "thing" : "things"} the brief didn't say.`}
        </p>
      </form>
    </section>
  );
}

/* ------------------------------------------------------------------------------- Data */

export function DataScreen({ round, files }: ScreenProps & { files: Files }) {
  const { data } = round;
  const [open, setOpen] = useState(0);
  const file = data.files[open];
  // The repo's own file, whole, where the round has one; else the lines the round shows of it.
  const table = useMemo(() => {
    const text = file && files[file.path as keyof Files];
    return file && text ? readTable(file.path, text) : null;
  }, [file, files]);
  return (
    <div className="grid min-w-0 gap-8 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
      <div className="min-w-0">
        {data.files.length > 1 && (
          <div role="group" aria-label="Files" className="mb-4 flex min-w-0 flex-wrap gap-2">
            {data.files.map((entry, i) => (
              <button
                key={entry.path}
                type="button"
                aria-pressed={i === open}
                onClick={() => setOpen(i)}
                className="h-9 max-w-full truncate rounded-lg border border-line-strong px-3 text-[0.875rem] text-muted transition-colors [font-family:var(--font-code)] hover:border-ink hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
              >
                {entry.path}
              </button>
            ))}
          </div>
        )}
        {file && (
          <article key={file.path} className="ai-rise min-w-0">
            <p className="max-w-[70ch] text-[0.9375rem] leading-relaxed">
              <RichText text={file.about} />
            </p>
            {table ? (
              <FullData key={file.path} path={file.path} table={table} />
            ) : typeof file.preview === "string" ? (
              <ScrollPre
                label="Contents of the file"
                className="mt-4 max-h-96 overflow-auto rounded-xl border border-line bg-surface p-4 text-[0.875rem] leading-relaxed [font-family:var(--font-code)]"
              >
                {file.preview}
              </ScrollPre>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left text-[0.875rem]">
                  <caption className="sr-only">The first rows of {file.path}</caption>
                  <thead className="bg-surface">
                    <tr>
                      {file.preview[0]?.map((cell) => (
                        <th
                          key={cell}
                          scope="col"
                          className="border-b border-line px-3.5 py-2.5 font-medium whitespace-nowrap [font-family:var(--font-code)]"
                        >
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {file.preview.slice(1).map((row, i) => (
                      <tr key={i} className="border-b border-line last:border-b-0 hover:bg-surface">
                        {row.map((cell, j) => (
                          <td key={j} className="max-w-96 px-3.5 py-2.5 align-top break-words">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {file.columns && (
              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                {file.columns.map((column) => (
                  <div key={column.name} className="min-w-0 rounded-xl border border-line p-3.5">
                    <dt className="text-[0.875rem] font-semibold [font-family:var(--font-code)]">
                      {column.name}
                    </dt>
                    <dd className="mt-1 text-[0.875rem] leading-snug text-muted">
                      <RichText text={column.means} />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </article>
        )}
      </div>
      <aside className="grid min-w-0 gap-6" aria-label="How to read this data">
        <Part title="Look at">
          <Bullets items={data.look} tone="must" />
        </Part>
        <Part title="You can ignore">
          <Bullets items={data.ignore} />
        </Part>
        <Part title="Traps">
          <Bullets items={data.traps} tone="warn" />
        </Part>
      </aside>
    </div>
  );
}

/* --------------------------------------------------------------------------- Examples */

export function ExamplesScreen({ round }: ScreenProps) {
  const { examples } = round;
  return (
    <div className="grid min-w-0 gap-8">
      <ol className="grid min-w-0 gap-4">
        {examples.items.map((item, i) => (
          <li
            key={item.input}
            className="ai-rise grid min-w-0 overflow-hidden rounded-2xl border border-line lg:grid-cols-2"
            style={{ "--i": i } as React.CSSProperties}
          >
            <Cell label="Goes in" text={item.input} />
            <Cell label="Comes out" text={item.output} strong />
            <p className="border-t border-line bg-surface px-5 py-3.5 text-[0.9375rem] leading-relaxed lg:col-span-2">
              <RichText text={item.why} />
            </p>
          </li>
        ))}
      </ol>
      <section
        aria-label="A bad answer"
        className="min-w-0 rounded-2xl border border-dashed border-signal bg-signal-soft p-5"
      >
        <h2 className="text-[1.0625rem] font-semibold">
          An answer that looks right and isn&apos;t
        </h2>
        <p className="mt-2 text-[0.9375rem] break-words whitespace-pre-line [font-family:var(--font-code)]">
          {examples.bad.output}
        </p>
        <p className="mt-2 max-w-[74ch] text-[0.9375rem] leading-relaxed">
          <RichText text={examples.bad.why} />
        </p>
      </section>
      {examples.tools && (
        <Part title="What you're given to work with">
          <ul className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {examples.tools.map((tool) => (
              <li key={tool.name} className="min-w-0 rounded-xl border border-line p-4">
                <p className="text-[0.875rem] font-semibold break-words [font-family:var(--font-code)]">
                  {tool.name}
                </p>
                <p className="mt-1 text-[0.875rem] leading-snug">{tool.does}</p>
                <p className="mt-1 text-[0.8125rem] text-muted">Gives back {tool.returns}</p>
              </li>
            ))}
          </ul>
        </Part>
      )}
    </div>
  );
}

function Cell({ label, text, strong = false }: { label: string; text: string; strong?: boolean }) {
  return (
    <div
      className={`min-w-0 px-5 py-4 ${strong ? "border-t border-line lg:border-t-0 lg:border-l" : ""}`}
    >
      <p className="text-[0.8125rem] font-medium text-muted">{label}</p>
      <p className="mt-1 text-[0.9375rem] leading-relaxed break-words whitespace-pre-line">
        {text}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------------- Playground */

type Variant = SimRound["playground"][number];
const tokensOf = (variant: Variant) => variant.trace.reduce((sum, entry) => sum + entry.tokens, 0);
const secondsOf = (variant: Variant) =>
  (variant.trace.reduce((sum, entry) => sum + entry.ms, 0) / 1000).toFixed(1);
const wrongAt = (variant: Variant) => variant.trace.findIndex((entry) => entry.bad);

/** Try each version of the prompt: choose one, guess, run it, and see how they compare. */
export function PlaygroundScreen({ round, session, update }: ScreenProps) {
  const [open, setOpen] = useState(round.playground[0]?.id ?? "");
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [guess, setGuess] = useState<"right" | "wrong" | null>(null);
  const at = Math.max(
    0,
    round.playground.findIndex((entry) => entry.id === open),
  );
  const variant = round.playground[at];
  const total = variant?.trace.length ?? 0;

  // The run plays at the pace of its own steps, only when asked, and stops at the end.
  useEffect(() => {
    if (!running || !variant) return;
    if (step >= total) return;
    const wait = Math.min(900, 260 + (variant.trace[step]?.ms ?? 0) * 0.7);
    const timer = window.setTimeout(() => setStep((n) => n + 1), wait);
    return () => window.clearTimeout(timer);
  }, [running, step, total, variant]);

  if (!variant) return null;
  const done = running && step >= total;
  const shown = variant.trace.slice(0, step);
  const before = new Set((round.playground[at - 1]?.prompt ?? "").split("\n").map((l) => l.trim()));
  const most = Math.max(1, ...variant.trace.map((entry) => entry.tokens));
  const wrong = wrongAt(variant) !== -1;
  const tried = round.playground.filter((entry) => session.tried.includes(entry.id));
  const choose = (id: string) => {
    setOpen(id);
    setStep(0);
    setRunning(false);
    setGuess(null);
  };
  const run = () => {
    setStep(0);
    setRunning(true);
    update((s) => ({ tried: s.tried.includes(variant.id) ? s.tried : [...s.tried, variant.id] }), {
      kind: "run",
      text: `Tried “${variant.label}” in the playground`,
    });
  };
  const next = round.playground[at + 1];
  return (
    <div className="grid min-w-0 gap-6">
      <p className="max-w-[70ch] text-[0.9375rem] text-muted">
        Each version changes one thing. Run them in order and you&apos;ll see what that one thing
        does. The answers are recorded, so nothing here costs anything or can break.
      </p>
      <div
        role="group"
        aria-label="Versions"
        className="flex min-w-0 gap-3 overflow-x-auto pb-1 [scrollbar-width:thin]"
      >
        {round.playground.map((entry, i) => {
          const seen = session.tried.includes(entry.id);
          const bad = wrongAt(entry);
          return (
            <button
              key={entry.id}
              type="button"
              aria-pressed={entry.id === variant.id}
              onClick={() => choose(entry.id)}
              className="w-56 shrink-0 rounded-xl border border-line bg-canvas px-4 py-3 text-left transition-colors hover:border-ink aria-pressed:border-signal aria-pressed:bg-signal-soft"
            >
              <span className="block text-[0.75rem] text-muted">Version {i + 1}</span>
              <span className="mt-0.5 block text-[0.9375rem] leading-snug font-semibold">
                {entry.label}
              </span>
              <span
                className={`mt-1.5 block text-[0.8125rem] ${seen ? (bad === -1 ? "text-success" : "text-signal") : "text-muted"}`}
              >
                {seen
                  ? bad === -1
                    ? "Got it right"
                    : `Went wrong at step ${bad + 1}`
                  : "Not run yet"}
              </span>
            </button>
          );
        })}
      </div>
      <div className="grid min-w-0 gap-5 lg:grid-cols-2 lg:items-start">
        <section
          aria-label="Prompt"
          className="min-w-0 overflow-hidden rounded-2xl border border-line"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-line bg-surface px-4 py-3">
            <h2 className="text-[0.9375rem] font-semibold">What goes in</h2>
            {at > 0 && (
              <p className="text-[0.8125rem] text-muted">
                <span
                  aria-hidden="true"
                  className="play-new mr-1.5 inline-block h-3 w-4 align-[-1px]"
                />
                new since version {at}
              </p>
            )}
          </div>
          <pre
            key={variant.id}
            className="px-4 py-4 text-[0.875rem] leading-relaxed break-words whitespace-pre-wrap [font-family:var(--font-code)]"
          >
            {variant.prompt.split("\n").map((line, i) => (
              <span
                key={i}
                className={`block min-h-[1lh] ${at > 0 && line.trim() && !before.has(line.trim()) ? "play-new -mx-2 px-2" : ""}`}
              >
                {line}
              </span>
            ))}
          </pre>
          <div className="border-t border-line px-4 py-4">
            <p className="text-[0.875rem] font-medium">What will happen?</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {(
                [
                  ["right", "It gets it right"],
                  ["wrong", "It goes wrong"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={guess === value}
                  disabled={running}
                  onClick={() => setGuess(value)}
                  className="h-10 rounded-lg border border-line-strong px-3.5 text-[0.875rem] font-medium transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas disabled:opacity-60"
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                className={`${primaryButton} ml-auto`}
                onClick={run}
                disabled={running && !done}
              >
                {running && !done ? "Running…" : done ? "Run again" : "Run"}
              </button>
            </div>
          </div>
        </section>
        <section aria-label="Run" className="min-w-0 rounded-2xl border border-line p-4">
          <h2 className="text-[0.9375rem] font-semibold">What happens</h2>
          {shown.length === 0 ? (
            <p className="mt-3 text-[0.9375rem] text-muted">
              Make your guess, then press Run. Every step the model takes shows up here, one after
              another.
            </p>
          ) : (
            <ol className="mt-3 grid gap-0" aria-live="polite">
              {shown.map((entry, i) => (
                <li
                  key={i}
                  className="sim-trace relative grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-3 pb-4 last:pb-0"
                >
                  <span
                    aria-hidden="true"
                    className={`relative z-10 grid size-6 place-items-center justify-self-center rounded-full text-[0.6875rem] font-semibold ${entry.bad ? "bg-signal text-on-signal" : "bg-ink text-canvas"}`}
                  >
                    {entry.bad ? "!" : i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.875rem] font-medium">{entry.title}</p>
                    <p
                      className={`mt-1 rounded-lg border px-3 py-2 text-[0.875rem] leading-snug break-words [font-family:var(--font-code)] ${entry.bad ? "border-signal bg-signal-soft" : "border-line bg-surface"}`}
                    >
                      {entry.text}
                    </p>
                    {entry.bad && (
                      <p className="mt-1.5 text-[0.8125rem] font-medium text-signal">
                        This is where it goes wrong.
                      </p>
                    )}
                    <p className="mt-1.5 flex items-center gap-2 text-[0.75rem] text-muted tabular-nums">
                      <span
                        aria-hidden="true"
                        className="play-bar h-1.5 rounded-full bg-line-strong"
                        style={{ width: `${Math.max(3, (entry.tokens / most) * 45)}%` }}
                      />
                      {entry.tokens} tokens, {entry.ms} ms
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          {done && (
            <div className="ai-rise mt-4 border-t border-line pt-4">
              {guess && (
                <p className="text-[0.9375rem] font-semibold">
                  {(guess === "wrong") === wrong
                    ? "You guessed right."
                    : wrong
                      ? "Not this time: it went wrong."
                      : "Not this time: it got it right."}
                </p>
              )}
              <p className="mt-1 text-[0.9375rem] leading-relaxed">
                <RichText text={variant.lesson} />
              </p>
              {next && (
                <button
                  type="button"
                  className="mt-3 h-10 rounded-lg border border-line-strong px-3.5 text-[0.875rem] font-medium transition-colors hover:border-ink"
                  onClick={() => choose(next.id)}
                >
                  Next version: {next.label}
                </button>
              )}
            </div>
          )}
        </section>
      </div>
      {tried.length > 1 && (
        <section aria-labelledby="play-compare" className="min-w-0">
          <h2 id="play-compare" className="text-[1.0625rem] font-semibold">
            What you&apos;ve run, side by side
          </h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-left text-[0.875rem]">
              <thead className="bg-surface text-[0.8125rem] text-muted">
                <tr>
                  {["Version", "Result", "Tokens", "Seconds"].map((head) => (
                    <th
                      key={head}
                      scope="col"
                      className="border-b border-line px-4 py-2.5 font-medium whitespace-nowrap"
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tried.map((entry) => {
                  const bad = wrongAt(entry);
                  return (
                    <tr key={entry.id} className="border-b border-line last:border-b-0">
                      <th scope="row" className="min-w-40 px-4 py-2.5 font-medium">
                        {entry.label}
                      </th>
                      <td
                        className={`min-w-36 px-4 py-2.5 ${bad === -1 ? "text-success" : "text-signal"}`}
                      >
                        {bad === -1 ? "Right" : `Wrong at step ${bad + 1}`}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">
                        {tokensOf(entry).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">{secondsOf(entry)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- Writing, and defending */

function Ideas({ text, points, model }: { text: string; points: WrittenPoint[]; model: string }) {
  const mark = markWritten(text, points);
  return (
    <div role="status" className="ai-rise mt-3 grid gap-3 rounded-xl bg-surface p-4">
      {mark.tooShort ? (
        <p className="text-[0.9375rem]">Say a little more. A few words can&apos;t show a reason.</p>
      ) : (
        <ul className="grid gap-1.5 text-[0.9375rem]">
          {mark.points.map((point) => (
            <li key={point.label} className="flex min-w-0 gap-2.5">
              <span
                className={`w-14 shrink-0 text-[0.8125rem] font-semibold ${point.found ? "text-success" : "text-signal"}`}
              >
                {point.found ? "Said" : "Missing"}
              </span>
              <span className="min-w-0">{point.label}</span>
            </li>
          ))}
        </ul>
      )}
      <details>
        <summary className="cursor-pointer text-[0.875rem] font-medium">A good answer</summary>
        <p className="mt-2 text-[0.9375rem] leading-relaxed">{model}</p>
      </details>
    </div>
  );
}

export function ProposalScreen({ round, session, update }: ScreenProps) {
  const sections = round.proposal ?? [];
  const open = session.mode === "practice" || Boolean(session.finished);
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  return (
    <div className="grid min-w-0 max-w-[80ch] gap-7">
      <p className="text-[0.9375rem] text-muted">
        Write for a busy leader. Short paragraphs, real numbers, a clear decision.
      </p>
      {sections.map((section, i) => (
        <section key={section.id} className="min-w-0" aria-label={section.title}>
          <label htmlFor={`proposal-${section.id}`} className="block text-[1.125rem] font-semibold">
            {i + 1}. {section.title}
          </label>
          <p className="mt-1 text-[0.9375rem] text-muted">
            <RichText text={section.ask} />
          </p>
          <textarea
            id={`proposal-${section.id}`}
            value={session.proposal[section.id] ?? ""}
            maxLength={WRITTEN_MAX}
            rows={6}
            disabled={Boolean(session.finished)}
            onChange={(event) => {
              const text = event.currentTarget.value;
              update((s) => ({ proposal: { ...s.proposal, [section.id]: text } }));
            }}
            className="mt-3 block w-full min-w-0 resize-y rounded-xl border border-line-strong bg-canvas px-4 py-3 text-[1rem] leading-relaxed focus:border-ink"
          />
          {open && (
            <button
              type="button"
              className={`mt-3 ${quietButton}`}
              disabled={!session.proposal[section.id]?.trim()}
              onClick={() => setChecked((set) => new Set(set).add(section.id))}
            >
              Check this section
            </button>
          )}
          {open && checked.has(section.id) && (
            <Ideas
              text={session.proposal[section.id] ?? ""}
              points={section.points}
              model={section.model}
            />
          )}
        </section>
      ))}
    </div>
  );
}

export function DefendScreen({ round, session, update }: ScreenProps) {
  const [at, setAt] = useState(() => {
    const first = round.defend.findIndex((_, i) => !session.defence[String(i)]?.trim());
    return first < 0 ? 0 : first;
  });
  const entry = round.defend[at];
  if (!entry) return null;
  return (
    <div className="grid min-w-0 gap-6">
      <ol className="flex min-w-0 flex-wrap gap-2" aria-label="Questions">
        {round.defend.map((_, i) => (
          <li key={i}>
            <button
              type="button"
              aria-current={i === at ? "step" : undefined}
              onClick={() => setAt(i)}
              className={`grid size-10 place-items-center rounded-full border text-[0.875rem] font-semibold tabular-nums transition-colors ${
                i === at
                  ? "border-ink bg-ink text-canvas"
                  : session.defence[String(i)]?.trim()
                    ? "border-signal bg-signal-soft"
                    : "border-line-strong hover:border-ink"
              }`}
            >
              <span className="sr-only">Question </span>
              {i + 1}
            </button>
          </li>
        ))}
      </ol>
      <Question
        key={at}
        entry={entry}
        index={at}
        last={at === round.defend.length - 1}
        session={session}
        update={update}
        onNext={() => setAt((n) => Math.min(round.defend.length - 1, n + 1))}
      />
    </div>
  );
}

function Question({
  entry,
  index,
  last,
  session,
  update,
  onNext,
}: {
  entry: Defence;
  index: number;
  last: boolean;
  session: Session;
  update: Update;
  onNext: () => void;
}) {
  const id = useId();
  const [checked, setChecked] = useState(false);
  const answer = session.defence[String(index)] ?? "";
  const open = session.mode === "practice" || Boolean(session.finished);
  return (
    <section
      aria-labelledby={id}
      className="grid min-w-0 gap-5 md:grid-cols-[auto_minmax(0,1fr)] md:gap-7"
    >
      <WittyOrb mood={checked ? "idle" : "listening"} size={104} />
      <div className="min-w-0 max-w-[74ch]">
        <p
          id={id}
          className="sim-ask relative rounded-2xl rounded-tl-sm border border-line-strong bg-canvas px-5 py-4 text-[1.125rem] leading-snug font-medium"
        >
          {entry.question}
        </p>
        <textarea
          aria-labelledby={id}
          value={answer}
          rows={6}
          maxLength={WRITTEN_MAX}
          disabled={Boolean(session.finished)}
          onChange={(event) => {
            const text = event.currentTarget.value;
            update((s) => ({ defence: { ...s.defence, [String(index)]: text } }));
          }}
          placeholder="Answer as you would out loud: your choice, the reason, and what you'd give up."
          className="mt-4 block w-full min-w-0 resize-y rounded-xl border border-line-strong bg-canvas px-4 py-3 text-[1rem] leading-relaxed placeholder:text-muted focus:border-ink"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {open && (
            <button
              type="button"
              className={quietButton}
              disabled={!answer.trim()}
              onClick={() => {
                setChecked(true);
                update(() => ({}), { kind: "defend", text: `Answered question ${index + 1}` });
              }}
            >
              Check my answer
            </button>
          )}
          {!last && (
            <button type="button" className={primaryButton} onClick={onNext}>
              Next question
            </button>
          )}
        </div>
        {open && checked && <Ideas text={answer} points={entry.points} model={entry.model} />}
      </div>
    </section>
  );
}
