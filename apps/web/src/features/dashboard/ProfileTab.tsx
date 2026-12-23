import { GITHUB_NAME, PROFILE_LIMITS, type ProfileChanges } from "@witness/content";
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
import { pageHref } from "@/config/site";
import { logOut } from "@/features/auth/auth";
import { LearnError } from "@/features/workspace/source";
import type { DashboardData } from "./DashboardPage";
import { count, initials, longDate, reportOf, type Route } from "./model";
import { Figure, Heatmap, Panel, Pill, TabHeading } from "./parts";

type Props = {
  data: DashboardData;
  onSave: (changes: ProfileChanges) => Promise<void>;
  onChangeStack: (stack: Stack) => Promise<void>;
  onNavigate: (route: Route) => void;
};

const label = <T extends string>(options: readonly { id: T; label: string }[], id: T) =>
  options.find((option) => option.id === id)?.label ?? id;

/** The Profile tab: who the student is, their plan and stack, attendance and what they've done. */
export function ProfileTab({ data, onSave, onChangeStack, onNavigate }: Props) {
  const { profile, attendance, workspace } = data;
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const report = reportOf(workspace.progress);
  const { details } = profile;
  const place = [details.college, details.city].filter(Boolean).join(", ");

  return (
    <div className="space-y-6">
      <TabHeading title="Profile" lead="Your details, your plan and the days you've shown up." />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-5">
        <Panel className="p-5 sm:p-6" delay={1} label="About you">
          {editing ? (
            <ProfileForm
              data={data}
              onCancel={() => setEditing(false)}
              onSave={async (changes) => {
                await onSave(changes);
                setEditing(false);
                setSaved(true);
              }}
            />
          ) : (
            <div>
              <div className="flex items-center gap-4">
                <span
                  className="grid size-16 shrink-0 place-items-center rounded-full bg-ink font-mono text-[1.25rem] font-medium text-canvas"
                  aria-hidden="true"
                >
                  {initials(profile.name)}
                </span>
                <div className="min-w-0">
                  <h2 className="text-[1.25rem] leading-tight font-semibold break-words">
                    {profile.name}
                  </h2>
                  {profile.role && (
                    <p className="mt-0.5 text-[0.875rem] text-muted">{profile.role}</p>
                  )}
                </div>
              </div>
              <dl className="mt-5 grid gap-3 text-[0.875rem]">
                <Row term="College and city" value={place || null} />
                <Row term="Email" value={profile.email} />
                <Row
                  term="GitHub"
                  value={
                    details.github ? (
                      <a
                        href={`https://github.com/${details.github}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        @{details.github}
                      </a>
                    ) : null
                  }
                />
                <Row term="Joined" value={longDate(profile.joinedAt.slice(0, 10))} />
              </dl>
              {details.about && (
                <p className="mt-4 rounded-lg bg-surface px-4 py-3 text-[0.875rem] text-pretty whitespace-pre-line">
                  {details.about}
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSaved(false);
                    setEditing(true);
                  }}
                  className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.875rem] font-medium transition-colors hover:border-ink hover:bg-surface"
                >
                  Edit profile
                </button>
                <LogOutButton />
                {saved && (
                  <p role="status" className="text-[0.8125rem] text-success">
                    Profile saved
                  </p>
                )}
              </div>
            </div>
          )}
        </Panel>

        <div className="grid min-w-0 gap-4 lg:gap-5">
          <PlanPanel data={data} onChangeStack={onChangeStack} />
          <Panel className="p-5 sm:p-6" delay={3} label="Attendance">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[1.0625rem] font-semibold">Attendance</h2>
              <p className="text-[0.8125rem] text-muted">
                Streak <span className="font-mono text-ink tabular-nums">{attendance.current}</span>
                , longest{" "}
                <span className="font-mono text-ink tabular-nums">{attendance.longest}</span>
              </p>
            </div>
            <Heatmap
              attendance={attendance}
              weeks={26}
              caption={`${count(attendance.lastThirty, "day")} present in the last 30 days`}
            />
          </Panel>
        </div>
      </div>

      <Panel className="p-5 sm:p-6" delay={4} label="Your work">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[1.0625rem] font-semibold">Your work</h2>
          <button
            type="button"
            onClick={() => onNavigate({ tab: "progress", course: null, practiceCourse: null })}
            className="text-[0.875rem] font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            See all your progress
          </button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-6 sm:grid-cols-4">
          <Figure value={String(report.lessons)} label="Lessons finished" />
          <Figure value={String(report.tasks)} label="Course tasks solved" />
          <Figure value={String(report.practice)} label="Practice solved" />
          <Figure value={report.points.toLocaleString("en-IN")} label="Points earned" />
        </div>
      </Panel>
    </div>
  );
}

function Row({ term, value }: { term: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-3">
      <dt className="text-muted">{term}</dt>
      <dd className="min-w-0 break-words">
        {value ?? <span className="text-muted">Not added</span>}
      </dd>
    </div>
  );
}

type Errors = Partial<Record<keyof ProfileChanges | "form", string>>;

function ProfileForm({
  data,
  onSave,
  onCancel,
}: {
  data: DashboardData;
  onSave: (changes: ProfileChanges) => Promise<void>;
  onCancel: () => void;
}) {
  const { profile } = data;
  const id = useId();
  const [values, setValues] = useState({
    name: profile.name,
    college: profile.details.college ?? "",
    city: profile.details.city ?? "",
    github: profile.details.github ?? "",
    about: profile.details.about ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof values) => (value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  function check(): Errors {
    const found: Errors = {};
    if (!values.name.trim()) found.name = "Enter your name.";
    else if (values.name.trim().length > PROFILE_LIMITS.name)
      found.name = `At most ${PROFILE_LIMITS.name} characters.`;
    if (values.college.trim().length > PROFILE_LIMITS.college)
      found.college = `At most ${PROFILE_LIMITS.college} characters.`;
    if (values.city.trim().length > PROFILE_LIMITS.city)
      found.city = `At most ${PROFILE_LIMITS.city} characters.`;
    if (values.about.trim().length > PROFILE_LIMITS.about)
      found.about = `At most ${PROFILE_LIMITS.about} characters.`;
    const github = values.github.trim().replace(/^@/, "");
    if (github && !GITHUB_NAME.test(github))
      found.github = "Letters, numbers and hyphens only, as on GitHub.";
    return found;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = check();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await onSave({
        name: values.name.trim(),
        college: values.college.trim(),
        city: values.city.trim(),
        github: values.github.trim().replace(/^@/, ""),
        about: values.about.trim(),
      });
    } catch (error) {
      setErrors({
        form: error instanceof LearnError ? error.message : "Your profile wasn't saved. Try again.",
      });
      setBusy(false);
    }
  }

  const field = (
    key: "name" | "college" | "city" | "github",
    title: string,
    max: number,
    extra: { autoComplete?: string; placeholder?: string } = {},
  ) => (
    <div>
      <label htmlFor={`${id}-${key}`} className="text-[0.875rem] font-medium">
        {title}
      </label>
      <input
        id={`${id}-${key}`}
        value={values[key]}
        onChange={(event) => set(key)(event.target.value)}
        maxLength={max + 20}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `${id}-${key}-error` : undefined}
        className="mt-1.5 h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] focus:border-ink focus:outline-none aria-invalid:border-[#b91c1c]"
        {...extra}
      />
      {errors[key] && (
        <p
          id={`${id}-${key}-error`}
          className="mt-1 text-[0.8125rem] text-[#b91c1c] dark:text-[#f87171]"
        >
          {errors[key]}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="grid gap-4">
      <h2 className="text-[1.0625rem] font-semibold">Edit profile</h2>
      {field("name", "Name", PROFILE_LIMITS.name, { autoComplete: "name" })}
      {field("college", "College", PROFILE_LIMITS.college, { autoComplete: "organization" })}
      {field("city", "City", PROFILE_LIMITS.city, { autoComplete: "address-level2" })}
      {field("github", "GitHub username", 39, {
        placeholder: "your-username",
        autoComplete: "off",
      })}
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={`${id}-about`} className="text-[0.875rem] font-medium">
            About you
          </label>
          <span
            className={`font-mono text-[0.75rem] tabular-nums ${values.about.length > PROFILE_LIMITS.about ? "text-[#b91c1c]" : "text-muted"}`}
          >
            {values.about.length}/{PROFILE_LIMITS.about}
          </span>
        </div>
        <textarea
          id={`${id}-about`}
          value={values.about}
          onChange={(event) => set("about")(event.target.value)}
          rows={3}
          aria-invalid={Boolean(errors.about)}
          className="mt-1.5 w-full resize-y rounded-lg border border-line-strong bg-canvas px-3 py-2 text-[0.9375rem] focus:border-ink focus:outline-none aria-invalid:border-[#b91c1c]"
        />
        {errors.about && (
          <p className="mt-1 text-[0.8125rem] text-[#b91c1c] dark:text-[#f87171]">{errors.about}</p>
        )}
      </div>
      {errors.form && (
        <p role="alert" className="text-[0.8125rem] text-[#b91c1c] dark:text-[#f87171]">
          {errors.form}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-medium text-canvas hover:bg-ink/85 disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save profile"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.875rem] font-medium hover:border-ink hover:bg-surface"
        >
          Cancel
        </button>
      </div>
    </form>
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
              {track.id === "ai_ml" ? (
                <a
                  href={pageHref("ai", { from: "dashboard" })}
                  className="font-semibold text-signal underline-offset-4 hover:underline"
                >
                  Open
                </a>
              ) : (
                <Pill tone="muted">Soon</Pill>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

/** Ends the session and goes back to the log-in page. */
function LogOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void logOut().then(() =>
          window.location.assign(pageHref("auth", { from: "dashboard", query: "?mode=login" })),
        );
      }}
      className="inline-flex h-10 items-center rounded-lg px-4 text-[0.875rem] font-medium text-muted transition-colors hover:bg-surface hover:text-ink disabled:opacity-60"
    >
      {busy ? "Logging out…" : "Log out"}
    </button>
  );
}
