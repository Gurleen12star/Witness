import { completeLab, labOf, allExperiments, labViva, type Lab } from "@witness/content/college";
import { projectLine, projectViva } from "@witness/shared/viva";
import { useEffect, useState } from "react";
import { ViewHead } from "@/features/desk/parts";
import { quietButton } from "@/features/desk/styles";
import { ZipError } from "@/features/hiring/zip";
import { InterviewStudio } from "@/features/hiring/studio/InterviewStudio";
import { fromViva, type StudioQuestion } from "@/features/hiring/studio/questions";
import type { StudioMode } from "@/features/hiring/studio/use-interview";
import type { CollegeDesk } from "./CollegeTab";
import { Drop } from "./Drop";
import { PROJECT_FILES, readProject } from "./ProjectShelf";
import {
  keepProject,
  keepViva,
  loadProjects,
  loadSheets,
  loadVivas,
  loadWork,
  type Project,
} from "./store";

type Subject =
  | { kind: "project"; id: string; title: string; line: string; project: Project }
  | { kind: "lab"; id: string; title: string; line: string; lab: Lab; code: string };
type Open = { subject: Subject; mode: StudioMode; turn: number };

/** The viva on a project or a lab: practised with help, or taken timed and marked. */
export function VivaView({ desk, item }: { desk: CollegeDesk; item: string | undefined }) {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [scores, setScores] = useState(loadVivas);
  const [open, setOpen] = useState<Open | null>(null);
  const [chosen, setChosen] = useState<string | undefined>(item);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [find, setFind] = useState("");
  useEffect(() => {
    let live = true;
    void loadProjects().then((list) => live && setProjects(list));
    return () => {
      live = false;
    };
  }, []);

  const [labs] = useState<Subject[]>(() => {
    const mine = loadSheets().flatMap((sheet) =>
      sheet.raw.map((raw, i): Subject => {
        const id = `${sheet.id}-${String(i + 1)}`;
        return {
          kind: "lab",
          id,
          title: raw.title,
          line: `From ${sheet.name}`,
          lab: completeLab(raw, sheet.text),
          code: loadWork(id).code ?? "",
        };
      }),
    );
    const classic = allExperiments().map((entry): Subject => ({
      kind: "lab",
      id: `x-${entry.id}`,
      title: entry.title,
      line: entry.subject,
      lab: labOf(entry),
      code: loadWork(`x-${entry.id}`).code ?? "",
    }));
    return [...mine, ...classic];
  });
  const works: Subject[] = (projects ?? []).map((project) => ({
    kind: "project",
    id: project.id,
    title: project.name,
    line: projectLine(project.files),
    project,
  }));
  const words = find.trim().toLowerCase();
  const labList = labs.filter(
    (subject) => !words || `${subject.title} ${subject.line}`.toLowerCase().includes(words),
  );
  const subject = [...works, ...labs].find((entry) => entry.id === chosen);

  const upload = async (file: File) => {
    setProblem(null);
    setBusy("Reading your project…");
    try {
      const project = await readProject(file);
      await keepProject(project);
      setProjects(await loadProjects());
      setChosen(project.id);
    } catch (error) {
      setProblem(error instanceof ZipError ? error.message : "That file couldn't be opened.");
    } finally {
      setBusy(null);
    }
  };
  const questions = ({ subject: of, mode, turn }: Open): StudioQuestion[] => {
    const real = mode === "real";
    if (of.kind === "project")
      return fromViva(projectViva(of.project.files, { count: real ? 12 : 8, turn }));
    const file = {
      c: "main.c",
      cpp: "main.cpp",
      java: "Main.java",
      python: "main.py",
      javascript: "script.js",
      sql: "answer.sql",
    }[of.lab.language];
    const lines = of.code.trim()
      ? projectViva({ [file]: of.code }, { count: 24, turn }).filter(
          (one) => one.part === "Your code",
        )
      : [];
    return labViva(of.lab, lines, { real, turn });
  };

  return (
    <div className="grid min-w-0 gap-9">
      <ViewHead
        title="Viva"
        lead="Witty is your external examiner. For a project it asks why this language, why this library, and what this very line does. For a lab it asks about the aim, the procedure, your code and the result."
      />
      {subject && (
        <section
          aria-labelledby="viva-chosen"
          className="studio-stage min-w-0 overflow-hidden rounded-3xl p-6 text-white sm:p-9"
        >
          <p className="text-[0.875rem] text-white/70">
            {subject.kind === "project" ? "Your project" : "Your lab"}
          </p>
          <h2
            id="viva-chosen"
            className="mt-1 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance break-words"
          >
            {subject.title}
          </h2>
          <p className="mt-1.5 text-[0.9375rem] text-white/75">{subject.line}</p>
          <div className="mt-7 grid min-w-0 gap-4 sm:grid-cols-2">
            <ModeButton
              title="Practice viva"
              text="No clock. Hints when you want them, a mark and a good answer after each question."
              label="Practise with Witty"
              onClick={() => setOpen({ subject, mode: "practice", turn: 0 })}
            />
            <ModeButton
              title="Timed viva"
              text="Two minutes for each question, no help, and a report with your marks at the end."
              label="Take it timed"
              strong
              onClick={() =>
                setOpen({
                  subject,
                  mode: "real",
                  turn: scores.filter((one) => one.title === subject.title).length,
                })
              }
            />
          </div>
        </section>
      )}
      <div className="grid min-w-0 gap-10 lg:grid-cols-2">
        <section aria-labelledby="viva-projects" className="min-w-0">
          <h2 id="viva-projects" className="text-[1.25rem] font-semibold">
            On a project
          </h2>
          {works.length > 0 && (
            <ul className="mt-3 grid min-w-0 gap-2">
              {works.map((entry) => (
                <Row key={entry.id} subject={entry} on={entry.id === chosen} onPick={setChosen} />
              ))}
            </ul>
          )}
          <div className="mt-4">
            <Drop
              accept={PROJECT_FILES}
              title="Drop your project's zip here"
              note="It's read in this browser and never uploaded. The questions come from your own files."
              busy={busy}
              onFile={(file) => void upload(file)}
            />
          </div>
          {problem && (
            <p role="alert" className="mt-3 rounded-xl bg-signal-soft px-4 py-3 text-[0.9375rem]">
              {problem}
            </p>
          )}
        </section>
        <section aria-labelledby="viva-labs" className="min-w-0">
          <h2 id="viva-labs" className="text-[1.25rem] font-semibold">
            On a lab
          </h2>
          <label htmlFor="viva-find" className="sr-only">
            Find a lab
          </label>
          <input
            id="viva-find"
            type="search"
            value={find}
            onChange={(event) => setFind(event.currentTarget.value)}
            placeholder="Find a lab, for example: scheduling"
            className="mt-3 h-11 w-full rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.9375rem]"
          />
          <ul className="mt-3 grid max-h-[28rem] min-w-0 gap-2 overflow-y-auto pr-1">
            {labList.map((entry) => (
              <Row key={entry.id} subject={entry} on={entry.id === chosen} onPick={setChosen} />
            ))}
            {labList.length === 0 && (
              <li className="text-[0.9375rem] text-muted">No lab by that name.</li>
            )}
          </ul>
        </section>
      </div>
      {scores.length > 0 && (
        <section aria-labelledby="viva-scores" className="min-w-0">
          <h2 id="viva-scores" className="text-[1.25rem] font-semibold">
            Your vivas so far
          </h2>
          <ul className="mt-3 min-w-0 divide-y divide-line border-y border-line">
            {scores.slice(0, 8).map((score) => (
              <li
                key={score.at}
                className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 py-2.5 text-[0.9375rem]"
              >
                <span className="min-w-0 break-words">{score.title}</span>
                <span className="text-muted">
                  {score.mode === "real" ? "Timed" : "Practice"}
                  <span className="ml-3 font-semibold text-ink tabular-nums">{score.score}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-[0.875rem]">
        <button type="button" className={quietButton} onClick={() => desk.onOpen("labs")}>
          Do a lab first
        </button>
      </p>
      {open && (
        <InterviewStudio
          key={`${open.subject.id}-${open.mode}-${String(open.turn)}`}
          source={desk.source}
          title={`Viva: ${open.subject.title}`}
          about={
            open.subject.kind === "project"
              ? "Your external examiner. The questions come from your own files."
              : "Your external examiner. It asks about the aim, the theory, your code and the result."
          }
          greeting={
            open.mode === "real"
              ? "Good morning. I'm your external examiner today. Put your notes aside and answer in your own words."
              : "Hello, I'm Witty. Let's practise your viva. Ask for a hint whenever you like."
          }
          kind="project"
          questions={questions(open)}
          mode={open.mode}
          minutes={Math.max(8, questions(open).length * 2)}
          passMark={50}
          onClose={() => setOpen(null)}
          onAgain={() => setOpen({ ...open, turn: open.turn + 1 })}
          onReport={(report) => {
            keepViva({
              title: open.subject.title,
              kind: open.subject.kind,
              mode: open.mode,
              score: report.overall,
              at: new Date().toISOString(),
            });
            setScores(loadVivas());
          }}
        />
      )}
    </div>
  );
}

function Row({
  subject,
  on,
  onPick,
}: {
  subject: Subject;
  on: boolean;
  onPick: (id: string) => void;
}) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-pressed={on}
        onClick={() => {
          onPick(subject.id);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        className="block w-full min-w-0 rounded-xl border border-line px-4 py-3 text-left transition-colors hover:border-ink aria-pressed:border-signal aria-pressed:bg-signal-soft"
      >
        <span className="block font-medium text-pretty break-words">{subject.title}</span>
        <span className="block text-[0.8125rem] text-muted">{subject.line}</span>
      </button>
    </li>
  );
}

function ModeButton({
  title,
  text,
  label,
  strong = false,
  onClick,
}: {
  title: string;
  text: string;
  label: string;
  strong?: boolean;
  onClick: () => void;
}) {
  return (
    <div className="flex min-w-0 flex-col items-start rounded-2xl border border-white/20 bg-white/5 p-5">
      <h3 className="text-[1.125rem] font-semibold">{title}</h3>
      <p className="mt-1 flex-1 text-[0.9375rem] text-pretty text-white/75">{text}</p>
      <button
        type="button"
        onClick={onClick}
        className={`mt-4 inline-flex h-11 items-center rounded-lg px-5 text-[0.9375rem] font-semibold transition-transform active:scale-[0.98] ${strong ? "bg-[#ff6b1a] text-black" : "bg-white text-black"}`}
      >
        {label}
      </button>
    </div>
  );
}
