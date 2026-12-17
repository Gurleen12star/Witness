import {
  checkLogic,
  LOGIC_STEPS,
  syntaxFor,
  type PublicTask,
  type TaskProgress,
} from "@witness/content";
import type { CodeLanguage } from "@witness/shared";
import { useId, useMemo, useState } from "react";
import { CodeBlock } from "./blocks/CodeBlock";
import { LearnError, WALKTHROUGH_AFTER, type Walkthrough } from "./source";

type Tab = "logic" | "syntax" | "steps";

const TAB_KEY = "witness-think-tab";
const STEPS_KEY = "witness-logic-steps";

const TABS: { id: Tab; label: string }[] = [
  { id: "logic", label: "Build the logic" },
  { id: "syntax", label: "Syntax" },
  { id: "steps", label: "Step-by-step solution" },
];

function readTab(): Tab {
  try {
    const value = localStorage.getItem(TAB_KEY);
    return value === "syntax" || value === "steps" || value === "logic" ? value : "logic";
  } catch {
    return "logic";
  }
}

function readSteps(taskId: string): string[] {
  try {
    const all: unknown = JSON.parse(localStorage.getItem(STEPS_KEY) ?? "{}");
    const steps = all && typeof all === "object" ? (all as Record<string, unknown>)[taskId] : null;
    return Array.isArray(steps) && steps.every((step) => typeof step === "string")
      ? (steps as string[])
      : [""];
  } catch {
    return [""];
  }
}

function writeSteps(taskId: string, steps: string[]) {
  try {
    const all: unknown = JSON.parse(localStorage.getItem(STEPS_KEY) ?? "{}");
    const next = { ...(all && typeof all === "object" ? all : {}), [taskId]: steps.slice(0, 20) };
    localStorage.setItem(STEPS_KEY, JSON.stringify(next));
  } catch {
    // Storage may be off; the steps stay on screen for now.
  }
}

const textOf = (task: PublicTask) =>
  task.statement
    .flatMap((block) =>
      block.type === "p" ? [block.text] : block.type === "list" ? block.items : [],
    )
    .join(" ");

const LANGUAGE_OF: Record<string, CodeLanguage> = {
  html: "html",
  css: "css",
  js: "javascript",
  jsx: "jsx",
  ts: "javascript",
  sql: "sql",
  py: "python",
  java: "java",
  go: "go",
  cs: "csharp",
};
const languageOfFile = (path: string): CodeLanguage =>
  LANGUAGE_OF[path.split(".").pop() ?? ""] ?? "text";

/**
 * Before and beside the code: build the logic first (a method and the student's own steps),
 * look up the syntax, and, after honest tries, a step-by-step solution.
 */
