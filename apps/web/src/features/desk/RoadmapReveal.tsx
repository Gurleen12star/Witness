import { COMPANY_SHEETS } from "@witness/content";
import { TRACKS, type DeskAnswers, type DeskCourseId, type DeskPlan } from "@witness/shared";
import { useMemo, useState } from "react";
import { CountUp } from "@/features/dashboard/charts";
import { Panel } from "@/features/dashboard/parts";
import { Words } from "@/features/dashboard/Words";
import { Robot } from "@/components/witty/WittyPop";
import { planWeeks } from "./model";
import { PathFlow } from "./PathFlow";
import { PlanCourses } from "./PlanView";
import { Tag } from "./parts";
import { primaryButton } from "./styles";

/**
 * The roadmap the questionnaire made, shown once before the dashboard: the path puts itself
 * together, and below it stands why each course is in it and how long it takes.
 */
export function RoadmapReveal({
  plan,
  answers,
  onContinue,
}: {
  plan: DeskPlan;
  answers: DeskAnswers;
  onContinue: () => void;
}) {
  const companies = answers.companies
    .map((id) => COMPANY_SHEETS.find((sheet) => sheet.id === id)?.name)
    .filter((name): name is string => Boolean(name));
  const steps = useMemo(() => planWeeks(plan), [plan]);
  const [picked, setPicked] = useState<DeskCourseId | null>(null);
  const checks = plan.courses.filter((c) => c.pace === "check").length;
  return (
    <div className="mx-auto grid w-full max-w-[60rem] min-w-0 gap-6">
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-[40rem]">
          <p className="dash-rise text-[0.875rem] text-muted">{TRACKS[plan.track].label}</p>
          <h1
            tabIndex={-1}
            data-view-heading
            aria-label="Your roadmap is ready"
            className="mt-1 text-[2rem] leading-tight font-semibold tracking-[-0.025em] outline-none sm:text-[2.5rem]"
          >
            <Words text="Your roadmap is ready" />
          </h1>
          <span aria-hidden="true" className="fx-underline mt-2.5" />
          <p className="dash-rise mt-3 text-[0.9375rem] text-muted [--dash-delay:220ms]">
            {answers.start === "witness"
              ? "Witness chose it from your role, goals, companies, level, timeline and framework."
              : "Built from your answers. You can change it any time from the dashboard."}
          </p>
        </div>
        <span className="witty-pop-passed hidden sm:block" aria-hidden="true">
          <Robot kind="passed" />
        </span>
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Courses" value={plan.courses.length} delay={1} />
        <Stat label="Weeks" value={plan.weeks} delay={2} />
        <Stat label="Hours a week" value={plan.hoursPerWeek} delay={3} />
        <Stat label="Skippable with a check" value={checks} delay={4} />
      </div>

      {plan.pace.status === "tight" && (
        <p className="dash-rise rounded-xl border border-signal/40 bg-signal-soft px-4 py-3 text-[0.9375rem]">
          Your deadline is tight: this needs about {plan.pace.hoursNeeded} hours a week. Checks let
          you skip what you know, so start with those.
        </p>
      )}

      <Panel className="p-5 sm:p-6" delay={5} label="Your path">
        <h2 className="mb-4 text-[1.125rem] font-semibold">Your path, step by step</h2>
        <PathFlow
          building
          label="Your courses as a workflow"
          courses={steps.map((step) => ({
            id: step.id,
            title: step.title,
            note: step.from === step.to ? `Week ${step.from}` : `Weeks ${step.from} to ${step.to}`,
            tag:
              step.pace === "check"
                ? "Quick check"
                : step.pace === "refresher"
                  ? "Refresher"
                  : null,
            share: 0,
          }))}
          start={plan.startCourse}
          picked={picked}
          onPick={setPicked}
          goal={{
            title: `Ready to apply by week ${steps.at(-1)?.to ?? plan.weeks}`,
            note: "A project, then timed rounds",
            onOpen: onContinue,
          }}
        />
      </Panel>

      <Panel className="p-5 sm:p-6" delay={6} label="The courses">
        <div className="mb-4 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <h2 className="text-[1.125rem] font-semibold">In order, with the reason for each</h2>
          {companies.length > 0 && (
            <span className="flex flex-wrap gap-1.5">
              {companies.map((name) => (
                <Tag key={name} tone="signal">
                  {name}
                </Tag>
              ))}
            </span>
          )}
        </div>
        <PlanCourses plan={plan} />
      </Panel>

      <div className="dash-rise flex flex-wrap items-center justify-end gap-3 [--dash-delay:420ms]">
        <span className="text-[0.875rem] text-muted">Your first lesson is waiting.</span>
        <button type="button" className={primaryButton} onClick={onContinue}>
          Go to my dashboard
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, delay }: { label: string; value: number; delay: number }) {
  return (
    <Panel className="min-w-0 p-4" delay={delay} as="div">
      <p className="truncate text-[0.8125rem] text-muted">{label}</p>
      <p className="mt-1 font-mono text-[1.75rem] font-semibold tabular-nums">
        <CountUp value={value} />
      </p>
    </Panel>
  );
}
