import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Progress } from "./coach";
import { CodeText } from "./CodeText";
import type { Exercise, Verdict } from "./exercises";

type Props = {
  exercise: Exercise;
  value: string;
  progress: Progress;
  verdict: Verdict | undefined;
  onChange: (value: string) => void;
  onAcceptGhost: (ghost: string) => void;
};

/** How long the student pauses before Witness predicts what comes next. */
const THINKING_MS = 900;
const FIRST_LOOK_MS = 2200;

/**
 * The code, coloured, with one line the student types. Their text is coloured as they type, a
 * faded prediction appears when they pause, and a comment under the line coaches the next step.
 */
export function Editor({ exercise, value, progress, verdict, onChange, onAcceptGhost }: Props) {
  const inputId = useId();
  const tipId = useId();
  const [ghostShown, setGhostShown] = useState(false);
  const [scroll, setScroll] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const line = exercise.before.length + 1;
  const solved = verdict === "correct" || verdict === "almost";
  const ghost = ghostShown ? progress.ghost : "";

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function predictAfter(ms: number) {
    window.clearTimeout(timer.current);
    setGhostShown(false);
    timer.current = window.setTimeout(() => setGhostShown(true), ms);
  }

  function accept() {
    if (!ghost) return;
    onAcceptGhost(ghost);
    predictAfter(THINKING_MS);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const atEnd = event.currentTarget.selectionStart === value.length;
    if (
      ghost &&
      ((event.key === "Tab" && !event.shiftKey) || (event.key === "ArrowRight" && atEnd))
    ) {
      event.preventDefault();
      accept();
    } else if (event.key === "Escape") {
      setGhostShown(false);
    }
  }

  const lineTone = solved
    ? "bg-success-soft"
    : verdict === "wrong"
      ? "bg-signal-soft"
      : "bg-canvas/70";

  return (
    <div
      // Focusable so keyboard users can scroll long lines on narrow screens.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      role="group"
      aria-label={`${exercise.language} code with one missing line`}
      className="overflow-x-auto rounded-xl border border-line bg-surface py-3 font-mono text-[0.8rem] leading-[1.7rem] sm:text-[0.84rem]"
    >
      {exercise.before.map((code, index) => (
        <Row key={`b${index}`} number={index + 1}>
          <CodeText code={code} language={exercise.language} />
        </Row>
      ))}

      <div className={`flex min-w-max items-center pr-4 transition-colors ${lineTone}`}>
        <Gutter number={line} mark={solved ? "yours" : verdict === "wrong" ? "fix" : "edit"} />
        <span aria-hidden="true" className="whitespace-pre">
          {exercise.indent}
        </span>
        <div className="relative w-[min(24rem,64vw)]">
          {/* The coloured copy of what was typed, with the prediction after it. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[calc(1.7rem-2px)] overflow-hidden px-1 text-[16px] leading-[calc(1.7rem-2px)] whitespace-pre sm:text-[0.84rem]"
          >
            <span className="inline-block" style={{ transform: `translateX(${-scroll}px)` }}>
              <CodeText code={value} language={exercise.language} />
              {ghost && <span className="animate-fade-in text-muted/60">{ghost}</span>}
            </span>
          </div>
          <label htmlFor={inputId} className="sr-only">
            Line {line}: type the missing code
          </label>
          <input
            id={inputId}
            value={value}
            onChange={(event) => {
              onChange(event.target.value);
              predictAfter(THINKING_MS);
            }}
            onFocus={() => !value && predictAfter(FIRST_LOOK_MS)}
            onKeyDown={onKeyDown}
            onScroll={(event) => setScroll(event.currentTarget.scrollLeft)}
            placeholder={ghost ? "" : exercise.placeholder}
            aria-describedby={tipId}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            className="relative h-[1.7rem] w-full rounded-none border-b-2 leading-[calc(1.7rem-2px)] border-dashed border-ink/40 bg-transparent px-1 text-[16px] text-transparent caret-signal placeholder:text-muted/60 focus:border-solid focus:border-signal focus:outline-none sm:text-[0.84rem]"
          />
        </div>
      </div>

      {/* The coach's side comment, under the line it talks about. It's prose, so it wraps to the
          editor's width instead of scrolling with the code. */}
      <div className="flex items-start pr-4">
        <Gutter />
        <p
          id={tipId}
          key={progress.comment}
          className="animate-fade-in min-w-0 whitespace-pre-wrap text-muted italic"
          aria-live="polite"
        >
          {exercise.indent}
          <span className="text-code-number not-italic" aria-hidden="true">
            ↑{" "}
          </span>
          {progress.comment}
        </p>
      </div>
      {ghost && (
        <div className="flex items-center pr-4">
          <Gutter />
          <button
            type="button"
            onClick={accept}
            className="animate-fade-in min-w-0 rounded-md border border-line-strong bg-canvas px-2 py-0.5 text-left font-sans text-[0.75rem] text-ink hover:border-ink"
          >
            Use the faded text “{ghost.trim()}” <span className="text-muted">(Tab, −5 points)</span>
          </button>
        </div>
      )}

      {exercise.after.map((code, index) => (
        <Row key={`a${index}`} number={line + 1 + index}>
          <CodeText code={code} language={exercise.language} />
        </Row>
      ))}
    </div>
  );
}

function Row({ number, children }: { number: number; children: ReactNode }) {
  return (
    <div className="flex min-w-max pr-4">
      <Gutter number={number} />
      <span className="whitespace-pre">{children}</span>
    </div>
  );
}

function Gutter({ number, mark }: { number?: number; mark?: "yours" | "fix" | "edit" }) {
  return (
    <span className="sticky left-0 flex w-11 shrink-0 items-center justify-end gap-1.5 bg-inherit pr-3 text-muted/80 select-none">
      {mark === "yours" && (
        <span aria-hidden="true" className="font-sans text-success">
          ✓
        </span>
      )}
      {mark === "fix" && <span aria-hidden="true" className="size-1.5 rounded-full bg-signal" />}
      {mark === "edit" && (
        <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-signal/70" />
      )}
      {number}
    </span>
  );
}
