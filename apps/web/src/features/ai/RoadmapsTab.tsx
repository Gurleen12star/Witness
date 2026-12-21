import { topicById } from "@witness/content";
import { TRACKS, type AiDraft } from "@witness/shared";
import { useState } from "react";
import type { AiRoute } from "./model";
import { PlanCourses } from "./PlanView";
import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { Tag, ViewHead } from "./parts";
import { primaryButton } from "./styles";
import { ROADMAPS, draftOf, planOf, roadmapById, type Roadmap } from "./roadmaps";

/** Ready-made roadmaps: by goal (internship, GATE, higher studies) and by role, with variants. */
export function RoadmapsTab({
  roadmap,
  onNavigate,
  onUse,
}: {
  roadmap: string | undefined;
  onNavigate: (route: AiRoute) => void;
  onUse: (draft: AiDraft) => void;
}) {
  const open = roadmap ? roadmapById(roadmap) : undefined;
  const [kind, setKind] = useState<"goal" | "role">("goal");
  if (open) return <RoadmapView roadmap={open} onNavigate={onNavigate} onUse={onUse} />;
  const list = ROADMAPS.filter((r) => r.kind === kind);
  return (
    <div className="grid min-w-0 gap-6">
      <ViewHead
        title="Roadmaps"
        lead="Start from a goal or a role. Any roadmap can become your plan, and you can tune it after."
      />
      <div
        role="tablist"
        aria-label="Kind of roadmap"
        className="flex w-fit gap-1 rounded-lg border border-line bg-surface p-0.5"
      >
        {(["goal", "role"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={kind === k}
            onClick={() => setKind(k)}
            className={`h-8 rounded-md px-3 text-[0.8125rem] font-medium transition-colors ${kind === k ? "bg-canvas text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-muted hover:text-ink"}`}
          >
            {k === "goal" ? "By goal" : "By role"}
          </button>
        ))}
      </div>
      <ul key={kind} className="glow-grid grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((r, i) => {
          const plan = planOf(r);
          return (
            <GlowCard
              as="li"
              key={r.id}
              style={{ "--i": i } as React.CSSProperties}
              className="ai-rise min-w-0 rounded-2xl border border-line bg-canvas hover:border-line-strong"
            >
              <button
                type="button"
                onClick={() => onNavigate({ tab: "roadmaps", roadmap: r.id })}
                className={"grid h-full w-full gap-2 rounded-2xl p-4 text-left sm:p-5"}
              >
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <Tag>{TRACKS[r.answers.track].label}</Tag>
                  <Tag tone="signal">{plan.courses.length} courses</Tag>
                </span>
                <span className="font-semibold break-words" data-title-bounds>
                  <GlowTitle text={r.title} />
                </span>
                <span className="line-clamp-2 text-[0.8125rem] text-muted">{r.blurb}</span>
                <span className="mt-auto text-[0.75rem] text-muted tabular-nums">
                  About {plan.totalHours} hours{plan.deadlineWeeks ? `, ${plan.weeks} weeks` : ""}
                </span>
              </button>
            </GlowCard>
          );
        })}
      </ul>
    </div>
  );
}

function RoadmapView({
  roadmap,
  onNavigate,
  onUse,
}: {
  roadmap: Roadmap;
  onNavigate: (route: AiRoute) => void;
  onUse: (draft: AiDraft) => void;
}) {
  const plan = planOf(roadmap);
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        eyebrow={
          <button
            type="button"
            className="font-medium hover:text-ink"
            onClick={() => onNavigate({ tab: "roadmaps" })}
          >
            ← All roadmaps
          </button>
        }
        title={roadmap.title}
        lead={roadmap.blurb}
        action={
          <button type="button" className={primaryButton} onClick={() => onUse(draftOf(roadmap))}>
            Use this roadmap
          </button>
        }
      />
      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-label="Courses" className="min-w-0">
          <h2 className="mb-3 text-[1.0625rem] font-semibold">
            {plan.courses.length} courses, about {plan.totalHours} hours
          </h2>
          <PlanCourses plan={plan} onOpen={(course) => onNavigate({ tab: "learn", course })} />
        </section>
        <aside className="grid min-w-0 content-start gap-6">
          <section aria-label="Interview topics" className="grid gap-2">
            <h2 className="text-[1.0625rem] font-semibold">Interview topics to master</h2>
            <div className="flex flex-wrap gap-1.5">
              {roadmap.topics.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate({ tab: "interview", topic: id })}
                  className="h-8 rounded-full border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink"
                >
                  {topicById(id)?.title ?? id}
                </button>
              ))}
            </div>
          </section>
          <section aria-label="Notes" className="grid gap-2">
            <h2 className="text-[1.0625rem] font-semibold">Along the way</h2>
            <ul className="grid gap-2">
              {roadmap.notes.map((note) => (
                <li key={note} className="rounded-xl border border-line px-3 py-2 text-[0.875rem]">
                  {note}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
