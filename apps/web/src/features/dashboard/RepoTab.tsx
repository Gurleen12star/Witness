import { REPO_ROUNDS, STACK_CARDS, type RepoCard as Round, type RepoKind } from "@witness/content";
import { SIM_DECISIONS, type Difficulty, type FsRoleId } from "@witness/shared";
import { useDeferredValue, useId, useMemo, useState, type CSSProperties } from "react";
import { RoleScene } from "../sim/RoleScene";
import { simResults } from "../sim/scores";
import type { DashboardData } from "./DashboardPage";
import { searchFor, type Route } from "./model";
import { DifficultyLabel, TabHeading } from "./parts";
import { RepoHowItWorks } from "./RepoHowItWorks";

type Props = { data: DashboardData; onNavigate: (route: Route) => void };

const KIND: Record<RepoKind, string> = {
  feature: "Build a feature",
  bug: "Fix a bug",
  extend: "Extend it",
};

type Stack = "full" | "front" | "back";
const STACKS: Record<Stack, { title: string; line: string; role: FsRoleId }> = {
  full: {
    title: "Full Stack",
    line: "React in front, Express behind, one repository. Change both sides so that they agree.",
    role: "full_stack",
  },
  front: {
    title: "Frontend",
    line: "React apps: state, forms, lists, and what a page shows while the server is thinking.",
    role: "frontend",
  },
  back: {
    title: "Backend",
    line: "Express servers of twenty-eight companies: filters, paging, validation, bugs and stats.",
    role: "backend",
  },
};
const stackOf = (round: Round): Stack =>
  round.stack === "React" ? "front" : round.stack === "React and Express" ? "full" : "back";
/** The rounds across the stack first, then the many backend ones. */
const ROUNDS: Round[] = [...STACK_CARDS, ...REPO_ROUNDS];
const count = (fits: (round: Round) => boolean) => ROUNDS.filter(fits).length;
const TOTAL = {
  stack: {
    full: count((r) => stackOf(r) === "full"),
    front: count((r) => stackOf(r) === "front"),
    back: count((r) => stackOf(r) === "back"),
  },
  kind: {
    feature: count((r) => r.kind === "feature"),
    bug: count((r) => r.kind === "bug"),
    extend: count((r) => r.kind === "extend"),
  },
};
const COMPANIES = [...new Set(ROUNDS.map((round) => round.company))].sort((a, b) =>
  a.localeCompare(b),
);

const statusOf = (round: Round, data: DashboardData) => data.workspace.progress.tasks[round.taskId];
const routeOf = (round: Round): Route => ({
  tab: "repo",
  course: null,
  practiceCourse: null,
  round: round.id,
});

/** Repo rounds: a repository you've never seen, a ticket, and the whole interview around it. */
export function RepoTab({ data, onNavigate }: Props) {
  const solved = ROUNDS.filter((entry) => statusOf(entry, data)?.solved).length;
  return (
    <div className="space-y-10">
      <TabHeading
        title="Repo rounds"
        lead="A repository you've never seen, a ticket and an AI assistant, as companies interview now. Question the client, use the app, draw the design, write the code, test it and defend it."
      />

      <section
        aria-labelledby="repo-walk"
        className="dash-rise rounded-2xl border border-line bg-canvas p-5 sm:p-7"
      >
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="repo-walk" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
            One round, from start to finish
          </h2>
          <p className="text-[0.875rem] text-muted tabular-nums">
            {solved} of {ROUNDS.length} rounds solved
          </p>
        </div>
        <RepoHowItWorks />
      </section>

      <RoundBrowser data={data} onNavigate={onNavigate} />
    </div>
  );
}

const PAGE = 24;
type StatusFilter = "all" | "todo" | "solved";

