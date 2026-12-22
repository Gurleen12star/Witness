import { getRepoRound, REPO_ROUNDS, type RepoKind, type RepoRound } from "@witness/content";
import { useId, useMemo, useState, type CSSProperties } from "react";
import type { Difficulty } from "@witness/shared";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import type { DashboardData } from "./DashboardPage";
import { useHeadingFocus } from "./focus";
import { taskHref, workspaceHref, type Route } from "./model";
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
        <div className="min-w-0 space-y-3">
          <div
            aria-hidden="true"
            className="overflow-hidden rounded-xl border border-[#2a2f3a] bg-[#0f1219] font-mono text-[0.75rem] leading-relaxed text-[#cbd5e1] shadow-xl"
          >
            <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
              <span className="size-2.5 rounded-full bg-[#ef4444]" />
              <span className="size-2.5 rounded-full bg-[#f59e0b]" />
              <span className="size-2.5 rounded-full bg-[#22c55e]" />
              <span className="ml-2 text-[0.6875rem] text-white/50">shelfwise-api — ticket</span>
            </div>
            <div className="space-y-1 p-3">
              {[
                ["$", "git checkout -b ticket/sorting", "text-[#93c5fd]"],
                ["$", "npm test", "text-[#93c5fd]"],
                ["✗", "3 failing: sorted by pages, low to high", "text-[#fca5a5]"],
                ["witty", "Plan: sort a copy, never the data itself…", "text-[#fdba74]"],
                ["$", "npm test", "text-[#93c5fd]"],
                ["✓", "12 passing", "text-[#86efac]"],
              ].map(([lead, text, tone], index) => (
                <p
                  key={index}
                  className="fx-fade flex gap-2"
                  style={{ "--fx-draw-delay": `${300 + index * 450}ms` } as CSSProperties}
                >
                  <span className={`shrink-0 ${tone}`}>{lead}</span>
                  <span className="min-w-0 truncate">{text}</span>
                </p>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <WittyOrb mood="idle" size={48} />
            <p className="text-[0.875rem]">
              <span className="font-mono text-[1.5rem] leading-none tabular-nums">{solved}</span>
              <span className="text-muted"> of {REPO_ROUNDS.length} rounds solved</span>
            </p>
          </div>
        </div>
      </section>

      <RoundBrowser data={data} onNavigate={onNavigate} />
    </div>
  );
}

const PAGE = 24;
type KindFilter = "all" | RepoKind;
type StatusFilter = "all" | "todo" | "solved";

/** Every round, searchable and filtered by kind, difficulty, company and status. */
function RoundBrowser({
  data,
  onNavigate,
}: {
  data: DashboardData;
  onNavigate: Props["onNavigate"];
}) {
  const ids = useId();
  const [text, setText] = useState("");
  const [kind, setKind] = useState<KindFilter>("all");
  const [difficulty, setDifficulty] = useState<"all" | Difficulty>("all");
  const [company, setCompany] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [shown, setShown] = useState(PAGE);
  const companies = useMemo(
    () =>
      [...new Set(REPO_ROUNDS.map((entry) => entry.company))].sort((a, b) => a.localeCompare(b)),
    [],
  );
  const needle = text.trim().toLowerCase();
  const found = REPO_ROUNDS.filter((entry) => {
    const solved = Boolean(statusOf(entry, data)?.solved);
    return (
      (kind === "all" || entry.kind === kind) &&
      (difficulty === "all" || entry.difficulty === difficulty) &&
      (company === "all" || entry.company === company) &&
      (status === "all" || (status === "solved") === solved) &&
      (!needle ||
        `${entry.title} ${entry.company} ${entry.skills.join(" ")}`.toLowerCase().includes(needle))
    );
  });
  const reset = () => setShown(PAGE);
  const counts = {
    all: REPO_ROUNDS.length,
    feature: REPO_ROUNDS.filter((entry) => entry.kind === "feature").length,
    bug: REPO_ROUNDS.filter((entry) => entry.kind === "bug").length,
    extend: REPO_ROUNDS.filter((entry) => entry.kind === "extend").length,
  };
  const select =
    "h-10 min-w-0 rounded-lg border border-line-strong bg-canvas px-2.5 text-[0.875rem] text-ink";

  return (
    <section aria-labelledby="rounds-title" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="rounds-title" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
            {REPO_ROUNDS.length} rounds
          </h2>
          <p className="text-[0.875rem] text-muted">
            {companies.length} companies&apos; codebases: features to build, bugs to hunt, APIs to
            extend.
          </p>
        </div>
      </div>

      <div className="dash-rise space-y-3 rounded-2xl border border-line bg-canvas p-4">
        <div role="radiogroup" aria-label="Kind of round" className="flex flex-wrap gap-1.5">
          {(["all", "feature", "bug", "extend"] as const).map((entry) => (
            <button
              key={entry}
              type="button"
              role="radio"
              aria-checked={kind === entry}
              onClick={() => {
                setKind(entry);
                reset();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-[0.8125rem] font-semibold text-muted transition-colors hover:text-ink aria-checked:border-ink aria-checked:bg-ink aria-checked:text-canvas"
            >
              {entry === "all" ? "All" : KIND[entry]}
              <span className="font-mono text-[0.6875rem]">{counts[entry]}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="min-w-0">
            <label htmlFor={`${ids}-q`} className="sr-only">
              Search rounds
            </label>
            <input
              id={`${ids}-q`}
              type="search"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                reset();
              }}
              placeholder="Search: pagination, PATCH, ShelfWise…"
              className={`${select} w-full px-3`}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor={`${ids}-d`} className="sr-only">
              Difficulty
            </label>
            <select
              id={`${ids}-d`}
              value={difficulty}
              onChange={(event) => {
                setDifficulty(event.target.value as "all" | Difficulty);
                reset();
              }}
              className={`${select} w-full`}
            >
              <option value="all">Any difficulty</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor={`${ids}-c`} className="sr-only">
              Company
            </label>
            <select
              id={`${ids}-c`}
              value={company}
              onChange={(event) => {
                setCompany(event.target.value);
                reset();
              }}
              className={`${select} w-full`}
            >
              <option value="all">Every company</option>
              {companies.map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor={`${ids}-s`} className="sr-only">
              Status
            </label>
            <select
              id={`${ids}-s`}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as StatusFilter);
                reset();
              }}
              className={`${select} w-full`}
            >
              <option value="all">Solved or not</option>
              <option value="todo">Not solved yet</option>
              <option value="solved">Solved</option>
            </select>
          </div>
        </div>
      </div>

      <p className="text-[0.8125rem] text-muted" aria-live="polite">
        {found.length === 0
          ? "No rounds match. Clear a filter to see more."
          : `Showing ${Math.min(shown, found.length)} of ${found.length}`}
      </p>

      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {found.slice(0, shown).map((entry, index) => (
          <li key={entry.id} className="min-w-0">
            <RoundCard
              round={entry}
              solved={Boolean(statusOf(entry, data)?.solved)}
              tried={Boolean(statusOf(entry, data))}
              delay={Math.min(index, 8) * 50}
              onOpen={() => open(onNavigate, entry.id)}
            />
          </li>
        ))}
      </ul>
      {shown < found.length && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShown((value) => value + PAGE)}
            className="inline-flex h-11 items-center rounded-xl border border-line-strong px-5 text-[0.9375rem] font-semibold hover:border-ink"
          >
            Show {Math.min(PAGE, found.length - shown)} more
          </button>
        </div>
      )}
    </section>
  );
}

