import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";

/** A place to drop a file or choose one, with what happens to it said below. */
export function Drop({
  accept,
  title,
  note,
  busy,
  onFile,
  children,
}: {
  accept: string;
  title: string;
  note: string;
  busy: string | null;
  onFile: (file: File) => void;
  children?: ReactNode;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (file: File | undefined) => {
    if (file && !busy) onFile(file);
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files[0]);
  };
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`college-drop relative min-w-0 rounded-3xl border-2 border-dashed p-6 text-center transition-colors sm:p-9 ${over ? "border-signal bg-signal-soft" : "border-line-strong bg-surface/50"}`}
    >
      <span aria-hidden="true" className="college-sheets mx-auto mb-4 block h-16 w-24">
        <span />
        <span />
        <span />
      </span>
      <p className="text-[1.125rem] font-semibold text-balance">{busy ?? title}</p>
      <p className="mx-auto mt-1.5 max-w-[52ch] text-[0.875rem] text-pretty text-muted">{note}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <label
          htmlFor={id}
          className="inline-flex h-11 cursor-pointer items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-semibold text-canvas transition-colors hover:bg-ink/85 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-signal"
        >
          Choose a file
          <input
            ref={input}
            id={id}
            type="file"
            accept={accept}
            disabled={Boolean(busy)}
            className="sr-only"
            onChange={(event) => {
              take(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        {children}
      </div>
    </div>
  );
}
