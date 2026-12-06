import type { Choice } from "./scenario";

type Props = {
  question: string;
  choices: readonly Choice[];
  picked: string | null;
  onPick: (id: string) => void;
  /** Show the answers as code. */
  mono?: boolean;
};

/**
 * A question with a few answers. A wrong pick explains itself and can be changed; the right one
 * locks in.
 */
export function Choices({ question, choices, picked, onPick, mono = false }: Props) {
  const chosen = choices.find((choice) => choice.id === picked);
  const solved = Boolean(chosen?.correct);
  return (
    <fieldset>
      <legend className="text-[0.9375rem] font-medium text-ink">{question}</legend>
      <div className="mt-3 grid gap-2">
        {choices.map((choice) => {
          const isPicked = choice.id === picked;
          const tone = !isPicked
            ? "border-line-strong hover:border-ink"
            : choice.correct
              ? "border-success bg-success/10"
              : "border-signal bg-signal-soft";
          return (
            <button
              key={choice.id}
              type="button"
              aria-pressed={isPicked}
              disabled={solved && !isPicked}
              onClick={() => onPick(choice.id)}
              className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-[0.875rem] text-ink transition-colors disabled:opacity-50 ${tone}`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border text-[0.625rem] ${
                  isPicked
                    ? choice.correct
                      ? "border-success bg-success text-on-success"
                      : "border-signal bg-signal text-on-signal"
                    : "border-line-strong"
                }`}
              >
                {isPicked ? (choice.correct ? "✓" : "✕") : ""}
              </span>
              <span className={mono ? "font-mono text-[0.8125rem] whitespace-pre-wrap" : ""}>
                {mono ? choice.text.trim() : choice.text}
              </span>
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-2 min-h-5 text-[0.8125rem]">
        {chosen && (
          <span className={chosen.correct ? "text-success" : "text-signal"}>{chosen.feedback}</span>
        )}
      </p>
    </fieldset>
  );
}