/** Every round, searchable and filtered by side, kind, difficulty, company and status. */
function RoundBrowser({ data, onNavigate }: Props) {
  const ids = useId();
  const [text, setText] = useState("");
  const [stack, setStack] = useState<Stack>("full");
  const [kind, setKind] = useState<"all" | RepoKind>("all");
  const [difficulty, setDifficulty] = useState<"all" | Difficulty>("all");
  const [company, setCompany] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [shown, setShown] = useState(PAGE);
  const [results] = useState(simResults);
  const needle = useDeferredValue(text.trim().toLowerCase());
  const fits = useMemo(
    () => (entry: Round) => {
      const solved = Boolean(statusOf(entry, data)?.solved);
      return (
        (kind === "all" || entry.kind === kind) &&
        (difficulty === "all" || entry.difficulty === difficulty) &&
        (company === "all" || entry.company === company) &&
        (status === "all" || (status === "solved") === solved) &&
        (!needle ||
          `${entry.title} ${entry.company} ${entry.summary} ${entry.skills.join(" ")}`
            .toLowerCase()
            .includes(needle))
      );
    },
    [company, data, difficulty, kind, needle, status],
  );
  const everywhere = ROUNDS.filter(fits);
  const found = everywhere.filter((entry) => stackOf(entry) === stack);
  // A search may only find rounds on another side: say so instead of showing nothing.
  const elsewhere = (Object.keys(STACKS) as Stack[]).filter(
    (side) => side !== stack && everywhere.some((entry) => stackOf(entry) === side),
  );
  const choose = <T,>(set: (value: T) => void) => {
    return (value: T) => {
      set(value);
      setShown(PAGE);
    };
  };
  const select =
    "h-11 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-2.5 text-[0.875rem] text-ink";

  return (
    <section aria-labelledby="rounds-title" className="grid min-w-0 gap-6">
      <div
        role="radiogroup"
        aria-label="Side of the stack"
        className="grid min-w-0 gap-3 md:grid-cols-3"
      >
        {(Object.keys(STACKS) as Stack[]).map((side) => (
          <button
            key={side}
            type="button"
            role="radio"
            aria-checked={stack === side}
            aria-label={STACKS[side].title}
            onClick={() => choose(setStack)(side)}
            className="group min-w-0 rounded-2xl border border-line bg-canvas p-4 text-left transition-colors hover:border-line-strong aria-checked:border-signal aria-checked:bg-signal-soft"
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-[1.0625rem] font-semibold">{STACKS[side].title}</span>
              <span className="text-[0.875rem] text-muted tabular-nums">{TOTAL.stack[side]}</span>
            </span>
            <span className="mt-1 block text-[0.875rem] text-pretty text-muted">
              {STACKS[side].line}
            </span>
          </button>
        ))}
      </div>

      <div className="grid min-w-0 gap-3">
        <div role="radiogroup" aria-label="Kind of round" className="flex flex-wrap gap-2">
          {(["all", "feature", "bug", "extend"] as const).map((entry) => (
            <button
              key={entry}
              type="button"
              role="radio"
              aria-checked={kind === entry}
              onClick={() => choose(setKind)(entry)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong px-3.5 text-[0.875rem] font-medium text-muted transition-colors hover:border-ink hover:text-ink aria-checked:border-ink aria-checked:bg-ink aria-checked:text-canvas"
            >
              {entry === "all" ? "Every kind" : KIND[entry]}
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
              onChange={(event) => choose(setText)(event.target.value)}
              placeholder="Pagination, forms, ShelfWise…"
              className={`${select} px-3`}
            />
          </div>
          <Pick
            id={`${ids}-d`}
            label="Difficulty"
            value={difficulty}
            onChange={(value) => choose(setDifficulty)(value as "all" | Difficulty)}
            className={select}
            options={[
              ["all", "Any difficulty"],
              ["easy", "Easy"],
              ["medium", "Medium"],
              ["hard", "Hard"],
            ]}
          />
          <Pick
            id={`${ids}-c`}
            label="Company"
            value={company}
            onChange={choose(setCompany)}
            className={select}
            options={[["all", "Every company"], ...COMPANIES.map((c) => [c, c] as const)]}
          />
          <Pick
            id={`${ids}-s`}
            label="Status"
            value={status}
            onChange={(value) => choose(setStatus)(value as StatusFilter)}
            className={select}
            options={[
              ["all", "Solved or not"],
              ["todo", "Not solved yet"],
              ["solved", "Solved"],
            ]}
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
        <h2 id="rounds-title" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
          {STACKS[stack].title} rounds
        </h2>
        <p className="text-[0.875rem] text-muted tabular-nums" aria-live="polite">
          {found.length === 0
            ? "Nothing here fits"
            : `Showing ${Math.min(shown, found.length)} of ${found.length}`}
        </p>
      </div>
      {found.length === 0 && (
        <p className="rounded-xl border border-dashed border-line-strong px-5 py-10 text-center text-muted">
          {elsewhere.length > 0
            ? `No round fits here, but there are some under ${elsewhere.map((side) => STACKS[side].title).join(" and ")}.`
            : "No round fits. Clear a filter to see more."}
        </p>
      )}
      <ul className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {found.slice(0, shown).map((entry, index) => (
          <li key={entry.id} className="min-w-0">
            <RoundCard
              round={entry}
              solved={Boolean(statusOf(entry, data)?.solved)}
              tried={Boolean(statusOf(entry, data))}
              result={results[entry.taskId]}
              delay={Math.min(index, 8) * 50}
              onOpen={() => onNavigate(routeOf(entry))}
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

function Pick({
  id,
  label,
  value,
  onChange,
  options,
  className,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly (readonly [value: string, label: string])[];
  className: string;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={className}
      >
        {options.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

function RoundCard({
  round,
  solved,
  tried,
  result,
  delay,
  onOpen,
}: {
  round: Round;
  solved: boolean;
  tried: boolean;
  result: ReturnType<typeof simResults>[string] | undefined;
  delay: number;
  onOpen: () => void;
}) {
  const badge =
    result && result.best >= 0
      ? `${result.best}/100, ${SIM_DECISIONS[result.decision].label.toLowerCase()}`
      : solved
        ? "Solved"
        : tried
          ? "In progress"
          : null;
  return (
    <a
      href={searchFor(routeOf(round))}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen();
      }}
      className="dash-rise dash-lift sim-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-canvas"
      style={{ "--dash-delay": `${delay}ms` } as CSSProperties}
    >
      <span className="sim-card-scene relative block border-b border-line">
        <RoleScene role={STACKS[stackOf(round)].role} seed={round.id} />
        {badge && (
          <span className="absolute top-3 right-3 rounded-md border border-line bg-canvas/95 px-2 py-1 text-[0.75rem] font-semibold tabular-nums">
            {badge}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col p-5">
        <span className="text-[0.8125rem] text-muted">
          {round.company}, {KIND[round.kind].toLowerCase()}
        </span>
        <span className="mt-1 text-[1.125rem] leading-snug font-semibold text-balance break-words">
          {round.title}
        </span>
        <span className="mt-2 text-[0.875rem] leading-snug text-pretty text-muted">
          {round.summary}
        </span>
        <span className="mt-4 flex flex-wrap gap-1.5">
          {round.skills.slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="rounded-full border border-line px-2.5 py-1 text-[0.75rem] leading-tight"
            >
              {skill}
            </span>
          ))}
        </span>
        <span className="mt-auto flex items-center justify-between gap-3 pt-5 text-[0.875rem]">
          <span className="flex items-center gap-2 text-muted">
            <DifficultyLabel difficulty={round.difficulty} /> {round.minutes} min
          </span>
          <span className="font-medium text-signal">{solved ? "Take it again" : "Open"}</span>
        </span>
      </span>
    </a>
  );
}
