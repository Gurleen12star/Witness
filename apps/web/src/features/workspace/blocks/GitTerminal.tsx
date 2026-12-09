import { goalsMet, runGit, type Files, type GitRepo, type TerminalGoal } from "@witness/shared";
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { RichText } from "./RichText";

type Line = { kind: "in" | "out" | "error"; text: string };

/** The screen keeps the last lines only, like a terminal window, so it never needs a scrollbar. */
const SHOWN = 24;

/** Runs the setup commands, so the exercise opens with its history. */
function start(files: Files, setup: string[]) {
  let repo: GitRepo | null = null;
  let current = files;
  let clock = Date.now() - setup.length * 60_000;
  for (const line of setup) {
    const result = runGit(repo, current, line, new Date((clock += 60_000)), "You");
    repo = result.repo;
    current = result.files;
  }
  return { repo, files: current };
}

/**
 * A terminal with Git, for a lesson's exercise: the student types commands, sees what Git says,
 * and ticks off the goals as the repository meets them. Up and down go through earlier commands.
 */
export function GitTerminal({
  prompt,
  files: initial,
  setup = [],
  setupNote,
  goals,
}: {
  prompt: string;
  files: Files;
  setup?: string[] | undefined;
  setupNote?: string | undefined;
  goals: TerminalGoal[];
}) {
  const [state, setState] = useState(() => start(initial, setup));
  const [lines, setLines] = useState<Line[]>(() =>
    setup.length ? [{ kind: "out", text: `(set up: ${setupNote ?? setup.join(" && ")})` }] : [],
  );
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [back, setBack] = useState(-1);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const met = useMemo(() => goalsMet(state.repo, state.files, goals), [state, goals]);
  const allMet = met.every(Boolean);

  function submit() {
    const line = input.trim();
    setInput("");
    setBack(-1);
    if (!line) return;
    const result = runGit(state.repo, state.files, line, new Date(), "You");
    setState({ repo: result.repo, files: result.files });
    setHistory((previous) => [line, ...previous].slice(0, 50));
    setLines((previous) =>
      result.clear
        ? []
        : [
            ...previous,
            { kind: "in" as const, text: line },
            ...result.output.map((text) => ({
              kind: result.ok ? ("out" as const) : ("error" as const),
              text,
            })),
          ].slice(-SHOWN),
    );
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
    } else if (event.key === "ArrowUp" && history.length) {
      event.preventDefault();
      const next = Math.min(back + 1, history.length - 1);
      setBack(next);
      setInput(history[next] ?? "");
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = back - 1;
      setBack(next);
      setInput(next >= 0 ? (history[next] ?? "") : "");
    }
  }

  const branch = state.repo?.head;
  return (
    <section aria-labelledby={`${id}-title`} className="grid gap-2">
      <p id={`${id}-title`} className="text-[0.875rem] text-muted">
        <span className="font-medium text-ink">Your turn in the terminal: </span>
        <RichText text={prompt} />
      </p>
      <div className="overflow-hidden rounded-xl border border-line-strong bg-[#0f1117] text-[#e6e6e6] dark:bg-[#0b0d12]">
        <div className="flex items-center gap-2 border-b border-white/10 px-3 py-1.5 text-[0.75rem] text-white/60">
          <span aria-hidden="true" className="flex gap-1">
            <span className="size-2.5 rounded-full bg-[#ff5f57]" />
            <span className="size-2.5 rounded-full bg-[#febc2e]" />
            <span className="size-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="min-w-0 flex-1 truncate font-mono">
            ~/project{branch ? ` (${branch})` : ""}
          </span>
          <span className="shrink-0 font-mono">
            {Object.keys(state.files).length}{" "}
            {Object.keys(state.files).length === 1 ? "file" : "files"}
          </span>
        </div>
        <div
          role="log"
          aria-live="polite"
          aria-label="Terminal output"
          className="min-h-32 px-3 py-2 font-mono text-[0.8125rem] leading-relaxed"
        >
          {lines.length === 0 && (
            <p className="text-white/50">
              Type a command and press Enter. Try: git status, or help.
            </p>
          )}
          {lines.map((line, index) => (
            <p
              key={index}
              className={`break-words whitespace-pre-wrap ${line.kind === "in" ? "text-white" : line.kind === "error" ? "text-[#ff8a80]" : "text-white/75"}`}
            >
              {line.kind === "in" && <span className="text-[#7df3a6]">$ </span>}
              {line.text}
            </p>
          ))}
        </div>
        <div className="flex items-center gap-2 border-t border-white/10 px-3 py-2 font-mono text-[0.8125rem]">
          <span aria-hidden="true" className="shrink-0 text-[#7df3a6]">
            $
          </span>
          <input
            ref={field}
            aria-label="Command"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKey}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="git status"
            className="min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-white/30"
          />
          <button
            type="button"
            onClick={submit}
            className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-[0.75rem] text-white hover:bg-white/20"
          >
            Run
          </button>
        </div>
      </div>
      <ul aria-label="Goals" className="grid gap-1 text-[0.875rem]">
        {goals.map((goal, index) => (
          <li key={goal.label} className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className={`mt-1 grid size-4 shrink-0 place-items-center rounded-full border ${met[index] ? "border-success bg-success text-canvas" : "border-line-strong"}`}
            >
              {met[index] && (
                <svg
                  viewBox="0 0 16 16"
                  className="size-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m4 8.5 2.5 2.5L12 5.5" />
                </svg>
              )}
            </span>
            <span className={met[index] ? "text-ink" : "text-muted"}>
              {goal.label}
              <span className="sr-only">{met[index] ? " (done)" : " (not yet)"}</span>
            </span>
          </li>
        ))}
      </ul>
      {allMet && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-3 py-2 text-[0.875rem] font-medium text-success"
        >
          Done. That's the same Git you'll use at work.
        </p>
      )}
    </section>
  );
}
