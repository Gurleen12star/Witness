import { useId, useState, type ReactNode } from "react";
import { CodeText } from "@/features/demo/CodeText";
import {
  AIM_TARGETS,
  algorithm,
  BLANK,
  checkAim,
  checkCondition,
  checkStep,
  CONDITIONS,
  LANGUAGES,
  programs,
  RESULTS,
  run,
  shapeQuestions,
  shapes,
  SHUFFLED,
  type Condition,
  type Shape,
  readInt,
} from "./experiment";
import { Flowchart, ShapeIcon } from "./Flowchart";
import type { Work } from "./work";

type PartProps = { work: Work; update: (changes: Partial<Work>) => void };

function Intro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-[1.125rem] font-semibold text-ink">{title}</h3>
      <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted">{children}</p>
    </div>
  );
}

/** A gentle note: a nudge when something is wrong, or praise when it's right. */
function Note({ tone, children }: { tone: "nudge" | "done"; children: ReactNode }) {
  return (
    <p
      role="status"
      className={`rounded-lg border px-3.5 py-2.5 text-[0.875rem] leading-relaxed ${
        tone === "done"
          ? "border-success/40 bg-success-soft text-ink"
          : "border-signal/40 bg-signal-soft text-ink"
      }`}
    >
      {children}
    </p>
  );
}

