import type { Block, DeskCourseId, Lesson } from "@witness/shared";
import { NOTE_FILES } from "../notes/load.js";
import { findTopic, type Found } from "./find.js";
import { wordsOf } from "./words.js";

/** Questions as a university paper asks them, with an answer as long as its marks. */
export const MARK_BANDS = [
  {
    id: "short",
    label: "2 to 3 marks",
    marks: 2,
    from: 30,
    to: 90,
    minutes: 4,
    how: "A definition in one or two sentences, then one point or a tiny example. Four to six lines.",
    scheme: ["Definition: 1", "A point or an example: 1"],
  },
  {
    id: "medium",
    label: "4 to 6 marks",
    marks: 5,
    from: 90,
    to: 240,
    minutes: 10,
    how: "Define it, explain four or five points in full sentences, and end with an example or a small diagram. Most of a page.",
    scheme: ["Definition: 1", "Explanation, four points: 3", "Example or diagram: 1"],
  },
  {
    id: "long",
    label: "10 marks",
    marks: 10,
    from: 240,
    to: 480,
    minutes: 20,
    how: "Introduction, a labelled diagram, the parts one by one under small headings, a worked example, and a line to close. Two to three pages.",
    scheme: [
      "Introduction and definition: 2",
      "Diagram: 2",
      "Explanation under headings: 4",
      "Example: 1",
      "Closing line: 1",
    ],
  },
  {
    id: "essay",
    label: "15 marks",
    marks: 15,
    from: 480,
    to: 850,
    minutes: 30,
    how: "Like ten marks, with a comparison, advantages and limits, and an application. Three to five pages.",
    scheme: [
      "Introduction and definition: 2",
      "Diagram: 3",
      "Explanation under headings: 5",
      "Comparison or advantages and limits: 2",
      "Example or application: 2",
      "Closing line: 1",
    ],
  },
] as const;
export type BandId = (typeof MARK_BANDS)[number]["id"];
export const bandOf = (id: BandId) => MARK_BANDS.find((band) => band.id === id) ?? MARK_BANDS[1];

export type MarkedAnswer = {
  id: string;
  marks: number;
  band: BandId;
  question: string;
  answer: Block[];
  words: number;
  /** Where it's taught, or the student's own notes. */
  from: { course: DeskCourseId; courseTitle: string; lesson: string; title: string } | "notes";
};

