import { DESK_COURSES_INFO, isDeskCourseId, type DeskCourseId } from "@witness/shared";
import { TOPICS } from "./topics.js";
import { wordsOf } from "./words.js";

export type Found = {
  course: DeskCourseId;
  courseTitle: string;
  lesson: string;
  title: string;
  score: number;
};
type Entry = { course: DeskCourseId; lesson: string; title: string; words: Map<string, number> };

let index: { entries: Entry[]; rare: Map<string, number> } | null = null;
function load() {
  if (index) return index;
  const entries: Entry[] = [];
  const count = new Map<string, number>();
  for (const [course, lesson, titles, about, more] of TOPICS) {
    if (!isDeskCourseId(course)) continue;
    const words = new Map<string, number>();
    const add = (text: string, weight: number) => {
      for (const word of wordsOf(text)) words.set(word, Math.max(words.get(word) ?? 0, weight));
    };
    // These are kept as stems already.
    for (const word of more.split(" ")) if (word) words.set(word, 1.4);
    add(about, 2);
    add(titles, 3);
    add(DESK_COURSES_INFO[course].title, 1);
    for (const word of words.keys()) count.set(word, (count.get(word) ?? 0) + 1);
    entries.push({
      course,
      lesson,
      title: titles.split(" | ").pop() ?? titles,
      words,
    });
  }
  const rare = new Map(
    [...count].map(([word, n]) => [word, Math.log(1 + entries.length / n)] as const),
  );
  index = { entries, rare };
  return index;
}

/**
 * The textbook's lessons on a topic, the best first; none when it isn't in there. A rare word
 * counts for more, and most of what was asked for must be found.
 */
export function findTopic(topic: string, most = 4, near?: DeskCourseId): Found[] {
  const { entries, rare } = load();
  const asked = [...new Set(wordsOf(topic))];
  if (asked.length === 0) return [];
  // A word the textbook has never seen counts as very rare: it's probably the point.
  const weight = (word: string) => rare.get(word) ?? 7;
  const whole = asked.reduce((sum, word) => sum + weight(word), 0);
  return entries
    .map((entry) => {
      let score = 0;
      let covered = 0;
      for (const word of asked) {
        const at = entry.words.get(word);
        if (!at) continue;
        covered += weight(word);
        score += weight(word) * at;
      }
      const share = covered / whole;
      return {
        course: entry.course,
        courseTitle: DESK_COURSES_INFO[entry.course].title,
        lesson: entry.lesson,
        title: entry.title,
        share,
        score: (score / whole) * share * (entry.course === near ? 1.25 : 1),
      };
    })
    .filter((entry) => entry.share >= 0.6 && entry.score >= 0.9)
    .sort((a, b) => b.score - a.score)
    .slice(0, most)
    .map(({ course, courseTitle, lesson, title, score }) => ({
      course,
      courseTitle,
      lesson,
      title,
      score,
    }));
}
