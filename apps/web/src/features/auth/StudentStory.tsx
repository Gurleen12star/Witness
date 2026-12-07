import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/motion";
import { StoryArt, type Moment, type StoryArtHandle } from "./StoryArt";
import { storyAt } from "./timeline";
import { HoverHeading } from "@/components/effects/HoverHeading";

const CAPTIONS: Record<Moment, { label: string; text: string }> = {
  before: {
    label: "Before Witness",
    text: "Copied the lab code from a chat. The viva is in ten minutes, and line 4 is a mystery.",
  },
  after: {
    label: "After Witness",
    text: "Wrote it, ran it, watched what it did. Now they can say why line 4 is there.",
  },
};

const TITLE =
  "The same student before and after Witness. Before: tired, under question marks, copying lab code from an AI chat while a clock races. After: smiling under a lightbulb, explaining their own code, with every test passing.";

/**
 * A gap this long between frames means the page was hidden, not slow, so the story picks up
 * where it was instead of jumping ahead. Slow devices still play at the real speed.
 */
const HIDDEN_GAP_MS = 500;

/** Whether the element is on screen; true until known, and where it can't be known. */
function useOnScreen(ref: React.RefObject<Element | null>) {
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(entry?.isIntersecting ?? true),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return onScreen;
}

/**
 * The same student before and after Witness, told as a story that repeats by itself. It only
 * runs while on screen, can be paused, and starts paused for anyone who asked for less motion.
 */
export function StudentStory() {
  const figure = useRef<HTMLElement>(null);
  const art = useRef<StoryArtHandle>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  // The visitor's own choice wins; until they make one, the story plays unless they asked the
  // system for less motion.
  const [choice, setChoice] = useState<boolean | null>(null);
  const reducedMotion = useReducedMotion();
  const playing = choice ?? !reducedMotion;
  const [moment, setMoment] = useState<Moment>("before");
  // Counts the student's arrivals after Witness, so the drawing types their code each time.
  const [arrivals, setArrivals] = useState(0);
  const shown = useRef<Moment>("before");
  const onScreen = useOnScreen(figure);

  useEffect(() => {
    if (!playing || !onScreen) return;
    let frame = 0;
    let last: number | undefined;
    const tick = (now: number) => {
      if (last !== undefined) {
        const gap = now - last;
        elapsed.current += gap > HIDDEN_GAP_MS ? 16 : gap;
      }
      last = now;
      const story = storyAt(elapsed.current);
      art.current?.show(story.reveal);
      if (progress.current) progress.current.style.transform = `scaleX(${story.reveal})`;
      if (story.moment !== shown.current) {
        shown.current = story.moment;
        setMoment(story.moment);
        if (story.moment === "after") setArrivals((count) => count + 1);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, onScreen]);

  const caption = CAPTIONS[moment];

  return (
    <section
      aria-labelledby="story-title"
      // On wide screens the story fills its column, so the drawing's box ends level with the card.
      className="flex max-w-xl flex-col lg:h-full lg:max-w-none"
    >
      <div className="relative isolate">
        {/* A soft wash of the page colour keeps the line art from crossing the words, as in the
            landing page's hero. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-[18%] -inset-y-[35%] -z-10 hidden bg-[radial-gradient(closest-side,var(--canvas)_70%,transparent)] md:block"
        />
        <HoverHeading
          id="story-title"
          className="text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] leading-[1.1] font-[650] tracking-[-0.025em] text-balance text-ink"
        >
          Same student. One semester apart.
        </HoverHeading>
        <p className="mt-3 max-w-lg text-[1rem] leading-relaxed text-muted">
          Witness doesn't write your code for you. It shows you what your code did, so next time you
          can explain it yourself.
        </p>
      </div>

      <figure
        ref={figure}
        className="relative mt-8 flex flex-1 flex-col rounded-2xl border border-line bg-canvas/90"
      >
        <div className="flex flex-1 items-center p-3 sm:p-5">
          <StoryArt ref={art} title={TITLE} paused={!playing} typing={arrivals} />
        </div>
        <button
          type="button"
          onClick={() => setChoice(!playing)}
          aria-label={playing ? "Pause the story" : "Play the story"}
          className="absolute top-3 right-3 inline-flex size-8 items-center justify-center rounded-full border border-line-strong bg-canvas text-muted transition-colors hover:border-ink hover:text-ink"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
            {playing ? (
              <path d="M4.5 3h2.2v10H4.5zM9.3 3h2.2v10H9.3z" />
            ) : (
              <path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.4-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5Z" />
            )}
          </svg>
        </button>

        <div className="border-t border-line px-4 py-4 sm:px-5">
          {/* How far the student has come: a line that fills from before to after. */}
          <div aria-hidden="true" className="flex items-center gap-3 text-[0.8125rem] font-medium">
            <span className={moment === "before" ? "text-ink" : "text-muted"}>Before</span>
            <span className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-line-strong">
              <span
                ref={progress}
                className="absolute inset-0 origin-left rounded-full bg-ink"
                style={{ transform: "scaleX(0)" }}
              />
            </span>
            <span className={moment === "after" ? "text-ink" : "text-muted"}>After</span>
          </div>
          <figcaption className="mt-3 text-[0.9375rem] leading-relaxed text-ink">
            <span className="font-semibold">{caption.label}. </span>
            <span className="text-muted">{caption.text}</span>
          </figcaption>
        </div>
      </figure>
    </section>
  );
}
