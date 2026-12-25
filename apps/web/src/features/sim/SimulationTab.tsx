import { SIM_CARDS, type DeskState } from "@witness/content";
import {
  SIM_DECISIONS,
  SIM_ROLES,
  type DeskRole,
  type SimCard,
  type SimRoleId,
} from "@witness/shared";
import { useDeferredValue, useMemo, useState, type CSSProperties } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { plainClick, searchFor, type DeskRoute } from "../desk/model";
import { Arrow, ViewHead } from "../desk/parts";
import { DIFFICULTY_TONE } from "../desk/styles";
import { AiRoundFilm } from "./AiRoundFilm";
import { RichText } from "../workspace/blocks/RichText";
import { RoundArt } from "./RoundArt";
import { simResults, type SimResult } from "./scores";

const ORDER = { easy: 0, medium: 1, hard: 2 } as const;
/** The rounds that fit the role in a student's plan, when the two lists name it differently. */
const SIM_ROLE: Partial<Record<DeskRole, SimRoleId>> = {
  ai_engineer: "ai_engineer",
  ml_engineer: "ml_engineer",
  applied_scientist: "research_engineer",
  data_scientist: "data_scientist",
  data_analyst: "data_analyst",
  mlops_engineer: "mlops_engineer",
  nlp_engineer: "llm_engineer",
  cv_engineer: "dl_engineer",
  genai_engineer: "llm_engineer",
  research_engineer: "research_engineer",
  agent_developer: "agent_developer",
  dl_engineer: "dl_engineer",
  data_engineer: "data_engineer",
  ai_quality: "ai_quality",
  ai_product_manager: "ai_product_manager",
};
/** With every role on the page, each shows its first few; its own page has them all. */
const FEW = 3;

