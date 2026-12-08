import { useState } from "react";
import { Section } from "@/components/landing/Section";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { links } from "@/config/site";
import { manual, parts, type Part } from "./experiment";
import { AimPart, AlgorithmPart, FlowchartPart, ProgramPart, ResultPart } from "./parts";
import { PracticalFile } from "./PracticalFile";
import { finished, START, type Work } from "./work";

/**
 * Upload a lab manual and learn to write each practical, instead of copying one. One
 * experiment from a sample manual sits on the left; on the right the student writes its aim,
 * algorithm, flowchart, program and result themselves, one small choice at a time, with a nudge
 * back to the problem whenever they go wrong. At the end the whole practical file is theirs.
 */
export function LabManual() {
  const [work, setWork] = useState<Work>(START);
  const [part, setPart] = useState<Part>("aim");
  const done = finished(work);
  const firstOpen = parts.findIndex((item) => !done[item.id]);
  const allDone = firstOpen === -1;
  const index = parts.findIndex((item) => item.id === part);
  const next = parts[index + 1];
  const update = (changes: Partial<Work>) => setWork((current) => ({ ...current, ...changes }));

  return (
    <Section
      id="lab-manual"
      title="Upload your lab manual. Learn to write every practical."
      lead="A chatbot writes your practical file for you. Witness teaches you to write it: the aim, the algorithm, the flowchart, the program and the result, one small step at a time, with help whenever you're stuck. Try one experiment below."
    >
      <div className="grid overflow-hidden rounded-2xl border border-line bg-canvas/95 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <ManualPanel done={done} />

        <div className="flex min-w-0 flex-col border-t border-line lg:border-t-0 lg:border-l">
          <nav aria-label="Parts of the practical file" className="border-b border-line p-3">
            {/* The parts wrap onto a second row on narrow screens, so none is ever hidden. */}
            <ol className="flex flex-wrap gap-1">
              {parts.map((item, at) => {
                const locked = firstOpen !== -1 && at > firstOpen;
                const current = item.id === part;
                return (
                  <li key={item.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => setPart(item.id)}
                      aria-current={current ? "step" : undefined}
                      aria-disabled={locked || undefined}
                      disabled={locked}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[0.875rem] font-medium transition-colors ${
                        current
                          ? "bg-surface text-ink"
                          : locked
                            ? "cursor-not-allowed text-muted/70"
                            : "text-muted hover:text-ink"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex size-5 items-center justify-center rounded-full text-[0.6875rem] font-semibold ${
                          done[item.id]
                            ? "bg-success text-on-success"
                            : current
                              ? "bg-ink text-canvas"
                              : "border border-line-strong"
                        }`}
                      >
                        {done[item.id] ? "✓" : at + 1}
                      </span>
                      {item.name}
                      {done[item.id] && <span className="sr-only">, done</span>}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="flex flex-1 flex-col gap-5 p-5 sm:p-7">
            {part === "aim" && <AimPart work={work} update={update} />}
            {part === "algorithm" && <AlgorithmPart work={work} update={update} />}
            {part === "flowchart" && <FlowchartPart work={work} update={update} />}
            {part === "program" && <ProgramPart work={work} update={update} />}
            {part === "result" && <ResultPart work={work} update={update} />}

            {done[part] && next && (
              <div className="mt-auto flex justify-end">
                <button
                  type="button"
                  onClick={() => setPart(next.id)}
                  className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
                >
                  Next: {next.name}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {allDone && (
        <div className="mt-8">
          <PracticalFile work={work} />
          <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-[0.9375rem] text-muted">
              You wrote every part yourself. Now copy it into your practical file in your own
              handwriting, and you'll be able to explain each line in the viva.
            </p>
            <ButtonLink href={links.account("signup")}>Upload your own lab manual</ButtonLink>
          </div>
        </div>
      )}
    </Section>
  );
}

function ManualPanel({ done }: { done: Record<Part, boolean> }) {
  return (
    <div className="flex flex-col gap-5 p-5 sm:p-7">
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-line-strong px-4 py-3">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-5 shrink-0 text-muted"
          fill="none"
        >
          <path
            d="M5 2h7l4 4v12H5z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M12 2v4h4M8 11h5M8 14h5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
        <div className="min-w-0">
          <p className="truncate text-[0.9375rem] font-medium text-ink">{manual.file}</p>
          <p className="text-[0.8125rem] text-success">
            Uploaded. {manual.experiments.length} experiments found.
          </p>
        </div>
      </div>

      <ol className="flex flex-col gap-1 text-[0.875rem]">
        {manual.experiments.map((title, at) => (
          <li
            key={title}
            className={`flex items-baseline gap-2 rounded-md px-2 py-1 ${
              at === manual.chosen ? "bg-signal-soft font-medium text-ink" : "text-muted"
            }`}
          >
            <span className="w-5 shrink-0 tabular-nums">{at + 1}.</span>
            <span>{title}</span>
            {at === manual.chosen && (
              <span className="ml-auto shrink-0 text-[0.75rem] text-signal">Practising</span>
            )}
          </li>
        ))}
      </ol>

      <div className="rounded-xl border border-line bg-surface p-4">
        <p className="text-[0.75rem] font-semibold text-muted">
          Experiment {manual.chosen + 1}, from your manual
        </p>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink">{manual.problem}</p>
      </div>

      <div>
        <p className="text-[0.8125rem] font-semibold text-ink">Your practical file</p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {parts.map((item) => (
            <li key={item.id} className="flex items-center gap-2 text-[0.875rem]">
              <span
                aria-hidden="true"
                className={`flex size-4 items-center justify-center rounded-full text-[0.625rem] ${
                  done[item.id] ? "bg-success text-on-success" : "border border-line-strong"
                }`}
              >
                {done[item.id] ? "✓" : ""}
              </span>
              <span className={done[item.id] ? "text-ink" : "text-muted"}>{item.name}</span>
              <span className="sr-only">{done[item.id] ? ": written" : ": not yet"}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
