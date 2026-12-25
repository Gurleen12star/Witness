import { type SimRound, type Task } from "@witness/shared";
import { useState } from "react";
import { primaryButton } from "../desk/styles";
import { RichText } from "../workspace/blocks/RichText";
import { LiveApp } from "./LiveApp";
import type { Session, Update } from "./session";

/** The playground of a JavaScript round: the repository as it was handed over, or as it is now. */
export function AppPlayground({
  round,
  task,
  session,
  update,
}: {
  round: SimRound;
  task: Task;
  session: Session;
  update: Update;
}) {
  const [which, setWhich] = useState<"given" | "yours">("given");
  const [start, setStart] = useState(0);
  const changed = round.write.some((path) => session.files[path] !== task.starter[path]);
  const id = which === "given" ? "as-given" : "as-yours";
  const experiments = round.playground;
  return (
    <div className="grid min-w-0 gap-6">
      <p className="max-w-[70ch] text-[0.9375rem] text-muted">
        Use it before you change it. Everything runs in this page, so you can&apos;t break anything.
      </p>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <div role="group" aria-label="Which version" className="flex min-w-0 flex-wrap gap-2">
          {(
            [
              ["given", "As you got it"],
              ["yours", "With your changes"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={which === value}
              disabled={value === "yours" && !changed}
              onClick={() => {
                setWhich(value);
                if (start) setStart((n) => n + 1);
              }}
              className="h-10 rounded-lg border border-line-strong px-3.5 text-[0.875rem] font-medium text-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-50 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className={primaryButton} onClick={() => setStart((n) => n + 1)}>
          {start ? "Start again" : "Start"}
        </button>
      </div>
      <div className="@container/live min-w-0">
        <LiveApp
          key={which}
          task={task}
          files={which === "given" ? task.starter : session.files}
          start={start}
          onUsed={() => {
            if (session.tried.includes(id)) return;
            update((s) => ({ tried: s.tried.includes(id) ? s.tried : [...s.tried, id] }), {
              kind: "run",
              text: which === "given" ? "Used it as it was given" : "Used it with the changes",
            });
          }}
        />
      </div>
      {experiments.length > 0 && (
        <section aria-label="Things to try" className="min-w-0">
          <h2 className="text-[1.125rem] font-semibold">Things to try</h2>
          <ol className="mt-3 grid min-w-0 gap-3 md:grid-cols-2">
            {experiments.map((entry) => (
              <li key={entry.id} className="min-w-0 rounded-xl border border-line p-4">
                <details>
                  <summary className="cursor-pointer text-[0.9375rem] font-medium">
                    {entry.label}
                  </summary>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed">
                    <RichText text={entry.prompt} />
                  </p>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
                    <RichText text={entry.lesson} />
                  </p>
                </details>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
