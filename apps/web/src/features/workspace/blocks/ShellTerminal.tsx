import { runShell, startShell, type ShellSetup, type ShellState } from "@witness/shared";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { RichText } from "./RichText";

type Line = { id: number; kind: "in" | "out"; text: string; where: string };
const SHOWN = 160;

/**
 * What a lesson's terminal begins with: `==> name` and its text, one after the other. Under
 * `==> @processes` stand running programs: number, user, CPU, memory and command.
 */
function setupFrom(data: string): ShellSetup {
  const { "@processes": running = "", ...files } = Object.fromEntries(
    data
      .split(/^==> /m)
      .slice(1)
      .map((file) => {
        const end = file.indexOf("\n");
        return end < 0
          ? [file.trim(), ""]
          : [file.slice(0, end).trim(), file.slice(end + 1).replace(/\n?$/, "\n")];
      }),
  ) as Record<string, string>;
  const processes = running
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [pid, user = "", cpu, mem, ...command] = line.trim().split(/\s+/);
      return {
        pid: Number(pid),
        user,
        cpu: Number(cpu),
        mem: Number(mem),
        command: command.join(" "),
      };
    });
  return { files, processes };
}
const HOME = "/home/student";
const place = (state: ShellState) =>
  state.cwd === HOME
    ? "~"
    : state.cwd.startsWith(`${HOME}/`)
      ? `~${state.cwd.slice(HOME.length)}`
      : state.cwd;

/**
 * A Linux terminal inside a lesson, with files to work on. The lesson's commands wait as chips to
 * run one by one; anything else can be typed. It's a small machine in the page: nothing here can
 * harm anything.
 */
export function ShellTerminal({
  code,
  data = "",
  prompt,
}: {
  code: string;
  data?: string | undefined;
  prompt: string;
}) {
  const [state, setState] = useState(() => startShell(setupFrom(data)));
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [back, setBack] = useState(-1);
  const count = useRef(0);
  const screen = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const commands = code.split("\n").filter((line) => line.trim() && !line.trim().startsWith("#"));

  const run = (line: string) => {
    const command = line.trim();
    setInput("");
    setBack(-1);
    if (!command) return;
    const where = place(state);
    setHistory((list) => [command, ...list.filter((entry) => entry !== command)].slice(0, 50));
    if (command === "clear") {
      setLines([]);
      return;
    }
    // The machine changes as commands run on it, so it's copied for React to see a new one.
    const { output } = runShell(state, command);
    setState({ ...state });
    const add = (kind: Line["kind"], text: string): Line => {
      count.current += 1;
      return { id: count.current, kind, text, where };
    };
    setLines((all) =>
      [
        ...all,
        add("in", command),
        ...output
          .replace(/\n$/, "")
          .split("\n")
          .filter((_, i, list) => list.length > 1 || list[i] !== "")
          .map((text) => add("out", text)),
      ].slice(-SHOWN),
    );
    requestAnimationFrame(() => {
      const box = screen.current;
      if (box) box.scrollTop = box.scrollHeight;
    });
  };
  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") run(input);
    else if (event.key === "ArrowUp" && history.length) {
      const next = Math.min(back + 1, history.length - 1);
      setBack(next);
      setInput(history[next] ?? "");
    } else if (event.key === "ArrowDown") {
      const next = back - 1;
      setBack(Math.max(-1, next));
      setInput(next >= 0 ? (history[next] ?? "") : "");
    } else return;
    event.preventDefault();
  };

  return (
    <section aria-labelledby={`${id}-title`} className="grid min-w-0 gap-2.5">
      <p id={`${id}-title`} className="text-[0.875rem] text-muted">
        <span className="font-medium text-ink">Your turn in the terminal: </span>
        <RichText text={prompt} />
      </p>
      <div className="min-w-0 overflow-hidden rounded-xl border border-line-strong bg-[#0f1117] text-[#e6e6e6] dark:bg-[#0b0d12]">
        <div className="flex items-center gap-2 border-b border-white/10 px-3 py-1.5 text-[0.75rem] text-white/60">
          <span aria-hidden="true" className="flex gap-1">
            <span className="size-2.5 rounded-full bg-[#ff5f57]" />
            <span className="size-2.5 rounded-full bg-[#febc2e]" />
            <span className="size-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="min-w-0 flex-1 truncate font-mono">student@witness: {place(state)}</span>
          <button
            type="button"
            className="shrink-0 hover:text-white"
            onClick={() => {
              setState(startShell(setupFrom(data)));
              setLines([]);
            }}
          >
            New machine
          </button>
        </div>
        <div
          ref={screen}
          role="log"
          aria-live="polite"
          aria-label="Terminal output"
          // The log scrolls, so it has to be reachable without a mouse.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="max-h-96 min-h-36 overflow-auto px-3 py-2 font-mono text-[0.8125rem] leading-relaxed"
        >
          {lines.length === 0 && (
            <p className="text-white/50">
              Type a command and press Enter, or run the ones below. Try: ls, or help.
            </p>
          )}
          {lines.map((line) => (
            <p
              key={line.id}
              className={
                line.kind === "in"
                  ? "break-words whitespace-pre-wrap text-white"
                  : "w-max min-w-full whitespace-pre text-white/75"
              }
            >
              {line.kind === "in" && (
                <span className="text-[#7df3a6]">
                  <span className="text-[#8ab4ff]">{line.where}</span> ${" "}
                </span>
              )}
              {line.text || " "}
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
            onChange={(event) => setInput(event.currentTarget.value)}
            onKeyDown={onKey}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-white outline-none"
          />
          <button
            type="button"
            onClick={() => run(input)}
            className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-[0.75rem] text-white hover:bg-white/20"
          >
            Run
          </button>
        </div>
      </div>
      {commands.length > 0 && (
        <ul aria-label="Commands of this lesson" className="flex min-w-0 flex-wrap gap-1.5">
          {commands.map((command, i) => (
            <li key={`${i}-${command}`} className="max-w-full min-w-0">
              <button
                type="button"
                onClick={() => {
                  run(command);
                  field.current?.focus({ preventScroll: true });
                }}
                className="max-w-full truncate rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 font-mono text-[0.78rem] hover:border-ink"
              >
                {command}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
