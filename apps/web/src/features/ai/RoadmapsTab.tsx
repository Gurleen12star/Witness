import { topicById } from "@witness/content";
import { TRACKS, type AiDraft } from "@witness/shared";
import { useState } from "react";
import { PlanCourses } from "./PlanView";
import type { AiTrackState } from "@witness/content";
import { RoadCard } from "./cards";
import { courseById, courseProgress, doneSets, type AiRoute } from "./model";
import { ViewHead } from "./parts";
import { primaryButton } from "./styles";
import { ROADMAPS, draftOf, planOf, roadmapById, type Roadmap } from "./roadmaps";

/** Ready-made roadmaps: by goal (internship, GATE, higher studies) and by role, with variants. */
export function RoadmapsTab({
  state,
  roadmap,
  onNavigate,
  onUse,
}: {
  state: AiTrackState;
  roadmap: string | undefined;
  onNavigate: (route: AiRoute) => void;
  onUse: (draft: AiDraft) => void;
}) {
  const open = roadmap ? roadmapById(roadmap) : undefined;
  const [kind, setKind] = useState<"goal" | "role">("goal");
  if (open) return <RoadmapView roadmap={open} onNavigate={onNavigate} onUse={onUse} />;
  const list = ROADMAPS.filter((r) => r.kind === kind);
  const done = doneSets(state);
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
      <ul key={kind} className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {list.map((r, i) => {
          const plan = planOf(r);
          const titles = plan.courses.map((c) => c.title);
          return (
            <li key={r.id} className="min-w-0">
              <RoadCard
                id={r.id}
                title={r.title}
                tagline={r.blurb}
                courses={
                  titles.length > 6 ? [...titles.slice(0, 5), `+${titles.length - 5} more`] : titles
                }
                share={progressOf(
                  plan.courses.map((c) => c.id),
                  done,
                )}
                index={i}
                badge={r.kind === "goal" ? "GOAL" : TRACKS[r.answers.track].short}
                facts={[
                  `${plan.courses.length} courses`,
                  `About ${plan.totalHours} hours`,
                  TRACKS[r.answers.track].label,
                ]}
                onOpen={() => onNavigate({ tab: "roadmaps", roadmap: r.id })}
              />
            </li>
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

/** How far the student is along a roadmap: the average progress of its written courses. */
function progressOf(ids: string[], done: ReturnType<typeof doneSets>): number {
  const shares = ids.flatMap((id) => {
    const course = courseById(id as Parameters<typeof courseById>[0]);
    if (!course) return [];
    const p = courseProgress(course, done);
    return p.total ? [p.share] : [];
  });
  return shares.length ? shares.reduce((sum, v) => sum + v, 0) / shares.length : 0;
}
