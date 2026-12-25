import {
  DRILLS,
  DRILL_TOPICS,
  drillById,
  rngOf,
  type Drill,
  type DrillTopic,
} from "@witness/content/drills";
import { useMemo, useState, type CSSProperties } from "react";
import { BugCard, ChoiceCard, HandCard } from "./DrillParts";
import { loadDrills, noteDrill } from "./drills-store";
import type { DeskRoute } from "./model";
import { Arrow, DoneMark, ViewHead } from "./parts";
import { Go } from "./RolePathView";
import { primaryButton, quietButton } from "./styles";

const KINDS = {
  hand: {
    title: "By Hand",
    line: "New numbers each time. Paper and pencil, then type the answer.",
  },
  bug: {
    title: "Fix the Model",
    line: "It runs, and it's wrong. Find the line, then choose the repair.",
  },
  graph: { title: "Read the Graph", line: "One picture, one decision, as in a real meeting." },
  concept: { title: "Quick Questions", line: "The ideas interviewers check in one sentence." },
} as const;
type Kind = keyof typeof KINDS;

/** Short questions, marked at once: worked by hand, read from a graph, or answered from understanding. */
export function DrillsView({
  drill,
  onNavigate,
}: {
  drill: string | undefined;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [topic, setTopic] = useState<DrillTopic | "all">("all");
  const [notes, setNotes] = useState(loadDrills);
  const open = drill ? drillById(drill) : undefined;
  if (open)
    return (
      <OneDrill
        key={open.id}
        drill={open}
        onMark={(right) => setNotes(noteDrill(open.id, right))}
        onNavigate={onNavigate}
      />
    );
  const got = DRILLS.filter((entry) => (notes.drills[entry.id]?.right ?? 0) > 0).length;
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title="Drills"
        lead={`${DRILLS.length} short questions, marked the moment you answer. ${got} answered right so far.`}
      />
      <div role="group" aria-label="Topic" className="flex min-w-0 flex-wrap gap-2">
        {[["all", "All topics"] as const, ...Object.entries(DRILL_TOPICS)].map(([id, title]) => (
          <button
            key={id}
            type="button"
            aria-pressed={topic === id}
            onClick={() => setTopic(id as DrillTopic | "all")}
            className="h-9 rounded-full border border-line-strong px-3.5 text-[0.875rem] font-medium text-muted transition-colors hover:border-ink hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
          >
            {title}
          </button>
        ))}
      </div>
      {(Object.keys(KINDS) as Kind[]).map((kind) => {
        const list = DRILLS.filter(
          (entry) => entry.kind === kind && (topic === "all" || entry.topic === topic),
        );
        if (!list.length) return null;
        return (
          <section key={kind} aria-label={KINDS[kind].title} className="grid min-w-0 gap-4">
            <div>
              <h2 className="text-[1.375rem] font-semibold tracking-[-0.01em]">
                {KINDS[kind].title}
              </h2>
              <p className="mt-1 text-[0.9375rem] text-muted">{KINDS[kind].line}</p>
            </div>
            <ul className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((entry, i) => {
                const note = notes.drills[entry.id];
                return (
                  <li key={entry.id} className="min-w-0">
                    <Go
                      to={{ tab: "practice", view: "drills", drill: entry.id }}
                      onNavigate={onNavigate}
                      className="dash-rise dash-lift group flex h-full min-w-0 items-center gap-3.5 rounded-xl border border-line bg-canvas px-4 py-3.5"
                    >
                      <DoneMark
                        done={Boolean(note?.right)}
                        label={note?.right ? "Answered right" : "Not yet"}
                      />
                      <span
                        className="min-w-0 flex-1"
                        style={{ "--dash-delay": `${Math.min(i, 8) * 40}ms` } as CSSProperties}
                      >
                        <span className="block font-medium break-words">{entry.title}</span>
                        <span className="block text-[0.8125rem] text-muted">
                          {DRILL_TOPICS[entry.topic]}
                          {note && note.tries > 1 ? `, ${note.right} of ${note.tries} right` : ""}
                        </span>
                      </span>
                      <span className="text-signal opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                        <Arrow />
                      </span>
                    </Go>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function OneDrill({
  drill,
  onMark,
  onNavigate,
}: {
  drill: Drill;
  onMark: (right: boolean) => void;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const question = useMemo(
    () => (drill.kind === "hand" ? drill.make(rngOf(seed)) : null),
    [drill, seed],
  );
  const same = DRILLS.filter((entry) => entry.kind === drill.kind);
  const next = same[(same.indexOf(drill) + 1) % same.length];
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        eyebrow={
          <Go
            to={{ tab: "practice", view: "drills" }}
            onNavigate={onNavigate}
            className="hover:text-ink"
          >
            All drills
          </Go>
        }
        title={drill.title}
        lead={`${DRILL_TOPICS[drill.topic]}. ${KINDS[drill.kind].line}`}
      />
      <section
        aria-label="The question"
        className={`dash-rise min-w-0 rounded-2xl border border-line bg-canvas p-5 sm:p-7 ${drill.kind === "graph" ? "" : "max-w-[46rem]"}`}
      >
        {question ? (
          <HandCard
            key={seed}
            question={question}
            onMark={onMark}
            again={() => setSeed(Math.floor(Math.random() * 1e9))}
          />
        ) : drill.kind === "bug" ? (
          <BugCard drill={drill} onMark={onMark} />
        ) : drill.kind !== "hand" ? (
          <ChoiceCard drill={drill} onMark={onMark} />
        ) : null}
      </section>
      {next && (
        <div className="flex flex-wrap gap-3">
          <Go
            to={{ tab: "practice", view: "drills", drill: next.id }}
            onNavigate={onNavigate}
            className={`${primaryButton} group`}
          >
            Next: {next.title}
            <Arrow />
          </Go>
          <Go
            to={{ tab: "practice", view: "drills" }}
            onNavigate={onNavigate}
            className={quietButton}
          >
            Back to all drills
          </Go>
        </div>
      )}
    </div>
  );
}
