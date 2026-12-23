import { markWritten, WRITTEN_MAX, type WrittenBlock, type WrittenMark } from "@witness/shared";
import { useId, useState } from "react";
import { RichText } from "./RichText";

/**
 * A question answered in the student's own words. It is marked on the ideas it holds, with a
 * reason for every mark, and then a good answer opens to compare with. Marking runs here, so it
 * is instant, private and the same every time.
 */
export function WrittenQuestion({
  block,
  onAnswered,
  done = false,
}: {
  block: WrittenBlock;
  onAnswered: (id: string) => void;
  done?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [mark, setMark] = useState<WrittenMark | null>(null);
  const [model, setModel] = useState(done);

  const check = () => {
    const next = markWritten(text, block.points);
    setMark(next);
    if (!next.tooShort) onAnswered(block.id);
  };

  return (
    <section
      aria-labelledby={`${id}-q`}
      className="min-w-0 rounded-xl border border-line bg-canvas p-4"
    >
      <p className="text-[0.75rem] font-medium text-signal">In your own words</p>
      <p id={`${id}-q`} className="mt-1 text-[0.9375rem] font-medium text-ink">
        <RichText text={block.question} />
      </p>
      <textarea
        aria-labelledby={`${id}-q`}
        value={text}
        maxLength={WRITTEN_MAX}
        rows={4}
        onChange={(event) => setText(event.currentTarget.value)}
        placeholder="Explain it the way you'd say it to a friend."
        className="mt-3 block w-full min-w-0 resize-y rounded-lg border border-line-strong bg-canvas px-3 py-2.5 text-[0.9375rem] leading-relaxed text-ink placeholder:text-muted focus:border-ink"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={check}
          disabled={!text.trim()}
          className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas transition-[opacity,transform] active:scale-[0.98] disabled:opacity-45"
        >
          {mark && !mark.tooShort ? "Mark it again" : "Mark my answer"}
        </button>
        {mark && !mark.tooShort && !model && (
          <button
            type="button"
            onClick={() => setModel(true)}
            className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.875rem] font-medium text-ink transition-colors hover:border-ink"
          >
            Show a good answer
          </button>
        )}
      </div>
      <div aria-live="polite">
        {mark?.tooShort && (
          <p className="mt-3 text-[0.875rem] text-muted">
            That's too short to mark. Say what happens, and why, in a full sentence.
          </p>
        )}
        {mark && !mark.tooShort && (
          <div className="ai-rise mt-4 grid gap-2">
            <p className="text-[0.9375rem] font-semibold text-ink">
              {mark.score} of {mark.max} ideas
              {mark.score === mark.max ? ". You've got all of it." : ""}
            </p>
            <ul className="grid gap-1.5">
              {mark.points.map((point) => (
                <li
                  key={point.label}
                  className={`flex min-w-0 items-start gap-2.5 rounded-lg border px-3 py-2 text-[0.875rem] ${
                    point.found
                      ? "border-success/30 bg-success-soft"
                      : "border-line-strong bg-surface"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 font-semibold ${point.found ? "text-success" : "text-muted"}`}
                  >
                    {point.found ? "✓" : "–"}
                  </span>
                  <span className="min-w-0 break-words text-ink">
                    <span className="sr-only">{point.found ? "Covered: " : "Not found: "}</span>
                    <RichText text={point.label} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[0.8125rem] text-muted">
              Marked by the ideas in your answer. If you said it another way, compare with the good
              answer.
            </p>
          </div>
        )}
        {model && (
          <div className="ai-rise mt-3 rounded-lg border-l-[3px] border-success bg-success-soft px-4 py-3">
            <p className="text-[0.75rem] font-semibold text-ink">A good answer</p>
            <p className="mt-0.5 text-[0.9rem] break-words text-ink">
              <RichText text={block.model} />
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