export function ThinkFirst({
  task,
  progress,
  onWalkthrough,
}: {
  task: PublicTask;
  progress: TaskProgress;
  onWalkthrough: () => Promise<Walkthrough>;
}) {
  const ids = useId();
  const [tab, setTab] = useState<Tab>(readTab);
  const choose = (next: Tab) => {
    setTab(next);
    try {
      localStorage.setItem(TAB_KEY, next);
    } catch {
      // Remembering the tab is a nicety.
    }
  };
  return (
    <section
      aria-label="Think it through"
      className="mt-5 overflow-hidden rounded-xl border border-line bg-canvas"
    >
      <div
        role="tablist"
        aria-label="Ways to get unstuck"
        className="grid grid-cols-3 gap-1 border-b border-line bg-surface p-1"
      >
        {TABS.map((entry) => (
          <button
            key={entry.id}
            id={`${ids}-${entry.id}`}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            aria-controls={`${ids}-panel`}
            onClick={() => choose(entry.id)}
            className={`min-w-0 rounded-md px-2 py-1.5 text-center text-[0.8125rem] leading-snug font-semibold text-balance transition-colors ${
              tab === entry.id ? "bg-canvas text-ink shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>
      <div id={`${ids}-panel`} role="tabpanel" aria-labelledby={`${ids}-${tab}`} className="p-4">
        {tab === "logic" && <LogicTab task={task} />}
        {tab === "syntax" && <SyntaxTab task={task} />}
        {tab === "steps" && (
          <StepsTab key={task.id} progress={progress} onWalkthrough={onWalkthrough} />
        )}
      </div>
    </section>
  );
}

function LogicTab({ task }: { task: PublicTask }) {
  const ids = useId();
  const [steps, setSteps] = useState<string[]>(() => readSteps(task.id));
  const [checked, setChecked] = useState(false);
  const statement = useMemo(() => textOf(task), [task]);
  const checks = checkLogic(steps, statement);
  const update = (next: string[]) => {
    setSteps(next);
    setChecked(false);
    writeSteps(task.id, next);
  };
  return (
    <div className="space-y-4">
      <details className="group rounded-lg bg-surface p-3">
        <summary className="cursor-pointer text-[0.875rem] font-semibold text-ink">
          How to build logic, in five steps
        </summary>
        <ol className="mt-2 grid gap-2 text-[0.8125rem]">
          {LOGIC_STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-2">
              <span className="font-mono text-signal">{index + 1}</span>
              <span>
                <span className="font-semibold text-ink">{step.title}.</span>{" "}
                <span className="text-muted">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </details>

      <div>
        <p className="text-[0.875rem] font-semibold text-ink">Your steps, in plain words</p>
        <p className="text-[0.75rem] text-muted">
          Write them before the code. Kept on this device
          {task.flowchartRequired ? "; draw them as your flowchart too" : ""}.
        </p>
        <ol className="mt-2 grid gap-1.5">
          {steps.map((step, index) => (
            <li key={index} className="flex min-w-0 items-center gap-2">
              <span className="w-5 shrink-0 text-right font-mono text-[0.75rem] text-muted">
                {index + 1}
              </span>
              <label htmlFor={`${ids}-${index}`} className="sr-only">
                Step {index + 1}
              </label>
              <input
                id={`${ids}-${index}`}
                value={step}
                maxLength={200}
                placeholder={
                  index === 0 ? "For example: Read the list of marks" : "The next action…"
                }
                onChange={(event) =>
                  update(steps.map((entry, at) => (at === index ? event.target.value : entry)))
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" && steps.length < 20) {
                    event.preventDefault();
                    update([...steps.slice(0, index + 1), "", ...steps.slice(index + 1)]);
                    window.requestAnimationFrame(() =>
                      document.getElementById(`${ids}-${index + 1}`)?.focus(),
                    );
                  }
                }}
                className="h-9 min-w-0 flex-1 rounded-md border border-line-strong bg-canvas px-2.5 text-[0.875rem]"
              />
              <button
                type="button"
                onClick={() =>
                  update(steps.length > 1 ? steps.filter((_, at) => at !== index) : [""])
                }
                className="grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink"
              >
                <span className="sr-only">Remove step {index + 1}</span>
                <span aria-hidden="true">✕</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={steps.length >= 20}
            onClick={() => update([...steps, ""])}
            className="inline-flex h-8 items-center rounded-md border border-line-strong px-2.5 text-[0.8125rem] font-medium hover:border-ink disabled:opacity-50"
          >
            Add a step
          </button>
          <button
            type="button"
            onClick={() => setChecked(true)}
            className="inline-flex h-8 items-center rounded-md bg-ink px-2.5 text-[0.8125rem] font-semibold text-canvas"
          >
            Check my logic
          </button>
        </div>
      </div>

      {checked && (
        <ul aria-live="polite" className="grid gap-1 text-[0.8125rem]">
          {checks.map((check) => (
            <li key={check.label} className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className={`grid size-4 place-items-center rounded-full text-[0.625rem] ${check.ok ? "bg-success text-on-success" : "bg-surface-strong text-muted"}`}
              >
                {check.ok ? "✓" : "·"}
              </span>
              <span className={check.ok ? "text-ink" : "text-muted"}>
                {check.label}
                <span className="sr-only">{check.ok ? ": yes" : ": not yet"}</span>
              </span>
            </li>
          ))}
          <li className="mt-1 text-muted">
            {checks.every((check) => check.ok)
              ? "Good steps. Dry run them on the first example, then turn each into code."
              : "A checklist, not a grade: add what's missing, then dry run your steps on an example."}
          </li>
        </ul>
      )}
    </div>
  );
}

function SyntaxTab({ task }: { task: PublicTask }) {
  const sheets = syntaxFor(task.language, Object.keys(task.starter));
  if (sheets.length === 0) {
    return <p className="text-[0.875rem] text-muted">No syntax cards for this language yet.</p>;
  }
  return (
    <div className="space-y-4">
      <p className="text-[0.8125rem] text-muted">
        The forms most tasks need. Look them up here instead of guessing.
      </p>
      {sheets.map((sheet) => (
        <div key={sheet.language} className="space-y-2">
          <h3 className="text-[0.875rem] font-semibold text-ink">{sheet.language}</h3>
          <div className="grid gap-2">
            {sheet.cards.map((card) => (
              <details key={card.title} className="group rounded-lg border border-line">
                <summary className="cursor-pointer px-3 py-2 text-[0.8125rem] font-medium text-ink">
                  {card.title}
                </summary>
                <div className="space-y-1.5 px-3 pb-3">
                  <CodeBlock code={card.code} language={syntaxLanguage(sheet.language)} />
                  <p className="text-[0.75rem] text-muted">{card.note}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function syntaxLanguage(name: string): CodeLanguage {
  if (name === "HTML") return "html";
  if (name === "CSS") return "css";
  if (name === "SQL") return "sql";
  if (name === "Python") return "python";
  if (name.startsWith("Java")) return name === "JavaScript" ? "javascript" : "java";
  if (name === "Go") return "go";
  if (name === "C#") return "csharp";
  if (name === "React" || name === "Vue" || name === "Angular") return "jsx";
  return "javascript";
}

function StepsTab({
  progress,
  onWalkthrough,
}: {
  progress: TaskProgress;
  onWalkthrough: () => Promise<Walkthrough>;
}) {
  const [state, setState] = useState<
    | { name: "idle" }
    | { name: "confirm" }
    | { name: "loading" }
    | { name: "open"; walkthrough: Walkthrough }
    | { name: "error"; message: string }
  >({ name: "idle" });
  const [file, setFile] = useState<string | null>(null);
  const ready = progress.solved || progress.failedSubmissions >= WALKTHROUGH_AFTER;

  const open = async () => {
    setState({ name: "loading" });
    try {
      const walkthrough = await onWalkthrough();
      setFile(Object.keys(walkthrough.solution)[0] ?? null);
      setState({ name: "open", walkthrough });
    } catch (problem) {
      setState({
        name: "error",
        message:
          problem instanceof LearnError && problem.message
            ? problem.message
            : "The walkthrough couldn't be opened. Try again.",
      });
    }
  };

  if (state.name === "open") {
    const { walkthrough } = state;
    const files = Object.keys(walkthrough.solution);
    const shown = file && walkthrough.solution[file] !== undefined ? file : files[0];
    return (
      <div className="space-y-4">
        <ol className="grid gap-2">
          {walkthrough.steps.map((step, index) => (
            <li key={index} className="rounded-lg bg-surface p-3 text-[0.875rem]">
              <span className="font-semibold text-signal">Step {index + 1}. </span>
              <span className="text-ink/90">{step}</span>
            </li>
          ))}
        </ol>
        {walkthrough.mistakes.length > 0 && (
          <div>
            <p className="text-[0.875rem] font-semibold text-ink">Watch out for</p>
            <ul className="mt-1 grid list-disc gap-1 pl-5 text-[0.8125rem] text-muted">
              {walkthrough.mistakes.map((mistake) => (
                <li key={mistake}>{mistake}</li>
              ))}
            </ul>
          </div>
        )}
        {shown ? (
          <div className="space-y-2">
            <p className="text-[0.875rem] font-semibold text-ink">A reference answer</p>
            {files.length > 1 && (
              <div className="flex flex-wrap gap-1">
                {files.map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={name === shown}
                    onClick={() => setFile(name)}
                    className={`rounded-md px-2 py-1 font-mono text-[0.75rem] ${name === shown ? "bg-ink text-canvas" : "border border-line text-muted hover:text-ink"}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
            <CodeBlock
              code={walkthrough.solution[shown] ?? ""}
              language={languageOfFile(shown)}
              caption={shown}
            />
            <p className="text-[0.8125rem] text-muted">
              Compare it with yours line by line. Then close it and write it again yourself:
              that&apos;s when it sticks.
            </p>
          </div>
        ) : (
          <p className="text-[0.8125rem] text-muted">
            The reference answer stays on Witness&apos;s server; sign in to see it.
          </p>
        )}
        {walkthrough.early && (
          <p className="text-[0.75rem] text-muted">
            Opened before solving, so this task now scores as if every hint was taken.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 text-[0.875rem]">
      <p className="text-ink/90">
        The full solution, step by step: how to think it through, the mistakes to avoid, and a
        reference answer.
      </p>
      {!ready ? (
        <p className="rounded-lg bg-surface px-3 py-2 text-muted">
          Opens once you solve it, or after {WALKTHROUGH_AFTER} honest submissions. Try the hints
          and Witty first: struggling a little is how it sticks.
        </p>
      ) : state.name === "confirm" ? (
        <div className="rounded-lg border border-signal/40 bg-signal-soft p-3">
          <p className="text-ink">
            Opening it before you solve the task counts as taking every hint. Open it?
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => void open()}
              className="inline-flex h-8 items-center rounded-md bg-ink px-3 text-[0.8125rem] font-semibold text-canvas"
            >
              Open the walkthrough
            </button>
            <button
              type="button"
              onClick={() => setState({ name: "idle" })}
              className="h-8 px-2 text-[0.8125rem] text-muted hover:text-ink"
            >
              Keep trying
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={state.name === "loading"}
          onClick={() => (progress.solved ? void open() : setState({ name: "confirm" }))}
          className="inline-flex h-9 items-center rounded-md bg-ink px-3 text-[0.8125rem] font-semibold text-canvas disabled:opacity-60"
        >
          {state.name === "loading" ? "Opening…" : "Show the step-by-step solution"}
        </button>
      )}
      {state.name === "error" && (
        <p role="alert" className="text-[0.8125rem] text-[#b91c1c] dark:text-[#f87171]">
          {state.message}
        </p>
      )}
    </div>
  );
}