const KIND_MARK: Record<RepoKind, { icon: string; tone: string }> = {
  feature: { icon: "+", tone: "bg-signal text-on-signal" },
  bug: { icon: "!", tone: "bg-[#b91c1c] text-white" },
  extend: { icon: "↗", tone: "bg-ink text-canvas" },
};

function RoundCard({
  round,
  solved,
  tried,
  delay,
  onOpen,
}: {
  round: RepoRound;
  solved: boolean;
  tried: boolean;
  delay: number;
  onOpen: () => void;
}) {
  const mark = KIND_MARK[round.kind];
  return (
    <button
      type="button"
      onClick={onOpen}
      className="fx-card dash-rise group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-canvas text-left"
      style={{ "--dash-delay": `${delay}ms` } as CSSProperties}
    >
      <span className="flex items-center gap-2 border-b border-line bg-surface/70 px-4 py-2 font-mono text-[0.75rem] text-muted">
        <span aria-hidden="true" className="flex gap-1">
          <span className="size-2 rounded-full bg-[#ef4444]/70" />
          <span className="size-2 rounded-full bg-[#f59e0b]/70" />
          <span className="size-2 rounded-full bg-[#22c55e]/70" />
        </span>
        <span className="min-w-0 flex-1 truncate">{round.company.toLowerCase()}-api</span>
        {solved ? (
          <span className="font-sans font-semibold text-success">Solved</span>
        ) : tried ? (
          <span className="font-sans font-semibold text-signal">In progress</span>
        ) : null}
      </span>
      <span className="flex flex-1 flex-col p-4">
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={`grid size-6 place-items-center rounded-md text-[0.8125rem] font-bold ${mark.tone}`}
          >
            {mark.icon}
          </span>
          <span className="text-[0.75rem] font-semibold text-muted">{KIND[round.kind]}</span>
          <span className="ml-auto">
            <DifficultyLabel difficulty={round.difficulty} />
          </span>
        </span>
        <span className="mt-2 block text-[1.0625rem] font-semibold break-words">{round.title}</span>
        <span className="mt-1 block flex-1 text-[0.8125rem] text-muted">{round.summary}</span>
        <span className="mt-3 flex flex-wrap gap-1.5">
          {round.skills.map((skill) => (
            <span
              key={skill}
              className="rounded bg-surface-strong px-1.5 py-0.5 text-[0.6875rem] text-muted"
            >
              {skill}
            </span>
          ))}
        </span>
        <span className="mt-3 flex items-center justify-between text-[0.75rem] text-muted">
          <span>
            {round.stack} · about {round.minutes} min
          </span>
          <span className="font-semibold text-ink transition-transform group-hover:translate-x-0.5">
            Open repo →
          </span>
        </span>
      </span>
    </button>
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

      <TabHeading title={`${round.company}: ${round.title}`} lead={round.summary} />

      <section aria-label="Practice or test" className="grid gap-4 sm:grid-cols-2">
        <div className="dash-rise flex min-w-0 flex-col rounded-2xl border border-line bg-canvas p-5">
          <p className="text-[0.75rem] font-semibold text-success">Practice</p>
          <h2 className="mt-1 text-[1.0625rem] font-semibold">Learn the repository with Witty</h2>
          <ul className="mt-2 grid gap-1 text-[0.8125rem] text-muted">
            <li>Witty in Ask, Plan and Agent modes</li>
            <li>Hints, the logic coach and the step-by-step help</li>
            <li>No clock: take as long as you need</li>
          </ul>
          <a
            href={taskHref(round.taskId)}
            className="mt-4 inline-flex h-11 items-center justify-center self-start rounded-xl border border-line-strong px-5 text-[0.9375rem] font-semibold text-ink hover:border-ink"
          >
            {status?.solved
              ? "Practise again"
              : status
                ? "Continue practising"
                : "Start practising"}
          </a>
        </div>
        <div
          className="dash-rise flex min-w-0 flex-col rounded-2xl border border-signal/40 bg-canvas p-5"
          style={{ "--dash-delay": "90ms" } as CSSProperties}
        >
          <p className="text-[0.75rem] font-semibold text-signal">Test</p>
          <h2 className="mt-1 text-[1.0625rem] font-semibold">Take it like the real round</h2>
          <ul className="mt-2 grid gap-1 text-[0.8125rem] text-muted">
            <li>{round.minutes} minutes on a clock; it submits itself at zero</li>
            <li>The assistant only explains (Ask), as in most company rounds</li>
            <li>No hints and no pasting; leaving the tab is noted</li>
          </ul>
          <a
            href={workspaceHref(`?task=${encodeURIComponent(round.taskId)}&round=test`)}
            className="mt-4 inline-flex h-11 items-center justify-center self-start rounded-xl bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal"
          >
            Start the test
          </a>
        </div>
      </section>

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
