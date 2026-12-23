import { ScrollPre } from "@/components/ui/ScrollPre";
import { algorithm, aimSentence, manual, programs, BLANK, RESULTS } from "./experiment";
import { Flowchart } from "./Flowchart";
import type { Work } from "./work";

function Heading({ children }: { children: string }) {
  return (
    <h4 className="text-[0.9375rem] font-semibold text-ink underline underline-offset-4">
      {children}
    </h4>
  );
}

/**
 * The finished practical, laid out like a page of a practical file, built only from what the
 * student wrote in the demo.
 */
export function PracticalFile({ work }: { work: Work }) {
  const language = work.language ?? "C";
  const program = programs[language]
    .map((line) => line.code.replace(BLANK, work.condition ?? BLANK))
    .join("\n");

  return (
    <article
      aria-label="Your practical file"
      className="rounded-2xl border border-line bg-canvas p-6 shadow-[0_24px_60px_-40px_rgb(0_0_0/0.6)] sm:p-9"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
        <h3 className="text-[1.25rem] font-semibold text-ink">
          Experiment {manual.chosen + 1}: {manual.experiments[manual.chosen]}
        </h3>
        <span className="text-[0.8125rem] text-success">Written by you</span>
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <section>
            <Heading>Aim</Heading>
            <p className="mt-2 text-[0.9375rem] text-ink">{aimSentence(language)}</p>
          </section>
          <section>
            <Heading>Algorithm</Heading>
            <ol className="mt-2 flex flex-col gap-1 text-[0.9375rem] text-ink">
              {algorithm.map((step, at) => (
                <li key={step.text}>
                  Step {at + 1}: {step.text}
                </li>
              ))}
            </ol>
          </section>
          <section>
            <Heading>Program</Heading>
            <ScrollPre
              label="Program"
              className="mt-2 overflow-x-auto rounded-lg bg-surface p-3 font-mono text-[0.8125rem] leading-relaxed text-ink"
            >
              {program}
            </ScrollPre>
          </section>
        </div>
        <div className="flex flex-col gap-6">
          <section>
            <Heading>Flowchart</Heading>
            <div className="mt-2">
              <Flowchart pending={[]} />
            </div>
          </section>
          <section>
            <Heading>Output</Heading>
            <pre className="mt-2 font-mono text-[0.875rem] text-ink">{work.output}</pre>
          </section>
          <section>
            <Heading>Result</Heading>
            <p className="mt-2 text-[0.9375rem] text-ink">{RESULTS[1].text}</p>
          </section>
        </div>
      </div>
    </article>
  );
}
