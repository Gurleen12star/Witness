import type { DeskTrackId, Files } from "@witness/shared";
import { Suspense, useState } from "react";
import type { LearnSource } from "@/features/workspace/source";
import { ShareCode } from "../labs/studio/share";
import { StudioNotes } from "../labs/studio/StudioNotes";
import { StudioProgram } from "../labs/studio/StudioProgram";
import { coverOf, studiosFor, type Studio } from "../labs/studio/registry";
import type { DeskRoute } from "./model";
import { Cover } from "./Cover";
import { DESKS } from "./desks";
import { ViewHead } from "./parts";

/**
 * One studio on its own page: what to do first, the studio, things to try, the same in Python with
 * the student's own points, and the theory on three levels.
 */
export function StudioView({
  studio,
  track,
  source,
  onNavigate,
}: {
  studio: Studio;
  track: DeskTrackId;
  source: LearnSource;
  onNavigate: (route: DeskRoute) => void;
}) {
  const View = studio.view;
  const [code, setCode] = useState("");
  const run = source.local ? undefined : (files: Files) => source.snippet("python", files);
  const others = studiosFor(track).filter((entry) => entry.id !== studio.id);
  return (
    <div className="grid min-w-0 gap-6">
      <ViewHead
        eyebrow={
          <button
            type="button"
            className="font-medium hover:text-ink"
            onClick={() => onNavigate({ tab: "lab" })}
          >
            {`← All ${(DESKS[track].labs?.name ?? "Visualizations").toLowerCase()}`}
          </button>
        }
        title={studio.title}
        lead={studio.first}
        action={
          studio.module && (
            <button
              type="button"
              onClick={() => onNavigate({ tab: "lab", lab: `lab-${studio.module}` })}
              className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.875rem] font-semibold transition-colors hover:border-ink"
            >
              A guided module on this
            </button>
          )
        }
      />
      <Suspense
        fallback={
          <div aria-hidden="true" className="h-[30rem] animate-pulse rounded-2xl bg-surface" />
        }
      >
        <ShareCode.Provider value={setCode}>
          <View key={studio.id} />
        </ShareCode.Provider>
      </Suspense>
      <section
        aria-labelledby="studio-try"
        className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
      >
        <h2 id="studio-try" className="text-[1.0625rem] font-semibold">
          Try this
        </h2>
        <ol className="mt-3 grid list-decimal gap-2.5 pl-5 text-[0.9375rem] leading-relaxed marker:font-semibold marker:text-signal">
          {studio.dares.map((dare) => (
            <li key={dare} className="pl-1">
              {dare}
            </li>
          ))}
        </ol>
      </section>
      {code && <StudioProgram code={code} server={run} />}
      <StudioNotes id={studio.id} serverRun={run} />
      <section aria-labelledby="studio-more" className="min-w-0">
        <h2 id="studio-more" className="mb-3 text-[1.0625rem] font-semibold">
          {DESKS[track].labs ? "Other labs" : "Other studios"}
        </h2>
        <ul className="flex min-w-0 gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
          {others.map((entry) => (
            <li key={entry.id} className="w-52 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate({ tab: "lab", lab: `studio-${entry.id}` })}
                className="cover-card group flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-canvas text-left transition-colors hover:border-ink"
              >
                <Cover name={coverOf(entry)} />
                <span className="block px-3 py-2.5 text-[0.875rem] leading-snug font-semibold">
                  {entry.title}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
