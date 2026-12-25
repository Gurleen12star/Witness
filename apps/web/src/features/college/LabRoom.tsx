import { labViva, type Lab, type LabPart, type LabViva } from "@witness/content/college";
import { judgeAnswer } from "@witness/shared";
import { projectViva } from "@witness/shared/viva";
import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { InterviewStudio } from "@/features/hiring/studio/InterviewStudio";
import type { StudioMode } from "@/features/hiring/studio/use-interview";
import { canSpeak, speak, stopSpeaking } from "@/features/workspace/coach/voice";
import { CodeEditor } from "@/features/workspace/editor/CodeEditor";
import type { SimLanguage } from "../simulate/trace";
import type { CollegeDesk } from "./CollegeTab";
import { LabFile } from "./LabFile";
import { FILE_OF, NAME_OF, runProgram, sameAnswer, sameValues, START_OF, type Ran } from "./run";
import { keepViva, keepWork, loadWork, type LabWork } from "./store";

const Simulation = lazy(() =>
  import("../simulate/Simulation").then((m) => ({ default: m.Simulation })),
);
const SqlDesk = lazy(() => import("./SqlDesk").then((m) => ({ default: m.SqlDesk })));

const STEPS = [
  { id: "aim", label: "Aim" },
  { id: "software", label: "Requirements" },
  { id: "objectives", label: "Objectives" },
  { id: "theory", label: "Theory" },
  { id: "steps", label: "Algorithm" },
  { id: "procedure", label: "Procedure" },
  { id: "result", label: "Result" },
  { id: "learn", label: "Outcomes" },
  { id: "file", label: "My file" },
] as const;
type Step = (typeof STEPS)[number]["id"];

const ORIGIN: Record<Lab["origin"][LabPart], string> = {
  sheet: "From your sheet",
  witness: "Written by Witness",
  guide: "A guide: fill it in yourself",
};
const isSim = (language: string): language is SimLanguage => language !== "sql";

/** Words that carry a text: what a student's own version should mention. */
const keys = (text: string, most: number) =>
  [...new Set(text.toLowerCase().match(/[a-z]{4,}/g) ?? [])]
    .filter(
      (word) =>
        !/^(with|that|this|from|into|when|then|than|them|they|their|each|have|which|while|write|program|using|there|these|those|and|only|also|more|most|other|after|before|every)$/.test(
          word,
        ),
    )
    .slice(0, most);

/**
 * One lab over the whole screen: the practical file's parts on the left, taught one at a time, and
 * the student's program on the right, to run, to test and to watch.
 */
