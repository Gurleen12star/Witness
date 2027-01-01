import type { HiringJourney, HiringRound, HiringRoundKind, TestState } from "@witness/content";
import type { InterviewKind, InterviewReport } from "@witness/shared";
import { projectLine, projectViva } from "@witness/shared/viva";
import { useCallback, useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { CompanyMark } from "@/components/ui/CompanyMark";
import { TabHeading } from "@/features/dashboard/parts";
import { Words } from "@/features/dashboard/Words";
import type { LearnSource } from "@/features/workspace/source";
import type { HiringDesk } from "./HiringTab";
import { keepScore, PASS_MARK, scoreKey, scoresOf } from "./hiring-scores";
import { roundQuestions } from "./round-questions";
import { practisedBy } from "./skills";
import { InterviewStudio } from "./studio/InterviewStudio";
import { fromViva, type StudioQuestion } from "./studio/questions";
import type { StudioMode } from "./studio/use-interview";
import { readZip, ZipError } from "./zip";

type Room = {
  key: string;
  title: string;
  about: string;
  greeting: string;
  kind: InterviewKind;
  questions: StudioQuestion[];
  mode: StudioMode;
  minutes: number;
  again: () => void;
};
type Project = { name: string; files: Record<string, string> };

/** What each kind of round looks for, and how to get ready: true for the kind, not for a company. */
const EXPECT: Record<HiringRoundKind, { looks: string; ready: string }> = {
  oa: {
    looks:
      "Working code under time pressure. Every test counts, so a part that works beats a whole that doesn't run.",
    ready:
      "Read all questions first, start with the easiest, and keep ten minutes for empty and large inputs.",
  },
  technical: {
    looks:
      "How you think aloud: a simple idea first, its cost, then a better one, and what could break it.",
    ready: "Practise saying your plan before typing. Two minutes of talk save ten of rewriting.",
  },
  "machine-coding": {
    looks: "A small thing that runs, in clean parts, with the odd cases handled.",
    ready: "Get the smallest version running first, then add one thing at a time.",
  },
  "system-design": {
    looks: "Questions before answers, rough numbers, a drawing, and honest trade-offs.",
    ready:
      "Practise the same order each time: needs, numbers, main parts, data, what breaks first.",
  },
  repo: {
    looks: "Finding your way in code you didn't write, and a small, safe change.",
    ready: "Run it, read one path from start to end, then change as little as possible.",
  },
  project: {
    looks: "Whether it's really yours: why this choice, what went wrong, what you'd change.",
    ready: "Open your project the evening before, and explain five lines of it aloud.",
  },
  behavioural: {
    looks: "What you did yourself, how it ended, and what you learnt.",
    ready:
      "Prepare four true stories: a conflict, a mistake, a deadline, something you're proud of.",
  },
  depth: {
    looks: "One subject to the bottom: they keep asking why until you say you don't know.",
    ready: "Say “I don't know, but I'd check it like this” early. Guessing costs more.",
  },
  hr: {
    looks: "Clear, honest answers, and whether you know what you want.",
    ready: "One true reason for this company, and two questions of your own.",
  },
};

const GREETING: Record<string, string> = {
  practice:
    "Hello, I'm Witty. This is practice, so take your time and ask for a hint whenever you like. Here's the first question.",
  real: "Hello, I'm Witty, and I'll be your interviewer today. Think aloud, and tell me when something is unclear to you. Let's begin.",
};

const small =
  "inline-flex min-h-9 items-center justify-center rounded-lg px-3.5 py-1.5 text-[0.875rem] font-semibold transition-[background-color,border-color,transform] active:scale-[0.98] disabled:opacity-55";
const solid = `${small} bg-ink text-canvas hover:bg-ink/85`;
const outline = `${small} border border-line-strong bg-canvas hover:border-ink`;

/** One company's process: practised with help, or taken for real, round after round. */
export function JourneyPage({
  desk,
  source,
  journey,
}: {
  desk: HiringDesk;
  source: LearnSource;
  journey: HiringJourney;
}) {
  const ids = useId();
  const [mode, setMode] = useState<StudioMode>("practice");
  const [room, setRoom] = useState<Room | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(() => scoresOf(desk.store)[journey.id] ?? {});
  const [project, setProject] = useState<Project | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [test, setTest] = useState<TestState | null>(null);
  const hasOa = journey.rounds.some((round) => round.kind === "oa");
  useEffect(() => {
    if (!hasOa) return;
    let live = true;
    source.tests.state(journey.oa.testId).then(
      (state) => live && setTest(state),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [hasOa, journey.oa.testId, source]);

  const best = test?.attempts.reduce(
    (top, entry) => Math.max(top, Math.round((entry.points / Math.max(1, entry.max)) * 100)),
    0,
  );
  const passedOa = test?.attempts.some((entry) => entry.passed) ?? false;
  const scoreOf = (round: HiringRound, at: number, which: StudioMode) =>
    saved[scoreKey(at, round.kind, which)];
  /** Whether a real round is behind the student. Repo and project rounds don't hold anyone up. */
  const cleared = (round: HiringRound, at: number) =>
    round.kind === "oa"
      ? passedOa
      : round.kind === "repo" ||
        round.kind === "project" ||
        (scoreOf(round, at, "real")?.score ?? 0) >= PASS_MARK;
  const firstOpen = journey.rounds.findIndex((round, at) => !cleared(round, at));
  const reached = firstOpen === -1 ? journey.rounds.length : firstOpen;
  const graded = journey.rounds.flatMap((round, at) =>
    round.kind === "repo" || (round.kind === "project" && !scoreOf(round, at, "real"))
      ? []
      : [round.kind === "oa" ? (best ?? 0) : (scoreOf(round, at, "real")?.score ?? 0)],
  );

  const report = useCallback(
    (key: string) => (result: InterviewReport) => {
      keepScore(desk.store, journey.id, key, result.overall);
      setSaved(scoresOf(desk.store)[journey.id] ?? {});
    },
    [desk.store, journey.id],
  );

  const enter = async (round: HiringRound, at: number, which: StudioMode, from?: Project) => {
    const key = scoreKey(at, round.kind, which);
    const turn = (scoresOf(desk.store)[journey.id]?.[key]?.tries ?? 0) + attempt;
    setTrouble(null);
    setOpening(key);
    try {
      const questions = from
        ? fromViva(projectViva(from.files, { count: which === "real" ? 10 : 7, turn }))
        : await roundQuestions(journey, round, which, turn);
      setRoom({
        key,
        title: `${journey.company}: ${from ? `your project, ${from.name}` : round.title}`,
        about: `${round.what} The questions are Witness's own, written for the skill this kind of round tests.`,
        greeting: GREETING[which] ?? "",
        kind: round.kind as InterviewKind,
        questions,
        mode: which,
        minutes: round.minutes,
        again: () => {
          setRoom(null);
          setAttempt((n) => n + 1);
          void enter(round, at, which, from);
        },
      });
    } catch {
      setTrouble("The round couldn't be opened. Check your connection and try again.");
    } finally {
      setOpening(null);
    }
  };
  const upload = async (file: File) => {
    setTrouble(null);
    try {
      if (!/\.zip$/i.test(file.name)) throw new ZipError("Choose a .zip of your project.");
      const files = await readZip(await file.arrayBuffer());
      if (Object.keys(files).length === 0)
        throw new ZipError("No code files were found in that zip.");
      setProject({ name: file.name.replace(/\.zip$/i, ""), files });
    } catch (problem) {
      setTrouble(problem instanceof ZipError ? problem.message : "That zip couldn't be read.");
    }
  };

  const real = mode === "real";
  const practised = journey.rounds.filter((round, at) =>
    round.kind === "oa"
      ? journey.oa.practice.some((id) => desk.problem(id).solved)
      : Boolean(scoreOf(round, at, "practice")),
  ).length;
  const passedRounds = journey.rounds.filter(
    (round, at) =>
      (round.kind === "oa" || Boolean(scoreOf(round, at, "real"))) && cleared(round, at),
  ).length;

  const actions = (round: HiringRound, at: number): ReactNode => {
    if (round.kind === "oa")
      return real ? (
        <a href={desk.testHref(journey.oa.testId)} className={solid}>
          {test?.attempts.length ? "Take it again" : "Take the timed assessment"}
        </a>
      ) : (
        <>
          <a href={desk.testHref(`try-${journey.oa.testId}`)} className={solid}>
            Practise the assessment
          </a>
          {desk.prepare?.(journey).map(({ label, href }) => (
            <a key={href} href={href} className={outline}>
              {label}
            </a>
          ))}
          {journey.oa.practice.length > 0 && (
            <details className="w-full">
              <summary className="w-fit cursor-pointer text-[0.875rem] font-medium underline-offset-4 hover:underline">
                {journey.oa.practice.length} problems to warm up on
              </summary>
              <ul className="mt-2 grid gap-x-6 gap-y-1.5 text-[0.875rem] sm:grid-cols-2">
                {journey.oa.practice.map((id) => {
                  const { title, solved, href } = desk.problem(id);
                  return (
                    <li key={id} className="min-w-0">
                      <a href={href} className="break-words underline-offset-2 hover:underline">
                        {title}
                      </a>
                      {solved && <span className="ml-1.5 text-success">solved</span>}
                    </li>
                  );
                })}
              </ul>
            </details>
          )}
        </>
      );
    if (round.kind === "repo")
      return (
        <button type="button" onClick={desk.onRepo} className={real ? solid : outline}>
          Open the repo rounds
        </button>
      );
    const key = scoreKey(at, round.kind, mode);
    const label = real
      ? scoreOf(round, at, "real")
        ? "Take it again"
        : "Start the interview"
      : "Practise with Witty";
    if (round.kind === "project")
      return (
        <>
          <Upload
            label={project ? "Choose another zip" : "Choose your project (.zip)"}
            onFile={upload}
          />
          {project && (
            <button
              type="button"
              className={solid}
              disabled={opening !== null}
              onClick={() => void enter(round, at, mode, project)}
            >
              {label}
            </button>
          )}
          <p className="w-full text-[0.8125rem] text-pretty text-muted">
            {project
              ? `${project.name}: ${projectLine(project.files)}. Witty asks about your own lines.`
              : "It's read in your browser and never uploaded: only text files, without node_modules."}
          </p>
        </>
      );
    return (
      <button
        type="button"
        className={solid}
        disabled={opening !== null}
        onClick={() => void enter(round, at, mode)}
      >
        {opening === key ? "Getting your interviewer…" : label}
      </button>
    );
  };

  return (
    <div className="min-w-0 space-y-8">
      <button
        type="button"
        onClick={() => desk.onOpen(null)}
        className="group inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-muted hover:text-ink"
      >
        <span aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">
          ‹
        </span>
        {desk.by === "role" ? "All roles" : "All companies"}
      </button>
      <div className="flex items-start gap-4">
        <CompanyMark name={journey.company} size="lg" className="mt-1 hidden sm:grid" />
        <div className="min-w-0 flex-1">
          <TabHeading
            title={desk.by === "role" ? journey.company : `${journey.company}: ${journey.role}`}
            lead={journey.summary}
          />
        </div>
      </div>

      <div role="tablist" aria-label="How to take it" className="grid min-w-0 gap-3 sm:grid-cols-2">
        <ModeCard
          id={`${ids}-practice`}
          on={!real}
          title="Practice"
          text="Every round is open. Hints, a mark after each answer, and a good answer to compare with."
          note={`${practised} of ${journey.rounds.length} rounds practised`}
          onClick={() => setMode("practice")}
        />
        <ModeCard
          id={`${ids}-real`}
          on={real}
          title="Real process"
          text="As the company does it: pass the timed assessment first, then one round after another, with no help."
          note={`${passedRounds} of ${journey.rounds.length} rounds passed`}
          onClick={() => setMode("real")}
        />
      </div>

      {trouble && (
        <p role="alert" className="rounded-xl bg-signal-soft px-4 py-3 text-[0.9375rem]">
          {trouble}
        </p>
      )}

      <div className="grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <section aria-labelledby={`${ids}-${mode}`} role="tabpanel" className="min-w-0">
          <h2 className="sr-only">{real ? "The real process" : "Practise every round"}</h2>
          {real && reached >= journey.rounds.length && (
            <div className="dash-rise mb-6 rounded-2xl bg-success-soft p-5 sm:p-6">
              <p className="text-[1.375rem] font-semibold">
                You got through {journey.company}'s kind of process
              </p>
              <p className="mt-1.5 text-[0.9375rem] text-pretty">
                Your average over the marked rounds is{" "}
                {Math.round(graded.reduce((sum, n) => sum + n, 0) / Math.max(1, graded.length))} of
                100. A company decides in its own way; what you showed here is that no round takes
                you by surprise.
              </p>
            </div>
          )}
          <ol className="min-w-0">
            {journey.rounds.map((round, at) => {
              const locked = real && at > reached;
              const score =
                round.kind === "oa" ? (real ? best : undefined) : scoreOf(round, at, mode)?.score;
              const passed =
                real && score !== undefined && cleared(round, at) && round.kind !== "repo";
              const failed = real && Boolean(score) && !passed;
              const last = at === journey.rounds.length - 1;
              return (
                <li
                  key={`${at}-${round.kind}`}
                  className="dash-rise relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-4 sm:gap-x-6"
                  style={{ "--dash-delay": `${at * 60}ms` } as CSSProperties}
                >
                  <span aria-hidden="true" className="flex flex-col items-center">
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-full border-2 text-[0.9375rem] font-semibold tabular-nums ${
                        passed || (!real && score !== undefined)
                          ? "border-success bg-success text-on-success"
                          : real && at === reached
                            ? "border-signal bg-signal text-on-signal"
                            : "border-line-strong bg-canvas text-ink"
                      }`}
                    >
                      {passed ? "✓" : at + 1}
                    </span>
                    {!last && (
                      <span
                        className={`my-1.5 w-0.5 flex-1 rounded-full ${passed ? "bg-success" : "bg-line"}`}
                      />
                    )}
                  </span>
                  <div className={`min-w-0 ${last ? "" : "pb-9"}`}>
                    <h3 className="pt-1.5 text-[1.125rem] font-semibold">{round.title}</h3>
                    <p className="mt-0.5 text-[0.8125rem] text-muted">
                      About {round.minutes} minutes
                      {score !== undefined && score > 0
                        ? `. ${real ? (passed ? "Passed with" : failed ? "Not passed yet, best" : "Best") : "Best in practice"} ${score}`
                        : ""}
                    </p>
                    <p className="mt-2 text-[0.9375rem] text-pretty">{round.what}</p>
                    <dl className="mt-3 grid min-w-0 gap-x-8 gap-y-3 text-[0.875rem] sm:grid-cols-2">
                      <div className="min-w-0">
                        <dt className="font-semibold">What they look for</dt>
                        <dd className="mt-0.5 text-pretty text-muted">
                          {EXPECT[round.kind].looks}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="font-semibold">How to get ready</dt>
                        <dd className="mt-0.5 text-pretty text-muted">
                          {EXPECT[round.kind].ready}
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-4 flex min-w-0 flex-wrap items-center gap-2.5">
                      {locked ? (
                        <p className="flex items-center gap-2 text-[0.875rem] font-medium">
                          <Lock />
                          Opens when you've passed round {reached + 1}
                        </p>
                      ) : (
                        actions(round, at)
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          {!journey.rounds.some((round) => round.kind === "project") && (
            <div className="mt-10 border-t border-line pt-6">
              <h3 className="text-[1.125rem] font-semibold">Your own project, questioned</h3>
              <p className="mt-1 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">
                Most technical rounds spend time on your project. Give Witty the zip and it asks why
                you chose this language, and what this very line does.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {actions(
                  {
                    kind: "project",
                    title: "Your project in depth",
                    what: "Your project, questioned line by line.",
                    minutes: 30,
                  },
                  99,
                )}
              </div>
            </div>
          )}
        </section>

        <aside
          aria-labelledby={`${ids}-skills`}
          className="min-w-0 lg:sticky lg:top-24 lg:self-start"
        >
          <h2 id={`${ids}-skills`} aria-label="The skills it looks for" className="font-semibold">
            <Words text="The skills it looks for" />
          </h2>
          <ul className="mt-3 grid gap-3.5">
            {journey.skills.map((skill) => (
              <li key={skill.name} className="min-w-0 border-l-2 border-line-strong pl-3">
                <p className="text-[0.9375rem] font-medium break-words">{skill.name}</p>
                <p className="text-[0.8125rem] text-pretty text-muted">
                  {skill.why}
                  {!skill.course &&
                    (practisedBy(skill)
                      ? `. Practised ${practisedBy(skill)}.`
                      : ". Not taught here yet.")}
                </p>
                {skill.course && (
                  <button
                    type="button"
                    onClick={() => skill.course && desk.onLearn(skill.course)}
                    className="mt-0.5 text-[0.8125rem] font-medium text-signal underline-offset-2 hover:underline"
                  >
                    Learn it<span className="sr-only">: {skill.name}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[0.8125rem] text-pretty text-muted">
            The order of rounds follows what candidates describe in public. It changes by team and
            year, and no question here is a company's own.
          </p>
        </aside>
      </div>

      {room && (
        <InterviewStudio
          key={`${room.key}-${attempt}`}
          source={source}
          title={room.title}
          about={room.about}
          greeting={room.greeting}
          kind={room.kind}
          questions={room.questions}
          mode={room.mode}
          minutes={room.minutes}
          passMark={PASS_MARK}
          onClose={() => setRoom(null)}
          onAgain={room.again}
          onReport={report(room.key)}
        />
      )}
    </div>
  );
}

function ModeCard({
  id,
  on,
  title,
  text,
  note,
  onClick,
}: {
  id: string;
  on: boolean;
  title: string;
  text: string;
  note: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      id={id}
      aria-selected={on}
      onClick={onClick}
      className="group min-w-0 rounded-2xl border border-line bg-canvas p-5 text-left transition-[border-color,background-color] hover:border-ink aria-selected:border-signal aria-selected:bg-signal-soft"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="text-[1.25rem] font-semibold tracking-[-0.01em]">{title}</span>
        <span
          aria-hidden="true"
          className={`grid size-5 place-items-center rounded-full border-2 ${on ? "border-signal" : "border-line-strong"}`}
        >
          {on && <span className="size-2.5 rounded-full bg-signal" />}
        </span>
      </span>
      <span className="mt-1.5 block text-[0.9375rem] text-pretty">{text}</span>
      <span className="mt-3 block text-[0.8125rem] text-muted">{note}</span>
    </button>
  );
}

function Upload({ label, onFile }: { label: string; onFile: (file: File) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <label
      className={`${outline} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-signal`}
    >
      {busy ? "Reading your project…" : label}
      <input
        type="file"
        accept=".zip,application/zip"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setBusy(true);
          void onFile(file).finally(() => setBusy(false));
        }}
      />
    </label>
  );
}

const Lock = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 20 20"
    className="size-4"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 9h10v8H5zM7 9V6.500a3 3 0 0 1 6 0V9" />
  </svg>
);
