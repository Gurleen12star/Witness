import type { CourseQuestion } from "@witness/content/questions";

/** One question of a timed quiz after it's handed in. */
export type Marked = {
  question: CourseQuestion;
  code: string;
  /** The option chosen, or null for one left open. */
  chosen: number | null;
  right: boolean;
  seconds: number;
};
export type TopicShare = { module: number; title: string; right: number; of: number };
export type QuizReport = {
  right: number;
  of: number;
  left: number;
  topics: TopicShare[];
  strong: TopicShare[];
  weak: TopicShare[];
  /** Wrong after a glance, and right only after a long look. */
  rushed: Marked[];
  slow: Marked[];
  advice: string[];
};

/** Under this many seconds a wrong answer was a guess; over this many, a right one was hard work. */
const RUSH = 12;
const LONG = 90;

/** What a quiz says about the student: by topic, by pace, and what to do next. */
export function reportOf(marked: readonly Marked[], minutes: number, used: number): QuizReport {
  const by = new Map<number, TopicShare>();
  for (const { question, right } of marked) {
    const topic = by.get(question.module) ?? {
      module: question.module,
      title: question.moduleTitle,
      right: 0,
      of: 0,
    };
    by.set(question.module, { ...topic, right: topic.right + Number(right), of: topic.of + 1 });
  }
  const topics = [...by.values()].sort((a, b) => a.right / a.of - b.right / b.of || b.of - a.of);
  const right = marked.filter((entry) => entry.right).length;
  const left = marked.filter((entry) => entry.chosen === null).length;
  const weak = topics.filter((topic) => topic.right / topic.of < 0.6);
  const strong = topics.filter((topic) => topic.right === topic.of).reverse();
  const rushed = marked.filter(
    (entry) => !entry.right && entry.chosen !== null && entry.seconds < RUSH,
  );
  const slow = marked.filter((entry) => entry.right && entry.seconds > LONG);
  const share = marked.length ? right / marked.length : 0;
  const advice = [
    ...(weak[0]
      ? [
          `Read “${weak[0].title}” again before the next quiz: ${weak[0].right} of ${weak[0].of} right there.`,
        ]
      : []),
    ...(rushed.length > 1
      ? [
          `${rushed.length} wrong answers took you under ${RUSH} seconds. Read every option once before you choose.`,
        ]
      : []),
    ...(left > 0 && used >= minutes * 60 - 5
      ? [`Time ran out with ${left} open. Skip a hard one, and come back to it.`]
      : left > 0
        ? [`You left ${left} open with time on the clock. A guess costs nothing here.`]
        : []),
    ...(slow.length > 1
      ? [
          `${slow.length} right answers took over a minute and a half: you know them, but not yet by heart.`,
        ]
      : []),
    ...(share >= 0.85 && used < minutes * 30
      ? ["Quick and right. Take the longest quiz, or the code problems of this set."]
      : []),
  ];
  return {
    right,
    of: marked.length,
    left,
    topics,
    strong,
    weak,
    rushed,
    slow,
    advice: advice.length
      ? advice
      : [
          share >= 0.7
            ? "Steady work. The ones below are all that's between you and full marks."
            : "Go through the ones below one by one, then take another quiz tomorrow.",
        ],
  };
}
