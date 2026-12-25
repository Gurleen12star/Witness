import { LOGIC_STEPS, syntaxFor, type PublicTask, type TaskProgress } from "@witness/content";
import {
  planToFlowchart,
  reviewLogic,
  type CodeLanguage,
  type Flowchart,
  type LogicReview,
  type StepKind,
} from "@witness/shared";
import { useId, useMemo, useState, type CSSProperties } from "react";
import { canListen, listenOnce } from "./coach/voice";
import { CodeBlock } from "./blocks/CodeBlock";
import { LearnError, WALKTHROUGH_AFTER, type Walkthrough } from "./source";
import { readNote, writeNote } from "@/lib/notebook";
import { firstFiles, preferredLanguage } from "./solve-in";

type Tab = "logic" | "syntax" | "steps";

const TAB_KEY = "witness-think-tab";
const STEPS_KEY = "witness-logic-steps";

const TABS: { id: Tab; label: string }[] = [
  { id: "logic", label: "Plan with Witty" },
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
  onFlowchart,
}: {
  task: PublicTask;
  progress: TaskProgress;
  onWalkthrough: () => Promise<Walkthrough>;
  /** Puts a flowchart drawn from the student's plan into the editor. */
  onFlowchart?: ((chart: Flowchart) => void) | undefined;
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
        className="flex gap-1 overflow-x-auto border-b [scrollbar-width:none] border-line bg-surface p-1"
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
            className={`min-w-fit flex-auto rounded-md px-2 py-1.5 text-center text-[0.8125rem] leading-snug font-semibold whitespace-nowrap transition-colors ${
              tab === entry.id ? "bg-canvas text-ink shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>
      <div id={`${ids}-panel`} role="tabpanel" aria-labelledby={`${ids}-${tab}`} className="p-4">
        {tab === "logic" && <LogicTab key={task.id} task={task} onFlowchart={onFlowchart} />}
        {tab === "syntax" && <SyntaxTab task={task} />}
        {tab === "steps" && (
          <StepsTab key={task.id} progress={progress} onWalkthrough={onWalkthrough} />
        )}
      </div>
    </section>
  );
}

const PLAN_KEY = "witness-logic-plan";

function readPlan(taskId: string): string {
  try {
    const all: unknown = JSON.parse(readNote(PLAN_KEY) ?? "{}");
    const plan = all && typeof all === "object" ? (all as Record<string, unknown>)[taskId] : null;
    if (typeof plan === "string") return plan;
  } catch {
    // Fall through to the older list of steps.
  }
  return readSteps(taskId)
    .filter((step) => step.trim())
    .join("\n");
}

function writePlan(taskId: string, plan: string) {
  try {
    const all: unknown = JSON.parse(readNote(PLAN_KEY) ?? "{}");
    const next = { ...(all && typeof all === "object" ? all : {}), [taskId]: plan.slice(0, 2000) };
    writeNote(PLAN_KEY, JSON.stringify(next));
  } catch {
    // Storage may be off; the plan stays on screen for now.
  }
}

const KIND_INFO: Record<StepKind, { label: string; className: string }> = {
  input: { label: "In", className: "bg-[color-mix(in_srgb,var(--code-type)_16%,transparent)]" },
  loop: { label: "Loop", className: "bg-[color-mix(in_srgb,var(--code-keyword)_16%,transparent)]" },
  decision: {
    label: "If",
    className: "bg-[color-mix(in_srgb,var(--code-number)_18%,transparent)]",
  },
  process: { label: "Do", className: "bg-surface-strong" },
  output: { label: "Out", className: "bg-[color-mix(in_srgb,var(--success)_16%,transparent)]" },
};

const VERDICT: Record<LogicReview["verdict"], string> = {
  ready: "Ready to code. Turn each step into a line or two.",
  almost: "Nearly there. Answer Witty's questions, then review again.",
  start: "A start. Answer Witty's questions to fill in the plan.",
};

/**
 * Witty's logic coach: the student types or says their plan in plain words; Witty splits it into
 * steps, names each kind, scores how ready it is, and asks questions about what's missing. It can
 * draw the plan as the flowchart, from the student's own words. It never writes code.
 */
function LogicTab({
  task,
  onFlowchart,
}: {
  task: PublicTask;
  onFlowchart?: ((chart: Flowchart) => void) | undefined;
}) {
  const ids = useId();
  const [plan, setPlan] = useState(() => readPlan(task.id));
  const [review, setReview] = useState<LogicReview | null>(null);
  const [listening, setListening] = useState<{ stop: () => void } | null>(null);
  const [heard, setHeard] = useState("");
  const [voiceProblem, setVoiceProblem] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(false);
  const statement = useMemo(() => textOf(task), [task]);
  const update = (next: string) => {
    setPlan(next);
    setDrawn(false);
    writePlan(task.id, next);
  };
  const check = (text = plan) => setReview(reviewLogic(text, statement, task.examples.length));

  function listen() {
    if (listening) {
      listening.stop();
      return;
    }
    setVoiceProblem(null);
    setHeard("");
    const session = listenOnce("en-IN", setHeard);
    setListening({ stop: session.stop });
    session.done
      .then((words) => {
        if (!words) return;
        const next = plan.trim() ? `${plan.trim()}\n${words}` : words;
        update(next);
        check(next);
      })
      .catch((problem: unknown) =>
        setVoiceProblem(problem instanceof Error ? problem.message : "Voice didn't work."),
      )
      .finally(() => {
        setListening(null);
        setHeard("");
      });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-[0.8125rem] font-bold text-canvas"
        >
          W
        </span>
        <div className="min-w-0">
          <p className="text-[0.9375rem] font-semibold text-ink">Tell Witty your plan</p>
          <p className="text-[0.8125rem] text-muted">
            Type it or say it, in plain words: what goes in, what you do, what comes out. Witty
            splits it into steps and asks about anything missing. No code yet.
          </p>
        </div>
      </div>

      <div className="relative">
        <label htmlFor={`${ids}-plan`} className="sr-only">
          Your plan, in plain words
        </label>
        <textarea
          id={`${ids}-plan`}
          value={plan}
          maxLength={2000}
          rows={4}
          placeholder="For example: read the list of marks, set total to zero, go through each mark and add it, then return the total."
          onChange={(event) => update(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              check();
            }
          }}
          className="block w-full resize-y rounded-xl border border-line-strong bg-canvas px-3 py-2.5 text-[0.875rem] leading-relaxed"
        />
        {listening && (
          <p role="status" className="mt-1.5 flex items-center gap-2 text-[0.8125rem] text-ink">
            <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-signal" />
            Listening{heard ? `: ${heard}` : "…"}
          </p>
        )}
        {voiceProblem && (
          <p role="alert" className="mt-1.5 text-[0.8125rem] text-signal">
            {voiceProblem} You can type the plan instead.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => check()}
          disabled={!plan.trim()}
          className="inline-flex h-9 items-center rounded-lg bg-ink px-3 text-[0.8125rem] font-semibold text-canvas disabled:opacity-45"
        >
          Review my plan
        </button>
        {canListen() && (
          <button
            type="button"
            onClick={listen}
            aria-pressed={listening !== null}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink aria-pressed:border-signal aria-pressed:text-signal"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
              <path d="M8 1.5a2.5 2.5 0 0 0-2.5 2.5v4a2.5 2.5 0 0 0 5 0V4A2.5 2.5 0 0 0 8 1.5Z" />
              <path
                d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            {listening ? "Stop" : "Say it"}
          </button>
        )}
      </div>

      {review && (
        <div aria-live="polite" className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-surface/60 p-3">
            <span
              className="relative grid size-12 shrink-0 place-items-center rounded-full font-mono text-[0.8125rem] font-semibold"
              style={{
                background: `conic-gradient(${review.verdict === "ready" ? "var(--success)" : "var(--signal)"} ${review.score * 3.6}deg, var(--surface-strong) 0deg)`,
              }}
            >
              <span className="grid size-9 place-items-center rounded-full bg-canvas">
                {review.score}
              </span>
            </span>
            <p className="min-w-0 text-[0.8125rem]">
              <span className="block font-semibold text-ink">Plan readiness: {review.score}%</span>
              <span className="text-muted">{VERDICT[review.verdict]}</span>
            </p>
          </div>

          {review.steps.length > 0 && (
            <div>
              <p className="text-[0.8125rem] font-semibold text-ink">
                Your steps, as Witty reads them
              </p>
              <ol className="logic-steps mt-2 grid gap-1.5">
                {review.steps.map((step, index) => (
                  <li
                    key={`${index}-${step.text}`}
                    className="flex min-w-0 items-start gap-2 text-[0.8125rem]"
                    style={{ "--i": index } as CSSProperties}
                  >
                    <span
                      className={`mt-px w-11 shrink-0 rounded-md py-0.5 text-center text-[0.6875rem] font-semibold text-ink ${KIND_INFO[step.kind].className}`}
                    >
                      {KIND_INFO[step.kind].label}
                    </span>
                    <span className="min-w-0 break-words text-ink/90">{step.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {review.questions.length > 0 && (
            <div>
              <p className="text-[0.8125rem] font-semibold text-ink">Witty asks</p>
              <ul className="mt-1.5 grid gap-1.5">
                {review.questions.map((question) => (
                  <li
                    key={question}
                    className="rounded-lg rounded-tl-sm border border-line bg-canvas px-3 py-2 text-[0.8125rem] text-ink/90"
                  >
                    {question}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {review.strengths.length > 0 && (
            <div>
              <p className="text-[0.8125rem] font-semibold text-ink">Already good</p>
              <ul className="mt-1 grid gap-1 text-[0.8125rem] text-ink/85">
                {review.strengths.map((line) => (
                  <li key={line} className="flex gap-2">
                    <span aria-hidden="true" className="text-success">
                      ✓
                    </span>
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {onFlowchart && review.steps.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onFlowchart(planToFlowchart(review.steps));
                  setDrawn(true);
                }}
                className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-semibold hover:border-ink"
              >
                Draw it as my flowchart
              </button>
              {drawn && (
                <p role="status" className="text-[0.8125rem] text-muted">
                  Drawn from your steps. Open Flowchart beside the code to adjust it.
                </p>
              )}
            </div>
          )}
        </div>
      )}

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
    </div>
  );
}

function SyntaxTab({ task }: { task: PublicTask }) {
  const sheets = task.solve
    ? syntaxFor(preferredLanguage(), Object.keys(firstFiles(task)))
    : syntaxFor(task.language, Object.keys(task.starter));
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
