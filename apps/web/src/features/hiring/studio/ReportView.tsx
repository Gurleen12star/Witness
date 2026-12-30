import {
  INTERVIEW_SIGNALS,
  integrityLevel,
  sectionScores,
  type AiFluency,
  type InterviewIntegrity,
  type InterviewReport,
} from "@witness/shared";
import { useRef, useState } from "react";
import { ScrollPre } from "@/components/ui/ScrollPre";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { VERDICT_STYLE } from "./questions";
import { LEAVES_ALLOWED, type Said, type StudioMode, type StudioTurn } from "./use-interview";
import type { Recording } from "./use-recorder";

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** After the interview: the result, what it rests on, and every answer beside a good one. */
export function ReportView({
  title,
  mode,
  report,
  turns,
  seconds,
  signals,
  endedEarly,
  passMark,
  ai,
  said,
  startedAt,
  recording,
  onAgain,
  onClose,
}: {
  title: string;
  mode: StudioMode;
  report: InterviewReport;
  turns: StudioTurn[];
  seconds: number;
  signals: InterviewIntegrity;
  endedEarly: boolean;
  passMark: number | undefined;
  /** How the student worked with the assistant, after a repository. */
  ai: AiFluency | null;
  said: readonly Said[];
  startedAt: number | null;
  recording: Recording | null;
  onAgain: () => void;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const film = useRef<HTMLVideoElement>(null);
  const [talk, setTalk] = useState(false);
  /** To a moment of the interview: in the film if there is one, and in the transcript. */
  const show = (at: number) => {
    setTalk(true);
    if (film.current) {
      film.current.currentTime = at;
      void film.current.play().catch(() => undefined);
    }
    window.setTimeout(() => {
      const lines = [...document.querySelectorAll<HTMLElement>("[data-said]")];
      const line = lines.filter((entry) => Number(entry.dataset.said) <= at + 1).at(-1) ?? lines[0];
      line?.scrollIntoView({ block: "center", behavior: "smooth" });
      line?.focus({ preventScroll: true });
    }, 60);
  };
  const Moment = ({ at }: { at: number | undefined }) =>
    at === undefined ? null : (
      <button
        type="button"
        onClick={() => show(at)}
        aria-label={`Go to ${clock(at)} in the interview`}
        className="h-6 shrink-0 self-start rounded-md bg-surface-strong px-1.5 font-mono text-[0.75rem] tabular-nums hover:bg-signal-soft"
      >
        {clock(at)}
      </button>
    );
  const parts = sectionScores(turns);
  const level = integrityLevel(signals);
  const noted = (Object.keys(signals) as (keyof InterviewIntegrity)[]).filter(
    (key) => signals[key] > 0,
  );
  const passed = passMark !== undefined && report.overall >= passMark;
  const good = turns.filter((turn) => turn.verdict === "right");
  const weak = turns.filter((turn) => turn.verdict === "partly" || turn.verdict === "wrong");
  const copy = () => {
    const lines = [
      `${title}: ${report.overall}/100, ${report.verdict}`,
      ...report.rubric.map((line) => `${line.name}: ${line.score}/5. ${line.tip}`),
      "",
      ...turns.flatMap((turn, i) => [
        `${i + 1}. ${turn.question}`,
        `My answer: ${turn.answer}`,
        ...(turn.why ? [`Verdict: ${turn.why}`] : []),
        ...(turn.model ? [`A good answer: ${turn.model}`] : []),
        "",
      ]),
    ];
    void navigator.clipboard?.writeText(lines.join("\n")).then(
      () => setCopied(true),
      () => undefined,
    );
  };
  return (
    <div className="mx-auto grid w-full max-w-[64rem] min-w-0 gap-8 px-4 py-8 sm:px-8 lg:py-12">
      <section
        aria-labelledby="studio-report"
        className="grid min-w-0 gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center"
      >
        <span
          role="img"
          aria-label={`${report.overall} of 100`}
          className="studio-dial grid size-32 shrink-0 place-items-center rounded-full"
          style={{
            background: `conic-gradient(var(--${report.overall >= 60 ? "success" : "signal"}) ${report.overall * 3.6}deg, var(--surface-strong) 0deg)`,
          }}
        >
          <span className="grid size-26 place-items-center content-center rounded-full bg-canvas text-center">
            <span className="text-[2.25rem] leading-none font-semibold tabular-nums">
              {report.overall}
            </span>
            <span className="text-[0.75rem] text-muted">of 100</span>
          </span>
        </span>
        <div className="min-w-0">
          <p className="text-[0.875rem] break-words text-muted">{title}</p>
          <h1
            id="studio-report"
            className="mt-0.5 text-[2rem] leading-tight font-semibold tracking-[-0.02em]"
          >
            {passMark === undefined || mode === "practice"
              ? report.verdict
              : passed
                ? "You passed this round"
                : "Not passed this time"}
          </h1>
          <p className="mt-2 text-[0.9375rem] text-pretty text-muted">
            {turns.length} answers in {clock(seconds)}
            {report.correctness
              ? `: ${report.correctness.right} right, ${report.correctness.partly} partly right, ${report.correctness.wrong} not yet`
              : ""}
            .
            {passMark !== undefined && mode === "real"
              ? ` The line for this round is ${passMark}.`
              : ""}
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" className={primaryButton} onClick={onClose}>
              Done
            </button>
            <button type="button" className={quietButton} onClick={onAgain}>
              Take it again
            </button>
            <button type="button" className={quietButton} onClick={copy}>
              {copied ? "Copied" : "Copy the report"}
            </button>
          </div>
        </div>
      </section>
      {endedEarly && (
        <p role="alert" className="rounded-xl bg-signal-soft px-4 py-3 text-[0.9375rem]">
          The interview ended early: you left the tab {LEAVES_ALLOWED} times.
        </p>
      )}
      {report.summary && (
        <p className="border-l-[3px] border-signal pl-4 text-[1rem] leading-relaxed text-pretty">
          {report.summary}
        </p>
      )}
      {parts.length > 1 && (
        <section aria-labelledby="studio-parts" className="min-w-0">
          <h2 id="studio-parts" className="text-[1.125rem] font-semibold">
            Part by part
          </h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {parts.map((part) => (
              <li
                key={part.title}
                className="grid min-w-0 grid-cols-[minmax(0,12rem)_minmax(0,1fr)_3.5rem] items-center gap-4 py-3"
              >
                <span className="min-w-0 text-[0.9375rem] font-medium break-words">
                  {part.title}
                </span>
                <span aria-hidden="true" className="h-2 rounded-full bg-surface-strong">
                  <span
                    className={`block h-full rounded-full ${(part.score ?? 0) >= 60 ? "bg-success" : "bg-signal"}`}
                    style={{ width: `${String(part.score ?? 0)}%` }}
                  />
                </span>
                <span className="text-right font-mono text-[0.9375rem] font-semibold tabular-nums">
                  {part.score ?? "–"}
                </span>
              </li>
            ))}
          </ul>
          {parts.some((part) => part.score === null) && (
            <p className="mt-2 text-[0.8125rem] text-muted">
              A dash means the answers have no single right one, so they weren&apos;t marked.
            </p>
          )}
        </section>
      )}
      {ai && (
        <section aria-labelledby="studio-ai" className="min-w-0">
          <h2 id="studio-ai" className="text-[1.125rem] font-semibold">
            How you worked with the assistant
          </h2>
          <ul className="mt-3 grid min-w-0 gap-4 md:grid-cols-3">
            {ai.map((line) => (
              <li key={line.name} className="min-w-0 rounded-2xl border border-line p-4">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{line.name}</span>
                  <span className="font-mono text-[0.9375rem] tabular-nums">{line.score}/5</span>
                </p>
                <p className="mt-1.5 text-[0.875rem] text-pretty text-muted">{line.note}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(good.length > 0 || weak.length > 0) && (
        <section className="grid min-w-0 gap-6 md:grid-cols-2">
          <div className="min-w-0">
            <h2 className="text-[1.125rem] font-semibold">What went well</h2>
            <ul className="mt-3 grid gap-2.5 text-[0.9375rem]">
              {(good.length ? good : turns.slice(0, 1)).slice(0, 4).map((turn, i) => (
                <li key={i} className="flex min-w-0 gap-2.5">
                  <span aria-hidden="true" className="font-semibold text-success">
                    ✓
                  </span>
                  <span className="min-w-0 flex-1 text-pretty break-words">
                    {good.length ? turn.question : "You answered, and that's where it starts."}
                  </span>
                  <Moment at={turn.at} />
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <h2 className="text-[1.125rem] font-semibold">Work on this next</h2>
            <ul className="mt-3 grid gap-2.5 text-[0.9375rem]">
              {weak.length === 0 && (
                <li className="text-muted">Nothing stood out. Try a harder round.</li>
              )}
              {weak.slice(0, 4).map((turn, i) => (
                <li key={i} className="flex min-w-0 gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-signal"
                  />
                  <span className="min-w-0 flex-1 text-pretty break-words">
                    {turn.question}
                    {turn.why && (
                      <span className="block text-[0.8125rem] text-muted">{turn.why}</span>
                    )}
                  </span>
                  <Moment at={turn.at} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <section aria-labelledby="studio-lines" className="min-w-0">
        <h2 id="studio-lines" className="text-[1.125rem] font-semibold">
          The same four lines for everybody
        </h2>
        <ul className="mt-3 grid min-w-0 gap-x-10 gap-y-6 md:grid-cols-2">
          {report.rubric.map((line) => (
            <li key={line.name} className="min-w-0">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">{line.name}</span>
                <span className="text-[0.875rem] tabular-nums">
                  {line.score}
                  <span className="text-muted"> of 5</span>
                </span>
              </p>
              <span className="mt-2 flex gap-1" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 flex-1 rounded-full ${step <= line.score ? (line.score >= 4 ? "bg-success" : "bg-signal") : "bg-surface-strong"}`}
                  />
                ))}
              </span>
              {line.evidence && (
                <p className="mt-2.5 text-[0.875rem] text-pretty break-words">
                  You said: “{line.evidence}”
                </p>
              )}
              <p className="mt-1.5 text-[0.8125rem] text-pretty text-muted">{line.tip}</p>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="studio-answers" className="min-w-0">
        <h2 id="studio-answers" className="text-[1.125rem] font-semibold">
          Your answers beside good ones
        </h2>
        <ol className="mt-3 grid min-w-0 gap-4">
          {turns.map((turn, i) => (
            <li key={i} className="min-w-0 rounded-2xl border border-line p-4 sm:p-5">
              <p className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <span className="min-w-0 flex-1 basis-64 font-semibold text-pretty break-words">
                  {turn.followUp ? "Follow-up: " : ""}
                  {turn.question}
                </span>
                {turn.verdict && (
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.75rem] font-semibold ${VERDICT_STYLE[turn.verdict].className}`}
                  >
                    {VERDICT_STYLE[turn.verdict].label}
                    {turn.score !== undefined ? `, ${turn.score}/10` : ""}
                  </span>
                )}
              </p>
              <div className={`mt-3 grid min-w-0 gap-4 ${turn.model ? "md:grid-cols-2" : ""}`}>
                <div className="min-w-0">
                  <p className="text-[0.75rem] font-medium text-muted">You</p>
                  <p className="mt-0.5 text-[0.9375rem] text-pretty break-words whitespace-pre-wrap">
                    {turn.answer}
                  </p>
                  {turn.why && (
                    <p className="mt-2 text-[0.8125rem] text-pretty text-muted">{turn.why}</p>
                  )}
                </div>
                {turn.model && (
                  <div className="min-w-0 rounded-xl bg-success-soft p-3">
                    <p className="text-[0.75rem] font-medium text-success">A good answer</p>
                    <p className="mt-0.5 text-[0.9375rem] text-pretty break-words">{turn.model}</p>
                  </div>
                )}
              </div>
              {turn.code && (
                <ScrollPre
                  label="The code you wrote"
                  className="mt-3 max-h-64 overflow-auto rounded-lg bg-[var(--code-bg)] p-3 font-mono text-[0.8125rem]"
                >
                  {turn.code}
                </ScrollPre>
              )}
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="studio-replay" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="studio-replay" className="text-[1.125rem] font-semibold">
            The whole interview
          </h2>
          <button
            type="button"
            aria-expanded={talk}
            className={quietButton}
            onClick={() => setTalk((value) => !value)}
          >
            {talk ? "Hide the transcript" : "Show the transcript"}
          </button>
        </div>
        {recording && (
          <div className="mt-3 grid min-w-0 gap-2">
            {/* The student's own words, said a moment ago: the transcript below is the text of it. */}
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <video
              ref={film}
              controls
              playsInline
              src={recording.url}
              className="max-h-80 w-full rounded-2xl bg-black"
            />
            <a
              href={recording.url}
              download={`interview.${recording.type.includes("mp4") ? "mp4" : "webm"}`}
              className="w-fit text-[0.875rem] font-medium text-signal underline-offset-4 hover:underline"
            >
              Save the film to this computer
            </a>
          </div>
        )}
        {talk && (
          <ol className="mt-4 grid gap-3">
            {said.map((line, i) => {
              const at = Math.max(0, Math.round((line.at - (startedAt ?? line.at)) / 1000));
              return (
                <li
                  key={i}
                  data-said={at}
                  tabIndex={-1}
                  className="grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] gap-3 rounded-lg text-[0.9375rem] outline-offset-4"
                >
                  <span className="pt-0.5 font-mono text-[0.75rem] text-muted tabular-nums">
                    {clock(at)}
                  </span>
                  <p className="min-w-0 text-pretty break-words whitespace-pre-wrap">
                    <b className={line.who === "witty" ? "text-signal" : ""}>
                      {line.who === "witty" ? "Witty" : "You"}:
                    </b>{" "}
                    {line.text}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </section>
      <section aria-label="Integrity" className="min-w-0 border-t border-line pt-5 text-[0.875rem]">
        <p className="font-semibold">
          {level === "clean"
            ? "A clean interview: nothing pasted, and you stayed with it."
            : level === "review"
              ? "A few things were noted"
              : "An interviewer would ask about these"}
        </p>
        {noted.length > 0 && (
          <ul className="mt-1.5 grid gap-1 text-muted">
            {noted.map((key) => (
              <li key={key}>
                {INTERVIEW_SIGNALS[key].label}: {signals[key]}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
