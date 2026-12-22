import {
  getHiring,
  HIRING,
  ROUND_PROMPTS,
  type HiringJourney,
  type HiringRound,
  type HiringRoundKind,
} from "@witness/content";
import { useId, useState, type CSSProperties } from "react";
import type { DashboardData } from "@/features/dashboard/DashboardPage";
import { taskHref, testHref, type Route } from "@/features/dashboard/model";
import { TabHeading, Words } from "@/features/dashboard/parts";
import type { LearnSource } from "@/features/workspace/source";
import { InterviewRoom } from "./InterviewRoom";
import { projectQuestions, type InterviewKind, type InterviewReport } from "@witness/shared";
import { readZip, ZipError } from "./zip";

type Props = {
  data: DashboardData;
  source: LearnSource;
  journey: string | null;
  onNavigate: (route: Route) => void;
};

const KIND_LABEL: Record<HiringJourney["kind"], string> = {
  product: "Product company",
  service: "Service company",
  startup: "Startup",
};

const ROUND_ICON: Record<HiringRoundKind, string> = {
  oa: "OA",
  technical: "</>",
  "machine-coding": "UI",
  "system-design": "SD",
  repo: "RE",
  project: "PR",
  behavioural: "BE",
  depth: "DD",
  hr: "HR",
};

const STORE = "witness-hiring";
type Saved = Record<string, Record<string, { score: number; at: string }>>;

function loadSaved(): Saved {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORE) ?? "{}");
    return value && typeof value === "object" ? (value as Saved) : {};
  } catch {
    return {};
  }
}

function saveScore(journey: string, key: string, score: number) {
  try {
    const all = loadSaved();
    const best = Math.max(score, all[journey]?.[key]?.score ?? 0);
    all[journey] = { ...all[journey], [key]: { score: best, at: new Date().toISOString() } };
    localStorage.setItem(STORE, JSON.stringify(all));
  } catch {
    // Without storage the report still shows; it just isn't kept.
  }
}

const open = (onNavigate: Props["onNavigate"], round: string | null) =>
  onNavigate({ tab: "hiring", course: null, practiceCourse: null, round });

