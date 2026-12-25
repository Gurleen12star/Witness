import type { ProfileChanges } from "@witness/content";
import {
  BACKENDS,
  DATABASES,
  FRONTENDS,
  LEARNING_TRACKS,
  type Backend,
  type Database,
  type Frontend,
  type Stack,
} from "@witness/shared";
import { useId, useState, type FormEvent } from "react";
import { deskHref } from "@/features/desk/desk-home";
import { LearnError } from "@/features/workspace/source";
import type { DashboardData } from "./DashboardPage";
import { usePassedRounds } from "@/features/profile/passed-rounds";
import { ProfilePage } from "@/features/profile/ProfilePage";
import { courseState, reportOf, type Route } from "./model";
import { Panel } from "./parts";

type Props = {
  data: DashboardData;
  onSave: (changes: ProfileChanges) => Promise<void>;
  onChangeStack: (stack: Stack) => Promise<void>;
  onNavigate: (route: Route) => void;
};

const label = <T extends string>(options: readonly { id: T; label: string }[], id: T) =>
  options.find((option) => option.id === id)?.label ?? id;

/** The Profile tab of the full stack track. */
export function ProfileTab({ data, onSave, onChangeStack, onNavigate }: Props) {
  const { progress } = data.workspace;
  const proven = data.catalog.courses
    .map((course) => {
      const { share, lessonsDone, tasksDone } = courseState(course, progress);
      return { title: course.title, share, done: lessonsDone + tasksDone };
    })
    .filter((course) => course.done > 0)
    .sort((a, b) => b.share - a.share);
  const interviews = usePassedRounds("witness-hiring", () =>
    import("@witness/content").then(({ HIRING }) => HIRING),
  );
  const hard = data.practice.problems.filter(
    (problem) => problem.difficulty === "hard" && progress.tasks[problem.id]?.solved,
  ).length;
  return (
    <ProfilePage
      profile={data.profile}
      attendance={data.attendance}
      report={reportOf(progress)}
      hard={hard}
      proven={proven}
      interviews={interviews}
      plan={<PlanPanel data={data} onChangeStack={onChangeStack} />}
      onSave={onSave}
      onProgress={() => onNavigate({ tab: "progress", course: null, practiceCourse: null })}
    />
  );
}

/** The track and stack, and the stack can be changed here: progress on every course is kept. */
function PlanPanel({
  data,
  onChangeStack,
}: {
  data: DashboardData;
  onChangeStack: (stack: Stack) => Promise<void>;
}) {
  const { plan } = data.profile;
  const stack = plan?.stack ?? data.workspace.stack;
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Stack>(stack);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const id = useId();
  const same =
    choice.frontend === stack.frontend &&
    choice.backend === stack.backend &&
    choice.database === stack.database;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (same) return setOpen(false);
    setBusy(true);
    setMessage(null);
    try {
      await onChangeStack(choice);
      setOpen(false);
      setMessage({
        tone: "ok",
        text: "Your stack is changed. Your Learn tab and course map follow it now.",
      });
    } catch (error) {
      setMessage({
        tone: "error",
        text: error instanceof LearnError ? error.message : "Your stack wasn't changed. Try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  const select = <T extends string>(
    key: keyof Stack,
    title: string,
    options: readonly { id: T; label: string }[],
  ) => (
    <div>
      <label htmlFor={`${id}-${key}`} className="text-[0.8125rem] font-medium">
        {title}
      </label>
      <select
        id={`${id}-${key}`}
        value={choice[key]}
        onChange={(event) => setChoice((current) => ({ ...current, [key]: event.target.value }))}
        className="mt-1.5 h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] focus:border-ink focus:outline-none"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <Panel className="p-5 sm:p-6" delay={2} label="Your plan">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[1.0625rem] font-semibold">Your plan</h2>
          <p className="mt-1 text-[0.875rem] text-muted">
            {plan?.decided
              ? "Witness picked this stack from your answers."
              : "You picked this stack."}
          </p>
        </div>
        {!open && (
          <button
            type="button"
            onClick={() => {
              setChoice(stack);
              setOpen(true);
              setMessage(null);
            }}
            className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3.5 text-[0.875rem] font-medium transition-colors hover:border-ink hover:bg-surface"
          >
            Change stack
          </button>
        )}
      </div>

      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-[0.8125rem] text-muted">Track</dt>
          <dd className="mt-1 text-[0.9375rem] font-medium">Full stack web development</dd>
        </div>
        <div>
          <dt className="text-[0.8125rem] text-muted">Stack</dt>
          <dd className="mt-1 text-[0.9375rem] font-medium">
            {label(FRONTENDS, stack.frontend as Frontend)},{" "}
            {label(BACKENDS, stack.backend as Backend)},{" "}
            {label(DATABASES, stack.database as Database)}
          </dd>
        </div>
      </dl>

      {open && (
        <form
          onSubmit={(event) => void save(event)}
          className="dash-rise mt-5 grid gap-3 rounded-lg border border-line p-4"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            {select("frontend", "Front end", FRONTENDS)}
            {select("backend", "Back end", BACKENDS)}
            {select("database", "Database", DATABASES)}
          </div>
          <p className="text-[0.8125rem] text-muted">
            Everything you've done stays done. Courses you've started stay in your course map.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy || same}
              className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-medium text-canvas hover:bg-ink/85 disabled:opacity-50"
            >
              {busy ? "Saving…" : "Use this stack"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={busy}
              className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.875rem] font-medium hover:border-ink hover:bg-surface"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={`mt-3 text-[0.8125rem] ${message.tone === "ok" ? "text-success" : "text-[#b91c1c] dark:text-[#f87171]"}`}
        >
          {message.text}
        </p>
      )}

      <div className="mt-6 border-t border-line pt-5">
        <h3 className="text-[0.875rem] font-semibold">Other tracks</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {LEARNING_TRACKS.filter((track) => track.id !== "full_stack").map((track) => (
            <li
              key={track.id}
              className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-[0.8125rem] text-muted"
            >
              {track.label}
              {"desk" in track && (
                <a
                  href={deskHref(track.desk, "dashboard")}
                  className="font-semibold text-signal underline-offset-4 hover:underline"
                >
                  Open<span className="sr-only"> {track.label}</span>
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}
