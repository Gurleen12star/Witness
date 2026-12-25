import {
  markHand,
  type BugDrill,
  type ConceptDrill,
  type GraphDrill,
  type HandQuestion,
} from "@witness/content/drills";
import { useId, useState, type FormEvent } from "react";
import { DrillChart } from "./DrillChart";
import { primaryButton, quietButton } from "./styles";

/** The verdict under an answer: what was right, and why. */
function Verdict({ right, children }: { right: boolean; children: React.ReactNode }) {
  return (
    <div
      role="status"
      className={`drill-verdict grid gap-2 rounded-xl border px-4 py-3.5 text-[0.9375rem] ${right ? "border-success/50 bg-success-soft" : "border-signal/50 bg-signal-soft"}`}
    >
      <p className="font-semibold">{right ? "Right" : "Not quite"}</p>
      {children}
    </div>
  );
}

/**
 * A question worked out on paper: type the number, then see the way there. In a paper (`exam`)
 * the answer is only kept, and marked at the end.
 */
export function HandCard({
  question,
  onMark,
  exam,
  value,
  onValue,
  again,
}: {
  question: HandQuestion;
  onMark?: ((right: boolean) => void) | undefined;
  exam?: boolean | undefined;
  value?: string | undefined;
  onValue?: ((value: string) => void) | undefined;
  again?: (() => void) | undefined;
}) {
  const id = useId();
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const [problem, setProblem] = useState(false);
  const text = value ?? typed;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (exam || result !== null) return;
    const right = markHand(text, question);
    setProblem(right === null);
    if (right === null) return;
    setResult(right);
    onMark?.(right);
  };
  return (
    <form onSubmit={submit} noValidate className="grid min-w-0 gap-4">
      <p id={`${id}-ask`} className="text-[1.0625rem] leading-relaxed text-pretty">
        {question.ask}
      </p>
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <label className="flex items-center gap-2" htmlFor={id}>
          <span className="sr-only">Your answer</span>
          {question.unit === "₹" && <span className="text-muted">₹</span>}
          <input
            id={id}
            value={text}
            onChange={(event) => {
              const next = event.currentTarget.value;
              setTyped(next);
              onValue?.(next);
              setProblem(false);
            }}
            readOnly={result !== null}
            inputMode="decimal"
            autoComplete="off"
            aria-describedby={`${id}-ask`}
            aria-invalid={problem}
            maxLength={20}
            placeholder="Your answer"
            className="h-11 w-40 rounded-lg border border-line-strong bg-canvas px-3.5 text-[1rem] tabular-nums placeholder:text-muted focus:border-ink"
          />
          {question.unit && question.unit !== "₹" && (
            <span className="text-[0.9375rem] text-muted">{question.unit}</span>
          )}
        </label>
        {!exam && result === null && (
          <button type="submit" className={`${primaryButton} h-11`}>
            Check
          </button>
        )}
        {!exam && result !== null && again && (
          <button type="button" onClick={again} className={`${quietButton} h-11`}>
            New numbers
          </button>
        )}
      </div>
      {problem && (
        <p role="alert" className="text-[0.875rem] text-signal">
          Write a number, such as 12 or 0.75.
        </p>
      )}
      {result !== null && (
        <Verdict right={result}>
          <HandSteps question={question} />
        </Verdict>
      )}
    </form>
  );
}

export function HandSteps({ question }: { question: HandQuestion }) {
  return (
    <ol className="grid list-decimal gap-1 pl-5 marker:text-muted">
      {question.steps.map((step) => (
        <li key={step} className="text-pretty">
          {step}
        </li>
      ))}
    </ol>
  );
}

