import type { FaultEnd, PairRound, PairScore, PairWork } from "@witness/content/pair";
import type { Judged } from "@witness/shared";
import { ScrollPre } from "@/components/ui/ScrollPre";
import { Ring } from "../dashboard/parts";
import { primaryButton, quietButton } from "../desk/styles";
import { RichText } from "../workspace/blocks/RichText";

export type PairOutcome = {
  score: PairScore;
  passed: { ok: number; of: number; failed: string[] }[];
  judged: Judged | null;
  works: PairWork[];
  answers: (number | null)[];
  /** The time ran out. */
  late: boolean;
};

const END: Record<FaultEnd, { text: string; tone: string }> = {
  caught: { text: "You caught it", tone: "border-success/50 bg-success-soft" },
  repaired: { text: "You kept it, and repaired it later", tone: "border-line-strong bg-surface" },
  shipped: {
    text: "It was still in there when you handed in",
    tone: "border-signal/50 bg-signal-soft",
  },
  open: { text: "You didn't get to this step", tone: "border-line bg-surface" },
  none: { text: "Nothing was wrong here", tone: "border-line bg-surface" },
};
const word = (total: number) =>
  total >= 85
    ? "A strong round. You led, the assistant typed."
    : total >= 65
      ? "A good round. One or two things slipped through."
      : total >= 40
        ? "You're on the way. Check more before you keep a change."
        : "The assistant led this one. Try again, and test every change before you keep it.";

/** What the round came to: the score in its five parts, and every planted mistake shown openly. */
export function PairReport({
  round,
  outcome,
  onAgain,
  onLeave,
}: {
  round: PairRound;
  outcome: PairOutcome;
  onAgain: () => void;
  onLeave: () => void;
}) {
  const { score, passed, judged, works, answers } = outcome;
  return (
    <div className="mx-auto grid w-full max-w-[60rem] min-w-0 gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex min-w-0 flex-wrap items-center gap-6">
        <Ring share={score.total / 100} size={96} label={`${String(score.total)} of 100 points`} />
        <div className="min-w-0 flex-1 basis-64">
          <h1
            tabIndex={-1}
            data-view-heading
            className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance outline-none sm:text-[2.125rem]"
          >
            {score.total} of 100
          </h1>
          <p className="mt-1.5 text-[1rem] text-pretty text-muted">
            {outcome.late ? "The time ran out, so this is what was there. " : ""}
            {word(score.total)}
          </p>
        </div>
      </header>

      <dl className="grid min-w-0 gap-4 sm:grid-cols-5">
        {score.parts.map((part) => (
          <div key={part.id} className="min-w-0">
            <dt className="text-[0.8125rem] text-muted">{part.label}</dt>
            <dd className="mt-1 text-[1.25rem] font-semibold tabular-nums">
              {part.got}
              <span className="text-[0.875rem] font-normal text-muted"> of {part.of}</span>
            </dd>
            <span
              aria-hidden="true"
              className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line"
            >
              <span
                className="block h-full rounded-full bg-signal"
                style={{ width: `${String((part.got / part.of) * 100)}%` }}
              />
            </span>
          </div>
        ))}
      </dl>

      <section aria-labelledby="pair-steps" className="grid min-w-0 gap-4">
        <h2 id="pair-steps" className="text-[1.25rem] font-semibold">
          What was wrong, and what you did
        </h2>
        <ol className="grid min-w-0 gap-4">
          {round.steps.map((step, i) => {
            const fault = step.offers[0].fault;
            const end = END[score.ends[i] ?? "open"];
            const tests = passed[i];
            return (
              <li key={step.id} className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${end.tone}`}>
                <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="text-[1.0625rem] font-semibold">{step.title}</h3>
                  <p className="text-[0.875rem] text-muted tabular-nums">
                    {tests ? `${String(tests.ok)} of ${String(tests.of)} tests pass` : ""}
                  </p>
                </div>
                <p className="mt-1 text-[0.9375rem] font-medium">{end.text}</p>
                {fault ? (
                  <div className="mt-2 grid min-w-0 gap-2 text-[0.9375rem]">
                    <p className="text-pretty">
                      <RichText text={fault.what} />
                    </p>
                    <ScrollPre
                      label="The line"
                      className="overflow-x-auto rounded-lg border border-line bg-[var(--code-bg)] px-3 py-2 text-[0.8125rem] [font-family:var(--font-code)]"
                    >
                      {fault.line}
                    </ScrollPre>
                    <p className="min-w-0 text-[0.875rem] text-muted">
                      A test that shows it:{" "}
                      <code className="font-mono break-words text-ink">{fault.shows.expr}</code>{" "}
                      should give{" "}
                      <code className="font-mono break-words text-ink">{fault.shows.want}</code>
                    </p>
                  </div>
                ) : (
                  <p className="mt-1 text-[0.9375rem] text-pretty text-muted">
                    {works[i]?.rejected.length
                      ? "The assistant was right the first time, and you sent it back. Doubt is good when you can name an input that goes wrong."
                      : "The assistant was right the first time. Trusting a change after checking it is part of the job, too."}
                  </p>
                )}
                {Boolean(tests?.failed.length) && (
                  <p className="mt-2 text-[0.875rem]">Still failing: {tests?.failed.join(", ")}.</p>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="pair-read" className="grid min-w-0 gap-3">
        <h2 id="pair-read" className="text-[1.25rem] font-semibold">
          Reading the code
        </h2>
        <ul className="grid min-w-0 divide-y divide-line border-y border-line">
          {round.read.map((question, i) => {
            const right = answers[i] === question.answer;
            return (
              <li key={question.ask} className="grid min-w-0 gap-1 py-3 text-[0.9375rem]">
                <p className="font-medium text-pretty">
                  <RichText text={question.ask} />
                </p>
                <p className={right ? "text-success" : "text-signal"}>
                  {right ? "Right: " : "The answer: "}
                  <span className="text-ink">{question.options[question.answer]}</span>
                </p>
                <p className="text-pretty text-muted">
                  <RichText text={question.why} />
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="pair-explain" className="grid min-w-0 gap-3">
        <h2 id="pair-explain" className="text-[1.25rem] font-semibold">
          Your explanation
        </h2>
        <p className="text-[0.9375rem] text-pretty">
          {judged
            ? judged.why
            : "You didn't write one. In the real round, this is half of the impression."}
        </p>
        <div className="rounded-xl border border-line bg-surface p-4">
          <p className="text-[0.8125rem] font-medium text-muted">A good answer</p>
          <p className="mt-1 text-[0.9375rem] leading-relaxed text-pretty">{round.close.model}</p>
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <button type="button" className={primaryButton} onClick={onLeave}>
          All AI coding rounds
        </button>
        <button type="button" className={quietButton} onClick={onAgain}>
          Take it again
        </button>
      </div>
    </div>
  );
}