const plain = (text: string) => text.replace(/\*\*|`|\[\[|\]\]/g, "");
/** The words an answer takes to write; a drawing counts as its labels. */
export function lengthOf(blocks: readonly Block[]): number {
  let words = 0;
  const visit = (value: unknown) => {
    if (typeof value === "string") words += value.split(/\s+/).filter(Boolean).length;
    else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object")
      for (const [key, inner] of Object.entries(value))
        if (
          ![
            "type",
            "id",
            "shape",
            "from",
            "to",
            "language",
            "size",
            "points",
            "tone",
            "kind",
            "indent",
          ].includes(key)
        )
          visit(inner);
  };
  for (const block of blocks) visit(block.type === "recap" ? { items: block.points } : block);
  return words;
}

const lower = (text: string) =>
  /^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/** A lesson cut at its headings: what stands under each. */
function sectionsOf(lesson: Lesson): { title: string; blocks: Block[] }[] {
  const out: { title: string; blocks: Block[] }[] = [{ title: "", blocks: [] }];
  for (const block of lesson.blocks) {
    if (block.type === "h") out.push({ title: block.text, blocks: [] });
    else out[out.length - 1]?.blocks.push(block);
  }
  return out;
}
/** What can stand in a written answer: no quiz, no program to play. */
const WRITTEN = new Set<Block["type"]>([
  "p",
  "list",
  "table",
  "define",
  "compare",
  "diagram",
  "layers",
  "sequence",
  "algorithm",
  "formula",
  "worked",
  "life",
  "steps",
  "fields",
  "gantt",
  "code",
]);
const DRAWN = new Set<Block["type"]>(["diagram", "layers", "sequence", "fields", "gantt"]);
const written = (blocks: readonly Block[]) => blocks.filter((block) => WRITTEN.has(block.type));

/** Takes blocks in order until the answer is long enough; one that's far too long is passed over. */
function fill(blocks: readonly Block[], from: number, to: number): Block[] {
  const out: Block[] = [];
  let words = 0;
  for (const block of blocks) {
    if (words >= from) break;
    const more = lengthOf([block]);
    if (words + more > to) continue;
    out.push(block);
    words += more;
  }
  return out;
}

/** Everything one lesson can answer. */
function fromLesson(lesson: Lesson, found: Found): MarkedAnswer[] {
  const out: MarkedAnswer[] = [];
  const from = {
    course: found.course,
    courseTitle: found.courseTitle,
    lesson: found.lesson,
    title: found.title,
  };
  const put = (
    band: BandId,
    question: string,
    answer: Block[],
    marks: number = bandOf(band).marks,
  ) => {
    const words = lengthOf(answer);
    if (words < bandOf(band).from * 0.6) return;
    out.push({ id: `${lesson.id}-${out.length}`, marks, band, question, answer, words, from });
  };
  const flat = lesson.blocks;
  for (const block of flat) {
    if (block.type === "exam")
      for (const item of block.items)
        put(
          item.marks <= 3 ? "short" : item.marks <= 6 ? "medium" : "long",
          item.question,
          item.answer,
          item.marks,
        );
    if (block.type === "define")
      put("short", `Define ${lower(block.term)}.`, [
        { type: "p", text: sentence(block.formal) },
        ...(block.simple
          ? [{ type: "p", text: `In simple words: ${lower(sentence(block.simple))}` } as Block]
          : []),
      ]);
    if (block.type === "compare") {
      const names = block.names.map(lower);
      put("short", `Give two differences between ${names.slice(0, 2).join(" and ")}.`, [
        { type: "compare", names: block.names, rows: block.rows.slice(0, 2) } as Block,
      ]);
      put(
        "medium",
        `Differentiate between ${names.slice(0, -1).join(", ")} and ${names[names.length - 1] ?? ""}.`,
        [{ ...block, rows: block.rows.slice(0, 7) }],
      );
    }
    if (block.type === "algorithm")
      put(
        "medium",
        `Write the algorithm for ${lower(block.title)} and say what it takes and gives.`,
        [block],
      );
    if (block.type === "worked")
      put(
        "medium",
        `${sentence(block.title)} Given: ${block.given.join("; ")}. Find ${lower(block.find)}.`,
        [block],
      );
    if (block.type === "written")
      put("medium", block.question, [{ type: "p", text: block.model }], 4);
  }
  const sections = sectionsOf(lesson);
  for (const { title, blocks } of sections) {
    if (!title || /^(try|practice|before|your turn|work through)/i.test(title)) continue;
    const answer = fill(written(blocks), 110, 230);
    const isQuestion = /\?$/.test(title);
    put("medium", isQuestion ? title : `Write a note on: ${lower(title)}.`, answer);
  }
  return out;
}

const cache = new Map<string, Promise<Lesson[]>>();
const lessonsOf = (course: DeskCourseId) => {
  let kept = cache.get(course);
  if (!kept) {
    kept = NOTE_FILES[course]?.().then((file) => file.LESSONS) ?? Promise.resolve([]);
    cache.set(course, kept);
  }
  return kept;
};

const textOf = (blocks: readonly Block[]) =>
  JSON.stringify(blocks).replace(/"(type|id|shape|language)":"[^"]*"/g, " ");

/**
 * A long answer on a topic, put together the way it should be written: what it is, a drawing, the
 * parts under their headings, a comparison, an example, and a line to close.
 */
function compose(
  topic: string,
  lessons: { lesson: Lesson; found: Found }[],
  band: "long" | "essay",
): MarkedAnswer | null {
  const first = lessons[0];
  if (!first) return null;
  const words = new Set(wordsOf(topic));
  const { from: least, to } = bandOf(band);
  const used = new Set<Block>();
  const own = lessons.filter(({ lesson }) => !/-start$/.test(lesson.id));
  const all = (own.length ? own : lessons).flatMap(({ lesson }, rank) =>
    sectionsOf(lesson).map((section, at) => ({
      ...section,
      rank,
      at,
      fit: fit(section.title, words) * 1.5 + fit(textOf(section.blocks), words) - rank * 0.2,
      said: fit(`${section.title} ${textOf(section.blocks)}`, words),
    })),
  );
  const blocks = lessons.flatMap(({ lesson }) => lesson.blocks);
  const best = <T extends Block>(test: (block: Block) => block is T, need = 0.5): T | undefined =>
    blocks
      .filter(test)
      .map((block) => ({ block, fit: fit(textOf([block]), words) }))
      .filter((entry) => entry.fit >= need && !used.has(entry.block))
      .sort((a, b) => b.fit - a.fit)[0]?.block;
  const answer: Block[] = [];
  const add = (...more: Block[]) => {
    answer.push(...more);
    more.forEach((block) => used.add(block));
  };
  const definition = blocks
    .filter((block): block is Extract<Block, { type: "define" }> => block.type === "define")
    .map((block) => ({ block, fit: fit(block.term, words) }))
    .filter((entry) => entry.fit >= 0.5)
    .sort((a, b) => b.fit - a.fit)[0]?.block;
  if (definition) add(definition);
  const drawing = best(
    (block): block is Extract<Block, { type: "diagram" | "layers" | "sequence" }> =>
      DRAWN.has(block.type),
  );
  if (drawing) add(drawing);
  // Leave room for the comparison, the example and the end.
  const room = least + (to - least) * 0.55;
  const chosen: { at: number; rank: number; title: string; part: Block[] }[] = [];
  let length = lengthOf(answer);
  for (const section of all
    .filter(
      (entry) =>
        entry.said >= 0.5 && !/^(try|practice|before|your turn|work through)/i.test(entry.title),
    )
    .sort((a, b) => b.fit - a.fit)) {
    if (length >= room) break;
    const part = fill(
      written(section.blocks).filter((block) => !used.has(block) && block.type !== "life"),
      band === "long" ? 80 : 120,
      Math.min(band === "long" ? 170 : 230, to - length),
    );
    if (part.length === 0) continue;
    chosen.push({ at: section.at, rank: section.rank, title: section.title, part });
    part.forEach((block) => used.add(block));
    length += lengthOf(part);
  }
  chosen.sort((a, b) => a.rank - b.rank || a.at - b.at);
  for (const { title, part } of chosen)
    add(...(title ? [{ type: "h", text: title } as Block] : []), ...part);
  if (band === "essay") {
    const against = best(
      (block): block is Extract<Block, { type: "compare" }> => block.type === "compare",
    );
    if (against && length + lengthOf([against]) < to) {
      add({ type: "h", text: "Compared" } as Block, against);
      length += lengthOf([against]);
    }
  }
  const example =
    best((block): block is Extract<Block, { type: "life" }> => block.type === "life") ??
    best((block): block is Extract<Block, { type: "worked" }> => block.type === "worked");
  if (example && length + lengthOf([example]) < to * 1.05) {
    add({ type: "h", text: "Example" } as Block, example);
    length += lengthOf([example]);
  }
  const points = blocks
    .flatMap((block) => (block.type === "recap" ? block.points : []))
    .map((point) => ({ point, fit: fit(point, words) }))
    .sort((a, b) => b.fit - a.fit)
    .slice(0, 3)
    .filter((entry) => entry.fit > 0);
  if (points.length)
    add({ type: "h", text: "To close" } as Block, {
      type: "p",
      text: points.map(({ point }) => sentence(point)).join(" "),
    });
  const total = lengthOf(answer);
  if (total < least * 0.75) return null;
  const { found } = first;
  return {
    id: `${found.lesson}-${band}`,
    marks: bandOf(band).marks,
    band,
    question:
      band === "long"
        ? `Explain ${lower(topic)} in detail${drawing ? " with a neat diagram" : ""}${example ? " and an example" : ""}.`
        : `Discuss ${lower(topic)} in detail: explain it with ${drawing ? "a diagram, " : ""}its parts, and ${example ? "an example" : "where it is used"}.`,
    answer,
    words: total,
    from: {
      course: found.course,
      courseTitle: found.courseTitle,
      lesson: found.lesson,
      title: found.title,
    },
  };
}

/** How well a question fits the topic: its own words count most. */
function fit(question: string, topic: ReadonlySet<string>): number {
  const words = new Set(wordsOf(question));
  let hits = 0;
  for (const word of topic) if (words.has(word)) hits += 1;
  return topic.size ? hits / topic.size : 0;
}

/** What a syllabus calls it, and what the textbook does. */
const ALSO: [RegExp, string][] = [
  [/\bnormali[sz]ation\b(?!.*(layer|batch))/i, "normal forms"],
  [/\bacid\b/i, "transactions"],
  [/\bbst\b/i, "binary search tree"],
  [/\bprocess synchroni[sz]ation\b/i, "critical section semaphores"],
  [/\b(dml|ddl)\b/i, "SQL tables rows"],
  [/\bprocess(es)?( concept| state| control)\b/i, "processes PCB"],
  [/\bcollision\b/i, "hash collisions"],
  [/\bconstructors?\b/i, "objects constructor destructor"],
  [/\b(lru|fifo|optimal)\b/i, "page replacement"],
  [/\b(fcfs|sjf|priority)\b/i, "CPU scheduling"],
  [/\bstop and wait|sliding window|go back n\b/i, "reliable delivery window"],
  [/\bconcurrency control|locking|serializab/i, "transactions locks schedules"],
];

/**
 * Questions on a topic for these marks, the closest first. Empty when the textbook doesn't have the
 * topic: nothing is made up.
 */
export async function questionsOn(
  topic: string,
  bands: readonly BandId[],
  each: number,
  near?: DeskCourseId,
): Promise<MarkedAnswer[]> {
  const mine = await asked(topic, bands, each, near);
  const also = ALSO.find(([test]) => test.test(topic))?.[1];
  if (!also) return mine;
  // Under its other name there may be more: it fills what's still open for each kind.
  const more = await asked(also, bands, each, near);
  return bands.flatMap((band) => {
    const have = mine.filter((item) => item.band === band);
    const names = new Set(have.map((item) => item.question));
    return [
      ...have,
      ...more.filter((item) => item.band === band && !names.has(item.question)),
    ].slice(0, each);
  });
}

async function asked(
  topic: string,
  bands: readonly BandId[],
  each: number,
  near: DeskCourseId | undefined,
): Promise<MarkedAnswer[]> {
  const found = findTopic(topic, 6, near);
  const words = new Set(wordsOf(topic));
  const lessons = (
    await Promise.all(
      found.map(async (entry) => {
        const lesson = (await lessonsOf(entry.course)).find((one) => one.id === entry.lesson);
        return lesson ? [{ lesson, found: entry }] : [];
      }),
    )
  ).flat();
  const pool = lessons.flatMap(({ lesson, found: entry }, place) =>
    fromLesson(lesson, entry).map((item) => {
      const asks = fit(item.question, words);
      return {
        item,
        said: Math.max(asks, fit(textOf(item.answer), words)),
        // The question itself first, then what its answer speaks of, then the lesson it's from.
        score:
          asks * 3 +
          fit(textOf(item.answer), words) -
          place * 0.15 +
          (/-e\d+$/.test(item.id) ? 0.3 : 0),
      };
    }),
  );
  const seen = new Set<string>();
  return bands.flatMap((band) => {
    const whole = band === "long" || band === "essay" ? compose(topic, lessons, band) : null;
    const others = pool
      .filter(({ item, said }) => item.band === band && said >= 0.6)
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item);
    // An essay is the same subject written at greater length: long questions stand in for it.
    const more = band === "essay" && !whole ? [] : others;
    return [...(whole ? [whole] : []), ...more]
      .filter((item) => {
        const key = `${band} ${wordsOf(item.question).join(" ")}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, each);
  });
}