/** The four options, and once it's marked, which was right. */
function Options({
  label,
  options,
  answer,
  pick,
  marked,
  onPick,
}: {
  label: string;
  options: string[];
  answer: number;
  pick: number | undefined;
  marked: boolean;
  onPick: (option: number) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid min-w-0 gap-2">
      {options.map((option, i) => {
        const right = marked && i === answer;
        const wrong = marked && i === pick && i !== answer;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={pick === i}
            aria-disabled={marked}
            onClick={() => onPick(i)}
            className={`flex min-h-11 min-w-0 items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-[0.9375rem] transition-colors ${right ? "border-success bg-success-soft" : wrong ? "border-signal bg-signal-soft" : pick === i ? "border-ink bg-surface" : "border-line-strong"} ${marked ? "cursor-default" : "hover:border-ink"}`}
          >
            <span
              aria-hidden="true"
              className={`grid size-5 shrink-0 place-items-center rounded-full border ${pick === i || right ? "border-current" : "border-line-strong"}`}
            >
              {(pick === i || right) && (
                <span
                  className={`size-2.5 rounded-full ${right ? "bg-success" : wrong ? "bg-signal" : "bg-ink"}`}
                />
              )}
            </span>
            <span className="min-w-0 text-pretty">
              {option}
              {right && <span className="sr-only">, the right answer</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * A short program that runs and is wrong: first find the line, then choose the repair. It counts
 * as right when both are right at the first try.
 */
export function BugCard({ drill, onMark }: { drill: BugDrill; onMark: (right: boolean) => void }) {
  const [missed, setMissed] = useState<number[]>([]);
  const [found, setFound] = useState(false);
  const [fix, setFix] = useState<number | undefined>(undefined);
  const lines = drill.code.split("\n");
  const pickLine = (line: number) => {
    if (found || missed.includes(line)) return;
    if (line === drill.line) setFound(true);
    else setMissed((before) => [...before, line]);
  };
  const pickFix = (option: number) => {
    if (fix !== undefined) return;
    setFix(option);
    onMark(option === drill.answer && missed.length === 0);
  };
  const said = found
    ? missed.length
      ? `Line ${drill.line} is the one. Now the repair.`
      : `Yes, line ${drill.line}. Now the repair.`
    : missed.length > 1
      ? `Not line ${missed.at(-1)}. Think of when each line runs, and what it has seen.`
      : missed.length
        ? `Not line ${missed.at(-1)}. That one is fine.`
        : "Which line is wrong? Choose it.";
  return (
    <div className="grid min-w-0 gap-5">
      <p className="text-[1.0625rem] leading-relaxed text-pretty">{drill.symptom}</p>
      <div className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
        <ol aria-label="The program" className="bug-code min-w-0 overflow-x-auto py-2">
          {lines.map((text, i) => {
            const line = i + 1;
            const state =
              found && line === drill.line ? "found" : missed.includes(line) ? "missed" : undefined;
            const plain = !text.trim() || text.trim().startsWith("#");
            return (
              <li key={line} className="bug-line" data-state={state}>
                {plain ? (
                  <span className="bug-row text-muted">
                    <span aria-hidden="true" className="bug-number">
                      {line}
                    </span>
                    <code>{text || " "}</code>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="bug-row"
                    aria-disabled={found || state === "missed"}
                    onClick={() => pickLine(line)}
                  >
                    <span className="bug-number">
                      <span className="sr-only">Line </span>
                      {line}{" "}
                    </span>
                    <code>{text}</code>
                    {state && (
                      <span className="sr-only">
                        {state === "found" ? " (the wrong line)" : " (this line is fine)"}
                      </span>
                    )}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <p role="status" className={`text-[0.9375rem] font-medium ${found ? "" : "text-muted"}`}>
        {said}
      </p>
      {found && (
        <div className="drill-verdict grid min-w-0 gap-4">
          <Options
            label="What repairs it?"
            options={drill.options.map((option) => option.replaceAll("`", ""))}
            answer={drill.answer}
            pick={fix}
            marked={fix !== undefined}
            onPick={pickFix}
          />
          {fix !== undefined && (
            <Verdict right={fix === drill.answer}>
              <p className="text-pretty">{drill.why.replaceAll("`", "")}</p>
            </Verdict>
          )}
        </div>
      )}
    </div>
  );
}

/** A question with four options, with or without a chart to read. */
export function ChoiceCard({
  drill,
  onMark,
  exam,
  chosen,
  onChosen,
}: {
  drill: GraphDrill | ConceptDrill;
  onMark?: ((right: boolean) => void) | undefined;
  exam?: boolean | undefined;
  chosen?: number | undefined;
  onChosen?: ((option: number) => void) | undefined;
}) {
  const [own, setOwn] = useState<number | undefined>(undefined);
  const pick = exam ? chosen : own;
  const marked = !exam && own !== undefined;
  const choose = (option: number) => {
    if (exam) return onChosen?.(option);
    if (own !== undefined) return;
    setOwn(option);
    onMark?.(option === drill.answer);
  };
  return (
    <div
      className={
        drill.kind === "graph"
          ? "grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
          : "grid min-w-0 gap-4"
      }
    >
      {drill.kind === "graph" && <DrillChart chart={drill.chart} />}
      <div className="grid min-w-0 content-start gap-4">
        <p className="text-[1.0625rem] leading-relaxed text-pretty">{drill.ask}</p>
        <Options
          label={drill.ask}
          options={drill.options}
          answer={drill.answer}
          pick={pick}
          marked={marked}
          onPick={choose}
        />
        {marked && (
          <Verdict right={own === drill.answer}>
            <p className="text-pretty">{drill.why}</p>
          </Verdict>
        )}
      </div>
    </div>
  );
}
