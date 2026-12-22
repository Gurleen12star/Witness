import { COMPANY_SHEETS } from "@witness/content";
import {
  AI_DEADLINES,
  AI_FRAMEWORKS,
  AI_GOALS,
  AI_HOURS,
  AI_LEVELS,
  AI_ROLES,
  TRACKS,
  type AiDraft,
} from "@witness/shared";
import { useMemo } from "react";
import { AiDeskScene, type BoardLine } from "@/features/onboarding/DeskScene";

const labelOf = (options: readonly { id: string; label: string }[], id: string | undefined) =>
  options.find((option) => option.id === id)?.label;

/** The answers so far as short lines for the whiteboard, in the order they're asked. */
function boardLines(draft: AiDraft): BoardLine[] {
  const lines: BoardLine[] = [];
  const track = draft.track ? TRACKS[draft.track].short : undefined;
  if (track) lines.push({ key: "track", label: "Track", value: track });
  const goal = labelOf(AI_GOALS, draft.goals?.[0]);
  if (goal) {
    const more = (draft.goals?.length ?? 0) - 1;
    lines.push({ key: "goal", label: "Goal", value: more > 0 ? `${goal} +${more}` : goal });
  }
  const role = labelOf(AI_ROLES, draft.role);
  if (role) lines.push({ key: "role", label: "Role", value: role });
  const level = labelOf(AI_LEVELS, draft.level);
  if (level) lines.push({ key: "level", label: "Level", value: level });
  const hours = labelOf(AI_HOURS, draft.hours);
  if (hours) lines.push({ key: "hours", label: "Time", value: hours.replace(/^About /, "") });
  const deadline = labelOf(AI_DEADLINES, draft.deadline);
  const framework = labelOf(AI_FRAMEWORKS, draft.framework);
  if (framework) lines.push({ key: "framework", label: "Framework", value: framework });
  else if (deadline) lines.push({ key: "deadline", label: "Ready", value: deadline });
  return lines;
}

/** What the student says about the question in front of them, given their answers so far. */
function reaction(step: number, draft: AiDraft): string {
  switch (step) {
    case 0:
      return draft.track === "ai_ml"
        ? "Neural networks, here I come."
        : draft.track
          ? "Data first. Smart."
          : "Data science or AI? Let's pick.";
    case 1:
      return draft.goals?.includes("company")
        ? "Which companies? I'll put them on sticky notes."
        : draft.goals?.length
          ? "That goes on the board."
          : "What am I aiming for?";
    case 2:
      return draft.role ? "That's the job title I want." : "Which role fits me?";
    case 3:
      return draft.level === "strong"
        ? "I've shipped things. Skip the basics."
        : draft.level === "new"
          ? "Starting fresh, and that's fine."
          : draft.level
            ? "I know a bit already."
            : "How far along am I, honestly?";
    case 4:
      return "Where should I begin?";
    case 5:
      return draft.hours && draft.deadline
        ? "Clock and calendar set."
        : "How much time can I give it?";
    case 6:
      return draft.framework
        ? `${labelOf(AI_FRAMEWORKS, draft.framework) ?? "That"} sticker goes on the laptop.`
        : "How do I like to learn?";
    default:
      return "My roadmap is ready to build.";
  }
}

/**
 * The desk beside the AI questionnaire: the student's speech bubble over the scene. It changes
 * with each answer, and the student hops when one changes.
 */
export function AiDesk({
  draft,
  step,
  className = "",
}: {
  draft: AiDraft;
  step: number;
  className?: string;
}) {
  const board = useMemo(() => boardLines(draft), [draft]);
  const companies = useMemo(
    () =>
      (draft.companies ?? [])
        .map((id) => COMPANY_SHEETS.find((sheet) => sheet.id === id)?.name)
        .filter((name): name is string => Boolean(name)),
    [draft.companies],
  );
  // A number that changes with every answer, so the student hops once per change.
  const hop = useMemo(() => {
    let hash = 0;
    for (const char of JSON.stringify(draft)) hash = (hash * 31 + char.charCodeAt(0)) | 0;
    return hash;
  }, [draft]);
  const says = reaction(step, draft);
  return (
    <figure className={`rounded-2xl border border-line bg-canvas/95 p-4 ${className}`}>
      <figcaption className="relative">
        <p
          key={says}
          className="desk-bubble relative inline-block max-w-full rounded-2xl rounded-bl-sm border border-line-strong bg-canvas px-3.5 py-2 text-[0.875rem] leading-snug font-medium text-ink"
        >
          {says}
        </p>
      </figcaption>
      <AiDeskScene
        answers={draft}
        board={board}
        companies={companies}
        hop={hop}
        title="Your desk, set up from your answers so far"
      />
    </figure>
  );
}