export function LabRoom({
  lab,
  workId,
  desk,
  onClose,
}: {
  lab: Lab;
  workId: string;
  desk: CollegeDesk;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [work, setWork] = useState<LabWork>(() => loadWork(workId));
  const [step, setStep] = useState<Step>("aim");
  const [side, setSide] = useState<"teach" | "code">("teach");
  const [viva, setViva] = useState<{ mode: StudioMode; questions: LabViva[]; turn: number } | null>(
    null,
  );
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      stopSpeaking();
      element?.close();
    };
  }, []);
  const put = (patch: Partial<LabWork>) =>
    setWork((before) => {
      const next = { ...before, ...patch };
      keepWork(workId, next);
      return next;
    });
  const reach = (next: Step) => {
    if (!work.done?.includes(step)) put({ done: [...(work.done ?? []), step] });
    setStep(next);
  };
  const at = STEPS.findIndex((entry) => entry.id === step);
  const after = STEPS[at + 1];
  const askViva = (mode: StudioMode, turn = 0) => {
    const file = isSim(lab.language) ? FILE_OF[lab.language] : "answer.sql";
    const code = work.code?.trim() ? projectViva({ [file]: work.code }, { count: 24, turn }) : [];
    setViva({
      mode,
      turn,
      questions: labViva(
        lab,
        code.filter((entry) => entry.part === "Your code"),
        { real: mode === "real", turn },
      ),
    });
  };
  return (
    <>
      <dialog
        ref={dialog}
        aria-label={`Lab: ${lab.title}`}
        onCancel={(event) => event.preventDefault()}
        className="m-0 h-dvh max-h-none w-screen max-w-none min-w-0 flex-col bg-canvas p-0 text-ink open:flex"
      >
        <header className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-3 py-2.5 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 shrink-0 items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink"
          >
            Leave
          </button>
          <div className="min-w-0 flex-1 basis-40">
            <p className="truncate text-[0.75rem] text-muted">{lab.subject}</p>
            <h1 className="truncate text-[1rem] font-semibold">{lab.title}</h1>
          </div>
          <div className="flex gap-1 rounded-lg bg-surface p-1 lg:hidden">
            {(["teach", "code"] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={side === id}
                onClick={() => setSide(id)}
                className="h-8 rounded-md px-3 text-[0.8125rem] font-medium text-muted aria-pressed:bg-canvas aria-pressed:text-ink aria-pressed:shadow-sm"
              >
                {id === "teach" ? "The lab" : "My program"}
              </button>
            ))}
          </div>
          <button type="button" className={quietButton} onClick={() => askViva("practice")}>
            Practise the viva
          </button>
        </header>
        <main className="min-h-0 min-w-0 flex-1 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <section
            aria-label="The lab"
            className={`h-full min-h-0 min-w-0 flex-col border-line lg:flex lg:border-r ${side === "teach" ? "flex" : "hidden"}`}
          >
            <nav
              aria-label="Parts of the lab"
              className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-3 py-2 [scrollbar-width:thin] sm:px-5"
            >
              {STEPS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-current={entry.id === step ? "step" : undefined}
                  onClick={() => setStep(entry.id)}
                  className="flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-medium text-muted transition-colors hover:text-ink aria-[current=step]:bg-ink aria-[current=step]:text-canvas"
                >
                  {work.done?.includes(entry.id) && entry.id !== step && (
                    <span aria-hidden="true" className="text-success">
                      ✓
                    </span>
                  )}
                  {entry.label}
                </button>
              ))}
            </nav>
            <div
              key={step}
              className="studio-ask min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6"
            >
              <Part lab={lab} step={step} work={work} put={put} desk={desk} onViva={askViva} />
              <div className="mt-8 flex flex-wrap gap-2.5 border-t border-line pt-5">
                {at > 0 && (
                  <button
                    type="button"
                    className={quietButton}
                    onClick={() => setStep(STEPS[at - 1]?.id ?? "aim")}
                  >
                    Back
                  </button>
                )}
                {after && (
                  <button type="button" className={primaryButton} onClick={() => reach(after.id)}>
                    Next: {after.label}
                  </button>
                )}
              </div>
            </div>
          </section>
          <section
            aria-label="My program"
            className={`h-full min-h-0 min-w-0 flex-col lg:flex ${side === "code" ? "flex" : "hidden"}`}
          >
            {isSim(lab.language) ? (
              <Program lab={lab} work={work} put={put} />
            ) : (
              <Suspense fallback={<p className="p-5 text-muted">Opening the database…</p>}>
                <SqlDesk source={desk.source} lab={lab} work={work} put={put} />
              </Suspense>
            )}
          </section>
        </main>
      </dialog>
      {viva && (
        <InterviewStudio
          key={`${viva.mode}-${String(viva.turn)}`}
          source={desk.source}
          title={`Viva: ${lab.title}`}
          about="Witty is your external examiner. It asks about the aim, the theory, your own lines and the result."
          greeting={
            viva.mode === "real"
              ? "Good morning. I'm your examiner for this lab. Put your file aside and answer in your own words."
              : "Hello, I'm Witty. Let's practise your viva. Ask for a hint whenever you like."
          }
          kind="project"
          questions={viva.questions}
          mode={viva.mode}
          minutes={Math.max(8, viva.questions.length * 2)}
          passMark={50}
          onClose={() => setViva(null)}
          onAgain={() => askViva(viva.mode, viva.turn + 1)}
          onReport={(report) =>
            keepViva({
              title: lab.title,
              kind: "lab",
              mode: viva.mode,
              score: report.overall,
              at: new Date().toISOString(),
            })
          }
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ The left side */

function Aloud({ text }: { text: string }) {
  const [on, setOn] = useState(false);
  if (!canSpeak()) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        if (on) {
          stopSpeaking();
          setOn(false);
        } else {
          setOn(true);
          speak(text, "en-IN", () => setOn(false));
        }
      }}
      className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink aria-pressed:border-signal aria-pressed:text-signal"
    >
      {on ? "Stop" : "Read it to me"}
    </button>
  );
}

