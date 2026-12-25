import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type Said = { id: number; prompt: string; line: string; output: string };

/** A command line: what was typed and answered, a place to type, and earlier lines with ↑. */
export function Console({
  title,
  lines,
  prompt,
  onRun,
  hint,
  chips = [],
  tall = false,
  action,
}: {
  title: string;
  lines: readonly Said[];
  prompt: string;
  onRun: (line: string) => void;
  /** Shown while the screen is empty. */
  hint: string;
  chips?: readonly string[];
  tall?: boolean;
  action?: ReactNode;
}) {
  const [input, setInput] = useState("");
  const [back, setBack] = useState(-1);
  const screen = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const earlier = [...new Set([...lines].reverse().map((line) => line.line))].slice(0, 50);
  useEffect(() => {
    const box = screen.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [lines]);
  const run = (line: string) => {
    setInput("");
    setBack(-1);
    if (line.trim()) onRun(line.trim());
  };
  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") run(input);
    else if (event.key === "ArrowUp" && earlier.length) {
      const next = Math.min(back + 1, earlier.length - 1);
      setBack(next);
      setInput(earlier[next] ?? "");
    } else if (event.key === "ArrowDown") {
      const next = Math.max(-1, back - 1);
      setBack(next);
      setInput(next >= 0 ? (earlier[next] ?? "") : "");
    } else return;
    event.preventDefault();
  };
  return (
    <div className="min-w-0">
      <div className="min-w-0 overflow-hidden rounded-xl border border-line-strong bg-[#0f1117] text-[#e6e6e6] dark:bg-[#0b0d12]">
        <div className="flex min-w-0 items-center gap-2 border-b border-white/10 px-3 py-1.5 text-[0.75rem] text-white/65">
          <span aria-hidden="true" className="flex gap-1">
            <span className="size-2.5 rounded-full bg-[#ff5f57]" />
            <span className="size-2.5 rounded-full bg-[#febc2e]" />
            <span className="size-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="min-w-0 flex-1 truncate font-mono">{title}</span>
          {action}
        </div>
        <div
          ref={screen}
          role="log"
          aria-live="polite"
          aria-label="Terminal output"
          // The log scrolls, so it has to be reachable without a mouse.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className={`overflow-auto px-3 py-2 font-mono text-[0.8125rem] leading-relaxed ${tall ? "h-80" : "h-56"}`}
        >
          {lines.length === 0 && <p className="text-white/60">{hint}</p>}
          {lines.map((line) => (
            <div key={line.id} className="w-max max-w-none min-w-full">
              <p className="whitespace-pre text-white">
                <span className="text-[#7df3a6]">{line.prompt}</span> {line.line}
              </p>
              {line.output && (
                <pre className="font-mono whitespace-pre text-white/80">
                  {line.output.replace(/\n$/, "")}
                </pre>
              )}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 border-t border-white/10 px-3 py-2 font-mono text-[0.8125rem]">
          <span aria-hidden="true" className="max-w-[45%] shrink-0 truncate text-[#7df3a6]">
            {prompt}
          </span>
          <input
            ref={field}
            aria-label={`Command for ${title}`}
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
            className="shrink-0 rounded-md bg-white/10 px-2.5 py-1 font-sans text-[0.75rem] text-white hover:bg-white/20"
          >
            Run
          </button>
        </div>
      </div>
      {chips.length > 0 && (
        <ul aria-label="Commands to try" className="mt-2 flex min-w-0 flex-wrap gap-1.5">
          {chips.map((chip) => (
            <li key={chip} className="max-w-full min-w-0">
              <button
                type="button"
                onClick={() => {
                  setInput(chip);
                  field.current?.focus({ preventScroll: true });
                }}
                className="max-w-full truncate rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 font-mono text-[0.78rem] hover:border-ink"
              >
                {chip}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
