import { DataPanel } from "@/features/offline/DataPanel";
import type { Attendance, ProfileChanges, ProfileView } from "@witness/content";
import { useState, type FormEvent, type ReactNode } from "react";
import { Achievements } from "@/features/dashboard/Achievements";
import { useHeadingFocus } from "@/features/dashboard/focus";
import { count, initials, longDate, type Report } from "@/features/dashboard/model";
import { Figure, Heatmap, Panel, Ring } from "@/features/dashboard/parts";
import { Cover } from "./Cover";
import { Entries } from "./Entries";
import { LogOutButton } from "./LogOutButton";
import {
  hostOf,
  keepPortfolio,
  LIMITS,
  linkOf,
  loadPortfolio,
  PARTS,
  stepsLeft,
  type Portfolio,
} from "./portfolio";
import { ProfileForm } from "./ProfileForm";

/** A course the student has worked on, and how much of it is finished. */
export type Proven = { title: string; share: number; done: number };

type Props = {
  profile: ProfileView;
  attendance: Attendance;
  report: Report;
  hard: number;
  /** What the student has finished here, course by course. */
  proven: readonly Proven[];
  /** The best results of real interview rounds. */
  interviews: readonly { title: string; score: number }[];
  /** The track's own panel: the plan, and how to change it. */
  plan: ReactNode;
  /** Anything more, at the end. */
  children?: ReactNode;
  onSave: (changes: ProfileChanges) => Promise<void>;
  onProgress: () => void;
};

/**
 * The Profile page, the same on every track: a page a student can show. On top who they are, before
 * a skyline of their own weeks. Then what they say about themself, all of it to change in place,
 * beside what they've proven here, which nobody can write by hand.
 */
