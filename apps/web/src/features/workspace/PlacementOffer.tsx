import type { PlacementView } from "@witness/content";
import { useEffect, useRef, useState } from "react";
import { WittyOrb } from "./coach/WittyOrb";
import { rememberLater } from "./placement-state";

const listed = (names: string[]) =>
  names.length <= 1
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1] ?? ""}`;

/**
 * Offered once a student says in the questionnaire that they know some of the web: a short test
 * per course, and the modules they get right are skipped. Or they start from the beginning.
 */
export function PlacementOffer({
  offers,
  titles,
  onTake,
  onBeginning,
  onClose,
}: {
  offers: PlacementView[];
  /** Course titles by id. */
  titles: Record<string, string>;
  onTake: (testId: string) => void;
  onBeginning: () => Promise<void>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  const names = offers.map((offer) => titles[offer.courseId] ?? offer.courseId);
  const later = () => {
    rememberLater();
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        later();
      }}
      aria-labelledby="placement-title"
      aria-describedby="placement-summary"
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-line bg-canvas p-0 text-ink backdrop:bg-black/50"
    >
      <div className="witty-hero px-5 pt-5 pb-4 text-center sm:px-6">
        <div className="flex justify-center">
          <WittyOrb mood="happy" size={88} />
        </div>
        <h2 id="placement-title" className="mt-2 text-[1.25rem] font-semibold text-balance">
          Skip what you already know
        </h2>
        <p
          id="placement-summary"
          className="mx-auto mt-1.5 max-w-[46ch] text-[0.9375rem] text-pretty text-ink/80"
        >
          You said you know {listed(names)}. Take a short test for each: Witness skips every module
          you get right, so you start where learning begins for you.
        </p>
      </div>
      <ul className="grid gap-2 px-5 sm:px-6">
        {offers.map((offer) => (
          <li
            key={offer.testId}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line p-3"
          >
            <div className="min-w-0 flex-1 basis-48">
              <p className="font-semibold break-words">{titles[offer.courseId] ?? offer.title}</p>
              <p className="text-[0.8125rem] text-muted">
                {offer.questions} questions, {offer.minutes} minutes. {offer.passMark}% tests you
                out.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onTake(offer.testId)}
              className="inline-flex h-10 shrink-0 items-center rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal hover:bg-signal/90"
            >
              Take the test
            </button>
          </li>
        ))}
      </ul>
      <p className="px-5 pt-3 text-[0.8125rem] text-muted sm:px-6">
        Tests need a laptop or a tablet. Witty is off while you take one. You'll find these in the
        course map whenever you want them.
      </p>
      {problem && (
        <p role="alert" className="px-5 pt-2 text-[0.8125rem] text-signal sm:px-6">
          {problem}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3 sm:px-6">
        <button
          type="button"
          onClick={later}
          className="inline-flex h-10 items-center rounded-lg px-3 text-[0.875rem] font-medium text-muted hover:bg-surface hover:text-ink"
        >
          Decide later
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            setProblem(null);
            onBeginning().catch(() => {
              setBusy(false);
              setProblem("That didn't save. Try again.");
            });
          }}
          className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.875rem] font-semibold text-ink hover:border-ink disabled:opacity-60"
        >
          Start me from the beginning
        </button>
      </div>
    </dialog>
  );
}
