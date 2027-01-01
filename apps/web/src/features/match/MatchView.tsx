import {
  matchResume,
  resumeLine,
  type MatchResult,
  type MatchState,
  type ResumeCheck,
  type SkillMatch,
} from "@witness/content/match";
import { DESK_COURSES_INFO, isDeskCourseId, type CourseId } from "@witness/shared";
import { useId, useMemo, useRef, useState } from "react";
import { pageHref, type PageId } from "@/config/site";
import { Ring } from "../dashboard/parts";
import { deskHref } from "../desk/desk-home";
import { ViewHead } from "../desk/parts";
import { primaryButton, quietButton } from "../desk/styles";
import { RichText } from "../workspace/blocks/RichText";

/**
 * Kept in this browser only, and not in the notebook that follows the account: a resume holds an
 * address and a phone number, and nobody else needs it. Logging out clears it.
 */
const KEY = "witness-match";
type Saved = { resume: string; advert: string };
function load(): Saved {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>;
    return {
      resume: typeof value.resume === "string" ? value.resume : "",
      advert: typeof value.advert === "string" ? value.advert : "",
    };
  } catch {
    return { resume: "", advert: "" };
  }
}
const keep = (saved: Saved) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Storage is off: it's there for this visit.
  }
};
const forget = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
};

const LIMIT = 20_000;
const field =
  "w-full min-w-0 resize-y rounded-xl border border-line-strong bg-canvas px-4 py-3 text-[0.9375rem] leading-relaxed outline-none placeholder:text-muted focus:border-ink";

