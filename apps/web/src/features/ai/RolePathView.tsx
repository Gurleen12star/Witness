import { ROLE_PATHS, SIM_CARDS, topicById, type AiTrackState } from "@witness/content";
import { labCard } from "@witness/content/labs";
import { SIM_DECISIONS, SIM_ROLES, type SimRoleId } from "@witness/shared";
import { useState, type CSSProperties, type ReactNode } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Ring } from "@/features/dashboard/parts";
import { RoleScene } from "../sim/RoleScene";
import { simResults } from "../sim/scores";
import { Monogram } from "./cards";
import type { HiringNotes } from "./hiring-store";
import { courseById, courseProgress, doneSets, plainClick, searchFor, type AiRoute } from "./model";
import { Arrow, DoneMark, Meter, ViewHead } from "./parts";
import { readyFor, type Ready } from "./ready";
import { DIFFICULTY_TONE, primaryButton } from "./styles";

/** One role, from its working day to its final loop, with everything on it open to click. */
export function RolePathView({
  role,
  state,
  notes,
  onNotes,
  onNavigate,
}: {
  role: SimRoleId;
  state: AiTrackState;
  notes: HiringNotes;
  onNotes: (notes: HiringNotes) => void;
  onNavigate: (route: AiRoute) => void;
}) {
  const path = ROLE_PATHS[role];
  const info = SIM_ROLES.find((entry) => entry.id === role) ?? SIM_ROLES[0];
  const [results] = useState(simResults);
  const done = doneSets(state);
  const ready = readyFor(role, state, results, notes.said);
  const rounds = SIM_CARDS.filter((card) => card.role === role);
  const next = rounds.find((card) => (results[card.id]?.best ?? -1) < 0) ?? rounds[0];

  return (
    <div className="grid min-w-0 gap-12">
      <div className="grid min-w-0 items-end gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ViewHead
          eyebrow={
            <Go to={{ tab: "hiring" }} onNavigate={onNavigate} className="hover:text-ink">
              All role paths
            </Go>
          }
          title={info.title}
          lead={info.line}
        />
        <div className="sim-card-scene hidden overflow-hidden rounded-2xl border border-line lg:block">
          <RoleScene role={role} seed={`path-${role}`} />
        </div>
      </div>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section
          aria-labelledby="day-h"
          className="dash-rise grid min-w-0 content-start gap-4 rounded-2xl border border-line bg-canvas p-5 sm:p-6"
        >
          <HoverHeading id="day-h" className="text-[1.25rem] font-semibold">
            What fills the days
          </HoverHeading>
          <ul className="grid gap-3">
            {path.day.map((line) => (
              <li key={line} className="flex min-w-0 gap-3 text-[0.9375rem] leading-relaxed">
                <span
                  aria-hidden="true"
                  className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-signal"
                />
                <span className="min-w-0 text-pretty">{line}</span>
              </li>
            ))}
          </ul>
          <p className="rounded-xl bg-surface px-4 py-3 text-[0.9375rem] text-pretty">
            <span className="font-semibold">Often misunderstood.</span> {path.myth}
          </p>
          <div>
            <h3 className="text-[0.875rem] font-semibold">Names you&apos;ll see in adverts</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {path.stack.map((name) => (
                <li
                  key={name}
                  className="rounded-full border border-line px-2.5 py-1 text-[0.8125rem] leading-tight"
                >
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </section>
        <ReadyCard ready={ready} title={info.title}>
          {next && (
            <Go
              to={{ tab: "simulation", round: next.id }}
              onNavigate={onNavigate}
              className={`${primaryButton} group w-full`}
            >
              {ready.total >= 80 ? "Keep warm with a round" : "Take the next round"}
              <Arrow />
            </Go>
          )}
        </ReadyCard>
      </div>

      <section aria-labelledby="road-h" className="grid min-w-0 gap-6">
        <div>
          <HoverHeading id="road-h" className="text-[1.5rem] font-semibold tracking-[-0.01em]">
            The road, in order
          </HoverHeading>
          <p className="mt-1 max-w-[62ch] text-[0.9375rem] text-muted">
            Skip what you know. Each stop names the courses, the Lab modules where you see it move,
            and the questions it answers in an interview.
          </p>
        </div>
        <ol className="path-road grid min-w-0">
          {path.steps.map((step, i) => {
            const courses = step.courses.flatMap((id) => {
              const course = courseById(id);
              return course ? [{ course, progress: courseProgress(course, done) }] : [];
            });
            const counted = courses.filter((entry) => entry.progress.total > 0);
            const share = counted.length
              ? counted.reduce((sum, entry) => sum + entry.progress.share, 0) / counted.length
              : 0;
            return (
              <li
                key={step.title}
                className="path-stop relative grid min-w-0 grid-cols-[2.75rem_minmax(0,1fr)] gap-x-4 pb-10 last:pb-0 sm:gap-x-6"
                style={{ "--i": i } as CSSProperties}
              >
                <span
                  className={`path-mark z-10 grid size-11 place-items-center rounded-full border-2 bg-canvas text-[1rem] font-semibold tabular-nums ${share === 1 ? "border-success text-success" : share > 0 ? "border-signal text-signal" : "border-line-strong text-ink"}`}
                >
                  {i + 1}
                </span>
                <div className="grid min-w-0 gap-4">
                  <div>
                    <h3 className="text-[1.1875rem] leading-snug font-semibold text-balance">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-[0.9375rem] text-pretty text-muted">{step.why}</p>
                  </div>
                  <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
                    {courses.map(({ course, progress }) => (
                      <li key={course.id} className="min-w-0">
                        <Go
                          to={{ tab: "learn", course: course.id as AiRoute["course"] }}
                          onNavigate={onNavigate}
                          className="dash-lift flex min-w-0 items-center gap-3 rounded-xl border border-line bg-canvas p-3"
                        >
                          <Monogram id={course.id} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[0.9375rem] font-medium">
                              {course.title}
                            </span>
                            <span className="mt-1.5 block">
                              {progress.total > 0 ? (
                                <Meter share={progress.share} label={`${course.title} done`} />
                              ) : (
                                <span className="text-[0.8125rem] text-muted">
                                  Being written. Use the Lab modules here meanwhile.
                                </span>
                              )}
                            </span>
                          </span>
                        </Go>
                      </li>
                    ))}
                  </ul>
                  {(step.labs.length > 0 || step.topics.length > 0) && (
                    <div className="flex min-w-0 flex-wrap gap-2">
                      {step.labs.map((id) => {
                        const lab = labCard(id);
                        const seen = state.progress.labs.includes(id);
                        return lab ? (
                          <Go
                            key={id}
                            to={{ tab: "lab", lab: id }}
                            onNavigate={onNavigate}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink ${seen ? "border-success/50 bg-success-soft" : "border-line-strong"}`}
                          >
                            <span className="text-muted">Lab</span> {lab.title}
                          </Go>
                        ) : null;
                      })}
                      {step.topics.map((id) => {
                        const topic = topicById(id);
                        return topic ? (
                          <Go
                            key={id}
                            to={{ tab: "hiring", topic: id }}
                            onNavigate={onNavigate}
                            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink"
                          >
                            <span className="text-muted">Questions</span> {topic.title}
                          </Go>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="rounds-h" className="grid min-w-0 gap-5">
        <HoverHeading id="rounds-h" className="text-[1.5rem] font-semibold tracking-[-0.01em]">
          The rounds to expect
        </HoverHeading>
        <ol className="round-rail grid min-w-0 gap-4 md:auto-cols-fr md:grid-flow-col">
          {path.rounds.map((round, i) => (
            <li
              key={round.name}
              className="dash-rise relative min-w-0 rounded-2xl border border-line bg-canvas p-5"
              style={{ "--dash-delay": `${i * 90}ms` } as CSSProperties}
            >
              <span className="round-dot" aria-hidden="true" />
              <p className="text-[0.8125rem] text-muted">Round {i + 1}</p>
              <h3 className="mt-1 text-[1rem] leading-snug font-semibold text-balance">
                {round.name}
              </h3>
              <p className="mt-2 text-[0.875rem] text-pretty text-muted">{round.what}</p>
            </li>
          ))}
        </ol>
        <p className="text-[0.8125rem] text-muted">
          Companies differ, and change their process every season. These are the rounds this role
          usually has, not a promise.
        </p>
        <ul className="grid min-w-0 gap-3">
          {rounds.map((card) => {
            const result = results[card.id];
            return (
              <li key={card.id} className="min-w-0">
                <Go
                  to={{ tab: "simulation", round: card.id }}
                  onNavigate={onNavigate}
                  className="dash-lift group flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-canvas px-4 py-3.5"
                >
                  <span className="min-w-0 flex-1 basis-56">
                    <span className="block font-semibold break-words">{card.title}</span>
                    <span className="block text-[0.8125rem] text-muted">
                      {card.company},{" "}
                      <span className={DIFFICULTY_TONE[card.difficulty]}>{card.difficulty}</span>,{" "}
                      {card.minutes} minutes
                    </span>
                  </span>
                  <span className="text-[0.875rem] font-medium tabular-nums">
                    {result && result.best >= 0
                      ? `${result.best}/100, ${SIM_DECISIONS[result.decision].label.toLowerCase()}`
                      : "Not taken yet"}
                  </span>
                  <span className="text-signal">
                    <Arrow />
                  </span>
                </Go>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid min-w-0 gap-5 lg:grid-cols-2">
        <section
          aria-labelledby="proof-h"
          className="grid min-w-0 content-start gap-4 rounded-2xl border border-line bg-canvas p-5 sm:p-6"
        >
          <HoverHeading id="proof-h" className="text-[1.25rem] font-semibold">
            Two projects that prove it
          </HoverHeading>
          <ul className="grid gap-4">
            {path.projects.map((project) => (
              <li key={project.title} className="border-l-2 border-signal pl-4">
                <h3 className="font-semibold">{project.title}</h3>
                <p className="mt-0.5 text-[0.9375rem] text-pretty text-muted">{project.proves}</p>
              </li>
            ))}
          </ul>
        </section>
        <section
          aria-labelledby="final-h"
          className="grid min-w-0 content-start gap-4 rounded-2xl border border-signal/40 bg-signal-soft p-5 sm:p-6"
        >
          <div>
            <HoverHeading id="final-h" className="text-[1.25rem] font-semibold">
              Before you apply
            </HoverHeading>
            <p className="mt-1 text-[0.9375rem]">
              Say each answer aloud in under two minutes. Tick it only if you&apos;d be happy to be
              asked tomorrow.
            </p>
          </div>
          <ul className="grid gap-2.5">
            {path.final.map((question, i) => {
              const id = `${role}-${i}`;
              const on = notes.said.includes(id);
              return (
                <li key={question}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() =>
                      onNotes({
                        ...notes,
                        said: on ? notes.said.filter((entry) => entry !== id) : [...notes.said, id],
                      })
                    }
                    className="flex w-full min-w-0 items-start gap-3 rounded-xl border border-line bg-canvas px-4 py-3 text-left transition-colors hover:border-line-strong"
                  >
                    <span aria-hidden="true" className="mt-0.5">
                      <DoneMark done={on} label="" />
                    </span>
                    <span className="min-w-0 text-[0.9375rem] text-pretty">{question}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** The ready score with what it's made of, so it's clear what would move it. */
export function ReadyCard({
  ready,
  title,
  children,
}: {
  ready: Ready;
  title: string;
  children?: ReactNode;
}) {
  return (
    <section
      aria-label={`How ready you are for ${title}`}
      className="dash-rise flex min-w-0 flex-col gap-5 rounded-2xl border border-line bg-canvas p-5 [--dash-delay:120ms] sm:p-6"
    >
      <div className="flex items-center gap-4">
        <Ring share={ready.total / 100} size={84} label={`Ready for ${title}`} />
        <div className="min-w-0">
          <p className="text-[1.25rem] leading-tight font-semibold">{ready.word}</p>
          <p className="mt-1 text-[0.875rem] text-muted">{ready.total} of 100 points</p>
        </div>
      </div>
      <ul className="grid gap-3.5">
        {ready.parts.map((part) => (
          <li key={part.id} className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-[0.875rem]">
              <span className="font-medium">{part.label}</span>
              <span className="text-muted tabular-nums">
                {part.points}/{part.max}
              </span>
            </div>
            <Meter share={part.points / part.max} label={part.label} />
            <span className="text-[0.8125rem] text-muted">{part.note}</span>
          </li>
        ))}
      </ul>
      {children && <div className="mt-auto">{children}</div>}
    </section>
  );
}

/** A link within this page: a real address, moved to without a reload. */
export function Go({
  to,
  onNavigate,
  className,
  children,
}: {
  to: AiRoute;
  onNavigate: (route: AiRoute) => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <a
      href={searchFor(to)}
      onClick={(event) => {
        if (!plainClick(event)) return;
        event.preventDefault();
        onNavigate(to);
      }}
      className={className}
    >
      {children}
    </a>
  );
}