export function ProfilePage({
  profile,
  attendance,
  report,
  hard,
  proven,
  interviews,
  plan,
  children,
  onSave,
  onProgress,
}: Props) {
  useHeadingFocus();
  const [portfolio, setPortfolio] = useState(loadPortfolio);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const { details } = profile;
  const place = [details.college, details.city].filter(Boolean).join(", ");
  const { steps, share } = stepsLeft(profile, portfolio);
  const open = steps.filter((step) => !step.done);
  const keep = (next: Portfolio) => {
    setPortfolio(next);
    keepPortfolio(next);
  };
  const edit = () => {
    setSaved(false);
    setEditing(true);
  };
  const goTo = (id: string) => {
    if (["about", "headline", "links", "photo"].includes(id)) {
      edit();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else
      document
        .getElementById(`profile-${id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const links = [
    details.github
      ? { label: `@${details.github}`, href: `https://github.com/${details.github}` }
      : null,
    ...[portfolio.linkedin, portfolio.site].map((value) => {
      const href = linkOf(value);
      if (!href) return null;
      const host = hostOf(href);
      return { label: host.endsWith("linkedin.com") ? "LinkedIn" : host, href };
    }),
  ].filter((link) => link !== null);
  const button =
    "inline-flex h-10 items-center rounded-lg border border-line-strong bg-canvas px-4 text-[0.875rem] font-medium transition-colors hover:border-ink";

  return (
    <div className="profile-sheet grid min-w-0 gap-4 lg:gap-5">
      <section
        aria-label="About you"
        className="dash-rise min-w-0 overflow-hidden rounded-3xl border border-line bg-canvas"
      >
        {editing ? (
          <ProfileForm
            profile={profile}
            portfolio={portfolio}
            onCancel={() => setEditing(false)}
            onSave={async (changes, next) => {
              await onSave(changes);
              keep(next);
              setEditing(false);
              setSaved(true);
            }}
          />
        ) : (
          <>
            <div className="h-36 sm:h-48">
              <Cover cover={portfolio.cover} days={attendance.days} />
            </div>
            <div className="min-w-0 px-5 pb-6 sm:px-8 sm:pb-8">
              <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
                {portfolio.photo ? (
                  <img
                    src={portfolio.photo}
                    alt=""
                    className="-mt-14 size-28 rounded-3xl border-4 border-canvas object-cover sm:-mt-16 sm:size-32"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="-mt-14 grid size-28 place-items-center rounded-3xl border-4 border-canvas bg-ink font-mono text-[2rem] font-medium text-canvas sm:-mt-16 sm:size-32"
                  >
                    {initials(profile.name)}
                  </span>
                )}
                <div data-noprint="" className="flex flex-wrap items-center gap-2 pt-4">
                  <button type="button" onClick={edit} className={button}>
                    Edit profile
                  </button>
                  <button type="button" onClick={() => window.print()} className={button}>
                    Save as PDF
                  </button>
                  <LogOutButton />
                </div>
              </div>
              {saved && (
                <p
                  role="status"
                  data-noprint=""
                  className="mt-3 text-[0.875rem] font-medium text-success"
                >
                  Profile saved
                </p>
              )}
              <h1
                id="tab-title"
                tabIndex={-1}
                className="mt-4 text-[2rem] leading-[1.1] font-semibold tracking-[-0.03em] text-balance break-words outline-none sm:text-[2.75rem]"
              >
                {profile.name}
              </h1>
              {portfolio.headline && (
                <p className="mt-2 text-[1.125rem] text-pretty break-words sm:text-[1.25rem]">
                  {portfolio.headline}
                </p>
              )}
              <ul className="mt-3 flex min-w-0 flex-wrap gap-x-5 gap-y-1.5 text-[0.9375rem] text-muted">
                {profile.role && <li>{profile.role}</li>}
                {place && <li className="min-w-0 break-words">{place}</li>}
                <li className="min-w-0 break-all">{profile.email}</li>
                <li>Here since {longDate(profile.joinedAt.slice(0, 10))}</li>
              </ul>
              {links.length > 0 && (
                <ul className="mt-3 flex min-w-0 flex-wrap gap-2">
                  {links.map((link) => (
                    <li key={link.href} className="min-w-0">
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-center rounded-full border border-line-strong px-3.5 py-1.5 text-[0.875rem] font-medium break-all transition-colors hover:border-ink"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {details.about && (
                <p className="mt-5 max-w-[70ch] text-[1.0625rem] leading-relaxed text-pretty break-words whitespace-pre-line">
                  {details.about}
                </p>
              )}
            </div>
          </>
        )}
      </section>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-5">
        <div className="grid min-w-0 gap-4 lg:gap-5">
          <Skills skills={portfolio.skills} onChange={(skills) => keep({ ...portfolio, skills })} />
          {PARTS.map((part) => (
            <Entries
              key={part}
              part={part}
              entries={portfolio[part]}
              onChange={(entries) => keep({ ...portfolio, [part]: entries })}
            />
          ))}
        </div>

        <div className="grid min-w-0 gap-4 lg:gap-5">
          {open.length > 0 && (
            <div data-noprint="">
              <Panel className="p-5" delay={2} label="Your profile so far">
                <div className="flex items-center gap-4">
                  <Ring share={share} size={72} label="Profile complete" />
                  <div className="min-w-0">
                    <h2 className="text-[1.0625rem] font-semibold">Your profile so far</h2>
                    <p className="text-[0.875rem] text-muted">
                      {count(open.length, "thing")} to add
                    </p>
                  </div>
                </div>
                <ul className="mt-4 grid gap-1">
                  {open.slice(0, 3).map((step) => (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => goTo(step.id)}
                        className="w-full rounded-lg bg-surface px-3 py-2 text-left text-[0.875rem] font-medium transition-colors hover:bg-surface-strong"
                      >
                        {step.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          )}
          <Panel className="p-5" delay={3} label="Proven here">
            <h2 className="text-[1.0625rem] font-semibold">Proven here</h2>
            <p className="mt-0.5 text-[0.875rem] text-pretty text-muted">
              Counted from work that passed its tests. Nobody can type this in.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Figure value={String(report.lessons)} label="Lessons finished" />
              <Figure value={String(report.tasks)} label="Course tasks solved" />
              <Figure value={String(report.practice)} label="Practice solved" />
              <Figure value={report.points.toLocaleString("en-IN")} label="Points earned" />
            </div>
            {proven.length > 0 && (
              <ul className="mt-5 grid gap-3 border-t border-line pt-4">
                {proven.slice(0, 6).map((course) => (
                  <li key={course.title} className="min-w-0 text-[0.875rem]">
                    <span className="flex min-w-0 justify-between gap-3">
                      <span className="min-w-0 truncate font-medium">{course.title}</span>
                      <span className="shrink-0 text-muted tabular-nums">
                        {Math.max(1, Math.round(course.share * 100))}%
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line"
                    >
                      <span
                        className="block h-full rounded-full bg-signal"
                        style={{ width: `${String(Math.max(2, course.share * 100))}%` }}
                      />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {interviews.length > 0 && (
              <>
                <h3 className="mt-5 border-t border-line pt-4 text-[0.875rem] font-semibold">
                  Interview rounds passed
                </h3>
                <ul className="mt-2 grid gap-1.5 text-[0.875rem]">
                  {interviews.slice(0, 5).map((round) => (
                    <li key={round.title} className="flex min-w-0 justify-between gap-3">
                      <span className="min-w-0 text-pretty">{round.title}</span>
                      <span className="shrink-0 font-semibold tabular-nums">{round.score}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <button
              type="button"
              data-noprint=""
              onClick={onProgress}
              className="mt-4 text-[0.875rem] font-medium text-signal underline-offset-4 hover:underline"
            >
              See all your progress
            </button>
          </Panel>
        </div>
      </div>

      <Panel className="p-5 sm:p-6" delay={4} label="Attendance">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[1.0625rem] font-semibold">Attendance</h2>
          <p className="text-[0.8125rem] text-muted">
            Streak <span className="font-mono text-ink tabular-nums">{attendance.current}</span>,
            longest <span className="font-mono text-ink tabular-nums">{attendance.longest}</span>
          </p>
        </div>
        <Heatmap
          attendance={attendance}
          caption={`${count(attendance.lastThirty, "day")} present in the last 30 days`}
        />
      </Panel>
      <div data-noprint="" className="grid min-w-0 gap-4 lg:gap-5">
        <Panel className="p-5 sm:p-6" delay={5} label="Achievements">
          <Achievements report={report} hard={hard} longest={attendance.longest} />
        </Panel>
        {plan}
        <DataPanel />
        {children}
      </div>
    </div>
  );
}

/** What the student says they can do: added with Enter, taken away with a click. */
function Skills({
  skills,
  onChange,
}: {
  skills: readonly string[];
  onChange: (skills: string[]) => void;
}) {
  const [value, setValue] = useState("");
  const add = (event: FormEvent) => {
    event.preventDefault();
    const next = value
      .split(",")
      .map((skill) => skill.trim().slice(0, LIMITS.skill))
      .filter(
        (skill, i, all) =>
          skill &&
          all.findIndex((one) => one.toLowerCase() === skill.toLowerCase()) === i &&
          !skills.some((one) => one.toLowerCase() === skill.toLowerCase()),
      );
    if (next.length) onChange([...skills, ...next].slice(0, LIMITS.skills));
    setValue("");
  };
  return (
    <section
      id="profile-skills"
      aria-label="Skills"
      className="profile-part min-w-0 scroll-mt-24 rounded-2xl border border-line bg-canvas p-5 sm:p-6"
      data-empty={skills.length === 0 || undefined}
    >
      <h2 className="text-[1.125rem] font-semibold">Skills</h2>
      {skills.length > 0 ? (
        <ul className="mt-3 flex min-w-0 flex-wrap gap-2">
          {skills.map((skill) => (
            <li
              key={skill}
              className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-surface py-1.5 pr-1.5 pl-3 text-[0.9375rem] font-medium"
            >
              <span className="min-w-0 break-words">{skill}</span>
              <button
                type="button"
                data-noprint=""
                aria-label={`Remove ${skill}`}
                onClick={() => onChange(skills.filter((one) => one !== skill))}
                className="grid size-6 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-surface-strong hover:text-ink"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  className="size-2.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="m2 2 8 8M10 2l-8 8" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[0.9375rem] text-pretty text-muted">
          Name what you could be asked about tomorrow, not everything you&apos;ve heard of.
        </p>
      )}
      {skills.length < LIMITS.skills && (
        <form data-noprint="" onSubmit={add} className="mt-4 flex min-w-0 gap-2">
          <input
            aria-label="Add a skill"
            value={value}
            onChange={(event) => setValue(event.currentTarget.value)}
            placeholder="Python, SQL, operating systems"
            maxLength={200}
            className="h-10 w-full max-w-sm min-w-0 rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] focus:border-ink focus:outline-none"
          />
          <button
            type="submit"
            disabled={!value.trim()}
            className="h-10 shrink-0 rounded-lg border border-line-strong px-4 text-[0.875rem] font-medium hover:border-ink disabled:opacity-50"
          >
            Add
          </button>
        </form>
      )}
    </section>
  );
}