/** The Hiring tab: a company's whole process, round by round, practised and then tested. */
export function HiringTab({ data, source, journey, onNavigate }: Props) {
  const found = journey ? getHiring(journey) : undefined;
  if (found)
    return <JourneyPage data={data} source={source} journey={found} onNavigate={onNavigate} />;
  const saved = loadSaved();
  return (
    <div className="space-y-8">
      <TabHeading
        title="Hiring journeys"
        lead="Pick a company and role, and go through its process the way candidates describe it: the skills it wants, a timed online assessment, interviews with Witty as the interviewer, your project questioned in depth, and HR."
      />
      <p className="dash-rise max-w-[72ch] rounded-xl border border-line bg-surface/60 px-4 py-3 text-[0.8125rem] text-muted">
        The order of rounds follows public candidate reports and changes by team and year. Every
        question here is Witness's own, written for the skill a round tests; none is a company's
        real question.
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {HIRING.map((entry, index) => {
          const done = Object.keys(saved[entry.id] ?? {}).length;
          return (
            <li key={entry.id} className="min-w-0">
              <button
                type="button"
                onClick={() => open(onNavigate, entry.id)}
                className="dash-rise fx-card group flex h-full w-full flex-col rounded-2xl border border-line bg-canvas p-5 text-left"
                style={{ "--dash-delay": `${index * 50}ms` } as CSSProperties}
              >
                <span className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink text-[1rem] font-bold text-canvas"
                  >
                    {entry.company.slice(0, 1)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[1.0625rem] font-semibold">
                      {entry.company}
                    </span>
                    <span className="block truncate text-[0.8125rem] text-muted">{entry.role}</span>
                  </span>
                </span>
                <span className="mt-3 line-clamp-2 text-[0.875rem] text-muted">
                  {entry.summary}
                </span>
                <span
                  className="mt-4 flex flex-wrap items-center gap-1"
                  aria-label={`${entry.rounds.length} rounds`}
                >
                  {entry.rounds.map((round, at) => (
                    <span
                      key={`${round.kind}-${at}`}
                      title={round.title}
                      className="rounded-md bg-surface-strong px-1.5 py-0.5 font-mono text-[0.625rem] font-semibold text-ink/80"
                    >
                      {ROUND_ICON[round.kind]}
                    </span>
                  ))}
                </span>
                <span className="mt-auto flex items-center justify-between gap-2 pt-4 text-[0.75rem] text-muted">
                  <span>{KIND_LABEL[entry.kind]}</span>
                  <span>{done > 0 ? `${done} practised` : "Not started"}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type Room = {
  key: string;
  title: string;
  kind: InterviewKind;
  prompts: string[];
  mode: "practice" | "mock";
  minutes: number;
};

function JourneyPage({
  data,
  source,
  journey,
  onNavigate,
}: {
  data: DashboardData;
  source: LearnSource;
  journey: HiringJourney;
  onNavigate: Props["onNavigate"];
}) {
  const ids = useId();
  const [room, setRoom] = useState<Room | null>(null);
  const [saved, setSaved] = useState(() => loadSaved()[journey.id] ?? {});
  const [project, setProject] = useState<{ name: string; questions: string[] } | null>(null);
  const [projectProblem, setProjectProblem] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const solvedOa = journey.oa.practice.filter((id) => data.practice.status[id]?.solved).length;

  const report = (key: string) => (result: InterviewReport) => {
    saveScore(journey.id, key, result.overall);
    setSaved(loadSaved()[journey.id] ?? {});
  };

  async function upload(file: File) {
    setProjectProblem(null);
    setReading(true);
    try {
      if (!/\.zip$/i.test(file.name)) throw new ZipError("Choose a .zip of your project.");
      const files = await readZip(await file.arrayBuffer());
      if (Object.keys(files).length === 0)
        throw new ZipError("No code files were found in that zip.");
      setProject({ name: file.name, questions: projectQuestions(files) });
    } catch (problem) {
      setProjectProblem(
        problem instanceof ZipError ? problem.message : "That zip couldn't be read.",
      );
    } finally {
      setReading(false);
    }
  }

  if (room) {
    return (
      <div className="space-y-4">
        <InterviewRoom
          key={room.key + room.mode}
          source={source}
          title={`${journey.company}: ${room.title}`}
          kind={room.kind}
          prompts={room.prompts}
          mode={room.mode}
          minutes={room.minutes}
          onClose={() => setRoom(null)}
          onReport={report(`${room.key}:${room.mode}`)}
        />
      </div>
    );
  }

  const startRoom = (round: HiringRound, at: number, mode: Room["mode"]) => {
    const kind = round.kind as Exclude<HiringRoundKind, "oa" | "repo" | "project">;
    setRoom({
      key: `${at}-${round.kind}`,
      title: round.title,
      kind,
      prompts: mode === "practice" ? ROUND_PROMPTS[kind].slice(0, 3) : ROUND_PROMPTS[kind],
      mode,
      minutes: round.minutes,
    });
  };

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={() => open(onNavigate, null)}
        className="group inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-muted hover:text-ink"
      >
        <span aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">
          ‹
        </span>
        All companies
      </button>
      <TabHeading title={`${journey.company}: ${journey.role}`} lead={journey.summary} />

      <section aria-labelledby={`${ids}-skills`} className="dash-rise">
        <h2
          id={`${ids}-skills`}
          aria-label="The skills it looks for"
          className="text-[1.125rem] font-semibold"
        >
          <Words text="The skills it looks for" />
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {journey.skills.map((skill) => (
            <li
              key={skill.name}
              className="min-w-0 rounded-xl border border-line bg-canvas px-4 py-3"
            >
              <p className="font-semibold break-words">{skill.name}</p>
              <p className="text-[0.8125rem] text-muted">{skill.why}</p>
              {skill.course && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      tab: "learn",
                      course: skill.course as Route["course"],
                      practiceCourse: null,
                    })
                  }
                  className="mt-1.5 text-[0.8125rem] font-medium text-signal underline-offset-2 hover:underline"
                >
                  Learn it
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby={`${ids}-rounds`}>
        <h2
          id={`${ids}-rounds`}
          aria-label="The rounds, in order"
          className="text-[1.125rem] font-semibold"
        >
          <Words text="The rounds, in order" />
        </h2>
        <ol className="hiring-steps mt-4 grid gap-3">
          {journey.rounds.map((round, at) => {
            const key = `${at}-${round.kind}`;
            const best = Math.max(
              saved[`${key}:practice`]?.score ?? 0,
              saved[`${key}:mock`]?.score ?? 0,
            );
            const done = best > 0 || (round.kind === "oa" && solvedOa > 0);
            return (
              <li
                key={key}
                className="dash-rise relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 rounded-2xl border border-line bg-canvas p-4 sm:p-5"
                style={{ "--dash-delay": `${at * 60}ms` } as CSSProperties}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-10 place-items-center rounded-xl font-mono text-[0.6875rem] font-bold ${done ? "bg-success text-on-success" : "bg-surface-strong text-ink"}`}
                >
                  {done ? "✓" : ROUND_ICON[round.kind]}
                </span>
                <div className="min-w-0">
                  <p className="text-[0.75rem] text-muted">
                    Round {at + 1} · about {round.minutes} min
                    {best > 0 ? ` · best ${best}/100` : ""}
                  </p>
                  <h3 className="font-semibold">{round.title}</h3>
                  <p className="text-[0.875rem] text-muted">{round.what}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {round.kind === "oa" ? (
                      <>
                        <a
                          href={testHref(journey.oa.testId)}
                          className="inline-flex h-9 items-center rounded-lg bg-signal px-3 text-[0.8125rem] font-semibold text-on-signal"
                        >
                          Take the timed assessment
                        </a>
                        <details className="group">
                          <summary className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink">
                            Practise first ({solvedOa}/{journey.oa.practice.length})
                          </summary>
                          <ul className="mt-2 grid gap-1 text-[0.8125rem]">
                            {journey.oa.practice.map((id) => (
                              <li key={id}>
                                <a
                                  href={taskHref(id)}
                                  className="text-ink underline-offset-2 hover:underline"
                                >
                                  {data.practice.problems.find((problem) => problem.id === id)
                                    ?.title ?? id}
                                </a>
                                {data.practice.status[id]?.solved && (
                                  <span className="ml-1.5 text-success">solved</span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </details>
                      </>
                    ) : round.kind === "repo" ? (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            tab: "repo",
                            course: null,
                            practiceCourse: null,
                            round: null,
                          })
                        }
                        className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-semibold hover:border-ink"
                      >
                        Open the repo rounds
                      </button>
                    ) : round.kind === "project" ? (
                      <ProjectUpload
                        reading={reading}
                        problem={projectProblem}
                        project={project}
                        onFile={(file) => void upload(file)}
                        onStart={(mode) =>
                          project &&
                          setRoom({
                            key,
                            title: `Project deep dive: ${project.name}`,
                            kind: "project",
                            prompts: project.questions,
                            mode,
                            minutes: round.minutes,
                          })
                        }
                      />
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startRoom(round, at, "practice")}
                          className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-semibold hover:border-ink"
                        >
                          Practise with Witty
                        </button>
                        <button
                          type="button"
                          onClick={() => startRoom(round, at, "mock")}
                          className="inline-flex h-9 items-center rounded-lg bg-ink px-3 text-[0.8125rem] font-semibold text-canvas"
                        >
                          Mock interview
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {!journey.rounds.some((round) => round.kind === "project") && (
        <section
          aria-labelledby={`${ids}-project`}
          className="rounded-2xl border border-line bg-canvas p-5"
        >
          <h2 id={`${ids}-project`} className="font-semibold">
            Your project, questioned in depth
          </h2>
          <p className="mt-1 text-[0.875rem] text-muted">
            Most technical interviews spend time on your project. Upload it and Witty asks what an
            interviewer would.
          </p>
          <div className="mt-3">
            <ProjectUpload
              reading={reading}
              problem={projectProblem}
              project={project}
              onFile={(file) => void upload(file)}
              onStart={(mode) =>
                project &&
                setRoom({
                  key: "project",
                  title: `Project deep dive: ${project.name}`,
                  kind: "project",
                  prompts: project.questions,
                  mode,
                  minutes: 30,
                })
              }
            />
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-dashed border-line-strong p-5">
        <h2 className="font-semibold">Full mock with a video interviewer</h2>
        <p className="mt-1 text-[0.875rem] text-muted">
          Coming next: every round back to back, with Witty on camera and a single report at the
          end. For now, take each round's mock above.
        </p>
      </section>
    </div>
  );
}

function ProjectUpload({
  reading,
  problem,
  project,
  onFile,
  onStart,
}: {
  reading: boolean;
  problem: string | null;
  project: { name: string; questions: string[] } | null;
  onFile: (file: File) => void;
  onStart: (mode: "practice" | "mock") => void;
}) {
  const ids = useId();
  return (
    <div className="grid w-full gap-2">
      <label
        htmlFor={`${ids}-zip`}
        className="inline-flex h-9 w-fit cursor-pointer items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-semibold hover:border-ink"
      >
        {reading
          ? "Reading your project…"
          : project
            ? "Upload a different zip"
            : "Upload your project (.zip)"}
      </label>
      <input
        id={`${ids}-zip`}
        type="file"
        accept=".zip,application/zip"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }}
      />
      <p className="text-[0.75rem] text-muted">
        Read in your browser and never uploaded: only the text files, without node_modules.
      </p>
      {problem && (
        <p role="alert" className="text-[0.8125rem] text-signal">
          {problem}
        </p>
      )}
      {project && (
        <div className="rounded-xl bg-surface/60 p-3">
          <p className="text-[0.8125rem] font-semibold">
            Witty has {project.questions.length} questions about {project.name}
          </p>
          <ul className="mt-1 list-disc pl-5 text-[0.8125rem] text-muted">
            {project.questions.slice(0, 2).map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onStart("practice")}
              className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-semibold hover:border-ink"
            >
              Practise with Witty
            </button>
            <button
              type="button"
              onClick={() => onStart("mock")}
              className="inline-flex h-9 items-center rounded-lg bg-ink px-3 text-[0.8125rem] font-semibold text-canvas"
            >
              Mock interview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