const Head = ({
  title,
  how,
  origin,
  aloud,
}: {
  title: string;
  how: string;
  origin?: string;
  aloud?: string;
}) => (
  <div className="min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-[1.5rem] font-semibold tracking-[-0.015em]">{title}</h2>
      {aloud && <Aloud text={aloud} />}
    </div>
    <p className="mt-1.5 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">{how}</p>
    {origin && <p className="mt-4 text-[0.8125rem] font-medium text-signal">{origin}</p>}
  </div>
);

/** A box to write one's own version in, checked against what it should mention. */
function Write({
  label,
  hint,
  value,
  onChange,
  model,
  need,
  rows = 4,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (text: string) => void;
  model: string;
  need: { label: string; any: string[] }[];
  rows?: number;
}) {
  const id = useId();
  const [checked, setChecked] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const points = need.filter((point) => point.any.length > 0);
  const result = checked === null ? null : judgeAnswer(checked, points);
  return (
    <div className="mt-6 min-w-0 rounded-2xl bg-surface p-4 sm:p-5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <p className="mt-0.5 text-[0.8125rem] text-muted">{hint}</p>
      <textarea
        id={id}
        value={value}
        rows={rows}
        maxLength={3000}
        onChange={(event) => onChange(event.currentTarget.value)}
        className="mt-3 block w-full resize-y rounded-xl border border-line-strong bg-canvas px-3.5 py-3 text-[0.9375rem] leading-relaxed"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!value.trim()}
          onClick={() => setChecked(value)}
          className={quietButton}
        >
          Check it
        </button>
        <button type="button" className={quietButton} onClick={() => setShown(!shown)}>
          {shown ? "Hide the example" : "Show an example"}
        </button>
      </div>
      <div aria-live="polite">
        {result && (
          <p
            className={`mt-3 rounded-lg px-3 py-2 text-[0.9375rem] text-pretty ${result.verdict === "right" ? "bg-success-soft" : "bg-signal-soft"}`}
          >
            {result.mark.tooShort
              ? "That's too short to judge. Write a full sentence."
              : result.verdict === "right"
                ? "Good. That's how it stands in a practical file."
                : `Nearly. Say something about this too: ${result.missing.join("; ")}.`}
          </p>
        )}
        {shown && (
          <p className="ai-rise mt-3 border-l-[3px] border-success pl-3 text-[0.9375rem] text-pretty whitespace-pre-line">
            {model}
          </p>
        )}
      </div>
    </div>
  );
}

const Lines = ({ items, ordered = false }: { items: string[]; ordered?: boolean }) => (
  <ol className="mt-3 grid min-w-0 gap-2.5">
    {items.map((item, i) => (
      <li key={i} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-3 text-[1rem]">
        {ordered ? (
          <span className="grid size-7 place-items-center rounded-full bg-surface-strong text-[0.8125rem] font-semibold tabular-nums">
            {i + 1}
          </span>
        ) : (
          <span aria-hidden="true" className="mt-2.5 size-1.5 rounded-full bg-signal" />
        )}
        <span className="min-w-0 self-center text-pretty break-words">{item}</span>
      </li>
    ))}
  </ol>
);

