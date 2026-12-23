import { useEffect, useMemo, useRef, useState } from "react";

export type Command = { id: string; label: string; keys?: string; run: () => void };

/** Quick open (Ctrl P) and every command (Ctrl Shift P): type a few letters, press Enter. */
export function CommandPalette({
  kind,
  files,
  commands,
  onFile,
  onClose,
}: {
  kind: "files" | "commands";
  files: string[];
  commands: Command[];
  onFile: (path: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (typeof element.showModal === "function") element.showModal();
    else element.setAttribute("open", "");
    return () => element.close?.();
  }, []);

  const items = useMemo(() => {
    const all = [
      ...(kind === "files"
        ? files.map((path) => ({ id: path, label: path, keys: undefined, run: () => onFile(path) }))
        : []),
      ...(kind === "commands"
        ? commands.map((command) => ({ ...command, keys: command.keys }))
        : []),
    ];
    const wanted = text.trim().toLowerCase();
    // Letters in order are enough: "agpy" finds agent.py.
    const fits = (label: string) => {
      let i = 0;
      for (const char of label.toLowerCase()) if (char === wanted[i]) i++;
      return i >= wanted.length;
    };
    return all.filter((item) => fits(item.label));
  }, [kind, files, commands, onFile, text]);
  const picked = Math.min(at, Math.max(0, items.length - 1));
  const run = (index: number) => {
    const item = items[index];
    if (!item) return;
    onClose();
    item.run();
  };

  return (
    // A click on the backdrop closes it; keyboards close it with Escape, built into dialogs.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      aria-label={kind === "files" ? "Open a file" : "Commands"}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="sim-palette mx-auto mt-[12vh] w-[min(34rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line-strong bg-canvas p-0 text-ink shadow-[0_30px_80px_-24px_rgb(0_0_0/0.55)]"
    >
      <input
        value={text}
        aria-label={kind === "files" ? "File name" : "Command"}
        aria-controls="palette-list"
        aria-activedescendant={items[picked] ? `palette-${picked}` : undefined}
        role="combobox"
        aria-expanded="true"
        placeholder={kind === "files" ? "Go to a file" : "What do you want to do?"}
        onChange={(event) => {
          setText(event.currentTarget.value);
          setAt(0);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            setAt((picked + step + items.length) % Math.max(1, items.length));
          } else if (event.key === "Enter") {
            event.preventDefault();
            run(picked);
          }
        }}
        className="h-13 w-full border-b border-line bg-transparent px-5 text-[1rem] outline-none placeholder:text-muted"
      />
      <ul
        id="palette-list"
        role="listbox"
        aria-label="Results"
        className="max-h-80 overflow-y-auto p-2"
      >
        {items.map((item, i) => (
          <li
            key={item.id}
            id={`palette-${i}`}
            role="option"
            aria-selected={i === picked}
            className={`flex cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2.5 text-[0.9375rem] ${i === picked ? "bg-surface" : ""}`}
            onPointerMove={() => setAt(i)}
            onPointerDown={(event) => {
              event.preventDefault();
              run(i);
            }}
          >
            <span className="min-w-0 truncate">{item.label}</span>
            {item.keys && <span className="shrink-0 text-[0.8125rem] text-muted">{item.keys}</span>}
          </li>
        ))}
        {items.length === 0 && <li className="px-3 py-4 text-muted">Nothing matches.</li>}
      </ul>
    </dialog>
  );
}