/* ------------------------------------------------------------------ The student's own notes */

/** Notes cut at what looks like a heading: a short line without a full stop, then text. */
export function notesSections(text: string): { title: string; text: string }[] {
  const out: { title: string; text: string }[] = [];
  for (const raw of text.split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    const heading =
      line.length < 80 &&
      line.split(/\s+/).length <= 10 &&
      !/[.,;:]$/.test(line) &&
      /[a-z]/i.test(line);
    if (heading) out.push({ title: line.replace(/^[\d.)\s•*-]+/, ""), text: "" });
    else {
      const last = out[out.length - 1] ?? { title: "", text: "" };
      if (out.length === 0) out.push(last);
      last.text = `${last.text}${last.text ? " " : ""}${line.replace(/^[•*-]\s*/, "")}`;
    }
  }
  return out.filter((section) => section.title && section.text.split(/\s+/).length >= 20);
}

/** Questions from the student's own notes: their words, cut to the length the marks ask for. */
export function questionsFromNotes(
  text: string,
  bands: readonly BandId[],
  each: number,
  topic = "",
): MarkedAnswer[] {
  const wanted = new Set(wordsOf(topic));
  const sections = notesSections(text)
    .map((section) => ({
      ...section,
      fit: wanted.size ? fit(`${section.title} ${section.text}`, wanted) : 1,
    }))
    .filter((section) => section.fit >= 0.5)
    .sort((a, b) => b.fit - a.fit);
  return bands.flatMap((id) => {
    const band = bandOf(id);
    return sections
      .filter((section) => section.text.split(/\s+/).length >= band.from * 0.6)
      .slice(0, each)
      .map((section, i) => {
        const sentences = section.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [section.text];
        const kept: string[] = [];
        let words = 0;
        for (const one of sentences) {
          const more = one.trim().split(/\s+/).length;
          if (words + more > band.to) break;
          kept.push(one.trim());
          words += more;
          if (words >= band.from + (band.to - band.from) / 2) break;
        }
        const paragraphs: Block[] = [];
        for (let at = 0; at < kept.length; at += 4)
          paragraphs.push({ type: "p", text: plain(kept.slice(at, at + 4).join(" ")) });
        return {
          id: `notes-${id}-${i}`,
          marks: band.marks,
          band: id,
          question:
            id === "short"
              ? `What do you mean by ${lower(section.title)}?`
              : id === "medium"
                ? `Explain ${lower(section.title)}.`
                : `Discuss ${lower(section.title)} in detail.`,
          answer: paragraphs,
          words,
          from: "notes" as const,
        };
      });
  });
}