/** A resume against one job advert: what it shows, what's missing, and where to learn that. */
export function MatchView({
  from,
  share,
}: {
  from: PageId;
  /** How much of a course the student has done here, from 0 to 1; null when this page can't say. */
  share: (course: CourseId) => number | null;
}) {
  const [saved, setSaved] = useState(load);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const ids = useId();
  const change = (patch: Partial<Saved>) => {
    const next = { ...saved, ...patch };
    setSaved(next);
    keep(next);
  };
  const compare = () => {
    if (saved.resume.trim().length < 60) {
      setProblem(
        "Your resume is missing, or too short to read. Paste all of it, or choose the file.",
      );
      document.getElementById(`${ids}-resume`)?.focus();
      return;
    }
    if (saved.advert.trim().length < 60) {
      setProblem("Paste the whole advert: the title, the tasks and what they ask for.");
      document.getElementById(`${ids}-advert`)?.focus();
      return;
    }
    setProblem(null);
    setResult(matchResume(saved.resume, saved.advert));
    requestAnimationFrame(() =>
      top.current?.scrollIntoView({ block: "start", behavior: "smooth" }),
    );
  };
  const readFile = async (file: File) => {
    setProblem(null);
    setReading("Reading your file…");
    try {
      const { readDocument } = await import("@/lib/read-document");
      const text = await readDocument(file, (done) =>
        setReading(`Reading the picture: ${String(Math.round(done * 100))}%`),
      );
      change({ resume: text.slice(0, LIMIT) });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That file couldn't be read.");
    } finally {
      setReading(null);
    }
  };

  return (
    <div ref={top} className="grid min-w-0 scroll-mt-24 gap-8">
      <ViewHead
        title="Resume and Job Match"
        lead="See what an advert asks for, what your resume really shows, and what to learn or write next. Everything is read in this browser, and nothing is sent."
      />
      {result ? (
        <Result result={result} from={from} share={share} onBack={() => setResult(null)} />
      ) : (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            compare();
          }}
          className="grid min-w-0 gap-6"
        >
          <div className="grid min-w-0 gap-6 lg:grid-cols-2">
            <div className="grid min-w-0 content-start gap-2">
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <label htmlFor={`${ids}-resume`} className="text-[1.0625rem] font-semibold">
                  Your resume
                </label>
                <label className={`${quietButton} cursor-pointer has-focus-visible:border-ink`}>
                  <input
                    type="file"
                    accept=".pdf,.docx,.odt,.txt,.md,.png,.jpg,.jpeg,.webp"
                    className="sr-only"
                    disabled={reading !== null}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void readFile(file);
                    }}
                  />
                  Choose a file
                </label>
              </div>
              <textarea
                id={`${ids}-resume`}
                value={saved.resume}
                rows={14}
                maxLength={LIMIT}
                onChange={(event) => change({ resume: event.currentTarget.value })}
                placeholder="Paste it here, or choose a PDF, Word file or picture"
                className={field}
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <div className="flex min-h-10 items-center">
                <label htmlFor={`${ids}-advert`} className="text-[1.0625rem] font-semibold">
                  The job advert
                </label>
              </div>
              <textarea
                id={`${ids}-advert`}
                value={saved.advert}
                rows={14}
                maxLength={LIMIT}
                onChange={(event) => change({ advert: event.currentTarget.value })}
                placeholder="Paste the title, the tasks and what they ask for"
                className={field}
              />
            </div>
          </div>
          <p
            role={problem ? "alert" : "status"}
            className={`text-[0.9375rem] empty:hidden ${problem ? "text-signal" : "text-muted"}`}
          >
            {problem ?? reading ?? ""}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className={primaryButton} disabled={reading !== null}>
              Compare them
            </button>
            {(saved.resume || saved.advert) && (
              <button
                type="button"
                className={quietButton}
                onClick={() => {
                  forget();
                  setSaved({ resume: "", advert: "" });
                  setProblem(null);
                }}
              >
                Clear both
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

const courseHref = (course: CourseId, from: PageId) => {
  const query = `?tab=learn&course=${course}`;
  return isDeskCourseId(course)
    ? deskHref(DESK_COURSES_INFO[course].tracks[0] ?? "ai_ml", from, query)
    : pageHref("dashboard", { from, query });
};

const STATE: Record<MatchState, { label: string; tone: string }> = {
  proven: { label: "Shown", tone: "border-success bg-success-soft" },
  named: { label: "Only named", tone: "border-line-strong bg-surface" },
  near: { label: "Something close", tone: "border-line-strong bg-surface" },
  missing: { label: "Missing", tone: "border-signal bg-signal-soft" },
};

const URGENT: Record<MatchState, number> = { missing: 0, named: 1, near: 2, proven: 3 };

const verdict = (score: number) =>
  score >= 75
    ? "A strong match. Send it, and prepare for questions on every line."
    : score >= 50
      ? "Worth applying. Two or three better lines would make it stronger."
      : score >= 25
        ? "Some of it is there. Show more of what you know, and learn one of the musts."
        : "Far apart for now. Use the list as your plan, or look for a job that's closer.";

function Result({
  result,
  from,
  share,
  onBack,
}: {
  result: MatchResult;
  from: PageId;
  share: (course: CourseId) => number | null;
  onBack: () => void;
}) {
  const musts = result.skills.filter((entry) => entry.must);
  const nice = result.skills.filter((entry) => !entry.must);
  const fix = result.checks.filter((check) => !check.ok);
  const fine = result.checks.filter((check) => check.ok);
  const plan = useMemo(
    () =>
      result.skills
        .filter((entry) => entry.skill.course && entry.state !== "proven")
        .map((entry) => ({ entry, done: share(entry.skill.course as CourseId) ?? 0 }))
        // A must that's missing comes before one that only needs a better line.
        .sort(
          (a, b) =>
            Number(b.entry.must) - Number(a.entry.must) ||
            URGENT[a.entry.state] - URGENT[b.entry.state],
        )
        .slice(0, 5),
    [result, share],
  );
  return (
    <div className="grid min-w-0 gap-10">
      <div className="dash-rise flex min-w-0 flex-wrap items-center gap-6">
        <Ring
          share={result.score / 100}
          size={104}
          label={`${String(result.score)} percent match`}
        />
        <div className="min-w-0 flex-1 basis-72">
          {result.title && (
            <p className="text-[0.9375rem] break-words text-muted">{result.title}</p>
          )}
          <h2 className="text-[1.5rem] leading-snug font-semibold tracking-[-0.01em] text-balance">
            {result.skills.length
              ? `${String(result.skills.filter((entry) => entry.state === "proven").length)} of ${String(result.skills.length)} skills are shown on your resume`
              : "No skills were found in this advert"}
          </h2>
          <p className="mt-1.5 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">
            {result.skills.length
              ? verdict(result.score)
              : "It may be very short, or about a job outside software and data. The checks below still hold."}
          </p>
        </div>
        <button type="button" className={quietButton} onClick={onBack}>
          Change the texts
        </button>
      </div>

      {musts.length > 0 && (
        <Skills title="What they must have" list={musts} from={from} share={share} />
      )}
      {nice.length > 0 && (
        <Skills title="What would be nice" list={nice} from={from} share={share} />
      )}

      {plan.length > 0 && (
        <section aria-labelledby="match-plan" className="grid min-w-0 gap-4">
          <h2 id="match-plan" className="text-[1.25rem] font-semibold">
            What to do, in this order
          </h2>
          <ol className="grid min-w-0 gap-3">
            {plan.map(({ entry, done }, i) => (
              <li
                key={entry.skill.id}
                className="flex min-w-0 gap-4 rounded-xl border border-line p-4"
              >
                <span className="text-[1.125rem] font-semibold text-signal tabular-nums">
                  {i + 1}
                </span>
                <span className="min-w-0 text-[0.9375rem] text-pretty">
                  <span className="font-semibold">{entry.skill.label}.</span> {advice(entry, done)}{" "}
                  <a
                    href={courseHref(entry.skill.course as CourseId, from)}
                    className="font-medium underline underline-offset-4 hover:text-signal"
                  >
                    {done > 0 && done < 1
                      ? "Go on with the course"
                      : done >= 1
                        ? "Look at the course"
                        : "Open the course"}
                  </a>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="match-checks" className="grid min-w-0 gap-4">
        <h2 id="match-checks" className="text-[1.25rem] font-semibold">
          Your resume by itself
        </h2>
        <ul className="grid min-w-0 gap-3 md:grid-cols-2">
          {[...fix, ...fine].map((check) => (
            <CheckItem key={check.id} check={check} />
          ))}
        </ul>
      </section>

      <LineBuilder />

      {result.extra.length > 0 && (
        <section aria-labelledby="match-extra" className="grid min-w-0 gap-2">
          <h2 id="match-extra" className="text-[1.25rem] font-semibold">
            On your resume, and not asked for
          </h2>
          <p className="max-w-[68ch] text-[0.9375rem] text-pretty text-muted">
            {result.extra.map((skill) => skill.label).join(", ")}. Keep what you can talk about, and
            move it below what this job wants.
          </p>
        </section>
      )}
      <p className="text-[0.8125rem] text-pretty text-muted">
        The number compares words, not you. No company's system works exactly like this, and people
        decide in the end.
      </p>
    </div>
  );
}

function advice({ state, instead, must }: SkillMatch, done: number): string {
  if (state === "named")
    return done >= 0.5
      ? "You list it, and you've learned it here. Write one line about what you built with it."
      : "You list it, and no line shows it. Be ready for questions, and add a project that uses it.";
  if (done >= 0.5)
    return "You've done most of this course. It belongs on your resume, with a project.";
  if (state === "near")
    return `You know ${instead ?? "something close"}, so this is a short way. Say so in the interview.`;
  return must
    ? "They ask for it, and it isn't there. Learn the first two modules before you apply."
    : "Not needed, but it would set you apart.";
}

function Skills({
  title,
  list,
  from,
  share,
}: {
  title: string;
  list: SkillMatch[];
  from: PageId;
  share: (course: CourseId) => number | null;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid min-w-0 gap-4">
      <h2 id={id} className="text-[1.25rem] font-semibold">
        {title}
      </h2>
      <ul className="grid min-w-0 divide-y divide-line border-y border-line">
        {list.map((entry) => {
          const done = entry.skill.course ? share(entry.skill.course) : null;
          return (
            <li
              key={entry.skill.id}
              className="grid min-w-0 gap-x-6 gap-y-1.5 py-3.5 sm:grid-cols-[14rem_minmax(0,1fr)]"
            >
              <span className="flex min-w-0 flex-wrap items-center gap-2 sm:content-start">
                <span className="text-[0.9375rem] font-semibold">{entry.skill.label}</span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[0.75rem] font-medium ${STATE[entry.state].tone}`}
                >
                  {STATE[entry.state].label}
                </span>
              </span>
              <span className="min-w-0 text-[0.9375rem] text-pretty break-words text-muted">
                {entry.state === "proven" || entry.state === "named" ? (
                  <>“{(entry.line ?? "").replace(/^[-•*·–▪◦]\s*/, "").slice(0, 180)}”</>
                ) : entry.state === "near" ? (
                  `You have ${entry.instead ?? "something close"}.`
                ) : (
                  "Nothing on your resume says it."
                )}
                {done ? ` Here, you've done ${String(Math.round(done * 100))}% of the course.` : ""}
                {entry.state === "missing" && entry.skill.course && (
                  <>
                    {" "}
                    <a
                      href={courseHref(entry.skill.course, from)}
                      className="font-medium text-ink underline underline-offset-4 hover:text-signal"
                    >
                      Learn it
                      <span className="sr-only">: {entry.skill.label}</span>
                    </a>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CheckItem({ check }: { check: ResumeCheck }) {
  return (
    <li
      className={`min-w-0 rounded-xl border p-4 ${check.ok ? "border-line" : "border-signal/60"}`}
    >
      <p className="flex items-baseline gap-2 text-[0.9375rem] font-semibold">
        <span aria-hidden="true" className={check.ok ? "text-success" : "text-signal"}>
          {check.ok ? "✓" : "!"}
        </span>
        <span>
          {check.title}
          <span className="sr-only">{check.ok ? ": good" : ": to do"}</span>
        </span>
      </p>
      <p className="mt-1 text-[0.875rem] text-pretty text-muted">
        <RichText text={check.text} />
      </p>
      {check.lines?.map((line) => (
        <p
          key={line}
          className="mt-2 border-l-2 border-line-strong pl-3 text-[0.875rem] break-words"
        >
          {line.slice(0, 200)}
        </p>
      ))}
    </li>
  );
}

/** Three questions that turn a weak line into a strong one, in the student's own words. */
function LineBuilder() {
  const ids = useId();
  const [did, setDid] = useState("");
  const [using, setUsing] = useState("");
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);
  const line = resumeLine(did, using, result);
  const rows = [
    { id: "did", label: "What did you do?", value: did, set: setDid, hint: "built a booking page" },
    { id: "using", label: "With what?", value: using, set: setUsing, hint: "React and Node.js" },
    {
      id: "result",
      label: "What came out of it, in a number?",
      value: result,
      set: setResult,
      hint: "used by 300 students in its first week",
    },
  ];
  return (
    <section
      aria-labelledby={`${ids}-title`}
      className="grid min-w-0 gap-4 rounded-2xl bg-surface p-5 sm:p-6"
    >
      <div>
        <h2 id={`${ids}-title`} className="text-[1.25rem] font-semibold">
          Write a better line
        </h2>
        <p className="mt-1 text-[0.9375rem] text-pretty text-muted">
          Only what's true: you'll be asked about every word.
        </p>
      </div>
      <div className="grid min-w-0 gap-4 md:grid-cols-3">
        {rows.map((row) => (
          <label
            key={row.id}
            className="grid min-w-0 content-end gap-1.5 text-[0.875rem] font-medium"
          >
            {row.label}
            <input
              value={row.value}
              maxLength={160}
              placeholder={row.hint}
              onChange={(event) => {
                row.set(event.currentTarget.value);
                setCopied(false);
              }}
              className="h-11 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] font-normal outline-none placeholder:text-muted focus:border-ink"
            />
          </label>
        ))}
      </div>
      {line && (
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <p className="min-w-0 flex-1 basis-72 text-[1.0625rem] font-medium break-words">{line}</p>
          <button
            type="button"
            className={quietButton}
            onClick={() => {
              void navigator.clipboard?.writeText(line).then(
                () => setCopied(true),
                () => undefined,
              );
            }}
          >
            {copied ? "Copied" : "Copy the line"}
          </button>
        </div>
      )}
    </section>
  );
}
