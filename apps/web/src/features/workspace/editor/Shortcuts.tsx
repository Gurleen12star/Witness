import { useEffect, useRef } from "react";

import { MOD } from "./keys";

const SHORTCUTS: [keys: string[], what: string][] = [
  [[MOD, "Enter"], "Run your code"],
  [[MOD, "S"], "Save now (it also saves as you type)"],
  [[MOD, "="], "Bigger code"],
  [[MOD, "-"], "Smaller code"],
  [[MOD, "."], "Quiet mode: just the work"],
  [["Esc"], "Leave the editor, so Tab moves on"],
  [["?"], "These shortcuts (outside the editor)"],
];

/** The keyboard shortcuts, in a dialog. */
export function Shortcuts({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="shortcuts-title"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-canvas p-0 text-ink backdrop:bg-black/40"
    >
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="shortcuts-title" className="text-[1.0625rem] font-semibold">
            Keyboard shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
        <dl className="mt-3 grid gap-2">
          {SHORTCUTS.map(([keys, what]) => (
            <div key={what} className="flex items-center justify-between gap-4 text-[0.875rem]">
              <dt className="min-w-0 text-ink/85">{what}</dt>
              <dd className="flex shrink-0 gap-1">
                {keys.map((key) => (
                  <kbd
                    key={key}
                    className="rounded-md border border-line-strong bg-surface px-1.5 py-0.5 font-mono text-[0.75rem] text-ink"
                  >
                    {key}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </dialog>
  );
}
