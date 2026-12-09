import type { Workspace } from "@witness/content";
import { BACKENDS, DATABASES, FRONTENDS, labelOf, LEVELS, TARGETS } from "@witness/shared";

/** How the questionnaire set the courses up, so a student can see their answers at work. */
export function SetupCard({ workspace }: { workspace: Workspace }) {
  const { setup, stack } = workspace;
  const level = LEVELS[setup.level];
  const target = TARGETS.find((entry) => entry.id === setup.target);
  return (
    <section
      aria-label="Your setup"
      className="mx-1 mb-3 rounded-xl border border-line bg-surface p-3 text-[0.8125rem]"
    >
      <p className="font-semibold text-ink">{level.label} level</p>
      <p className="mt-0.5 text-muted">{level.description}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-muted">Aiming for</dt>
        <dd className="min-w-0 break-words text-ink">{target?.label ?? "Keeping options open"}</dd>
        <dt className="text-muted">Your stack</dt>
        <dd className="min-w-0 break-words text-ink">
          {labelOf(FRONTENDS, stack.frontend)}, {labelOf(BACKENDS, stack.backend)},{" "}
          {labelOf(DATABASES, stack.database)}
        </dd>
        <dt className="text-muted">Each day</dt>
        <dd className="text-ink">{setup.dailyMinutes} minutes</dd>
      </dl>
    </section>
  );
}
