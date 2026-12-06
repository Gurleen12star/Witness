import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Section } from "@/components/landing/Section";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { links } from "@/config/site";
import { nextChunk, remainder } from "@/features/demo/coach";
import { CodeText } from "@/features/demo/CodeText";
import {
  levels,
  PREDICT_OPTIONS,
  runCity,
  runGreeting,
  runMarks,
  runTodo,
  TODO_HINTS,
  TODO_SOLUTION,
  type Result,
} from "./lessons";

const GHOST_PAUSE_MS = 1100;

/**
 * A first lesson for someone who has never coded: four tiny Python levels, each teaching one idea
 * a different way. The code sits on the left with the student's part typed right into it, and
 * every line's plain-English meaning sits on the right; pointing at either highlights both.
 */
export function FirstCode() {
  const [level, setLevel] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  const [greeting, setGreeting] = useState("world");
  const [greetResult, setGreetResult] = useState<Result | null>(null);
  const [city, setCity] = useState("");
  const [cityResult, setCityResult] = useState<Result | null>(null);
  const [predicted, setPredicted] = useState<string | null>(null);
  const [marks, setMarks] = useState(35);
  const [todo, setTodo] = useState("");
  const [todoResult, setTodoResult] = useState<Result | null>(null);
  const [hints, setHints] = useState(0);

  const done = [
    greetResult?.outcome === "correct",
    cityResult?.outcome === "correct",
    predicted !== null,
    todoResult?.outcome === "correct",
  ];
  const unlocked = (index: number) => index === 0 || done.slice(0, index).every(Boolean);
  const current = levels[level] ?? levels[0];
  if (!current) return null;
  const allDone = done.every(Boolean);

  function goTo(index: number) {
    if (unlocked(index)) {
      setLevel(index);
      setHover(null);
    }
  }

  const marksRun = runMarks(marks);
  const lineActive = (index: number) =>
    current.id === "predict" && predicted !== null && index + 1 === marksRun.line;

  return (
    <Section
      id="first-code"
      title="Never written code? Start here."
      lead="Four tiny levels, about five minutes, no experience needed. Each one teaches one idea in a different way, the same ways Witness teaches inside the app."
    >
      <div className="overflow-hidden rounded-2xl border border-line bg-canvas/95">
        <ol className="grid grid-cols-2 border-b border-line lg:grid-cols-4" aria-label="Levels">
          {levels.map((item, index) => {
            const isActive = index === level;
            const open = unlocked(index);
            return (
              <li
                key={item.id}
                className="border-line not-last:border-r max-lg:nth-2:border-r-0 max-lg:nth-[-n+2]:border-b"
              >
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  aria-current={isActive ? "step" : undefined}
                  aria-disabled={!open}
                  className={`relative flex h-full w-full flex-col gap-1 p-4 text-left transition-colors sm:p-5 ${
                    isActive ? "bg-signal/[0.07]" : open ? "hover:bg-surface" : "cursor-not-allowed"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-0.5 bg-signal transition-opacity ${isActive ? "opacity-100" : "opacity-0"}`}
                  />
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`flex size-6 items-center justify-center rounded-full text-[0.75rem] font-semibold ${
                        done[index]
                          ? "bg-success text-on-success"
                          : isActive
                            ? "bg-signal text-on-signal"
                            : "border border-line-strong text-muted"
                      }`}
                    >
                      {done[index] ? "✓" : index + 1}
                    </span>
                    <span className="text-[0.75rem] text-muted">Level {index + 1}</span>
                    {!open && <span className="text-[0.6875rem] text-muted">locked</span>}
                  </span>
                  <span className="text-[0.9375rem] font-semibold text-ink">{item.approach}</span>
                  <span className="text-[0.8125rem] text-muted">Learn: {item.idea}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div
          key={current.id}
          className="animate-panel-in grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-8"
        >
          <div className="min-w-0">
            <p className="text-[1rem] text-ink">{current.task}</p>

            <div
              // Focusable so keyboard users can scroll long lines on narrow screens.
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
              tabIndex={0}
              role="group"
              aria-label="Python code"
              className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface py-3 font-mono text-[0.84rem] leading-[1.9rem] sm:text-[0.9rem]"
            >
              {current.lines.map((line, index) => (
                <div
                  key={index}
                  onPointerEnter={() => setHover(index)}
                  onPointerLeave={() => setHover(null)}
                  className={`flex min-w-max items-center pr-4 transition-colors ${
                    lineActive(index)
                      ? "bg-success/15 shadow-[inset_3px_0_0_var(--success)]"
                      : hover === index
                        ? "bg-signal/10 shadow-[inset_3px_0_0_var(--signal)]"
                        : ""
                  }`}
                >
                  <span className="w-10 shrink-0 pr-3 text-right text-muted select-none">
                    {index + 1}
                  </span>
                  <span className="whitespace-pre">
                    <LineContent
                      levelId={current.id}
                      index={index}
                      code={line.code}
                      greeting={greeting}
                      onGreeting={(value) => {
                        setGreeting(value);
                        setGreetResult(null);
                      }}
                      city={city}
                      onCity={(value) => {
                        setCity(value);
                        setCityResult(null);
                      }}
                      marks={marks}
                      todo={todo}
                      onTodo={(value) => {
                        setTodo(value);
                        setTodoResult(null);
                      }}
                      onRun={() => run()}
                    />
                  </span>
                </div>
              ))}
            </div>

            {controls()}
          </div>

          <aside
            className="min-w-0 rounded-xl border border-line bg-canvas p-4 sm:p-5"
            aria-label="What each line means"
          >
            <p className="text-[0.9375rem] font-semibold text-ink">What each line means</p>
            <ol className="mt-3 grid gap-1.5">
              {current.lines.map((line, index) => (
                <li
                  key={index}
                  onPointerEnter={() => setHover(index)}
                  onPointerLeave={() => setHover(null)}
                  className={`flex gap-3 rounded-lg px-2.5 py-2 text-[0.875rem] transition-colors ${
                    hover === index || lineActive(index) ? "bg-signal/10" : ""
                  }`}
                >
                  <span className="w-4 shrink-0 font-mono text-[0.8125rem] text-muted">
                    {index + 1}
                  </span>
                  <span className="text-ink">{line.meaning}</span>
                </li>
              ))}
            </ol>
          </aside>
        </div>

        {allDone && level === levels.length - 1 && (
          <div className="animate-panel-in border-t border-success/40 bg-success/10 p-5 sm:p-6">
            <p className="text-[1.25rem] font-semibold text-ink">
              You just wrote your first four programs.
            </p>
            <p className="mt-1 text-[0.9375rem] text-ink">
              You used print, variables, if and else, and a loop. Every coder started exactly here.
              Inside Witness, each track teaches the same way: change, fill in, predict and finish,
              with hints and ghost writing when you are stuck.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <ButtonLink href={links.account("signup")}>Create your account</ButtonLink>
              <ButtonLink href="#tracks" variant="secondary">
                Try a track demo
              </ButtonLink>
            </div>
          </div>
        )}
      </div>
    </Section>
  );

  function run() {
    if (current?.id === "change") setGreetResult(runGreeting(greeting));
    if (current?.id === "blank") setCityResult(runCity(city));
    if (current?.id === "todo") setTodoResult(runTodo(todo));
  }

  /** The level's controls and results. A plain function, not a component, so the slider keeps its drag. */
  function controls() {
    const next = level < levels.length - 1 && done[level];
    const result =
      current?.id === "change"
        ? greetResult
        : current?.id === "blank"
          ? cityResult
          : current?.id === "todo"
            ? todoResult
            : null;

    return (
      <div className="mt-4 grid gap-4">
        {current?.id === "predict" ? (
          <fieldset>
            <legend className="text-[0.9375rem] font-medium text-ink">What will it print?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PREDICT_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={predicted === option}
                  onClick={() => {
                    setPredicted(option);
                    setMarks(35);
                  }}
                  className={`rounded-lg border px-4 py-2 font-mono text-[0.875rem] transition-colors ${
                    predicted === option
                      ? option === runMarks(35).output
                        ? "border-success bg-success/10 text-ink"
                        : "border-signal bg-signal-soft text-ink"
                      : "border-line-strong text-ink hover:border-ink"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </fieldset>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={run}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-ink px-5 text-[0.9375rem] font-medium text-canvas hover:bg-ink/85"
            >
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                <path d="M4 2.5v11l9-5.5z" fill="currentColor" />
              </svg>
              Run
            </button>
            <span className="text-[0.8125rem] text-muted">or press Enter</span>
          </div>
        )}

        {current?.id === "todo" && (
          <Hints used={hints} onMore={() => setHints((n) => Math.min(3, n + 1))} />
        )}

        <div aria-live="polite" className="grid gap-3">
          {current?.id === "predict" && predicted !== null && (
            <>
              <Console lines={[marksRun.output]} tone="ok" />
              <p
                className={`text-[0.875rem] ${predicted === "Try again" ? "text-success" : "text-signal"}`}
              >
                {predicted === "Try again"
                  ? "Right. 35 is not 40 or more, so the else part ran."
                  : "Not quite. 35 is less than 40, so the question on line 2 is no, and the else part runs."}
              </p>
              <label className="grid gap-2 text-[0.875rem] text-ink">
                <span>
                  Now drag to change the marks and watch which line runs:{" "}
                  <span className="font-mono text-code-number">marks = {marks}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={marks}
                  onChange={(event) => setMarks(Number(event.target.value))}
                  className="w-full accent-[var(--signal)]"
                />
              </label>
            </>
          )}
          {result && (
            <>
              <Console lines={result.output} tone={result.outcome === "wrong" ? "error" : "ok"} />
              <p
                className={`text-[0.875rem] ${
                  result.outcome === "correct"
                    ? "text-success"
                    : result.outcome === "almost"
                      ? "text-ink"
                      : "text-signal"
                }`}
              >
                {result.note}
              </p>
            </>
          )}
        </div>

        {next && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => goTo(level + 1)}
              className="inline-flex h-10 items-center rounded-md bg-ink px-4 text-[0.875rem] font-medium text-canvas hover:bg-ink/85"
            >
              Next level: {levels[level + 1]?.approach}
            </button>
          </div>
        )}
      </div>
    );
  }
}

/** One line of code, with the student's part typed right into it where the level asks. */
function LineContent(props: {
  levelId: string;
  index: number;
  code: string;
  greeting: string;
  onGreeting: (value: string) => void;
  city: string;
  onCity: (value: string) => void;
  marks: number;
  todo: string;
  onTodo: (value: string) => void;
  onRun: () => void;
}) {
  const { levelId, index, code } = props;
  if (levelId === "change") {
    return (
      <>
        <span className="text-code-function">print</span>(
        <span className="text-code-string">&quot;Hello, </span>
        <InlineInput
          label="Your name"
          value={props.greeting}
          onChange={props.onGreeting}
          onEnter={props.onRun}
          tone="string"
          width="9ch"
        />
        <span className="text-code-string">&quot;</span>)
      </>
    );
  }
  if (levelId === "blank" && index === 1) {
    return (
      <>
        city <span className="text-code-operator">=</span>{" "}
        <InlineInput
          label="Value for city"
          value={props.city}
          onChange={props.onCity}
          onEnter={props.onRun}
          placeholder="type a city"
          width="12ch"
        />
      </>
    );
  }
  if (levelId === "predict" && index === 0) {
    return (
      <>
        marks <span className="text-code-operator">=</span>{" "}
        <span key={props.marks} className="animate-chip-in inline-block text-code-number">
          {props.marks}
        </span>
      </>
    );
  }
  if (levelId === "todo" && index === 3) {
    return (
      <>
        {"    "}
        <GhostInput value={props.todo} onChange={props.onTodo} onEnter={props.onRun} />
      </>
    );
  }
  return <CodeText code={code} language="Python" />;
}

function InlineInput({
  label,
  value,
  onChange,
  onEnter,
  placeholder,
  width,
  tone,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  placeholder?: string;
  width: string;
  tone?: "string";
}) {
  return (
    <input
      aria-label={label}
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => event.key === "Enter" && onEnter()}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      style={{ width: `max(${width}, ${value.length + 1}ch)` }}
      className={`rounded-sm border-b-2 border-dashed border-signal/70 bg-signal/5 px-0.5 text-[16px] focus:border-solid focus:outline-none sm:text-[0.9rem] ${
        tone === "string" ? "text-code-string" : "text-ink"
      } placeholder:text-muted`}
    />
  );
}

/** The TODO line: what the student types, coloured, with a faded guess after a pause. */
function GhostInput({
  value,
  onChange,
  onEnter,
}: {
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
}) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const rest = remainder(value, { solution: TODO_SOLUTION });
  const ghost = shown && rest !== null ? nextChunk(rest) : "";

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function waitThenGuess() {
    window.clearTimeout(timer.current);
    setShown(false);
    timer.current = window.setTimeout(() => setShown(true), GHOST_PAUSE_MS);
  }

  function accept() {
    if (!ghost) return;
    onChange(value + ghost);
    waitThenGuess();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (ghost && event.key === "Tab" && !event.shiftKey) {
      event.preventDefault();
      accept();
    } else if (event.key === "Enter") {
      onEnter();
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2 align-middle">
      <span className="relative inline-block w-[min(22rem,62vw)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden px-1 text-[16px] whitespace-pre sm:text-[0.9rem]"
        >
          <CodeText code={value} language="Python" />
          {ghost && <span className="animate-fade-in text-muted/60">{ghost}</span>}
        </span>
        <label htmlFor={id} className="sr-only">
          Your line of code
        </label>
        <input
          id={id}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            waitThenGuess();
          }}
          onFocus={() => !value && waitThenGuess()}
          onKeyDown={onKeyDown}
          placeholder={ghost ? "" : "write your line here"}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className="relative w-full rounded-sm border-b-2 border-dashed border-signal/70 bg-signal/5 px-1 text-[16px] text-transparent caret-signal placeholder:text-muted focus:border-solid focus:outline-none sm:text-[0.9rem]"
        />
      </span>
      {ghost && (
        <button
          type="button"
          onClick={accept}
          className="animate-fade-in rounded-md border border-line-strong bg-canvas px-2 py-0.5 font-sans text-[0.75rem] text-ink hover:border-ink"
        >
          Use “{ghost.trim()}” (Tab)
        </button>
      )}
    </span>
  );
}

function Hints({ used, onMore }: { used: number; onMore: () => void }) {
  const names = ["A nudge", "The shape", "The answer"];
  return (
    <div className="rounded-xl border border-line bg-canvas p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.875rem] font-medium text-ink">
          Stuck? Hints come one step at a time.
        </p>
        <button
          type="button"
          onClick={onMore}
          disabled={used >= 3}
          className="inline-flex h-8 items-center rounded-md border border-line-strong px-3 text-[0.8125rem] text-ink hover:border-ink disabled:opacity-50"
        >
          {used >= 3 ? "All hints shown" : `Show ${names[used]?.toLowerCase()}`}
        </button>
      </div>
      {used > 0 && (
        <ol className="mt-3 grid gap-1.5">
          {TODO_HINTS.slice(0, used).map((hint, index) => (
            <li
              key={hint}
              className="animate-fade-in rounded-lg bg-surface px-3 py-2 text-[0.8125rem] text-ink"
            >
              <span className="font-medium">{names[index]}: </span>
              <span className="font-mono text-[0.78rem]">{hint}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Console({ lines, tone }: { lines: readonly string[]; tone: "ok" | "error" }): ReactNode {
  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-3">
      <p className="text-[0.75rem] text-muted">Output</p>
      <pre
        className={`mt-1 font-mono text-[0.875rem] whitespace-pre-wrap ${tone === "error" ? "text-signal" : "text-ink"}`}
      >
        {lines.join("\n")}
      </pre>
    </div>
  );
}
