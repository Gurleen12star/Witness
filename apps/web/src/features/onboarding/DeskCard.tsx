import type { OnboardingDraft } from "@witness/shared";
import { DeskScene } from "./DeskScene";
import type { StepId } from "./steps";

/**
 * The desk scene with the student's speech bubble above it. The bubble is keyed by its words, so
 * each new line pops in.
 */
export function DeskCard({
  answers,
  says,
  hop,
  onJump,
  className = "",
}: {
  answers: OnboardingDraft;
  says: string;
  hop: number;
  onJump?: ((step: StepId) => void) | undefined;
  className?: string;
}) {
  return (
    <figure
      className={`rounded-2xl border border-line bg-canvas/90 p-4 backdrop-blur-sm ${className}`}
    >
      <figcaption className="relative">
        <p
          key={says}
          className="desk-bubble relative inline-block max-w-full rounded-2xl rounded-bl-sm border border-line-strong bg-canvas px-3.5 py-2 text-[0.875rem] leading-snug font-medium text-ink"
        >
          {says}
        </p>
      </figcaption>
      <DeskScene
        answers={answers}
        hop={hop}
        onJump={onJump}
        title="Your desk, set up from your answers so far"
      />
    </figure>
  );
}
