import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";

type Props = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  readOnly?: boolean;
  fontSize: number;
  /** Spaces that Tab puts in. */
  indent?: number;
  /** Called instead of pasting, where pasting is off (tasks and tests). */
  onPasteBlocked?: ((kind: "paste" | "drop") => void) | undefined;
  /** A large block of text appeared at once, which typing doesn't do. */
  onBurst?: (() => void) | undefined;
};

/**
 * A plain text editor with line numbers: the editor before the full one loads, and the fallback
 * if it can't. Tab indents by two spaces; Escape leaves the editor, so keyboard users never get
 * stuck in it.
 */
export function PlainEditor({
  value,
  onChange,
  label,
  readOnly = false,
  fontSize,
  indent = 2,
  onPasteBlocked,
  onBurst,
}: Props) {
  const gutter = useRef<HTMLDivElement>(null);
  const lines = value.split("\n").length;

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      event.currentTarget.blur();
      return;
    }
    if (event.key !== "Tab" || readOnly || event.shiftKey) return;
    event.preventDefault();
    const area = event.currentTarget;
    const { selectionStart, selectionEnd } = area;
    onChange(`${value.slice(0, selectionStart)}${" ".repeat(indent)}${value.slice(selectionEnd)}`);
    requestAnimationFrame(() => {
      area.selectionStart = area.selectionEnd = selectionStart + indent;
    });
  }

  function onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    if (!onPasteBlocked) return;
    event.preventDefault();
    onPasteBlocked("paste");
  }

  return (
    <div
      className="flex h-full min-h-0 [font-family:var(--font-code)]"
      data-editor="plain"
      style={{ fontSize: `${fontSize}px`, lineHeight: 1.65 }}
    >
      <div
        ref={gutter}
        aria-hidden="true"
        className="w-11 shrink-0 overflow-hidden border-r border-line bg-surface py-3 pr-2 text-right text-muted select-none"
      >
        {Array.from({ length: lines }, (_, index) => (
          <div key={index}>{index + 1}</div>
        ))}
      </div>
      <textarea
        aria-label={label}
        value={value}
        readOnly={readOnly}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        wrap="off"
        onChange={(event) => {
          if (onBurst && event.target.value.length - value.length > 150) onBurst();
          onChange(event.target.value);
        }}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onDrop={
          onPasteBlocked
            ? (event) => {
                event.preventDefault();
                onPasteBlocked("drop");
              }
            : undefined
        }
        onScroll={(event) => {
          if (gutter.current) gutter.current.scrollTop = event.currentTarget.scrollTop;
        }}
        className="min-h-0 flex-1 resize-none bg-[var(--code-bg)] px-3 py-3 text-ink outline-none [tab-size:2] placeholder:text-muted"
        placeholder="Write your code here."
      />
    </div>
  );
}
