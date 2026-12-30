import type { InterviewReport, TrackId } from "@witness/shared";
import { lazy, Suspense, useEffect, useId, useState } from "react";
import { TabHeading } from "@/features/dashboard/parts";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import type { LearnSource } from "@/features/workspace/source";
import { readNote, writeNote } from "@/lib/notebook";
import type { StudioMode } from "../hiring/studio/use-interview";
import { LOOPS, loopFor, minutesOf } from "./loops";
import { LENGTHS, planInterview, type InterviewPlan, type Length } from "./plan";

const InterviewStudio = lazy(() =>
  import("../hiring/studio/InterviewStudio").then((m) => ({ default: m.InterviewStudio })),
);

type Past = { at: string; title: string; score: number; mode: StudioMode };
const KEY = "witness-ai-interviews";
function past(): Past[] {
  try {
    const list: unknown = JSON.parse(readNote(KEY) ?? "[]");
    return Array.isArray(list)
      ? (list as Past[]).filter((entry) => typeof entry.score === "number")
      : [];
  } catch {
    return [];
  }
}

/** The AI interview of a track: pick a role or paste an advert, see its rounds, then sit them. */
export function InterviewTab({
  track,
  source,
  role,
}: {
  track: TrackId;
  source: LearnSource;
  /** The role in the student's plan, when there is one. */
  role?: string | null | undefined;
}) {
  const id = useId();
  const [advert, setAdvert] = useState("");
  const [loop, setLoop] = useState(() => loopFor(track, role));
  const [length, setLength] = useState<Length>("full");
  const [history, setHistory] = useState(past);
  const [turn, setTurn] = useState(() => past().length);
  const [plan, setPlan] = useState<InterviewPlan | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<StudioMode | null>(null);
  const [seat, setSeat] = useState(0);
  // The plan follows the advert as it's typed, a moment behind.
  useEffect(() => {
    let live = true;
    const timer = window.setTimeout(() => {
      planInterview({ track, loop, advert, length, turn }).then(
        (next) => {
          if (!live) return;
          setPlan(next);
          setFailed(false);
        },
        () => live && setFailed(true),
      );
    }, 250);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [track, loop, advert, length, turn]);

  const done = (report: InterviewReport) => {
    if (!plan || !mode) return;
    const next = [
      { at: new Date().toISOString(), title: plan.title, score: report.overall, mode },
      ...history,
    ].slice(0, 20);
    setHistory(next);
    writeNote(KEY, JSON.stringify(next));
  };

  return (
    <div className="grid min-w-0 gap-8">
      <TabHeading
        title="AI interview"
        lead="One interview, start to finish, built like the one for your role. Witty asks the questions. When it's time to code, it goes quiet and a full editor opens. After you submit, you talk about what you wrote."
      />
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <section aria-labelledby={`${id}-set`} className="dash-rise grid min-w-0 gap-6">
          <h2 id={`${id}-set`} className="sr-only">
            Set it up
          </h2>
          <fieldset className="min-w-0">
            <legend className="text-[1.0625rem] font-semibold">The role</legend>
            <p className="mt-1 text-[0.875rem] text-pretty text-muted">
              Each role is hired in its own way, so each has its own rounds.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {LOOPS[track].map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={entry.id === loop.id}
                  onClick={() => setLoop(entry)}
                  className="min-h-10 rounded-full border border-line-strong px-4 text-[0.9375rem] font-medium transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
                >
                  {entry.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[0.9375rem] text-pretty">{loop.what}</p>
          </fieldset>
          <div>
            <label htmlFor={`${id}-advert`} className="text-[1.0625rem] font-semibold">
              The job, if you have one in mind
            </label>
            <p className="mt-1 text-[0.875rem] text-pretty text-muted">
              Paste the advert. It&apos;s read in your browser for the skills it names, and never
              sent. It can change the role and add questions on those skills.
            </p>
            <textarea
              id={`${id}-advert`}
              value={advert}
              onChange={(event) => setAdvert(event.currentTarget.value.slice(0, 12_000))}
              rows={4}
              placeholder={
                "Backend Engineer\nWe're looking for someone who knows Node, SQL and REST APIs…"
              }
              className="mt-3 block w-full resize-y rounded-xl border border-line-strong bg-canvas p-3.5 text-[0.9375rem] leading-relaxed outline-none placeholder:text-muted focus:border-ink"
            />
          </div>
          <fieldset className="min-w-0">
            <legend className="text-[1.0625rem] font-semibold">How long</legend>
            <div className="mt-3 grid min-w-0 gap-2.5">
              {(Object.keys(LENGTHS) as Length[]).map((key) => (
                <label
                  key={key}
                  htmlFor={`${id}-${key}`}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border border-line-strong p-3.5 transition-colors hover:border-ink has-checked:border-signal has-checked:bg-signal-soft has-focus-visible:outline-2 has-focus-visible:outline-signal"
                >
                  <input
                    id={`${id}-${key}`}
                    type="radio"
                    aria-label={LENGTHS[key].label}
                    name={`${id}-length`}
                    checked={length === key}
                    onChange={() => setLength(key)}
                    className="mt-1 accent-[var(--signal)]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-3 font-semibold">
                      {LENGTHS[key].label}
                      <span className="font-mono text-[0.875rem] font-normal text-muted">
                        {minutesOf(loop, key)} min
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[0.875rem] text-pretty text-muted">
                      {LENGTHS[key].line}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section
          aria-labelledby={`${id}-plan`}
          className="dash-rise min-w-0 rounded-2xl border border-line bg-surface p-5 [--dash-delay:90ms] sm:p-7"
        >
          <div className="flex items-center gap-4">
            <WittyOrb mood="idle" size={64} />
            <div className="min-w-0">
              <h2
                id={`${id}-plan`}
                className="text-[1.25rem] leading-tight font-semibold break-words"
              >
                {plan?.role ?? loop.label}
              </h2>
              <p className="text-[0.875rem] text-muted">
                {plan
                  ? `${String(plan.sections.length)} parts, about ${String(plan.minutes)} minutes`
                  : "Making the plan…"}
              </p>
            </div>
          </div>
          {failed && (
            <p role="alert" className="mt-4 text-[0.9375rem]">
              The plan couldn&apos;t be made. Check your connection, then change the length to try
              again.
            </p>
          )}
          {plan && plan.skills.length > 0 && (
            <ul aria-label="Skills the advert names" className="mt-5 flex flex-wrap gap-1.5">
              {plan.skills.map((skill) => (
                <li
                  key={skill.label}
                  className="rounded-full border border-line-strong bg-canvas px-2.5 py-1 text-[0.8125rem]"
                >
                  {skill.label}
                </li>
              ))}
            </ul>
          )}
          {advert.trim().length > 60 && plan?.skills.length === 0 && (
            <p className="mt-4 text-[0.875rem] text-pretty text-muted">
              No skill in this text is one Witness knows, so the plan stays with the usual ones.
            </p>
          )}
          <ol className="mt-5 grid gap-0">
            {plan?.sections.map((section, i) => (
              <li key={section.title} className="relative flex gap-4 pb-5 last:pb-0">
                {i < plan.sections.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-8 bottom-0 left-[0.9375rem] w-px bg-line-strong"
                  />
                )}
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-canvas font-mono text-[0.8125rem] font-semibold shadow-[inset_0_0_0_1px_var(--line-strong)]">
                  {i + 1}
                </span>
                <span className="min-w-0 pt-1">
                  <span className="flex flex-wrap items-baseline gap-x-2 font-semibold">
                    {section.title}
                    <span className="font-mono text-[0.8125rem] font-normal text-muted">
                      {section.minutes} min
                    </span>
                  </span>
                  <span className="block text-[0.875rem] text-pretty text-muted">
                    {section.line}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <button
              type="button"
              className={primaryButton}
              disabled={!plan}
              onClick={() => setMode("real")}
            >
              Take the interview
            </button>
            <button
              type="button"
              className={quietButton}
              disabled={!plan}
              onClick={() => setMode("practice")}
            >
              Practise it with hints
            </button>
          </div>
          <p className="mt-3 text-[0.8125rem] text-pretty text-muted">
            The real one has a clock and no help until the report. The questions are Witness&apos;s
            own, never a company&apos;s.
          </p>
        </section>
      </div>
      {history.length > 0 && (
        <section aria-labelledby={`${id}-past`} className="min-w-0">
          <h2 id={`${id}-past`} className="text-[1.125rem] font-semibold">
            Your interviews
          </h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {history.map((entry) => (
              <li key={entry.at} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2.5">
                <span className="min-w-0 flex-1 basis-56 font-medium break-words">
                  {entry.title}
                </span>
                <span className="text-[0.875rem] text-muted">
                  {entry.mode === "real" ? "Real" : "Practice"},{" "}
                  {new Date(entry.at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
                <span className="font-mono font-semibold tabular-nums">{entry.score}/100</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {mode && plan && (
        <Suspense fallback={null}>
          <InterviewStudio
            key={`${mode}-${String(seat)}`}
            source={source}
            title={plan.title}
            about={`I'll ask you about ${plan.role.toLowerCase()} work, watch you do some of it, and tell you afterwards how it went.`}
            greeting={`Hello, I'm Witty, and I'll be interviewing you for the role of ${plan.role}. We have about ${String(plan.minutes)} minutes. Take your time, and think aloud when you can.`}
            kind="technical"
            questions={plan.questions}
            mode={mode}
            minutes={plan.minutes}
            passMark={60}
            onClose={() => {
              setMode(null);
              setTurn((n) => n + 1);
            }}
            onAgain={() => {
              setTurn((n) => n + 1);
              setSeat((n) => n + 1);
            }}
            onReport={done}
          />
        </Suspense>
      )}
    </div>
  );
}
