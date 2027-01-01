import { PAIR_MINUTES, pairsFor, type PairRound, type PairTrack } from "@witness/content/pair";
import { useState, type CSSProperties } from "react";
import { ViewHead } from "../desk/parts";
import { DIFFICULTY_TONE } from "../desk/styles";
import { pairResults, savedSession } from "./session";

const LANGUAGE = { python: "Python", javascript: "JavaScript" } as const;
const TRACK: Record<PairTrack, string> = {
  full_stack: "Full stack",
  ai_ml: "AI and ML",
  data_science: "Data",
  fundamentals: "Fundamentals",
  dsa: "DSA",
  hft: "Trading",
};

/** The AI coding rounds: the student's own track first, then every other one. */
export function PairShelf({
  track,
  href,
  onOpen,
}: {
  track: PairTrack;
  href: (round: string) => string;
  onOpen: (round: string) => void;
}) {
  const rounds = pairsFor(track);
  const [best] = useState(pairResults);
  const [open] = useState(
    () => new Set(rounds.filter((round) => savedSession(round)).map((round) => round.id)),
  );
  const own = rounds.filter((round) => round.track === track);
  const others = rounds.filter((round) => round.track !== track);
  const list = (items: PairRound[], from: number) => (
    <ul className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((round, i) => {
        const result = best[round.id];
        return (
          <li key={round.id} className="min-w-0">
            <a
              href={href(round.id)}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
                event.preventDefault();
                onOpen(round.id);
              }}
              className="dash-rise fx-card group flex h-full min-w-0 flex-col rounded-2xl border border-line bg-canvas p-5"
              style={{ "--dash-delay": `${String(Math.min(from + i, 8) * 50)}ms` } as CSSProperties}
            >
              <span className="flex flex-wrap items-center gap-x-2 text-[0.8125rem] text-muted">
                <span className={`font-medium capitalize ${DIFFICULTY_TONE[round.level]}`}>
                  {round.level}
                </span>
                <span>{LANGUAGE[round.language]}</span>
                {round.track !== track && <span>{TRACK[round.track]}</span>}
              </span>
              <span className="mt-2 text-[1.1875rem] leading-snug font-semibold text-balance">
                {round.title}
              </span>
              <span className="mt-1.5 text-[0.9375rem] leading-snug text-pretty text-muted">
                {round.about}
              </span>
              <span className="mt-auto flex items-center justify-between gap-3 pt-5 text-[0.875rem]">
                <span className="text-muted tabular-nums">
                  {open.has(round.id)
                    ? "Left open"
                    : result
                      ? `Best ${String(result.score)} of 100`
                      : `${String(PAIR_MINUTES)} minutes`}
                </span>
                <span className="font-medium text-signal">
                  {open.has(round.id) ? "Continue" : result ? "Try it again" : "Look inside"}
                </span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title="AI Coding Rounds"
        lead="Some companies now let you use an AI assistant in the interview, and watch what you do with it. Here it writes quickly, says that everything passes, and is sometimes wrong. Finding out is your job."
      />
      <ol className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Read", "Three questions about code you've never seen."],
          ["Steer", "Say what you want, and what must not happen."],
          ["Check", "Keep a change, send it back, or write it yourself."],
          ["Explain", "Tell the interviewer what you'd still improve."],
        ].map(([name, text]) => (
          <li key={name} className="min-w-0 border-t-2 border-signal pt-3">
            <p className="font-semibold">{name}</p>
            <p className="mt-1 text-[0.875rem] text-pretty text-muted">{text}</p>
          </li>
        ))}
      </ol>
      {list(own, 0)}
      <section aria-labelledby="pair-others" className="grid min-w-0 gap-4">
        <h2 id="pair-others" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
          From the other tracks
        </h2>
        {list(others, own.length)}
      </section>
    </div>
  );
}