function Choice({
  selected,
  wrong = false,
  onClick,
  children,
}: {
  selected: boolean;
  wrong?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-lg border px-3 py-1.5 text-[0.9375rem] font-medium transition-colors ${
        selected
          ? wrong
            ? "border-signal bg-signal-soft text-ink"
            : "border-ink bg-ink text-canvas"
          : "border-line-strong text-ink hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------------------------ Aim */

export function AimPart({ work, update }: PartProps) {
  const check = checkAim(work.target);
  return (
    <>
      <Intro title="Write the aim">
        The aim says what this experiment does, in one sentence. It almost always starts with
        &ldquo;To write a program&hellip;&rdquo;. Fill in the two blanks.
      </Intro>

      <p className="rounded-xl border border-line bg-surface p-4 text-[1.0625rem] leading-loose text-ink">
        To write a program in <Blank filled={work.language} /> to find the{" "}
        <Blank filled={work.target} wrong={!check.ok} /> of three numbers.
      </p>

      <fieldset>
        <legend className="text-[0.8125rem] font-medium text-muted">
          Which language does your lab use?
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {LANGUAGES.map((language) => (
            <Choice
              key={language}
              selected={work.language === language}
              onClick={() => update({ language })}
            >
              {language}
            </Choice>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[0.8125rem] font-medium text-muted">
          What does the program find?
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {AIM_TARGETS.map((target) => (
            <Choice
              key={target}
              selected={work.target === target}
              wrong={target !== "largest"}
              onClick={() => update({ target })}
            >
              {target}
            </Choice>
          ))}
        </div>
      </fieldset>

      {check.nudge && <Note tone="nudge">{check.nudge}</Note>}
      {check.ok && work.language && (
        <Note tone="done">That&apos;s your aim. One clear sentence is all it needs.</Note>
      )}
    </>
  );
}

function Blank({ filled, wrong = false }: { filled: string | null; wrong?: boolean }) {
  return filled ? (
    <span
      className={`rounded px-1.5 py-0.5 font-semibold ${wrong ? "bg-signal-soft text-signal" : "bg-success-soft text-success"}`}
    >
      {filled}
    </span>
  ) : (
    <span className="inline-block w-20 border-b-2 border-dashed border-line-strong align-baseline">
      <span className="sr-only">blank</span>
    </span>
  );
}

/* ------------------------------------------------------------------------------ Algorithm */

export function AlgorithmPart({ work, update }: PartProps) {
  const [nudge, setNudge] = useState<string | null>(null);
  const remaining = SHUFFLED.filter((step) => step >= work.placed);

  function pick(step: number) {
    const check = checkStep(work.placed, step);
    if (check.ok) {
      update({ placed: work.placed + 1 });
      setNudge(null);
    } else {
      setNudge(check.nudge ?? null);
    }
  }

  return (
    <>
      <Intro title="Write the algorithm">
        An algorithm is the steps in plain words, in the order they happen. Tap the steps below in
        the right order. You don&apos;t need any code for this.
      </Intro>

      <ol className="flex flex-col gap-1.5 rounded-xl border border-line bg-surface p-3">
        {algorithm.slice(0, work.placed).map((step, at) => (
          <li key={step.text} className="flex gap-3 text-[0.9375rem] text-ink">
            <span className="w-14 shrink-0 font-medium text-muted">Step {at + 1}</span>
            {step.text}
          </li>
        ))}
        {work.placed < algorithm.length && (
          <li className="flex gap-3 text-[0.9375rem] text-muted">
            <span className="w-14 shrink-0 font-medium">Step {work.placed + 1}</span>
            <span className="italic">Which step comes next?</span>
          </li>
        )}
      </ol>

      {remaining.length > 0 && (
        <ul className="flex flex-col gap-2">
          {remaining.map((step) => (
            <li key={step}>
              <button
                type="button"
                onClick={() => pick(step)}
                className="w-full rounded-lg border border-line-strong px-3.5 py-2 text-left text-[0.9375rem] text-ink transition-colors hover:border-ink"
              >
                {algorithm[step]?.text}
              </button>
            </li>
          ))}
        </ul>
      )}

      {nudge && <Note tone="nudge">{nudge}</Note>}
      {work.placed === algorithm.length && (
        <Note tone="done">
          All seven steps, in order. Notice it starts with Start and ends with Stop.
        </Note>
      )}
    </>
  );
}

/* ------------------------------------------------------------------------------ Flowchart */

export function FlowchartPart({ work, update }: PartProps) {
  const [wrong, setWrong] = useState<Shape | null>(null);
  const question = shapeQuestions[work.shaped];
  const pending = shapeQuestions.slice(work.shaped).map((item) => item.node);

  function pick(shape: Shape) {
    if (!question) return;
    if (shape === question.shape) {
      update({ shaped: work.shaped + 1 });
      setWrong(null);
    } else {
      setWrong(shape);
    }
  }

  const wrongShape = shapes.find((shape) => shape.id === wrong);

  return (
    <>
      <Intro title="Draw the flowchart">
        A flowchart is your algorithm as a picture. Each kind of step has its own shape. Pick the
        right shape for each dashed box.
      </Intro>

      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] sm:items-start">
        <div className="rounded-xl border border-line bg-surface p-3">
          <Flowchart pending={pending} asking={question?.node} />
        </div>

        <div className="flex flex-col gap-4">
          {question ? (
            <fieldset>
              <legend className="text-[0.9375rem] font-medium text-ink">
                Which shape is &ldquo;{question.label}&rdquo;?
              </legend>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {shapes.map((shape) => (
                  <button
                    key={shape.id}
                    type="button"
                    onClick={() => pick(shape.id)}
                    className={`flex flex-col items-start gap-1 rounded-lg border px-3 py-2 text-left transition-colors ${
                      wrong === shape.id
                        ? "border-signal bg-signal-soft"
                        : "border-line-strong hover:border-ink"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-[0.875rem] font-medium text-ink">
                      <ShapeIcon shape={shape.id} />
                      {shape.name}
                    </span>
                    <span className="text-[0.75rem] text-muted">{shape.use}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          ) : (
            <Note tone="done">
              Your flowchart is complete. In your file, draw it with a ruler, with an arrow between
              every box.
            </Note>
          )}
          {wrongShape && question && (
            <Note tone="nudge">
              A {wrongShape.name.toLowerCase()} is for: {wrongShape.use.toLowerCase()}. What is
              &ldquo;{question.label}&rdquo; doing?
            </Note>
          )}
          {work.shaped > 0 && !wrong && question && (
            <p className="text-[0.875rem] text-success">{shapeQuestions[work.shaped - 1]?.why}</p>
          )}
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------------- Program */

export function ProgramPart({ work, update }: PartProps) {
  const language = work.language ?? "C";
  const [tried, setTried] = useState<Condition | null>(work.condition);
  const check = tried ? checkCondition(tried) : null;
  const lines = programs[language];
  // C reads like C++ to the highlighter, which is close enough for colours.
  const highlight = language === "Python" ? "Python" : "C++";

  function choose(condition: Condition) {
    setTried(condition);
    if (checkCondition(condition).ok) update({ condition });
  }

  return (
    <>
      <Intro title="Write the program">
        Each line of the program comes from one step of your algorithm. The step numbers on the left
        show which. Only one part is missing: the question in step 4.
      </Intro>

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <pre className="min-w-max py-3 font-mono text-[0.8125rem] leading-[1.75]">
          {lines.map((line, at) => {
            const solved = line.blank && check?.ok;
            const code = line.blank
              ? line.code.replace(BLANK, solved ? (tried ?? "") : "")
              : line.code;
            const [before, after] = line.blank ? line.code.split(BLANK) : [line.code, ""];
            return (
              <span
                key={`${at}-${line.code}`}
                className={`flex ${line.blank ? "bg-signal-soft" : ""}`}
              >
                <span className="w-12 shrink-0 pr-3 text-right text-[0.6875rem] text-muted select-none">
                  {line.step ? `step ${line.step}` : ""}
                </span>
                <span className="pr-4 whitespace-pre text-ink">
                  {line.blank ? (
                    <>
                      <CodeText code={before ?? ""} language={highlight} />
                      {solved ? (
                        <span className="font-semibold text-success">{tried}</span>
                      ) : (
                        <span className="rounded border border-dashed border-signal px-1 text-signal">
                          ?
                        </span>
                      )}
                      <CodeText code={after ?? ""} language={highlight} />
                    </>
                  ) : (
                    <CodeText code={code} language={highlight} />
                  )}
                </span>
              </span>
            );
          })}
        </pre>
      </div>

      <fieldset>
        <legend className="text-[0.9375rem] font-medium text-ink">
          Step 4 says &ldquo;if b is greater than c&rdquo;. Which condition is that?
        </legend>
        <div className="mt-2.5 flex flex-wrap gap-2 font-mono">
          {CONDITIONS.map((condition) => (
            <Choice
              key={condition}
              selected={tried === condition}
              wrong={!checkCondition(condition).ok}
              onClick={() => choose(condition)}
            >
              {condition}
            </Choice>
          ))}
        </div>
      </fieldset>

      {check?.nudge && <Note tone="nudge">{check.nudge}</Note>}
      {check?.ok && (
        <Note tone="done">
          That&apos;s the whole program, and you know where every line came from.
        </Note>
      )}
    </>
  );
}

/* --------------------------------------------------------------------- Output and result */

export function ResultPart({ work, update }: PartProps) {
  const [numbers, setNumbers] = useState({ a: "12", b: "45", c: "7" });
  const [tried, setTried] = useState<number | null>(work.result);
  const hintId = useId();
  const values = { a: readInt(numbers.a), b: readInt(numbers.b), c: readInt(numbers.c) };
  const valid = values.a !== null && values.b !== null && values.c !== null;
  const chosen = tried === null ? null : RESULTS[tried];

  return (
    <>
      <Intro title="Run it, then write the output and result">
        Type any three numbers and run your program. The output is what it printed. The result says
        what that proves.
      </Intro>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (values.a !== null && values.b !== null && values.c !== null) {
            update({ output: run(values.a, values.b, values.c) });
          }
        }}
        className="flex flex-wrap items-end gap-3"
      >
        {(["a", "b", "c"] as const).map((name) => (
          <label key={name} className="flex flex-col gap-1 text-[0.8125rem] font-medium text-muted">
            {name}
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={11}
              value={numbers[name]}
              aria-invalid={values[name] === null || undefined}
              aria-describedby={values[name] === null ? hintId : undefined}
              onChange={(event) =>
                setNumbers((current) => ({ ...current, [name]: event.target.value }))
              }
              className="h-10 w-20 rounded-lg border border-line-strong bg-canvas px-3 font-mono text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
            />
          </label>
        ))}
        <button
          type="submit"
          disabled={!valid}
          className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85 disabled:opacity-60"
        >
          Run
        </button>
        {!valid && (
          <p id={hintId} className="basis-full text-[0.8125rem] text-signal">
            Use whole numbers, like 12 or -3. The program reads each one as an int.
          </p>
        )}
      </form>

      {work.output && (
        <div className="rounded-xl border border-line bg-surface p-3 font-mono text-[0.875rem] text-ink">
          <span className="text-[0.75rem] text-muted">Output</span>
          <pre className="mt-1">{work.output}</pre>
        </div>
      )}

      {work.output && (
        <fieldset>
          <legend className="text-[0.9375rem] font-medium text-ink">
            Which is the right result?
          </legend>
          <div className="mt-2.5 flex flex-col gap-2">
            {RESULTS.map((result, at) => (
              <button
                key={result.text}
                type="button"
                aria-pressed={tried === at}
                onClick={() => {
                  setTried(at);
                  update({ result: at });
                }}
                className={`rounded-lg border px-3.5 py-2 text-left text-[0.9375rem] text-ink transition-colors ${
                  tried === at
                    ? result.ok
                      ? "border-success bg-success-soft"
                      : "border-signal bg-signal-soft"
                    : "border-line-strong hover:border-ink"
                }`}
              >
                {result.text}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {chosen && !chosen.ok && <Note tone="nudge">{chosen.nudge}</Note>}
      {chosen?.ok && (
        <Note tone="done">Your practical file is complete. Here it is, all yours.</Note>
      )}
    </>
  );
}