/** The topics of a syllabus or a question list, one by one. */
export function topicsIn(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/\n+|[;•]|(?<=[a-z)])\.\s+(?=[A-Z])/)) {
    const line = raw
      .replace(/^\s*(unit|module|chapter|part|section)\s*[-:]?\s*([ivx]+|\d+)?\s*[-:.)]*\s*/i, "")
      .replace(/^\s*[\d.)(-]+\s*/, "")
      .replace(/\(\s*\d+\s*(hours?|hrs?|lectures?|l)\s*\)/gi, "")
      .trim();
    // "Deadlocks: conditions, prevention, avoidance" is the heading with each of its parts.
    const cut = /^([^:]{3,60}):\s*(.+)$/.exec(line);
    const parts = (cut?.[2] ?? line)
      .split(/,|–|—| - /)
      .map((part) => part.replace(/\.$/, "").trim())
      .filter((part) => part.length > 2);
    for (const part of parts) {
      const words = part.split(/\s+/);
      if (words.length > 12 || !/[a-z]/i.test(part)) continue;
      const short = words.length <= 2 && cut?.[1] && wordsOf(part).length < 2;
      out.push(short ? `${cut[1] ?? ""}: ${part}` : part);
    }
    if (cut?.[1] && parts.length === 0) out.push(cut[1]);
  }
  return [...new Set(out)].filter((topic) => wordsOf(topic).length > 0).slice(0, 80);
}
