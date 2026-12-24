import type { ExecResult } from "@witness/content";
import type { Files } from "@witness/shared";
import { lazy, Suspense, useState } from "react";

const PyCell = lazy(() => import("../../python/PyCell").then((m) => ({ default: m.PyCell })));

/**
 * What the studio just did, as a short program with the student's own points: run it here, change
 * it, and bring in the points again after moving them.
 */
export function StudioProgram({
  code,
  server,
}: {
  code: string;
  server: ((files: Files) => Promise<ExecResult>) | undefined;
}) {
  const [taken, setTaken] = useState(code);
  return (
    <section aria-labelledby="studio-program" className="min-w-0">
      <div className="mb-3 flex min-w-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="studio-program" className="text-[1.25rem] font-semibold">
            The same thing in Python
          </h2>
          <p className="mt-0.5 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">
            With what&apos;s on the board right now. Press Run: it works here, there&apos;s nothing
            to install.
          </p>
        </div>
        {taken !== code && (
          <button
            type="button"
            onClick={() => setTaken(code)}
            className="inline-flex h-10 shrink-0 items-center rounded-lg border border-signal px-4 text-[0.875rem] font-semibold text-signal transition-colors hover:bg-signal-soft"
          >
            Bring in what I changed
          </button>
        )}
      </div>
      <Suspense
        fallback={<div aria-hidden="true" className="h-72 animate-pulse rounded-xl bg-surface" />}
      >
        <PyCell
          key={taken}
          code={taken}
          prompt="Change a number and run it again. Then move something on the board above, bring it in, and compare."
          server={server}
        />
      </Suspense>
    </section>
  );
}