/** Every repo round, by role: interview rounds to practise or to take against the clock. */
export function SimulationTab({
  state,
  role,
  agents = false,
  onNavigate,
}: {
  state: DeskState;
  role: SimRoleId | undefined;
  /** The AI agent rounds instead of the repo rounds. */
  agents?: boolean;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [difficulty, setDifficulty] = useState<SimCard["difficulty"] | "all">("all");
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim().toLowerCase());
  const [results] = useState(simResults);
  const roles = SIM_ROLES.filter((entry) => !role || entry.id === role)
    .map((entry) => ({
      ...entry,
      cards: SIM_CARDS.filter(
        (card) =>
          card.role === entry.id &&
          !card.agent &&
          (difficulty === "all" || card.difficulty === difficulty) &&
          (!search ||
            [card.title, card.company, card.hook, ...card.skills]
              .join(" ")
              .toLowerCase()
              .includes(search)),
      ).sort((a, b) => ORDER[a.difficulty] - ORDER[b.difficulty]),
    }))
    .filter((entry) => entry.cards.length > 0);
  /** Nothing chosen yet: show a few rounds that fit, and the roles to choose from. */
  const browsing = !role && !search && difficulty === "all";
  const mine =
    SIM_ROLES.find((entry) => entry.id === (state.plan ? SIM_ROLE[state.plan.role] : undefined)) ??
    SIM_ROLES[0];
  const picks = taste(
    (roles.find((entry) => entry.id === mine.id)?.cards ?? []).filter(
      (card) => !state.progress.tasks[card.id]?.solved,
    ),
  );
  const total = roles.reduce((sum, entry) => sum + entry.cards.length, 0);
  const kinds = <Kinds agents={agents} onNavigate={onNavigate} />;
  if (agents)
    return (
      <div className="grid min-w-0 gap-8">
        <ViewHead
          title="AI Agent Rounds"
          lead="You're given a model, tools and a lot of data, and an hour or two to build an agent that finishes the job safely. More and more AI teams hire this way."
        />
        {kinds}
        <AgentIntro />
        <ul className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {SIM_CARDS.filter((card) => card.agent).map((card, i) => (
            <li key={card.id} className="min-w-0">
              <RoundCard
                card={card}
                index={i}
                result={results[card.id]}
                solved={Boolean(state.progress.tasks[card.id]?.solved)}
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title="Repo Rounds"
        lead="Interview rounds the way companies run them now: a real job to do, an AI beside you, and someone who asks why. Watch one below, then take your own."
      />

      {!role && kinds}
      {!role && <Intro />}

      <section
        aria-label="Two ways to take a round"
        className="grid min-w-0 gap-4 md:grid-cols-2 lg:gap-5"
      >
        <ModeNote
          title="Practice"
          text="No clock. Hints, a checked design and the assistant's plan are all open. It never counts towards your readiness, so make every mistake here."
          tone="plain"
        />
        <ModeNote
          title="Timed"
          text="The real length, without pauses or hints. You get a score out of 100, a hiring decision, a full report and a replay. This is the one that counts."
          tone="signal"
        />
      </section>

      <div className="grid min-w-0 gap-4">
        {!browsing && (
          <div
            role="group"
            aria-label="Role"
            className="flex min-w-0 gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap"
          >
            <Chip on={!role} onClick={() => onNavigate({ tab: "simulation" })}>
              All roles
            </Chip>
            {SIM_ROLES.map((entry) => (
              <Chip
                key={entry.id}
                on={role === entry.id}
                onClick={() => onNavigate({ tab: "simulation", role: entry.id })}
              >
                {entry.title}
              </Chip>
            ))}
          </div>
        )}
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <label className="relative min-w-0 flex-1 basis-60 sm:max-w-sm">
            <span className="sr-only">Search repo rounds</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="Refund, RAG, drift, forecasting…"
              className="h-11 w-full rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.9375rem] placeholder:text-muted focus:border-ink"
            />
          </label>
          <div role="group" aria-label="Difficulty" className="flex rounded-lg bg-surface p-1">
            {(["all", "easy", "medium", "hard"] as const).map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={difficulty === level}
                onClick={() => setDifficulty(level)}
                className="h-9 rounded-md px-3 text-[0.875rem] font-medium text-muted capitalize transition-colors hover:text-ink aria-pressed:bg-canvas aria-pressed:text-ink aria-pressed:shadow-sm"
              >
                {level}
              </button>
            ))}
          </div>
          <p role="status" className="text-[0.875rem] text-muted tabular-nums">
            {total} {total === 1 ? "round" : "rounds"}
          </p>
        </div>
      </div>

      {total === 0 && (
        <p className="rounded-xl border border-dashed border-line-strong px-5 py-10 text-center text-muted">
          No round matches that. Try another word, or show every difficulty.
        </p>
      )}
      {browsing && (
        <>
          <section aria-label="Picked for you" className="grid min-w-0 gap-4">
            <div className="min-w-0">
              <h2 className="text-[1.375rem] font-semibold tracking-[-0.01em]">Picked for you</h2>
              <p className="mt-1 text-[0.9375rem] text-muted">
                {mine.title} rounds, because that&apos;s the role in your plan.
              </p>
            </div>
            <ul className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {picks.map((card, i) => (
                <li key={card.id} className="min-w-0">
                  <RoundCard
                    card={card}
                    index={i}
                    result={results[card.id]}
                    solved={Boolean(state.progress.tasks[card.id]?.solved)}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="Every role" className="grid min-w-0 gap-4">
            <h2 className="text-[1.375rem] font-semibold tracking-[-0.01em]">Choose a role</h2>
            <ul className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {roles.map((entry) => {
                const solved = entry.cards.filter(
                  (card) => state.progress.tasks[card.id]?.solved,
                ).length;
                return (
                  <li key={entry.id} className="min-w-0">
                    <a
                      href={searchFor({ tab: "simulation", role: entry.id })}
                      onClick={(event) => {
                        if (!plainClick(event)) return;
                        event.preventDefault();
                        onNavigate({ tab: "simulation", role: entry.id });
                      }}
                      className="dash-lift flex h-full min-w-0 overflow-hidden rounded-2xl border border-line bg-canvas"
                    >
                      <span className="w-16 shrink-0 border-r border-line">
                        <RoundArt role={entry.id} seed={`role-${entry.id}`} className="h-full" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col px-4 py-3.5">
                        <span className="text-[1rem] leading-snug font-semibold">
                          {entry.title}
                        </span>
                        <span className="mt-1 text-[0.875rem] leading-snug text-muted">
                          {entry.line}
                        </span>
                        <span className="mt-auto pt-3 text-[0.8125rem] tabular-nums">
                          {entry.cards.length} rounds
                          {solved > 0 && <span className="text-success">, {solved} solved</span>}
                        </span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
      {(browsing ? [] : roles).map((entry) => (
        <section key={entry.id} aria-label={entry.title} className="grid min-w-0 gap-4">
          <div className="min-w-0">
            <HoverHeading className="text-[1.375rem] font-semibold tracking-[-0.01em]">
              {entry.title}
            </HoverHeading>
            <p className="mt-1 text-[0.9375rem] text-muted">{entry.line}</p>
          </div>
          <ul className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {(role || search ? entry.cards : taste(entry.cards)).map((card, i) => (
              <li key={card.id} className="min-w-0">
                <RoundCard
                  card={card}
                  index={i}
                  result={results[card.id]}
                  solved={Boolean(state.progress.tasks[card.id]?.solved)}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
          {!role && !search && entry.cards.length > FEW && (
            <a
              href={searchFor({ tab: "simulation", role: entry.id })}
              onClick={(event) => {
                if (!plainClick(event)) return;
                event.preventDefault();
                onNavigate({ tab: "simulation", role: entry.id });
              }}
              className="inline-flex h-11 items-center gap-1.5 justify-self-start rounded-lg border border-line-strong px-4 text-[0.9375rem] font-medium transition-colors hover:border-ink"
            >
              All {entry.cards.length} {entry.title} rounds
              <Arrow />
            </a>
          )}
        </section>
      ))}
    </div>
  );
}

/** The two kinds of round: work in a company's code, or build an agent that does a job. */
function Kinds({
  agents,
  onNavigate,
}: {
  agents: boolean;
  onNavigate: (route: DeskRoute) => void;
}) {
  const kinds = [
    {
      on: !agents,
      to: { tab: "simulation" } as const satisfies DeskRoute,
      title: "Repo round",
      text: "A company's code with something missing or broken. Read it, fix it and prove it.",
      count: SIM_CARDS.filter((card) => !card.agent).length,
      icon: "M4 5h6l2 2h8v12H4zM9 11l-2 2 2 2M15 11l2 2-2 2",
    },
    {
      on: agents,
      to: { tab: "simulation", view: "agents" } as const satisfies DeskRoute,
      title: "AI agent round",
      text: "A model, tools and data. Build the agent, talk to it live and defend its choices.",
      count: SIM_CARDS.filter((card) => card.agent).length,
      icon: "M12 3v3M6 8h12v10H6zM3 12v3M21 12v3M9.500 12.500h.01M14.500 12.500h.01M9.500 15.500h5",
    },
  ];
  return (
    <nav aria-label="Kinds of round" className="grid min-w-0 gap-4 md:grid-cols-2">
      {kinds.map((kind) => (
        <a
          key={kind.title}
          href={searchFor(kind.to)}
          aria-current={kind.on ? "page" : undefined}
          onClick={(event) => {
            if (!plainClick(event)) return;
            event.preventDefault();
            onNavigate(kind.to);
          }}
          className="dash-lift flex min-w-0 items-start gap-4 rounded-2xl border border-line bg-canvas p-5 aria-[current=page]:border-signal aria-[current=page]:bg-signal-soft"
        >
          <span
            aria-hidden="true"
            className={`grid size-11 shrink-0 place-items-center rounded-xl ${kind.on ? "bg-signal text-on-signal" : "bg-surface"}`}
          >
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={kind.icon} />
            </svg>
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-baseline gap-x-3">
              <span className="text-[1.0625rem] font-semibold">{kind.title}</span>
              <span className="text-[0.8125rem] text-muted tabular-nums">{kind.count} rounds</span>
            </span>
            <span className="mt-1 block text-[0.9375rem] text-pretty text-muted">{kind.text}</span>
          </span>
        </a>
      ))}
    </nav>
  );
}

const AGENT_STEPS = [
  { title: "Read the brief", text: "What it must do, and what it must never do." },
  { title: "Explore the data", text: "Hundreds of rows, with the usual mess in them." },
  { title: "Talk to an agent", text: "The given one runs live. Find out how it fails." },
  { title: "Draw your design", text: "Model, tools, rules, and where a person steps in." },
  { title: "Build it", text: "In the editor, with tests and an assistant beside you." },
  { title: "Defend it", text: "Why this limit? What does it cost? What breaks first?" },
];

function AgentIntro() {
  return (
    <section
      aria-labelledby="agent-intro"
      className="dash-rise min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-7"
    >
      <h2 id="agent-intro" className="text-[1.25rem] font-semibold">
        What happens in an agent round
      </h2>
      <ol className="mt-5 grid min-w-0 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {AGENT_STEPS.map((step, i) => (
          <li key={step.title} className="flex min-w-0 gap-3">
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-full bg-ink font-mono text-[0.8125rem] font-semibold text-canvas"
            >
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="block text-[0.9375rem] font-semibold">{step.title}</span>
              <span className="mt-0.5 block text-[0.875rem] text-pretty text-muted">
                {step.text}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-5 border-t border-line pt-4 text-[0.875rem] text-pretty text-muted">
        The model here is a stand-in that answers the same way every time, mistakes included, so
        your marks are fair and nothing costs money. Its interface is the one a hosted model has.
      </p>
    </section>
  );
}

const SEEN_KEY = "witness-ai-round-intro";

/** What a round is, as a film. A student who has seen it can fold it away, and it stays folded. */
function Intro() {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(SEEN_KEY) !== "folded";
    } catch {
      return true;
    }
  });
  const toggle = () => {
    setOpen(!open);
    try {
      if (open) localStorage.setItem(SEEN_KEY, "folded");
      else localStorage.removeItem(SEEN_KEY);
    } catch {
      // Without storage the choice lasts until the page is left.
    }
  };
  return (
    <section
      aria-labelledby="round-intro"
      className="dash-rise min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 id="round-intro" className="text-[1.375rem] font-semibold tracking-[-0.01em]">
            How a repo round works
          </h2>
          {open && (
            <p className="mt-1.5 max-w-[66ch] text-[0.9375rem] text-pretty text-muted">
              You&apos;re handed a company&apos;s problem and its code. Eight short steps take you
              from the first question to a finished, tested answer.
            </p>
          )}
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={toggle}
          className="h-9 rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.8125rem] font-medium transition-colors hover:border-ink"
        >
          {open ? "Hide this" : "Show me how it works"}
        </button>
      </div>
      {open && (
        <div className="mt-6">
          <AiRoundFilm />
        </div>
      )}
    </section>
  );
}

/** The first few rounds of a role, each of another kind: `sim-cut-…` is one kind for all its firms. */
function taste(cards: SimCard[]): SimCard[] {
  const kind = (card: SimCard) => card.id.split("-")[1];
  const first = cards.filter((card, i) => cards.findIndex((c) => kind(c) === kind(card)) === i);
  return [...first, ...cards.filter((card) => !first.includes(card))].slice(0, FEW);
}

function ModeNote({
  title,
  text,
  tone,
}: {
  title: string;
  text: string;
  tone: "plain" | "signal";
}) {
  const reduce = useMemo(() => (tone === "signal" ? "sim-dial" : "sim-dial sim-dial-free"), [tone]);
  return (
    <div
      className={`dash-rise flex min-w-0 items-start gap-4 rounded-2xl border p-5 ${tone === "signal" ? "border-signal/50 bg-signal-soft" : "border-line bg-canvas"}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 48 48"
        className={`size-12 shrink-0 ${reduce}`}
        fill="none"
      >
        <circle cx="24" cy="26" r="17" stroke="var(--line-strong)" strokeWidth="3" />
        <circle
          className="sim-dial-arc"
          cx="24"
          cy="26"
          r="17"
          stroke="var(--signal)"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={1}
          transform="rotate(-90 24 26)"
        />
        <path d="M20 5h8M24 5v4" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
        <path
          className="sim-dial-hand"
          d="M24 26V15"
          stroke="var(--ink)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <div className="min-w-0">
        <h2 className="text-[1.125rem] font-semibold">{title}</h2>
        <p className="mt-1 text-[0.9375rem] text-pretty text-muted">{text}</p>
      </div>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="h-9 shrink-0 rounded-full border border-line-strong px-3.5 text-[0.875rem] font-medium whitespace-nowrap text-muted transition-colors hover:border-ink hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
    >
      {children}
    </button>
  );
}

function RoundCard({
  card,
  index,
  result,
  solved,
  onNavigate,
}: {
  card: SimCard;
  index: number;
  result: SimResult | undefined;
  solved: boolean;
  onNavigate: (route: DeskRoute) => void;
}) {
  const route: DeskRoute = { tab: "simulation", round: card.id };
  return (
    <a
      href={searchFor(route)}
      onClick={(event) => {
        if (!plainClick(event)) return;
        event.preventDefault();
        onNavigate(route);
      }}
      className="dash-rise dash-lift group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-canvas"
      style={{ "--dash-delay": `${Math.min(index + 1, 9) * 55}ms` } as CSSProperties}
    >
      <span className="relative block border-b border-line">
        <RoundArt role={card.role} seed={card.id} />
        {result && result.best >= 0 && (
          <span className="absolute top-3 right-3 rounded-md border border-line bg-canvas/95 px-2 py-1 text-[0.75rem] font-semibold tabular-nums">
            {result.best}/100, {SIM_DECISIONS[result.decision].label.toLowerCase()}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col p-5">
        <span className="text-[0.8125rem] text-muted">{card.company}</span>
        <span className="mt-1 text-[1.1875rem] leading-snug font-semibold text-balance break-words">
          {card.title}
        </span>
        <span className="mt-2 text-[0.9375rem] leading-snug text-pretty text-muted">
          <RichText text={card.hook} />
        </span>
        <span className="mt-4 flex flex-wrap gap-1.5">
          {card.skills.slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="rounded-full border border-line px-2.5 py-1 text-[0.75rem] leading-tight"
            >
              {skill}
            </span>
          ))}
        </span>
        <span className="mt-auto flex items-center justify-between gap-3 pt-5 text-[0.875rem]">
          <span className="text-muted">
            <span className={`font-medium capitalize ${DIFFICULTY_TONE[card.difficulty]}`}>
              {card.difficulty}
            </span>
            , {card.minutes} min{card.code ? "" : ", written"}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-signal">
            {solved ? "Take it again" : "Open"}
            <Arrow />
          </span>
        </span>
      </span>
    </a>
  );
}
