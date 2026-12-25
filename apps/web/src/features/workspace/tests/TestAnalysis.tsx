import type { TestResult } from "@witness/content";
import { useMemo, type CSSProperties } from "react";
import { testReport, VERDICT, type QuestionReport } from "./test-report";

const TONE: Record<QuestionReport["verdict"], string> = {
  accepted: "border-success/50 bg-success-soft",
  partly: "border-[#d97706]/50 bg-[#d97706]/10",
  "not-yet": "border-signal/50 bg-signal-soft",
  empty: "border-line bg-surface",
};

/** The analysis under a test's score: each question's verdict and reason, skills, and what's next. */
export function TestAnalysis({
  result,
  current,
  onPick,
}: {
  result: TestResult;
  current: number;
  onPick: (index: number) => void;
}) {
  const report = useMemo(() => testReport(result), [result]);
  return (
    <div className="mt-5 grid gap-5">
      <section aria-labelledby="by-question">
        <h2 id="by-question" className="text-[1rem] font-semibold text-ink">
          {report.accepted} of {report.questions.length} accepted
        </h2>
        <nav aria-label="Answers" className="mt-2.5 grid gap-2.5">
          {report.questions.map((question, index) => {
            const { points = 0, max = 0 } = result.questions[index] ?? {};
            const share = max ? points / max : 0;
            return (
              <button
                key={question.taskId}
                type="button"
                aria-current={index === current ? "step" : undefined}
                onClick={() => onPick(index)}
                className={`min-w-0 rounded-xl border p-3.5 text-left transition-shadow hover:shadow-md aria-[current=step]:ring-2 aria-[current=step]:ring-ink ${TONE[question.verdict]}`}
              >
                <span className="flex min-w-0 items-baseline justify-between gap-3">
                  <span className="min-w-0 text-[0.9375rem] font-semibold break-words text-ink">
                    {question.title}
                  </span>
                  <span className="shrink-0 font-mono text-[0.8125rem] tabular-nums">
                    {points}/{max}
                  </span>
                </span>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-canvas">
                  <span
                    aria-hidden="true"
                    className={`fx-grow-x block h-full rounded-full ${question.verdict === "accepted" ? "bg-success" : "bg-signal"}`}
                    style={{ width: `${Math.max(2, share * 100)}%`, "--i": index } as CSSProperties}
                  />
                </span>
                <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-ink/85">
                  <span className="font-semibold">{VERDICT[question.verdict]}</span>
                  <span className="tabular-nums">
                    {question.shown.passed} of {question.shown.of} tests you could see
                  </span>
                  {question.hidden.of > 0 && (
                    <span className="tabular-nums">
                      {question.hidden.passed} of {question.hidden.of} hidden tests
                    </span>
                  )}
                </span>
                {question.look && question.verdict !== "empty" && (
                  <span className="mt-2 block text-[0.8125rem] text-pretty text-ink/85">
                    <span className="font-semibold">{question.look.title}.</span>{" "}
                    {question.look.tip}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </section>
      {(report.strong.length > 0 || report.weak.length > 0) && (
        <section aria-labelledby="by-skill">
          <h2 id="by-skill" className="text-[1rem] font-semibold text-ink">
            Skills in this test
          </h2>
          <dl className="mt-2 grid gap-2.5 text-[0.875rem]">
            {(
              [
                ["Shown", report.strong, "border-success/50"],
                ["To practise", report.weak, "border-signal/50"],
              ] as const
            ).map(
              ([name, tags, tone]) =>
                tags.length > 0 && (
                  <div key={name} className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <dt className="mr-1 text-muted">{name}</dt>
                    {tags.map((tag) => (
                      <dd
                        key={tag}
                        className={`rounded-full border bg-canvas px-2.5 py-0.5 text-[0.8125rem] ${tone}`}
                      >
                        {tag}
                      </dd>
                    ))}
                  </div>
                ),
            )}
          </dl>
        </section>
      )}
      {report.next.length > 0 && (
        <section aria-labelledby="what-next">
          <h2 id="what-next" className="text-[1rem] font-semibold text-ink">
            What to do next
          </h2>
          <ol className="mt-2 grid list-decimal gap-1.5 pl-5 text-[0.875rem] text-pretty text-ink/90 marker:text-muted">
            {report.next.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
