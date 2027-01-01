import type { PairOffer, PairRound, PairStep } from "./types.js";

/** What the assistant answers: words, and perhaps a change to look at. */
export type PairReply = { text: string; offer: number | null; found: boolean };

const has = (text: string, word: string) => {
  const w = word.toLowerCase();
  // A short word must stand alone: “any” isn't in “many”. Signs and phrases may stand anywhere.
  return /^[a-z0-9]+$/.test(w) && w.length < 6
    ? new RegExp(`(?<![a-z0-9])${w}(?![a-z0-9])`).test(text)
    : text.includes(w);
};

const DOUBTS =
  /\b(wrong|bug|fail|fails|failing|doesn't|does not|don't|isn't|not right|incorrect|mistake|problem|but|what if|what about|should|shouldn't|instead|forgot|missing|why does|breaks?|error|careful|gives|returns)\b/;
const EXPLAINS = /\b(explain|what does|how does|walk me|understand|describe|read)\b/;
const TESTS = /\b(tests?|edge|cases?|check|sure|verify|prove)\b/;

/**
 * The round's assistant, without a language model: it explains the code, offers a change, and
 * corrects it when the student names what's wrong. Like a real one, it says that everything passes
 * and means only the tests it was shown.
 */
export function pairReply(
  round: PairRound,
  step: PairStep,
  text: string,
  state: { offered: number | null; found: boolean },
): PairReply {
  const said = text.toLowerCase();
  const open: PairOffer | undefined =
    state.offered === null ? undefined : step.offers[state.offered];
  const say = (words: string, offer: number | null = null, found = false): PairReply => ({
    text: words,
    offer,
    found,
  });
  const fault = open?.fault;
  if (
    fault &&
    fault.words.some((word) => has(said, word)) &&
    (DOUBTS.test(said) || TESTS.test(said))
  )
    return say(step.offers[1]?.say ?? "", 1, true);
  if (open && DOUBTS.test(said))
    return fault
      ? say(
          "I don't see it yet. All the tests I was given pass. Which input goes wrong, and what should come out?",
        )
      : say(
          "I've read it again, and I think it does what was asked. Is there an input where it goes wrong?",
        );
  if (EXPLAINS.test(said) && !/\b(write|add|make|build|change|create|implement)\b/.test(said))
    return say(open ? `${round.explain}\n\nAnd my change: ${open.say}` : round.explain);
  if (TESTS.test(said) && open)
    return say(
      "I ran the tests from the task, and they pass. I haven't tried anything else. What would you like to try? You can add a test of your own on the left.",
    );
  const last = step.offers.length - 1;
  const next = state.found ? last : 0;
  return say(step.offers[next]?.say ?? "", next);
}

/**
 * How well a request steers an assistant, from 0 to 1: it's a whole sentence, it names the thing,
 * and it says what must hold or gives an example.
 */
export function steering(text: string, step: PairStep): number {
  const said = text.trim();
  const words = said.split(/\s+/).filter(Boolean).length;
  let score = 0;
  if (words >= 6) score += 0.3;
  if (new RegExp(`\\b${step.piece}\\b`, "i").test(said) || /\b[a-z]+_?[a-z]*\(/i.test(said))
    score += 0.3;
  if (
    /\d/.test(said) ||
    /\b(must|mustn't|don't|never|keep|only|unless|except|without|if|when|even|also|for example|e\.g\.)\b/i.test(
      said,
    )
  )
    score += 0.4;
  return Math.round(score * 10) / 10;
}
