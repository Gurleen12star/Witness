import { ScrollPre } from "@/components/ui/ScrollPre";
import { caseLines, type Check, type SimRound, type Task } from "@witness/shared";
import { RichText } from "../workspace/blocks/RichText";
import { PlainEditor } from "../workspace/editor/PlainEditor";
import { primaryButton, quietButton } from "../desk/styles";
import type { Runner } from "./runner";
import { freshId, type Session, type Update } from "./session";

const START = `# Your files are imported already. Call your code, then say what must be true.
# expect_equal(got, wanted)      check(condition, "what went wrong")
`;

const START_SERVER = `// One case: requests to your server, and what must come back.
GET /health
status 200
`;
const START_PAGE = `// Use the page, then say what must be there. Try: click, type, choose, answer, see, count, gone.
see h1
`;

const codeOf = (check: Check | undefined) =>
  !check ? null : check.kind === "py" ? check.test.trim() : caseLines(check);

/** The Tests screen: the given tests, and cases the student writes. Hidden ones wait for the end. */
export function TestsScreen({
  round,
  task,
  session,
  update,
  runner,
}: {
  round: SimRound;
  task: Task;
  session: Session;
  update: Update;
  runner: Runner;
}) {
  const { results, cases } = session;
  const over = Boolean(session.finished);
  const passed = results?.filter((result) => result.passed).length ?? 0;
  const web = task.language !== "python";
  const example = codeOf(task.visibleChecks[0]);
  const blank = !web ? START : task.language === "node" ? START_SERVER : START_PAGE;
  const resultOf = (label: string, index: number) =>
    results?.[index]?.label === label
      ? results[index]
      : results?.find((result) => result.label === label);
  const patch = (id: string, change: { label?: string; code?: string }) =>
    update((s) => ({
      cases: s.cases.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)),
    }));
  return (
    <div className="grid min-w-0 gap-8">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-4">
        <p className="max-w-[64ch] text-[0.9375rem] text-muted">
          {task.visibleChecks.length} tests are yours to see. More run when you finish, on the
          awkward inputs you haven&apos;t been told about. Guess what they are and write them first.
        </p>
        <div className="flex items-center gap-4">
          {results && (
            <p role="status" className="text-[0.9375rem] font-medium tabular-nums">
              {passed} of {results.length} passed
            </p>
          )}
          <button
            type="button"
            className={primaryButton}
            disabled={Boolean(runner.busy) || over}
            onClick={() => void runner.tests()}
          >
            {runner.busy === "tests" ? "Testing…" : "Run all tests"}
          </button>
        </div>
      </div>

      <section aria-label="Given tests" className="min-w-0">
        <h2 className="text-[1.125rem] font-semibold">Given tests</h2>
        <ul className="mt-3 grid min-w-0 gap-2">
          {task.visibleChecks.map((check, i) => {
            const result = resultOf(check.label, i);
            return (
              <li key={check.label} className="min-w-0 rounded-xl border border-line">
                <details>
                  <summary className="flex min-w-0 cursor-pointer items-center gap-3 px-4 py-3">
                    <Mark passed={result?.passed} />
                    <span className="min-w-0 flex-1 text-[0.9375rem] font-medium break-words">
                      {check.label}
                    </span>
                  </summary>
                  {codeOf(check) && (
                    <ScrollPre
                      label={`The code of the check: ${check.label}`}
                      className="overflow-x-auto border-t border-line bg-surface px-4 py-3 text-[0.8125rem] leading-relaxed [font-family:var(--font-code)]"
                    >
                      {codeOf(check)}
                    </ScrollPre>
                  )}
                </details>
                {result && !result.passed && (
                  <Difference expected={result.expected} got={result.got} />
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-label="Your own cases" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[1.125rem] font-semibold">Your own cases</h2>
            <p className="mt-0.5 text-[0.9375rem] text-muted">
              Two good ones earn most of the evaluation marks. Make one of them awkward.
              {web && " Write them in plain lines, as the given tests are."}
            </p>
          </div>
          {!over && (
            <div className="flex flex-wrap gap-2">
              {example && (
                <button
                  type="button"
                  className={quietButton}
                  onClick={() =>
                    update((s) => ({
                      cases: [...s.cases, { id: freshId(), label: "", code: `${example}\n` }].slice(
                        0,
                        12,
                      ),
                    }))
                  }
                >
                  Start from a given test
                </button>
              )}
              <button
                type="button"
                className={quietButton}
                onClick={() =>
                  update((s) => ({
                    cases: [...s.cases, { id: freshId(), label: "", code: blank }].slice(0, 12),
                  }))
                }
              >
                New case
              </button>
            </div>
          )}
        </div>
        {cases.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed border-line-strong px-5 py-7">
            <p className="max-w-[62ch] text-[0.9375rem] text-muted">
              Think like someone who wants it to break: an empty input, the same thing twice, a
              number exactly on the limit, a customer who lies.
            </p>
          </div>
        ) : (
          <ul className="mt-3 grid min-w-0 gap-3">
            {cases.map((entry, i) => {
              const label = entry.label.trim() || "My case";
              const filled = cases.slice(0, i).filter((one) => one.code.trim()).length;
              const result = resultOf(label, task.visibleChecks.length + filled);
              return (
                <li
                  key={entry.id}
                  className="min-w-0 overflow-hidden rounded-xl border border-line"
                >
                  <div className="flex min-w-0 items-center gap-3 border-b border-line bg-surface px-3 py-2">
                    <Mark passed={result?.passed} />
                    <input
                      value={entry.label}
                      maxLength={90}
                      disabled={over}
                      aria-label={`Name of case ${i + 1}`}
                      placeholder="What does this case prove?"
                      onChange={(event) => patch(entry.id, { label: event.currentTarget.value })}
                      className="h-8 min-w-0 flex-1 bg-transparent text-[0.9375rem] font-medium outline-none placeholder:font-normal placeholder:text-muted"
                    />
                    <button
                      type="button"
                      disabled={over}
                      onClick={() =>
                        update((s) => ({ cases: s.cases.filter((one) => one.id !== entry.id) }))
                      }
                      className="h-8 rounded-md px-2 text-[0.8125rem] text-muted hover:bg-canvas hover:text-ink"
                    >
                      Remove
                    </button>
                  </div>
                  <div
                    className="bg-[var(--code-bg)]"
                    style={{
                      height: `${Math.min(18, Math.max(6, entry.code.split("\n").length + 1)) * 1.5}rem`,
                    }}
                  >
                    <PlainEditor
                      value={entry.code}
                      onChange={(code) => patch(entry.id, { code })}
                      label={`Code of case ${i + 1}`}
                      fontSize={14}
                      indent={web ? 2 : 4}
                      readOnly={over}
                    />
                  </div>
                  {result && !result.passed && (
                    <Difference expected={result.expected} got={result.got} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-label="What it must do" className="min-w-0 rounded-2xl bg-surface p-5">
        <h2 className="text-[1.0625rem] font-semibold">Read these again before you finish</h2>
        <ul className="mt-2 grid gap-1.5 text-[0.9375rem]">
          {round.question.must.map((rule) => (
            <li key={rule} className="flex min-w-0 gap-2.5">
              <span
                aria-hidden="true"
                className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-signal"
              />
              <span className="min-w-0 break-words">
                <RichText text={rule} />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function Mark({ passed }: { passed: boolean | undefined }) {
  return (
    <span
      role="img"
      aria-label={passed === undefined ? "Not run yet" : passed ? "Passed" : "Failed"}
      className={`grid size-5 shrink-0 place-items-center rounded-full border text-[0.6875rem] ${
        passed === undefined
          ? "border-dashed border-line-strong"
          : passed
            ? "border-success bg-success text-on-success"
            : "border-signal bg-signal text-on-signal"
      }`}
    >
      {passed !== undefined && (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-3"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={passed ? "m4 8.5 2.5 2.5L12 5.5" : "m5 5 6 6M11 5l-6 6"} />
        </svg>
      )}
    </span>
  );
}

export function Difference({
  expected,
  got,
}: {
  expected?: string | undefined;
  got?: string | undefined;
}) {
  if (!expected && !got) return null;
  return (
    <dl className="grid gap-1 border-t border-line px-4 py-3 text-[0.875rem]">
      {expected && (
        <div className="flex min-w-0 gap-3">
          <dt className="w-16 shrink-0 text-muted">Wanted</dt>
          <dd className="min-w-0 break-words [font-family:var(--font-code)]">{expected}</dd>
        </div>
      )}
      {got && (
        <div className="flex min-w-0 gap-3">
          <dt className="w-16 shrink-0 text-muted">Got</dt>
          <dd className="min-w-0 break-words text-signal [font-family:var(--font-code)]">{got}</dd>
        </div>
      )}
    </dl>
  );
}