function Part({
  lab,
  step,
  work,
  put,
  desk,
  onViva,
}: {
  lab: Lab;
  step: Step;
  work: LabWork;
  put: (patch: Partial<LabWork>) => void;
  desk: CollegeDesk;
  onViva: (mode: StudioMode) => void;
}): ReactNode {
  switch (step) {
    case "aim":
      return (
        <>
          <Head
            title="Aim"
            how="One sentence that says what the program does. It begins with “To”, names what goes in and what comes out, and doesn't say how."
            origin={ORIGIN[lab.origin.aim]}
            aloud={lab.aim}
          />
          <p className="mt-2 text-[1.125rem] leading-relaxed text-pretty">{lab.aim}</p>
          <Write
            label="Write it in your own words"
            hint="An examiner notices a copied aim at once."
            value={work.aim ?? ""}
            onChange={(aim) => put({ aim })}
            model={lab.aim}
            rows={2}
            need={[
              { label: "begin with “To”", any: ["to"] },
              {
                label: "what the program is about",
                any: keys(`${lab.aim} ${lab.title}`, 9).map((word) => `${word.slice(0, 6)}*`),
              },
            ]}
          />
        </>
      );
    case "software":
      return (
        <>
          <Head
            title="Requirements"
            how="What somebody needs to do this lab again: the machine, the language with its version, and the tool you typed in."
            origin={ORIGIN[lab.origin.software]}
          />
          <Lines items={lab.software} />
          <p className="mt-6 rounded-2xl bg-surface p-4 text-[0.9375rem] text-pretty">
            Here you need none of it: your program runs in this page. On your own machine you would
            install these first.
          </p>
        </>
      );
    case "objectives":
      return (
        <>
          <Head
            title="Objectives"
            how="What you should be able to do afterwards. The aim is about the program, the objectives are about you."
            origin={ORIGIN[lab.origin.objectives]}
          />
          <Lines items={lab.objectives} />
        </>
      );
    case "theory":
      return (
        <>
          <Head
            title="Theory"
            how="The idea behind the program in five to eight sentences: what it is, how it works, where it's used."
            origin={ORIGIN[lab.origin.theory]}
            aloud={lab.theory}
          />
          <p className="mt-2 text-[1.0625rem] leading-[1.75] text-pretty">{lab.theory}</p>
          {lab.lesson && (
            <a
              href={desk.lessonHref(lab.lesson.course, lab.lesson.lesson)}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-block text-[0.9375rem] font-medium underline underline-offset-4"
            >
              Read more in the textbook: {lab.lesson.title}
            </a>
          )}
          <Write
            label="Say it in your own words"
            hint="Four sentences are enough. Close your eyes first and tell it to somebody."
            value={work.theory ?? ""}
            onChange={(theory) => put({ theory })}
            model={lab.theory}
            rows={5}
            need={
              lab.origin.theory === "guide"
                ? [
                    { label: "what it is", any: ["is", "are", "means"] },
                    { label: "why or where it's used", any: ["because", "used", "so", "when"] },
                  ]
                : [
                    {
                      label: "the main idea",
                      any: keys(lab.theory, 8).map((word) => `${word.slice(0, 6)}*`),
                    },
                    {
                      label: "how it works",
                      any: keys(lab.theory.slice(lab.theory.length / 3), 10).map(
                        (word) => `${word.slice(0, 6)}*`,
                      ),
                    },
                  ]
            }
          />
        </>
      );
    case "steps":
      return (
        <>
          <Head
            title="Algorithm"
            how="Numbered steps in plain words, from Start to Stop. No code yet: a friend who can't program should be able to follow them with a pencil."
            origin={ORIGIN[lab.origin.steps]}
            aloud={lab.steps.join(". ")}
          />
          <Lines items={lab.steps} ordered />
          {lab.cost && (
            <p className="mt-5 text-[0.9375rem] text-pretty">
              <span className="font-semibold">What it costs: </span>
              {lab.cost}
            </p>
          )}
          <Write
            label="Write your own steps"
            hint="One step a line. Say what's repeated and when it ends."
            value={work.steps ?? ""}
            onChange={(steps) => put({ steps })}
            model={lab.steps.map((one, i) => `${String(i + 1)}. ${one}`).join("\n")}
            rows={7}
            need={[
              {
                label: "how it starts",
                any: ["start", "read*", "input", "take*", "begin*", "enter"],
              },
              {
                label: "the main step",
                any: keys(lab.steps.slice(1, -1).join(" "), 10).map(
                  (word) => `${word.slice(0, 6)}*`,
                ),
              },
              {
                label: "how it ends",
                any: ["stop", "print*", "output", "end", "show*", "display*"],
              },
            ]}
          />
        </>
      );
    case "procedure":
      return (
        <>
          <Head
            title="Procedure"
            how="What you do at the computer, in order. Do it now, on the right."
          />
          <Lines
            ordered
            items={[
              `Choose ${NAME_OF[lab.language]} and read the empty program: where will your steps go?`,
              "Turn step 2 of your algorithm into code: read what's typed. Run it and look.",
              "Add one step at a time and run after each. A mistake is then always in the last lines.",
              lab.tries.length
                ? "Press Check my program: it runs with the samples and compares what comes out."
                : "Run it with three inputs of your own: a normal one, a small one, a strange one.",
              "Press Simulate and follow the values line by line until you could draw them yourself.",
              "Copy the output into your file under Result.",
            ]}
          />
        </>
      );
    case "result":
      return (
        <>
          <Head
            title="Result"
            how="What the program printed for your inputs, and one sentence that says the aim was reached."
          />
          {lab.tries.length > 0 && (
            <div className="mt-4 min-w-0 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[24rem] text-left text-[0.875rem]">
                <thead>
                  <tr className="border-b border-line bg-surface">
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Typed
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Must print
                    </th>
                  </tr>
                </thead>
                <tbody className="align-top font-mono text-[0.8125rem]">
                  {lab.tries.map((one, i) => (
                    <tr key={i} className="border-b border-line last:border-0">
                      <td className="px-3 py-2 break-words whitespace-pre-wrap">
                        {one.input.trim()}
                      </td>
                      <td className="px-3 py-2 break-words whitespace-pre-wrap">
                        {one.output.trim()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Write
            label="Write your result"
            hint="Name an input, what came out, and whether that's right."
            value={work.result ?? ""}
            onChange={(result) => put({ result })}
            model={`The program was run with ${lab.tries[0]?.input.trim().replace(/\n/g, ", ") ?? "my own values"} and printed ${lab.tries[0]?.output.trim().replace(/\n/g, "; ") ?? "the expected output"}. This is correct, so the aim was reached.`}
            need={[
              {
                label: "the input you used",
                any: ["input", "with", "typed", "entered", "gave", "values", "for"],
              },
              {
                label: "what came out",
                any: ["print*", "output", "result", "gives", "gave", "shows", "showed"],
              },
              {
                label: "that it's right",
                any: [
                  "correct",
                  "right",
                  "expected",
                  "matches",
                  "successful*",
                  "reached",
                  "verified",
                ],
              },
            ]}
          />
        </>
      );
    case "learn":
      return (
        <>
          <Head
            title="Learning outcomes"
            how="Read each line and ask yourself honestly: can I do this without looking?"
            origin={ORIGIN[lab.origin.learn]}
          />
          <Lines items={lab.learn} />
          <div className="mt-7 rounded-2xl bg-signal-soft p-5">
            <h3 className="text-[1.125rem] font-semibold">The viva</h3>
            <p className="mt-1 max-w-[56ch] text-[0.9375rem] text-pretty">
              Witty asks about the aim, the theory and your own lines. Practise first, then take it
              timed and marked.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button type="button" className={primaryButton} onClick={() => onViva("practice")}>
                Practise it
              </button>
              <button type="button" className={quietButton} onClick={() => onViva("real")}>
                Take it timed
              </button>
            </div>
          </div>
        </>
      );
    case "file":
      return <LabFile lab={lab} work={work} />;
  }
}

/* ------------------------------------------------------------------ The right side */

type Checked = { input: string; want: string; got: string; ok: boolean };

function Program({
  lab,
  work,
  put,
}: {
  lab: Lab;
  work: LabWork;
  put: (patch: Partial<LabWork>) => void;
}) {
  const [language, setLanguage] = useState<SimLanguage>(() => {
    const kept = work.language as SimLanguage | undefined;
    return kept && kept in FILE_OF ? kept : (lab.language as SimLanguage);
  });
  const [code, setCode] = useState(() => work.code ?? START_OF[language]);
  const [typed, setTyped] = useState(() => lab.tries[0]?.input.trimEnd() ?? "");
  const [ran, setRan] = useState<Ran | null>(null);
  const [checks, setChecks] = useState<Checked[] | null>(null);
  const [busy, setBusy] = useState<"run" | "check" | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [watch, setWatch] = useState<{ code: string; mine: boolean } | null>(null);
  const [sure, setSure] = useState<SimLanguage | null>(null);
  const file = FILE_OF[language];
  const change = (next: string) => {
    setCode(next);
    put({ code: next, language });
  };
  const choose = (next: SimLanguage) => {
    setLanguage(next);
    setCode(START_OF[next]);
    setRan(null);
    setChecks(null);
    setSure(null);
    put({ code: START_OF[next], language: next });
  };
  const run = async () => {
    setBusy("run");
    setTrouble(null);
    setChecks(null);
    try {
      setRan(await runProgram(language, { [file]: code }, `${typed}\n`));
    } catch (error) {
      setTrouble(error instanceof Error ? error.message : "It didn't run.");
    } finally {
      setBusy(null);
    }
  };
  const check = async () => {
    setBusy("check");
    setTrouble(null);
    setRan(null);
    try {
      const results: Checked[] = [];
      for (const one of lab.tries) {
        const done = await runProgram(language, { [file]: code }, one.input);
        results.push({
          input: one.input.trim(),
          want: one.output.trim(),
          got: done.problem ?? done.out.trim(),
          ok:
            !done.problem && (sameAnswer(done.out, one.output) || sameValues(done.out, one.output)),
        });
      }
      setChecks(results);
      put({ passed: results.filter((one) => one.ok).length, of: results.length });
    } catch (error) {
      setTrouble(error instanceof Error ? error.message : "It didn't run.");
    } finally {
      setBusy(null);
    }
  };
  const codes = useMemo(
    () => (watch ? [{ language, code: watch.code, typed: `${typed}\n` }] : []),
    [watch, language, typed],
  );
  const passed = checks?.filter((one) => one.ok).length ?? 0;
  const solved = Boolean(work.of) && work.passed === work.of;
  if (watch)
    return (
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        <button type="button" className={`${quietButton} mb-4`} onClick={() => setWatch(null)}>
          Back to my program
        </button>
        <Suspense fallback={<p className="text-muted">Getting it ready…</p>}>
          <Simulation
            codes={codes}
            title={watch.mine ? "Your program, line by line" : "A finished program, line by line"}
          />
        </Suspense>
      </div>
    );
  return (
    <>
      <div className="flex min-w-0 flex-wrap items-center gap-2 border-b border-line px-3 py-2 sm:px-4">
        <label htmlFor="lab-language" className="sr-only">
          Language
        </label>
        <select
          id="lab-language"
          value={language}
          onChange={(event) => {
            const next = event.currentTarget.value as SimLanguage;
            if (code.trim() && code !== START_OF[language]) setSure(next);
            else choose(next);
          }}
          className="h-9 rounded-lg border border-line-strong bg-canvas px-2 text-[0.8125rem] font-medium"
        >
          {(Object.keys(FILE_OF) as SimLanguage[]).map((id) => (
            <option key={id} value={id}>
              {NAME_OF[id]}
            </option>
          ))}
        </select>
        <span className="flex-1" />
        <button
          type="button"
          className={quietButton}
          disabled={busy !== null || !code.trim()}
          onClick={() => setWatch({ code, mine: true })}
        >
          Simulate
        </button>
        <button
          type="button"
          className={quietButton}
          disabled={busy !== null}
          onClick={() => void run()}
        >
          {busy === "run" ? "Running…" : "Run"}
        </button>
        {lab.tries.length > 0 && (
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal disabled:opacity-50"
            disabled={busy !== null}
            onClick={() => void check()}
          >
            {busy === "check" ? "Checking…" : "Check my program"}
          </button>
        )}
      </div>
      {sure && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2.5 bg-signal-soft px-4 py-2.5 text-[0.875rem]"
        >
          Start again in {NAME_OF[sure]}? Your {NAME_OF[language]} program is replaced.
          <button type="button" className={quietButton} onClick={() => setSure(null)}>
            Keep mine
          </button>
          <button type="button" className={primaryButton} onClick={() => choose(sure)}>
            Start again
          </button>
        </div>
      )}
      <div className="flex min-h-[18rem] min-w-0 flex-[3] flex-col lg:min-h-0">
        <CodeEditor
          key={language}
          file={file}
          value={code}
          onChange={change}
          readOnly={false}
          fontSize={14}
          marks={[]}
          onRun={() => void run()}
        />
      </div>
      <div className="min-h-[14rem] min-w-0 flex-[2] overflow-y-auto border-t border-line bg-surface/50 p-4 lg:min-h-0">
        <label htmlFor="lab-typed" className="text-[0.8125rem] font-semibold">
          What's typed at the program
        </label>
        <textarea
          id="lab-typed"
          value={typed}
          rows={Math.min(5, Math.max(1, typed.split("\n").length))}
          onChange={(event) => setTyped(event.currentTarget.value)}
          spellCheck={false}
          className="mt-1.5 block w-full resize-y rounded-lg border border-line-strong bg-canvas px-3 py-2 font-mono text-[0.875rem]"
        />
        <div aria-live="polite">
          {trouble && (
            <p role="alert" className="mt-3 rounded-lg bg-signal-soft px-3 py-2 text-[0.9375rem]">
              {trouble}
            </p>
          )}
          {ran && (
            <div className="mt-3">
              <p className="text-[0.8125rem] font-semibold">
                {ran.problem ? "It stopped" : "It printed"}
              </p>
              <pre className="mt-1.5 max-h-64 overflow-auto rounded-lg border border-line bg-[var(--code-bg)] p-3 font-mono text-[0.875rem] whitespace-pre-wrap">
                {ran.out || (ran.problem ? "" : "Nothing yet. Did you print the result?")}
              </pre>
              {ran.problem && (
                <p className="mt-2 rounded-lg bg-signal-soft px-3 py-2 text-[0.9375rem] text-pretty">
                  {ran.problem}
                </p>
              )}
            </div>
          )}
          {checks && (
            <div className="mt-4">
              <p className="font-semibold">
                {passed === checks.length
                  ? "All samples are right. Now write your result."
                  : `${String(passed)} of ${String(checks.length)} samples are right`}
              </p>
              <ul className="mt-2 grid gap-2">
                {checks.map((one, i) => (
                  <li
                    key={i}
                    className={`min-w-0 rounded-lg px-3 py-2 text-[0.875rem] ${one.ok ? "bg-success-soft" : "bg-signal-soft"}`}
                  >
                    <p className="break-words">
                      <span className="font-semibold">{one.ok ? "✓ " : "✗ "}</span>
                      Typed <code className="font-mono">{one.input.replace(/\n/g, " ⏎ ")}</code>
                    </p>
                    {!one.ok && (
                      <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                        <div className="min-w-0">
                          <p className="text-[0.75rem] text-muted">Should print</p>
                          <pre className="font-mono text-[0.8125rem] whitespace-pre-wrap">
                            {one.want}
                          </pre>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[0.75rem] text-muted">Yours</p>
                          <pre className="font-mono text-[0.8125rem] whitespace-pre-wrap">
                            {one.got || "nothing"}
                          </pre>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              {passed < checks.length && (
                <button
                  type="button"
                  className={`${quietButton} mt-3`}
                  onClick={() => {
                    const wrong = checks.find((one) => !one.ok);
                    if (wrong) setTyped(wrong.input);
                    setWatch({ code, mine: true });
                  }}
                >
                  Watch where it goes wrong
                </button>
              )}
            </div>
          )}
          {lab.code && (solved || (checks && passed < checks.length)) && (
            <button
              type="button"
              className="mt-4 block text-[0.875rem] font-medium underline underline-offset-4"
              onClick={() => {
                setLanguage(lab.language as SimLanguage);
                setWatch({ code: lab.code, mine: false });
              }}
            >
              {solved ? "Compare with a finished program" : "Stuck? Watch a finished program run"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
