import type { HiringJourney } from "@witness/content";
import { useId, useState, type CSSProperties } from "react";
import { TabHeading } from "@/features/dashboard/parts";
import { CompanyMark } from "@/components/ui/CompanyMark";
import { practisedBy } from "./skills";
import { Tabs } from "@/components/ui/Tabs";
import type { LearnSource } from "@/features/workspace/source";
import { readNote, writeNote } from "@/lib/notebook";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import { JourneyPage } from "./JourneyPage";
import { practisedOf, ROUND_ICON, scoresOf } from "./hiring-scores";

/**
 * What a track brings to the Hiring tab: its companies, and where its courses, problems, tests and
 * repo rounds open. Everything else, the page and the interviews, is the same for every track.
 */
export type HiringDesk = {
  journeys: readonly HiringJourney[];
  /** The page's title; “Hiring journeys” unless a track says otherwise. */
  title?: string;
  /** What a journey stands for: a company, or a role at any company. */
  by?: "company" | "role";
  lead: string;
  /** What to type in the search box, as an example. */
  example: string;
  /** Where scores and the chosen company are kept in the notebook. */
  store: string;
  target: string;
  /** The company to begin with, until the student chooses one. */
  suggested?: string;
  problem: (id: string) => { title: string; solved: boolean; href: string };
  /** Practice that leads up to the assessment: a sheet, or the sets it draws on. */
  prepare?: (journey: HiringJourney) => { label: string; href: string }[];
  testHref: (testId: string) => string;
  onOpen: (journey: string | null) => void;
  onLearn: (course: string) => void;
  onRepo: () => void;
  /** The AI interview, made for one job. */
  interviewHref: string;
  onInterview: () => void;
  /** The rounds where the candidate works with an AI assistant. */
  pairHref: string;
  onPair: () => void;
  /** The student's resume against a job advert. */
  matchHref: string;
  onMatch: () => void;
};

type Props = { desk: HiringDesk; source: LearnSource; journey: string | null };

const KIND_LABEL: Record<HiringJourney["kind"], string> = {
  product: "Product company",
  service: "Service company",
  startup: "Startup",
};

type Filter = "all" | HiringJourney["kind"];
const FILTERS = [
  { id: "all", label: "All" },
  { id: "product", label: "Product" },
  { id: "service", label: "Service" },
  { id: "startup", label: "Startup" },
] as const;

function loadTarget(desk: HiringDesk): string | null {
  const id = readNote(desk.target);
  // An empty text means "none, on purpose"; nothing at all means "hasn't chosen yet".
  if (id === null) return desk.suggested ?? null;
  return desk.journeys.some((entry) => entry.id === id) ? id : null;
}

function saveTarget(desk: HiringDesk, id: string | null) {
  writeNote(desk.target, id ?? "");
}

/** The Hiring tab: a company's whole process, round by round, practised and then tested. */
export function HiringTab({ desk, source, journey }: Props) {
  const found = desk.journeys.find((entry) => entry.id === journey);
  if (found) return <JourneyPage key={found.id} desk={desk} source={source} journey={found} />;
  return <HiringIndex desk={desk} />;
}

function InterviewBanner({ desk }: { desk: HiringDesk }) {
  return (
    <a
      href={desk.interviewHref}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
        event.preventDefault();
        desk.onInterview();
      }}
      className="studio-stage dash-rise dash-lift group grid min-w-0 items-center gap-5 overflow-hidden rounded-2xl p-6 text-white sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-8"
    >
      <WittyOrb mood="idle" size={92} />
      <span className="min-w-0">
        <span className="block text-[1.5rem] leading-tight font-semibold tracking-[-0.02em]">
          The AI interview
        </span>
        <span className="mt-1.5 block max-w-[62ch] text-[0.9375rem] text-pretty text-white/75">
          Paste a job advert and get an interview for it: a conversation, live coding, and a change
          in a real repository, with Witty watching and asking why.
        </span>
      </span>
      <span className="inline-flex min-h-11 w-fit items-center rounded-lg bg-white px-5 text-[0.9375rem] font-semibold text-[#111] transition-transform group-hover:-translate-y-0.5">
        Set it up
      </span>
    </a>
  );
}

