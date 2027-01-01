import { useState, type MouseEvent } from "react";
import { dueNow, loadRevision } from "./store";

/** On the dashboard, only when something is due: how much, and the way there. */
export function RevisionStrip({ href, onOpen }: { href: string; onOpen: () => void }) {
  const [due] = useState(() => dueNow(loadRevision()).length);
  if (!due) return null;
  return (
    <a
      href={href}
      onClick={(event: MouseEvent) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
        event.preventDefault();
        onOpen();
      }}
      className="dash-rise flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl border border-signal/50 bg-signal-soft px-5 py-4 transition-colors hover:border-signal"
    >
      <span className="min-w-0 text-[0.9375rem] text-pretty">
        <span className="font-semibold">
          {due} {due === 1 ? "thing" : "things"} to revise today.
        </span>{" "}
        You got {due === 1 ? "it" : "them"} wrong before. This time{" "}
        {due === 1 ? "it stays" : "they stay"}.
      </span>
      <span className="shrink-0 text-[0.875rem] font-semibold text-signal">Revise now</span>
    </a>
  );
}
