import { targetCompany } from "@witness/content";
import {
  DESK_DEADLINES,
  DESK_FRAMEWORKS,
  DESK_GOALS,
  DESK_HOURS,
  DESK_LEVELS,
  DESK_ROLES,
  SOLVE_LANGUAGES,
  TRACKS,
  type DeskDraft,
  type DeskTrackId,
} from "@witness/shared";
import { useMemo } from "react";
import { DeskPreviewScene, type BoardLine } from "@/features/onboarding/DeskScene";

const labelOf = (options: readonly { id: string; label: string }[], id: string | undefined) =>
  options.find((option) => option.id === id)?.label;

/** The answers so far as short lines for the whiteboard, in the order they're asked. */
function boardLines(draft: DeskDraft): BoardLine[] {
  const lines: BoardLine[] = [];
  const track = draft.track ? TRACKS[draft.track].short : undefined;
  if (track) lines.push({ key: "track", label: "Track", value: track });
  const goal = labelOf(DESK_GOALS, draft.goals?.[0]);
  if (goal) {
    const more = (draft.goals?.length ?? 0) - 1;
    lines.push({ key: "goal", label: "Goal", value: more > 0 ? `${goal} +${more}` : goal });
  }
  const role = labelOf(DESK_ROLES, draft.role);
  if (role) lines.push({ key: "role", label: "Role", value: role });
  const level = labelOf(DESK_LEVELS, draft.level);
  if (level) lines.push({ key: "level", label: "Level", value: level });
  const hours = labelOf(DESK_HOURS, draft.hours);
  if (hours) lines.push({ key: "hours", label: "Time", value: hours.replace(/^About /, "") });
  const deadline = labelOf(DESK_DEADLINES, draft.deadline);
  const framework = labelOf(
    [...DESK_FRAMEWORKS, ...SOLVE_LANGUAGES],
    draft.framework ?? draft.language,
  );
  if (framework)
    lines.push({
      key: "framework",
      label: draft.language ? "Solves in" : "Framework",
      value: framework,
    });
  else if (deadline) lines.push({ key: "deadline", label: "Ready", value: deadline });
  return lines;
}

const OPENING: Record<DeskTrackId, string> = {
  ai_ml: "Neural networks, here I come.",
  data_science: "Data first. Smart.",
  fundamentals: "The basics, properly this time.",
  dsa: "Arrays today, graphs soon.",
  hft: "Fast maths. Faster code.",
};

/** What the student says about the question in front of them, given their answers so far. */
function reaction(step: number, draft: DeskDraft): string {
  switch (step) {
    case 0:
      return draft.track ? OPENING[draft.track] : "Let's begin.";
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
      return draft.framework || draft.language
        ? `${labelOf([...DESK_FRAMEWORKS, ...SOLVE_LANGUAGES], draft.framework ?? draft.language) ?? "That"} sticker goes on the laptop.`
        : "How do I like to learn?";
    default:
      return "My roadmap is ready to build.";
  }
}

/**
 * The desk beside the AI questionnaire: the student's speech bubble over the scene. It changes
 * with each answer, and the student hops when one changes.
 */
export function DeskPreview({
  draft,
  step,
  className = "",
}: {
  draft: DeskDraft;
  step: number;
  className?: string;
}) {
  const board = useMemo(() => boardLines(draft), [draft]);
  const companies = useMemo(
    () =>
      (draft.companies ?? [])
        .map((id) => targetCompany(id)?.name)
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
      <DeskPreviewScene
        answers={draft}
        board={board}
        companies={companies}
        hop={hop}
        title="Your desk, set up from your answers so far"
      />
    </figure>
  );
}
