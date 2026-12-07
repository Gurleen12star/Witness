import type { Moment } from "./StoryArt";

/**
 * The story's beats, in milliseconds. It holds on the student before Witness, a line sweeps
 * across and turns them into the student after, it holds there, then rewinds to the start.
 */
export const BEATS = { before: 4200, change: 1600, after: 5200, rewind: 1000 } as const;

export const STORY_MS = BEATS.before + BEATS.change + BEATS.after + BEATS.rewind;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Where the story is after `elapsed` ms of playing. `reveal` is how much of the drawing shows
 * the student after Witness, from 0 (none) to 1 (all).
 */
export function storyAt(elapsed: number): { reveal: number; moment: Moment } {
  let t = ((elapsed % STORY_MS) + STORY_MS) % STORY_MS;
  let reveal: number;
  if (t < BEATS.before) {
    reveal = 0;
  } else if ((t -= BEATS.before) < BEATS.change) {
    reveal = ease(t / BEATS.change);
  } else if ((t -= BEATS.change) < BEATS.after) {
    reveal = 1;
  } else {
    reveal = 1 - ease((t - BEATS.after) / BEATS.rewind);
  }
  return { reveal, moment: reveal >= 0.5 ? "after" : "before" };
}
