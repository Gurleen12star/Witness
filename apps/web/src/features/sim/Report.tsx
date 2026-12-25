import { ScrollPre } from "@/components/ui/ScrollPre";
import {
  diffHunks,
  diffLines,
  markWritten,
  reviewBoard,
  SIM_DECISIONS,
  type Files,
  type SimRound,
  type SimScore,
} from "@witness/shared";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { CountUp } from "@/features/dashboard/charts";
import { Robot } from "@/components/witty/WittyPop";
import { RichText } from "../workspace/blocks/RichText";
import type { LearnSource } from "../workspace/source";
import { primaryButton, quietButton } from "../desk/styles";
import { BoardEditor } from "./BoardEditor";
import { clock, type Session } from "./session";
import { Difference, Mark } from "./TestsScreen";

const TEXT = {
  strong_hire: "You'd be hired on this round alone.",
  hire: "You'd most likely go through.",
  borderline: "The panel would argue about you. A few fixes settle it.",
  not_yet: "Not this time. The list below is short, and all of it can be learned.",
} as const;

/** How a part went, in words: practice rounds have no numbers. */
const wordFor = (share: number) =>
  share >= 0.8 ? "Strong" : share >= 0.5 ? "Getting there" : "Work on this";

/** The end of a round: the score when it was timed, what went well, what didn't, and a replay. */
export function Report({
  round,
  starter,
  session,
  source,
  onAgain,
  onTimed,
  onLeave,
}: {
  round: SimRound;
  starter: Files;
  session: Session;
  source: LearnSource;
  onAgain: () => void;
  onTimed: () => void;
  onLeave: () => void;
}) {
  const { finished } = session;
  if (!finished) return null;
  const { score, results } = finished;
  const timed = session.mode === "timed";
  const board = reviewBoard(session.board, round.board.needs);
  const kept = session.decisions.filter((entry) => entry.kept && entry.flawed);
  const missed = round.assistant.changes.filter((change) => kept.some((k) => k.id === change.id));
  const caught = round.assistant.changes.filter(
    (change) =>
      change.flaw && session.decisions.some((entry) => entry.id === change.id && !entry.kept),
  );
  const failing = results.filter((result) => !result.passed);
  const answers = round.defend.map((entry, i) => ({
    ...entry,
    text: session.defence[String(i)] ?? "",
    mark: markWritten(session.defence[String(i)] ?? "", entry.points),
  }));
  const asked = round.question.client.filter((fact) => !session.facts.includes(fact.topic));
  return (
    <div className="mx-auto grid w-full max-w-[68rem] min-w-0 gap-10 pb-10">
      <Headline score={score} timed={timed} late={finished.late} />

      <section aria-label="Part by part" className="min-w-0">
        <h2 className="text-[1.25rem] font-semibold">Part by part</h2>
        <ul className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
          {score.parts.map((part, i) => (
            <li
              key={part.id}
              className="ai-rise min-w-0 rounded-2xl border border-line p-4"
              style={{ "--i": i } as CSSProperties}
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[1rem] font-semibold">{part.label}</h3>
                <p className="shrink-0 text-[0.9375rem] font-semibold tabular-nums">
                  {timed ? `${part.points}/${part.max}` : wordFor(part.points / part.max)}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-surface"
              >
                <span
                  className="sim-bar block h-full rounded-full bg-signal"
                  style={{
                    width: `${Math.round((part.points / part.max) * 100)}%`,
                    animationDelay: `${200 + i * 90}ms`,
                  }}
                />
              </span>
              <p className="mt-2.5 text-[0.9375rem] leading-snug text-muted">{part.note}</p>
            </li>
          ))}
        </ul>
        {results.length > 0 && !results.some((result) => result.hidden) && (
          <p className="mt-4 text-[0.875rem] text-muted">
            This preview has no server, so only the given tests ran. The real score also runs the
            hidden ones.
          </p>
        )}
      </section>

      {(failing.length > 0 || missed.length > 0 || caught.length > 0) && (
        <section aria-label="What to fix" className="grid min-w-0 gap-4">
          <h2 className="text-[1.25rem] font-semibold">What to learn from this round</h2>
          {missed.map((change) => (
            <div
              key={change.id}
              className="min-w-0 rounded-2xl border border-signal bg-signal-soft p-4"
            >
              <p className="font-semibold">You kept “{change.title}”, and it was wrong</p>
              <p className="mt-1 text-[0.9375rem] leading-relaxed">
                <RichText text={change.flaw ?? ""} />
              </p>
            </div>
          ))}
          {caught.map((change) => (
            <div key={change.id} className="min-w-0 rounded-2xl border border-line p-4">
              <p className="font-semibold">You were right to reject “{change.title}”</p>
              <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted">
                <RichText text={change.flaw ?? ""} />
              </p>
            </div>
          ))}
          {failing.length > 0 && (
            <ul className="grid min-w-0 gap-2">
              {failing.map((result, i) => (
                <li key={`${result.label}-${i}`} className="min-w-0 rounded-xl border border-line">
                  <p className="flex min-w-0 items-center gap-3 px-4 py-3 text-[0.9375rem] font-medium">
                    <Mark passed={false} />
                    <span className="min-w-0 break-words">{result.label}</span>
                  </p>
                  {result.hidden ? (
                    <p className="border-t border-line px-4 py-3 text-[0.875rem] text-muted">
                      A hidden test. Its name says what it tries: write that case yourself and run
                      it.
                    </p>
                  ) : (
                    <Difference expected={result.expected} got={result.got} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-label="Your answers" className="min-w-0">
        <h2 className="text-[1.25rem] font-semibold">Your answers, and good ones</h2>
        <ol className="mt-4 grid min-w-0 gap-3">
          {answers.map((entry, i) => (
            <li key={entry.question} className="min-w-0 rounded-2xl border border-line">
              <details>
                <summary className="flex min-w-0 cursor-pointer items-baseline justify-between gap-4 px-5 py-4">
                  <span className="min-w-0 text-[1rem] font-medium">
                    {i + 1}. {entry.question}
                  </span>
                  <span className="shrink-0 text-[0.875rem] text-muted tabular-nums">
                    {entry.mark.score} of {entry.mark.max} ideas
                  </span>
                </summary>
                <div className="grid min-w-0 gap-4 border-t border-line px-5 py-4 text-[0.9375rem] leading-relaxed md:grid-cols-2">
                  <div className="min-w-0">
                    <h3 className="text-[0.875rem] font-semibold text-muted">You said</h3>
                    <p className="mt-1 break-words whitespace-pre-line">
                      {entry.text || "You left this one empty."}
                    </p>
                    <ul className="mt-3 grid gap-1 text-[0.875rem]">
                      {entry.mark.points.map((point) => (
                        <li key={point.label} className="flex gap-2">
                          <span
                            className={`w-14 shrink-0 font-semibold ${point.found ? "text-success" : "text-signal"}`}
                          >
                            {point.found ? "Said" : "Missing"}
                          </span>
                          {point.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="min-w-0 md:border-l md:border-line md:pl-5">
                    <h3 className="text-[0.875rem] font-semibold text-muted">A strong answer</h3>
                    <p className="mt-1">{entry.model}</p>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Your design" className="min-w-0">
        <h2 className="text-[1.25rem] font-semibold">One good design</h2>
        <p className="mt-1 text-[0.9375rem] text-muted">
          {board.needs.filter((need) => need.found).length} of {board.needs.length} parts were in
          yours.
          {board.needs.some((need) => !need.found) &&
            ` Missing: ${board.needs
              .filter((need) => !need.found)
              .map((need) => need.label.toLowerCase())
              .join("; ")}.`}
        </p>
        <div className="mt-4 h-[26rem]">
          <BoardEditor
            board={round.board.model}
            onChange={() => undefined}
            readOnly
            subject={round.stack && round.stack !== "python" ? "web" : "ai"}
          />
        </div>
      </section>

      {asked.length > 0 && (
        <section aria-label="Questions you didn't ask" className="min-w-0">
          <h2 className="text-[1.25rem] font-semibold">What the client would have told you</h2>
          <ul className="mt-4 grid min-w-0 gap-3 md:grid-cols-2">
            {asked.map((fact) => (
              <li
                key={fact.topic}
                className="min-w-0 rounded-2xl bg-surface p-4 text-[0.9375rem] leading-relaxed"
              >
                <p className="font-semibold">{fact.topic}</p>
                <p className="mt-1 text-muted">{fact.answer}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Replay session={session} starter={starter} />
      <Solution id={round.id} source={source} write={round.write} session={session} />

      <div className="flex flex-wrap gap-3 border-t border-line pt-6">
        {!timed && (
          <button type="button" className={primaryButton} onClick={onTimed}>
            Now take it timed
          </button>
        )}
        <button type="button" className={timed ? primaryButton : quietButton} onClick={onAgain}>
          Start again from zero
        </button>
        <button type="button" className={quietButton} onClick={onLeave}>
          All repo rounds
        </button>
      </div>
    </div>
  );
}

function Headline({ score, timed, late }: { score: SimScore; timed: boolean; late: boolean }) {
  const good = score.decision === "strong_hire" || score.decision === "hire";
  if (!timed)
    return (
      <header className="flex min-w-0 flex-wrap items-center gap-6 rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <span className="witty-pop-passed hidden sm:block" aria-hidden="true">
          <Robot kind="passed" />
        </span>
        <div className="min-w-0 flex-1 basis-72">
          <h1
            tabIndex={-1}
            data-room-heading
            className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] outline-none sm:text-[2.125rem]"
          >
            Practice round finished
          </h1>
          <p className="mt-2 max-w-[56ch] text-[1rem] text-muted">
            No score, because this was practice. Read what follows, fix one thing, and take it again
            against the clock when you&apos;re ready.
          </p>
        </div>
      </header>
    );
  return (
    <header className="flex min-w-0 flex-wrap items-center gap-8 rounded-3xl border border-line bg-surface p-6 sm:p-8">
      <div
        className="relative size-40 shrink-0"
        role="img"
        aria-label={`${score.total} out of 100`}
      >
        <svg aria-hidden="true" viewBox="0 0 120 120" className="size-full -rotate-90">
          <circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" strokeWidth="9" />
          <circle
            className="sim-ring"
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="var(--signal)"
            strokeWidth="9"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${score.total} 100`}
          />
        </svg>
        <p aria-hidden="true" className="absolute inset-0 grid place-content-center text-center">
          <span className="font-mono text-[2.5rem] leading-none font-semibold tabular-nums">
            <CountUp value={score.total} />
          </span>
          <span className="mt-1 text-[0.8125rem] text-muted">out of 100</span>
        </p>
      </div>
      <div className="min-w-0 flex-1 basis-72">
        <h1
          tabIndex={-1}
          data-room-heading
          className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] outline-none sm:text-[2.125rem]"
        >
          {SIM_DECISIONS[score.decision].label}
        </h1>
        <p className="mt-2 max-w-[52ch] text-[1.0625rem] text-pretty">{TEXT[score.decision]}</p>
        {late && (
          <p className="mt-2 text-[0.9375rem] text-muted">
            Time ran out, so the round was handed in as it stood.
          </p>
        )}
        <p className="mt-2 text-[0.875rem] text-muted">
          This result counts towards your readiness. Only your best one is kept.
        </p>
      </div>
      <span
        className={`hidden lg:block ${good ? "witty-pop-streak" : "witty-pop-passed"}`}
        aria-hidden="true"
      >
        <Robot kind={good ? "streak" : "passed"} />
      </span>
    </header>
  );
}

/** The round as a line of moments. Picking one shows the code as it was then. */
function Replay({ session, starter }: { session: Session; starter: Files }) {
  const events = session.events;
  const [at, setAt] = useState(events.length - 1);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing || at >= events.length - 1) return;
    const timer = window.setTimeout(() => setAt((n) => n + 1), 650);
    return () => window.clearTimeout(timer);
  }, [playing, at, events.length]);
  const moment = events[at];
  const total = Math.max(1, events.at(-1)?.at ?? 1);
  // The files as they stood: every saved copy up to this moment, the later ones on top.
  const [now, before] = useMemo(() => {
    const upTo = (index: number) =>
      events
        .slice(0, index + 1)
        .reduce<Files>((files, event) => ({ ...files, ...event.files }), starter);
    const last = events.slice(0, at).reduce((found, event, i) => (event.files ? i : found), -1);
    return [upTo(at), last >= 0 ? upTo(last) : starter];
  }, [events, at, starter]);
  const changed = moment?.files ? Object.keys(moment.files) : [];
  return (
    <section aria-label="Replay" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[1.25rem] font-semibold">Replay</h2>
          <p className="mt-0.5 text-[0.9375rem] text-muted">
            {events.length} moments over {clock(total)}. Watch where the time went.
          </p>
        </div>
        <button
          type="button"
          className={quietButton}
          onClick={() => {
            if (playing && at < events.length - 1) return setPlaying(false);
            if (at >= events.length - 1) setAt(0);
            setPlaying(true);
          }}
        >
          {playing && at < events.length - 1 ? "Pause" : "Play it back"}
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={events.length - 1}
        value={at}
        aria-label="Moment"
        aria-valuetext={moment ? `${clock(moment.at)}, ${moment.text}` : ""}
        onChange={(event) => {
          setPlaying(false);
          setAt(Number(event.currentTarget.value));
        }}
        className="mt-4 w-full accent-[var(--signal)]"
      />
      <div className="mt-2 min-h-28 rounded-2xl border border-line p-4">
        <p className="flex flex-wrap items-baseline gap-x-3 text-[0.9375rem]">
          <span className="font-mono text-[0.875rem] text-muted tabular-nums">
            {clock(moment?.at ?? 0)}
          </span>
          <span className="min-w-0 font-medium break-words">{moment?.text}</span>
        </p>
        {changed.map((path) => {
          const lines = diffHunks(
            diffLines(before[path as keyof Files] ?? "", now[path as keyof Files] ?? ""),
            2,
          );
          return (
            lines.length > 0 && (
              <div key={path} className="mt-3 min-w-0">
                <p className="text-[0.8125rem] text-muted [font-family:var(--font-code)]">{path}</p>
                <ScrollPre
                  label={`Changes to ${path}`}
                  className="sim-diff mt-1 max-h-72 overflow-auto rounded-lg border border-line text-[0.8125rem] leading-[1.6] [font-family:var(--font-code)]"
                >
                  {lines.map((line, i) => (
                    <span key={i} data-kind={line?.kind ?? "gap"} className="block min-w-max px-3">
                      {line
                        ? `${line.kind === "add" ? "+" : line.kind === "remove" ? "−" : " "}  ${line.text}`
                        : "…"}
                    </span>
                  ))}
                </ScrollPre>
              </div>
            )
          );
        })}
      </div>
    </section>
  );
}

function Solution({
  id,
  source,
  write,
  session,
}: {
  id: string;
  source: LearnSource;
  write: string[];
  session: Session;
}) {
  const [state, setState] = useState<
    | { name: "closed" }
    | { name: "loading" }
    | { name: "open"; files: Files; mistakes: string[] }
    | { name: "failed"; why: string }
  >({ name: "closed" });
  if (write.length === 0) return null;
  return (
    <section aria-label="One good solution" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[1.25rem] font-semibold">One good solution</h2>
          <p className="mt-0.5 text-[0.9375rem] text-muted">
            Compare it with yours. Yours may be better: say why.
          </p>
        </div>
        {state.name !== "open" && (
          <button
            type="button"
            className={quietButton}
            disabled={state.name === "loading"}
            onClick={() => {
              setState({ name: "loading" });
              source.walkthrough(id).then(
                (found) =>
                  Object.keys(found.solution).length
                    ? setState({ name: "open", files: found.solution, mistakes: found.mistakes })
                    : setState({
                        name: "failed",
                        why: "Solutions stay on Witness's server, and this preview has none. Sign in to see them.",
                      }),
                (error: unknown) =>
                  setState({
                    name: "failed",
                    why: error instanceof Error ? error.message : "It didn't load. Try again.",
                  }),
              );
            }}
          >
            {state.name === "loading" ? "Opening…" : "Show it"}
          </button>
        )}
      </div>
      {state.name === "failed" && (
        <p role="alert" className="mt-3 rounded-xl bg-surface px-4 py-3 text-[0.9375rem]">
          {state.why}
        </p>
      )}
      {state.name === "open" && (
        <div className="mt-4 grid min-w-0 gap-4">
          {write.map((path) => (
            <div key={path} className="grid min-w-0 gap-3 lg:grid-cols-2">
              {[
                ["Yours", session.files[path as keyof Files] ?? ""],
                ["One good version", state.files[path as keyof Files] ?? ""],
              ].map(([label, text]) => (
                <figure
                  key={label}
                  className="min-w-0 overflow-hidden rounded-xl border border-line"
                >
                  <figcaption className="border-b border-line bg-surface px-3 py-2 text-[0.8125rem] font-medium">
                    {label}: {path}
                  </figcaption>
                  <ScrollPre
                    label={`${label}: ${path}`}
                    className="max-h-[30rem] overflow-auto bg-[var(--code-bg)] p-3 text-[0.8125rem] leading-[1.65] [font-family:var(--font-code)]"
                  >
                    {text}
                  </ScrollPre>
                </figure>
              ))}
            </div>
          ))}
          {state.mistakes.length > 0 && (
            <div className="rounded-2xl bg-surface p-5">
              <h3 className="font-semibold">Mistakes people make here</h3>
              <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[0.9375rem]">
                {state.mistakes.map((text) => (
                  <li key={text}>
                    <RichText text={text} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
