import { useId, useState } from "react";
import { rememberQuestion } from "@/features/revision/store";
import { QuestionText } from "./QuestionText";
import { RichText } from "./RichText";

type Props = {
  /** With an id, a wrong answer comes back in the daily revision. */
  id?: string;
  question: string;
  options: string[];
  answer: number;
  why: string;
  /** Called once the right answer is chosen. */
  onCorrect: () => void;
  /** Called for every answer, right or wrong. */
  onPick?: (right: boolean) => void;
  /** Already answered correctly on an earlier visit. */
  done?: boolean;
};

/** A quick check: pick an answer, see why it's right or wrong, try again until it's right. */
export function CheckQuestion({
  id,
  question,
  options,
  answer,
  why,
  onCorrect,
  onPick,
  done = false,
}: Props) {
  const name = useId();
  const [picked, setPicked] = useState<number | null>(done ? answer : null);
  const correct = picked === answer;
  return (
    <fieldset className="min-w-0 rounded-xl border border-line bg-canvas p-4">
      <legend className="sr-only">Check your understanding</legend>
      <p className="text-[0.75rem] font-medium text-signal">Quick check</p>
      <p className="mt-1 text-[0.9375rem] font-medium text-ink">
        <QuestionText text={question} />
      </p>
      <div className="mt-3 grid gap-2">
        {options.map((option, index) => {
          const chosen = picked === index;
          const state = !chosen ? "idle" : index === answer ? "right" : "wrong";
          return (
            <label
              key={option}
              className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-[0.9375rem] transition-colors ${
                state === "right"
                  ? "border-success bg-success-soft text-ink"
                  : state === "wrong"
                    ? "border-signal bg-signal-soft text-ink"
                    : "border-line hover:border-line-strong hover:bg-surface"
              } ${correct && !chosen ? "opacity-60" : ""}`}
            >
              <input
                type="radio"
                name={name}
                className="mt-1 size-4 shrink-0 accent-[var(--signal)]"
                checked={chosen}
                disabled={correct}
                onChange={() => {
                  setPicked(index);
                  onPick?.(index === answer);
                  if (id && index !== answer)
                    rememberQuestion({ id, question, options, answer, why });
                  if (index === answer) onCorrect();
                }}
              />
              <span className="min-w-0 break-words">
                <RichText text={option} />
              </span>
            </label>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-3 text-[0.875rem] text-muted empty:hidden">
        {picked === null ? (
          ""
        ) : correct ? (
          <>
            <span className="font-semibold text-success">Right. </span>
            <RichText text={why} />
          </>
        ) : (
          <>
            <span className="font-semibold text-signal">Not quite. </span>
            Think again, then pick another answer.
          </>
        )}
      </p>
    </fieldset>
  );
}
