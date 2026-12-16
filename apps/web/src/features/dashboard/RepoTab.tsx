import { getRepoRound, REPO_ROUNDS, type RepoKind, type RepoRound } from "@witness/content";
import { useState, type CSSProperties } from "react";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import type { DashboardData } from "./DashboardPage";
import { useHeadingFocus } from "./focus";
import { taskHref, type Route } from "./model";
import { DifficultyLabel, DoneMark, Panel, Pill, TabHeading, Words } from "./parts";

type Props = { data: DashboardData; round: string | null; onNavigate: (route: Route) => void };

const KIND: Record<RepoKind, string> = {
  feature: "Build a feature",
  bug: "Fix a bug",
  extend: "Extend an API",
};

const open = (onNavigate: Props["onNavigate"], round: string | null) =>
  onNavigate({ tab: "repo", course: null, practiceCourse: null, round });

const statusOf = (round: RepoRound, data: DashboardData) =>
  data.workspace.progress.tasks[round.taskId];

/** The Repo round tab: the AI-assisted codebase round, practised before the real one. */
export function RepoTab({ data, round, onNavigate }: Props) {
  const found = round ? getRepoRound(round) : undefined;
  if (found) return <RoundPage data={data} round={found} onNavigate={onNavigate} />;
  const solved = REPO_ROUNDS.filter((entry) => statusOf(entry, data)?.solved).length;
  return (
    <div className="space-y-10">
      <TabHeading
        title="Repo round"
        lead="The new interview round: a real repository you've never seen, a ticket, and an AI assistant. Find your way round the code, make the change, and prove you understand what you shipped."
      />

      <section
        aria-labelledby="repo-how"
        className="dash-rise fx-aurora grid gap-6 overflow-hidden rounded-2xl border border-line bg-canvas p-6 sm:p-8 lg:grid-cols-[1.2fr_1fr] lg:items-center"
      >
        <div className="min-w-0">
          <h2 id="repo-how" className="text-[1.375rem] font-semibold tracking-[-0.015em]">
            <Words text="Code with AI, the way companies now test it" />
          </h2>
          <p className="mt-2 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">
            Product companies such as Amazon and Meta have added rounds where you work in an
            existing codebase with an AI assistant. They score whether you can read unfamiliar code,
            direct the AI well and check what it writes, not how fast you type.
          </p>
          <ol className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              ["Read", "Explore the repository and its ticket."],
              ["Build", "Change it with Witty in Ask, Plan or Agent mode."],
              ["Prove", "Pass hidden tests, then explain your change."],
            ].map(([title, text], index) => (
              <li
                key={title}
                className="dash-rise rounded-xl border border-line bg-surface/60 p-3"
                style={{ "--dash-delay": `${200 + index * 90}ms` } as CSSProperties}
              >
                <span className="font-mono text-[0.75rem] text-signal">{index + 1}</span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-[0.8125rem] text-muted">{text}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex items-center justify-center gap-4">
          <WittyOrb mood="idle" size={120} />
          <dl className="text-[0.875rem]">
            <div>
              <dt className="text-muted">Rounds solved</dt>
              <dd className="font-mono text-[2rem] leading-none tabular-nums">
                {solved}
                <span className="text-[1rem] text-muted"> / {REPO_ROUNDS.length}</span>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="rounds-title" className="space-y-4">
        <h2 id="rounds-title" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
          Rounds
        </h2>
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {REPO_ROUNDS.map((entry, index) => {
            const status = statusOf(entry, data);
            return (
              <li key={entry.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => open(onNavigate, entry.id)}
                  className="fx-card dash-rise group flex h-full w-full flex-col rounded-2xl border border-line bg-canvas p-5 text-left"
                  style={{ "--dash-delay": `${120 + index * 70}ms` } as CSSProperties}
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <Pill tone="signal">{KIND[entry.kind]}</Pill>
                    <DifficultyLabel difficulty={entry.difficulty} />
                    {status?.solved && <Pill tone="success">Solved</Pill>}
                  </span>
                  <span className="mt-3 block text-[0.8125rem] font-medium text-muted">
                    {entry.company} · {entry.stack}
                  </span>
                  <span className="mt-0.5 block text-[1.125rem] font-semibold break-words">
                    {entry.title}
                  </span>
                  <span className="mt-1.5 block flex-1 text-[0.875rem] text-muted">
                    {entry.summary}
                  </span>
                  <span className="mt-4 flex flex-wrap gap-1.5">
                    {entry.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded bg-surface-strong px-1.5 py-0.5 text-[0.6875rem] text-muted"
                      >
                        {skill}
                      </span>
                    ))}
                  </span>
                  <span className="mt-4 text-[0.8125rem] text-muted">
                    About {entry.minutes} minutes
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-[0.8125rem] text-muted">
          More rounds, in Spring Boot, Django and FastAPI repositories, are on the way.
        </p>
      </section>
    </div>
  );
}

function RoundPage({
  data,
  round,
  onNavigate,
}: {
  data: DashboardData;
  round: RepoRound;
  onNavigate: Props["onNavigate"];
}) {
  useHeadingFocus();
  const status = statusOf(round, data);
  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={() => open(onNavigate, null)}
        className="group inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-muted hover:text-ink"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4 transition-transform group-hover:-translate-x-0.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 10H5M9 5.5 4.5 10 9 14.5" />
        </svg>
        All rounds
      </button>

      <TabHeading title={`${round.company}: ${round.title}`} lead={round.summary}>
        <a
          href={taskHref(round.taskId)}
          className="inline-flex h-11 items-center rounded-xl bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal"
        >
          {status?.solved
            ? "Open the repository again"
            : status
              ? "Continue the round"
              : "Start the round"}
        </a>
      </TabHeading>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Panel className="p-5 sm:p-6" label="The repository">
          <h2 className="font-semibold">The repository</h2>
          <p className="mt-1 text-[0.8125rem] text-muted">
            {round.stack} · {KIND[round.kind]} · about {round.minutes} minutes
          </p>
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line font-mono text-[0.8125rem]">
            {round.tour.map((file) => (
              <li key={file.path} className="grid gap-0.5 px-3 py-2 sm:grid-cols-[12rem_1fr]">
                <span className="break-all text-ink">{file.path}</span>
                <span className="font-sans text-muted">{file.about}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="p-5 sm:p-6" label="How Witty helps" delay={1}>
          <div className="flex items-center gap-3">
            <WittyOrb mood="thinking" size={44} />
            <h2 className="font-semibold">Witty, like the round&apos;s AI</h2>
          </div>
          <dl className="mt-4 space-y-3 text-[0.875rem]">
            <div>
              <dt className="font-semibold">Ask</dt>
              <dd className="text-muted">Explains files, code and errors in this repository.</dd>
            </div>
            <div>
              <dt className="font-semibold">Plan</dt>
              <dd className="text-muted">Breaks the ticket into steps, in words, one at a time.</dd>
            </div>
            <div>
              <dt className="font-semibold">Agent</dt>
              <dd className="text-muted">
                Drafts a change to a file for you to review. You decide what stays.
              </dd>
            </div>
          </dl>
          <p className="mt-4 rounded-lg bg-surface px-3 py-2 text-[0.8125rem] text-muted">
            Scored like the real round: hidden tests on your change, then questions on what it does.
            Pasting from outside is blocked; Witty&apos;s changes are recorded.
          </p>
        </Panel>
      </div>

      <UnderstandingCheck round={round} solved={Boolean(status?.solved)} />
    </div>
  );
}

const QUIZ_KEY = "witness-repo-quiz";

function loadAnswers(): Record<string, number[]> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(QUIZ_KEY) ?? "{}");
    return value && typeof value === "object" ? (value as Record<string, number[]>) : {};
  } catch {
    return {};
  }
}

/** After the tests pass: do you understand the change you (or Witty) made? */
function UnderstandingCheck({ round, solved }: { round: RepoRound; solved: boolean }) {
  const [answers, setAnswers] = useState<number[]>(() => loadAnswers()[round.id] ?? []);
  const choose = (question: number, option: number) => {
    if (answers[question] !== undefined) return;
    const next = [...answers];
    next[question] = option;
    setAnswers(next);
    try {
      localStorage.setItem(QUIZ_KEY, JSON.stringify({ ...loadAnswers(), [round.id]: next }));
    } catch {
      // Storage may be off; the answers still show for now.
    }
  };
  const right = round.questions.filter(
    (question, index) => answers[index] === question.answer,
  ).length;
  const done = round.questions.every((_, index) => answers[index] !== undefined);

  return (
    <section aria-labelledby="check-title" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="check-title" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
          Understanding check
        </h2>
        {done && (
          <Pill tone={right === round.questions.length ? "success" : "signal"}>
            {right} of {round.questions.length} right
          </Pill>
        )}
      </div>
      {!solved ? (
        <Panel className="flex items-center gap-3 p-5" label="Understanding check locked">
          <DoneMark done={false} />
          <p className="text-[0.9375rem] text-muted">
            Opens when your change passes the tests. Interviewers ask about the code you ship,
            whoever typed it.
          </p>
        </Panel>
      ) : (
        <ol className="space-y-4">
          {round.questions.map((question, index) => {
            const picked = answers[index];
            return (
              <li key={question.prompt}>
                <Panel className="p-5" as="article" delay={index}>
                  <fieldset>
                    <legend className="font-semibold text-pretty">
                      {index + 1}. {question.prompt}
                    </legend>
                    <div className="mt-3 grid gap-2">
                      {question.options.map((option, optionIndex) => {
                        const chosen = picked === optionIndex;
                        const correct = question.answer === optionIndex;
                        const tone =
                          picked === undefined
                            ? "border-line hover:border-line-strong"
                            : correct
                              ? "border-success bg-success-soft"
                              : chosen
                                ? "border-signal bg-signal-soft"
                                : "border-line opacity-70";
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={chosen}
                            disabled={picked !== undefined}
                            onClick={() => choose(index, optionIndex)}
                            className={`rounded-lg border px-3 py-2 text-left text-[0.9375rem] transition-colors disabled:cursor-default ${tone}`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                  {picked !== undefined && (
                    <p className="mt-3 text-[0.875rem]" aria-live="polite">
                      <span className="font-semibold">
                        {picked === question.answer ? "Right. " : "Not quite. "}
                      </span>
                      {question.why}
                    </p>
                  )}
                </Panel>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