/** The other two ways to get ready for one job, side by side under the interview. */
function MoreWays({ desk }: { desk: HiringDesk }) {
  const ways = [
    {
      title: "AI coding rounds",
      text: "Sixty minutes with an assistant that writes for you and is sometimes wrong. Steer it, check every change, explain the result.",
      action: "See the rounds",
      href: desk.pairHref,
      open: desk.onPair,
    },
    {
      title: "Resume and job match",
      text: "What an advert asks for, what your resume really shows, and what to learn or write next. Read in your browser only.",
      action: "Compare them",
      href: desk.matchHref,
      open: desk.onMatch,
    },
  ];
  return (
    <ul className="grid min-w-0 gap-4 md:grid-cols-2">
      {ways.map((way) => (
        <li key={way.title} className="min-w-0">
          <a
            href={way.href}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
              event.preventDefault();
              way.open();
            }}
            className="dash-rise dash-lift flex h-full min-w-0 flex-col rounded-2xl border border-line-strong bg-canvas p-5 [--dash-delay:60ms] sm:p-6"
          >
            <span className="text-[1.1875rem] leading-tight font-semibold tracking-[-0.01em]">
              {way.title}
            </span>
            <span className="mt-1.5 text-[0.9375rem] text-pretty text-muted">{way.text}</span>
            <span className="mt-auto pt-4 text-[0.875rem] font-semibold text-signal">
              {way.action}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Companies offered before a student searches or asks for more. */
const SUGGESTED = 5;

function HiringIndex({ desk }: { desk: HiringDesk }) {
  const byRole = desk.by === "role";
  const searchId = useId();
  const [saved] = useState(() => scoresOf(desk.store));
  const [target, setTarget] = useState<string | null>(() => loadTarget(desk));
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const chosen = desk.journeys.find((entry) => entry.id === target);
  const pickId = useId();
  const [pick, setPick] = useState("");
  const [allShown, setAllShown] = useState(false);
  const pickWords = pick.trim().toLowerCase();
  // The chosen company and the first few; the rest are a search or a click away.
  const suggested = [...(chosen ? [chosen] : []), ...desk.journeys.filter((e) => e !== chosen)];
  const offered = byRole
    ? suggested
    : pickWords
      ? suggested.filter((entry) => entry.company.toLowerCase().includes(pickWords))
      : allShown
        ? suggested
        : suggested.slice(0, SUGGESTED);
  const [listed, setListed] = useState(9);
  const words = query.trim().toLowerCase();
  const shown = desk.journeys.filter(
    (entry) =>
      (filter === "all" || entry.kind === filter) &&
      (!words || `${entry.company} ${entry.role}`.toLowerCase().includes(words)),
  );
  function choose(id: string | null) {
    setTarget(id);
    saveTarget(desk, id);
  }
  return (
    <div className="space-y-8">
      <TabHeading title={desk.title ?? "Hiring journeys"} lead={desk.lead} />

      <div className="grid min-w-0 gap-4">
        <InterviewBanner desk={desk} />
        <MoreWays desk={desk} />
      </div>

      <section
        aria-labelledby="pick-title"
        className="dash-rise rounded-2xl border border-line bg-canvas p-5 sm:p-6"
      >
        <h2 id="pick-title" className="text-[1.0625rem] font-semibold">
          {byRole ? "Choose your role" : "Choose your company"}
        </h2>
        <p className="mt-1 text-[0.875rem] text-muted">
          Pick the one you're aiming for: it stays at the top, with your progress through its
          rounds.{byRole && " The higher the role, the more design and the fewer definitions."}
        </p>
        {!byRole && (
          <>
            <label htmlFor={pickId} className="sr-only">
              Search for your company
            </label>
            <input
              id={pickId}
              type="search"
              value={pick}
              onChange={(event) => setPick(event.target.value)}
              placeholder="Search for your company"
              className="mt-4 h-11 w-full max-w-md rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] outline-none focus:border-ink"
            />
          </>
        )}
        <ul
          className="mt-4 flex flex-wrap gap-2"
          aria-label={pickWords ? "Companies found" : "Suggested companies"}
        >
          {offered.map((entry) => {
            const on = entry.id === target;
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => choose(on ? null : entry.id)}
                  className={`inline-flex h-11 items-center gap-2 rounded-full border py-1 pr-4 pl-1.5 text-[0.875rem] font-medium transition-[border-color,background-color,transform] hover:-translate-y-px ${
                    on ? "border-signal bg-signal-soft" : "border-line-strong hover:border-ink"
                  }`}
                >
                  <CompanyMark name={entry.company} size="sm" />
                  {entry.company}
                  {on && (
                    <span aria-hidden="true" className="text-signal">
                      ✓
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {!byRole && !pickWords && desk.journeys.length > SUGGESTED && (
          <button
            type="button"
            aria-expanded={allShown}
            onClick={() => setAllShown((on) => !on)}
            className="mt-4 text-[0.875rem] font-medium text-signal underline-offset-4 hover:underline"
          >
            {allShown
              ? "Show fewer"
              : `Show ${desk.journeys.length - offered.length} more companies`}
          </button>
        )}
        {offered.length === 0 && (
          <p className="mt-3 text-[0.875rem] text-muted">
            No company by that name yet. Pick a similar one: rounds of the same kind of company look
            alike.
          </p>
        )}
      </section>

      {chosen && (
        <TargetCard
          journey={chosen}
          practised={practisedOf(chosen, saved)}
          onOpen={() => desk.onOpen(chosen.id)}
          onClear={() => choose(null)}
        />
      )}

      {!byRole && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full max-w-xs">
            <label htmlFor={searchId} className="block text-[0.8125rem] font-semibold">
              Find a company or role
            </label>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`For example: ${desk.example}`}
              className="mt-1.5 h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[0.875rem]"
            />
          </div>
          <div className="w-full max-w-sm">
            <Tabs
              items={FILTERS}
              value={filter}
              onChange={setFilter}
              label="Kind of company"
              idPrefix="hire-kind"
              controls="hire-list"
              variant="segment"
            />
          </div>
        </div>
      )}

      <p className="max-w-[72ch] rounded-xl border border-line bg-surface/60 px-4 py-3 text-[0.8125rem] text-muted">
        The order of rounds follows public candidate reports and changes by team and year. Every
        question here is Witness's own, written for the skill a round tests; none is a company's
        real question.{!byRole && " Companies are shown by their initials, not their logos."}
      </p>

      <div
        id="hire-list"
        {...(byRole
          ? { "aria-label": "Roles", role: "region" }
          : { role: "tabpanel", "aria-labelledby": `hire-kind-${filter}` })}
      >
        {shown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong p-6 text-center text-[0.9375rem] text-muted">
            No company matches “{query}”. Try another name or role.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.slice(0, listed).map((entry, index) => (
              <li key={entry.id} className="min-w-0">
                <JourneyCard
                  byRole={byRole}
                  journey={entry}
                  index={index}
                  practised={practisedOf(entry, saved)}
                  target={entry.id === target}
                  onOpen={() => desk.onOpen(entry.id)}
                />
              </li>
            ))}
          </ul>
        )}
        {shown.length > listed && (
          <p className="mt-5 text-center">
            <button
              type="button"
              onClick={() => setListed((size) => size + 9)}
              className="inline-flex h-10 items-center rounded-lg border border-line-strong px-5 text-[0.875rem] font-medium transition-colors hover:border-ink"
            >
              More journeys
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

function Checklist({ journey, limit = 4 }: { journey: HiringJourney; limit?: number }) {
  const taught = journey.skills.filter((skill) => skill.course || practisedBy(skill));
  const elsewhere = journey.skills.filter((skill) => !skill.course && !practisedBy(skill));
  return (
    <span className="block space-y-1">
      {taught.slice(0, limit).map((skill) => (
        <span key={skill.name} className="flex gap-2 text-[0.8125rem]">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="mt-0.5 size-4 shrink-0 text-success"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m4.5 10.5 3.5 3.5 7.5-8" />
          </svg>
          <span className="min-w-0">
            <span className="sr-only">You learn here: </span>
            <span className="font-medium">{skill.name}</span>
            <span className="text-muted">
              {" "}
              · {practisedBy(skill) ? `practised ${practisedBy(skill)}` : skill.why}
            </span>
          </span>
        </span>
      ))}
      {elsewhere.slice(0, 2).map((skill) => (
        <span key={skill.name} className="flex gap-2 text-[0.8125rem] text-muted">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="mt-0.5 size-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M6 6l8 8M14 6l-8 8" />
          </svg>
          <span className="min-w-0">
            <span className="sr-only">Not taught on Witness yet: </span>
            {skill.name}
            <span> · study it elsewhere</span>
          </span>
        </span>
      ))}
    </span>
  );
}

function RoundLine({ journey }: { journey: HiringJourney }) {
  const total = journey.rounds.reduce((sum, round) => sum + round.minutes, 0);
  return (
    <span className="block">
      <span className="flex items-center" aria-hidden="true">
        {journey.rounds.map((round, at) => (
          <span key={`${round.kind}-${at}`} className="flex flex-1 items-center last:flex-none">
            <span
              title={round.title}
              className="hire-stop grid h-6 min-w-7 shrink-0 place-items-center rounded-md bg-surface-strong px-1 font-mono text-[0.625rem] font-semibold text-ink/85"
              style={{ "--hire-i": at } as CSSProperties}
            >
              {ROUND_ICON[round.kind]}
            </span>
            {at < journey.rounds.length - 1 && (
              <span
                className="hire-link mx-0.5 h-px flex-1 bg-line-strong"
                style={{ "--hire-i": at } as CSSProperties}
              />
            )}
          </span>
        ))}
      </span>
      <span className="mt-1.5 block text-[0.75rem] text-muted">
        {journey.rounds.length} rounds: {journey.rounds.map((round) => round.title).join(", ")}.
        About {Math.round(total / 60)} hours in all.
      </span>
    </span>
  );
}

function JourneyCard({
  byRole,
  journey,
  index,
  practised,
  target,
  onOpen,
}: {
  byRole: boolean;
  journey: HiringJourney;
  index: number;
  practised: number;
  target: boolean;
  onOpen: () => void;
}) {
  const share = Math.min(1, practised / Math.max(1, journey.rounds.length));
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`dash-rise fx-card group flex h-full w-full flex-col rounded-2xl border bg-canvas p-5 text-left ${target ? "border-signal" : "border-line"}`}
      style={{ "--dash-delay": `${index * 50}ms` } as CSSProperties}
    >
      <span className="flex items-start gap-3">
        <CompanyMark
          name={journey.company}
          size="lg"
          className="transition-transform group-hover:-rotate-3 group-hover:scale-105"
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="text-[1.125rem] font-semibold break-words">{journey.company}</span>
            {target && (
              <span className="rounded-full bg-signal-soft px-2 py-0.5 text-[0.6875rem] font-semibold">
                Your target
              </span>
            )}
          </span>
          {!byRole && (
            <span className="block text-[0.8125rem] break-words text-muted">{journey.role}</span>
          )}
          {!byRole && (
            <span className="mt-1 inline-block rounded-full border border-line-strong px-2 py-0.5 text-[0.6875rem] font-medium">
              {KIND_LABEL[journey.kind]}
            </span>
          )}
        </span>
      </span>
      <span className="mt-3 block text-[0.875rem] text-pretty">{journey.summary}</span>
      <span className="mt-4 block text-[0.75rem] font-semibold text-muted">What you practise</span>
      <span className="mt-1.5 block flex-1">
        <Checklist journey={journey} />
      </span>
      <span className="mt-4 block">
        <RoundLine journey={journey} />
      </span>
      <span className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <span
              className="dash-fill block h-full rounded-full bg-signal"
              style={{ "--dash-share": `${share * 100}%` } as CSSProperties}
            />
          </span>
          <span className="truncate text-[0.75rem] text-muted">
            {practised > 0 ? `${practised} practised` : "Not started"}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold">
          {practised > 0 ? "Continue" : "Start"}
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-4 transition-transform group-hover:translate-x-1"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
          </svg>
        </span>
      </span>
    </button>
  );
}

function TargetCard({
  journey,
  practised,
  onOpen,
  onClear,
}: {
  journey: HiringJourney;
  practised: number;
  onOpen: () => void;
  onClear: () => void;
}) {
  return (
    <section
      aria-labelledby="target-title"
      className="dash-rise fx-aurora relative overflow-hidden rounded-2xl border border-signal/50 bg-canvas p-5 sm:p-7"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <CompanyMark name={journey.company} size="lg" />
            <div className="min-w-0">
              <p className="text-[0.75rem] font-semibold text-muted">Your target</p>
              <h2
                id="target-title"
                className="text-[1.5rem] leading-tight font-semibold tracking-[-0.015em] break-words"
              >
                {journey.company}
              </h2>
              {journey.role !== journey.company && (
                <p className="text-[0.875rem] text-muted">{journey.role}</p>
              )}
            </div>
          </div>
          <p className="mt-3 max-w-[60ch] text-[0.9375rem] text-pretty">{journey.summary}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpen}
              className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-[0.9375rem] font-semibold text-canvas transition-transform hover:-translate-y-px"
            >
              {practised > 0 ? "Continue the journey" : "Start the journey"}
            </button>
            <button
              type="button"
              onClick={onClear}
              className="h-11 px-3 text-[0.875rem] font-medium text-muted hover:text-ink"
            >
              Choose another
            </button>
          </div>
        </div>
        <div className="min-w-0 space-y-4">
          <div>
            <p className="text-[0.75rem] font-semibold text-muted">What you practise</p>
            <div className="mt-1.5">
              <Checklist journey={journey} limit={6} />
            </div>
          </div>
          <RoundLine journey={journey} />
        </div>
      </div>
    </section>
  );
}
