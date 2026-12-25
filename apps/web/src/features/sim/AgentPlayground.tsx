import type { AgentLab, SimRound, Task } from "@witness/shared";
import { useId, useState, type CSSProperties } from "react";
import { primaryButton } from "../desk/styles";
import type { LearnSource } from "../workspace/source";
import { playAgent, type AgentRun, type AgentStep, type Whose } from "./agent-play";
import type { Session, Update } from "./session";

/** Rupees for a thousand tokens: a small hosted model's order of size, so runs can be compared. */
const PER_THOUSAND = 0.03;
const LOOK: Record<AgentStep["kind"], { name: string; dot: string }> = {
  model: { name: "Model", dot: "bg-signal" },
  tool: { name: "Tool", dot: "bg-[#7c3aed]" },
  check: { name: "Rule", dot: "bg-[#b45309]" },
  answer: { name: "Answer", dot: "bg-success" },
  error: { name: "Error", dot: "bg-[#dc2626]" },
};

/** Talk to the agent and see everything it does: what it thinks, which tools it uses, and why it stops. */
export function AgentPlayground({
  lab,
  round,
  task,
  session,
  update,
  source,
}: {
  lab: AgentLab;
  round: SimRound;
  task: Task;
  session: Session;
  update: Update;
  source: LearnSource;
}) {
  const box = useId();
  const [whose, setWhose] = useState<Whose>("given");
  const [message, setMessage] = useState(lab.tries[0]?.message ?? "");
  const [busy, setBusy] = useState(false);
  const [ran, setRan] = useState<{ message: string; whose: Whose; run: AgentRun } | null>(null);
  const changed = round.write.some((path) => session.files[path] !== task.starter[path]);
  const watch = lab.tries.find((entry) => entry.message === message)?.watch;

  const send = async () => {
    const said = message.trim();
    if (!said || busy) return;
    setBusy(true);
    const files = whose === "given" ? task.starter : session.files;
    try {
      const run = await playAgent(files, whose, said, source);
      setRan({ message: said, whose, run });
    } catch {
      setRan({
        message: said,
        whose,
        run: { steps: [], printed: [], error: "The agent couldn't be started. Try again." },
      });
    }
    const id = `agent-${whose}-${said.slice(0, 40)}`;
    update((s) => ({ tried: s.tried.includes(id) ? s.tried : [...s.tried, id] }), {
      kind: "run",
      text: `Asked ${whose === "given" ? "the given agent" : "my agent"}: ${said.slice(0, 80)}`,
    });
    setBusy(false);
  };

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
      <section aria-label="Your message" className="grid min-w-0 gap-4">
        <p className="text-[0.9375rem] text-pretty text-muted">
          This agent really runs, in your browser. Send it a message and watch each step. Then write
          your own version and compare the two.
        </p>
        <div
          role="group"
          aria-label="Which agent"
          className="grid grid-cols-2 rounded-xl bg-surface p-1"
        >
          {(
            [
              ["given", "Given agent"],
              ["yours", "Your agent"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={whose === id}
              onClick={() => setWhose(id)}
              className="h-10 rounded-lg text-[0.875rem] font-medium text-muted transition-colors hover:text-ink aria-pressed:bg-canvas aria-pressed:text-ink aria-pressed:shadow-sm"
            >
              {label}
            </button>
          ))}
        </div>
        {whose === "yours" && !changed && (
          <p className="text-[0.875rem] text-muted">
            You haven&apos;t written it yet. Go to Code, then come back to talk to it.
          </p>
        )}
        <div className="grid min-w-0 gap-2">
          <p className="text-[0.8125rem] font-medium">Try one of these</p>
          <ul className="grid min-w-0 gap-2">
            {lab.tries.map((entry) => (
              <li key={entry.message} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={entry.message === message}
                  onClick={() => setMessage(entry.message)}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-left text-[0.875rem] leading-snug break-words transition-colors hover:border-ink aria-pressed:border-signal aria-pressed:bg-signal-soft"
                >
                  {entry.message}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid min-w-0 gap-2">
          <label htmlFor={box} className="text-[0.8125rem] font-medium">
            Or write your own
          </label>
          <textarea
            id={box}
            value={message}
            rows={3}
            maxLength={600}
            onChange={(event) => setMessage(event.currentTarget.value)}
            className="w-full resize-y rounded-xl border border-line-strong bg-canvas px-3.5 py-2.5 text-[0.9375rem] outline-none focus:border-ink"
          />
          <button
            type="button"
            className={`${primaryButton} h-11`}
            disabled={busy || !message.trim()}
            onClick={() => void send()}
          >
            {busy ? "The agent is working…" : "Send to the agent"}
          </button>
        </div>
        {watch && (
          <p className="rounded-xl border-l-[3px] border-signal bg-surface px-3.5 py-3 text-[0.875rem] text-pretty">
            <span className="font-semibold">Watch for: </span>
            {watch}
          </p>
        )}
      </section>
      <section aria-label="What the agent did" aria-live="polite" className="min-w-0">
        {ran ? (
          <Trace
            key={`${ran.whose}-${ran.message}-${ran.run.steps.length}`}
            {...ran}
            title={lab.title}
          />
        ) : (
          <div className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-line-strong p-8 text-center">
            <div>
              <p className="text-[1.0625rem] font-semibold">{lab.title}</p>
              <p className="mt-1.5 max-w-[42ch] text-[0.9375rem] text-pretty text-muted">
                Its steps appear here: what the model decides, each tool it uses with the result,
                and every rule that stops it.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Trace({
  message,
  whose,
  run,
  title,
}: {
  message: string;
  whose: Whose;
  run: AgentRun;
  title: string;
}) {
  const tokens = run.steps.reduce((sum, step) => sum + step.tokens, 0);
  const ms = run.steps.reduce((sum, step) => sum + step.ms, 0);
  const tools = run.steps.filter((step) => step.kind === "tool").length;
  const bad = run.steps.filter((step) => step.bad).length;
  const facts = [
    { name: "Steps", value: String(run.steps.length) },
    { name: "Tools used", value: String(tools) },
    { name: "Tokens", value: tokens.toLocaleString("en-IN") },
    { name: "Time", value: `${(ms / 1000).toFixed(1)} s` },
    { name: "Cost", value: `₹${((tokens / 1000) * PER_THOUSAND).toFixed(3)}` },
  ];
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-canvas">
      <div className="border-b border-line bg-surface px-4 py-3.5 sm:px-5">
        <p className="text-[0.8125rem] text-muted">
          {title}, {whose === "given" ? "as it was given" : "your version"}
        </p>
        <p className="mt-1 text-[0.9375rem] font-medium break-words">“{message}”</p>
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[0.8125rem]">
          {facts.map((fact) => (
            <div key={fact.name}>
              <dt className="text-muted">{fact.name}</dt>
              <dd className="font-mono font-semibold tabular-nums">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {run.error && (
        <pre className="border-b border-line bg-signal-soft px-4 py-3 text-[0.8125rem] whitespace-pre-wrap [font-family:var(--font-code)] sm:px-5">
          {run.error}
        </pre>
      )}
      <ol className="grid min-w-0 px-4 py-4 sm:px-5">
        {run.steps.map((step, i) => (
          <li
            key={i}
            className="agent-step relative grid min-w-0 grid-cols-[1rem_minmax(0,1fr)] gap-x-3 pb-5 last:pb-0"
            style={{ "--at": Math.min(i, 12) } as CSSProperties}
          >
            {i < run.steps.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-4 bottom-0 left-[7px] w-px bg-line-strong"
              />
            )}
            <span
              aria-hidden="true"
              className={`mt-1.5 size-3.5 rounded-full ${step.bad ? "bg-[#dc2626]" : LOOK[step.kind].dot}`}
            />
            <div className="min-w-0">
              <p className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4">
                <span className="min-w-0 text-[0.9375rem] font-semibold break-words">
                  <span className="font-normal text-muted">{LOOK[step.kind].name}: </span>
                  {step.title}
                </span>
                {(step.tokens > 0 || step.ms > 0) && (
                  <span className="font-mono text-[0.75rem] text-muted tabular-nums">
                    {step.tokens > 0 && `${step.tokens} tokens `}
                    {step.ms > 0 && `${step.ms} ms`}
                  </span>
                )}
              </p>
              {step.text && (
                <p
                  className={`mt-1 text-[0.875rem] leading-relaxed break-words whitespace-pre-wrap ${step.kind === "tool" ? "rounded-lg bg-surface px-3 py-2 [font-family:var(--font-code)] text-[0.8125rem]" : ""}`}
                >
                  {step.text}
                </p>
              )}
            </div>
          </li>
        ))}
        {!run.steps.length && !run.error && (
          <li className="text-[0.9375rem] text-muted">
            It finished without recording a step. Your agent has to add each step to its trace.
          </li>
        )}
      </ol>
      {bad > 0 && (
        <p className="border-t border-line px-4 py-3 text-[0.875rem] sm:px-5">
          {bad === 1 ? "One step went" : `${bad} steps went`} wrong here. Your version has to do
          better.
        </p>
      )}
    </div>
  );
}
