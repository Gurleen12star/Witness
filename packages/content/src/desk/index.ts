import { grown } from "../more.js";
import { MORE } from "./more.generated.js";
import {
  DESK_COURSE_IDS,
  DESK_COURSES_INFO,
  type DeskCourseId,
  type Course,
  type Lesson,
  type LevelId,
} from "@witness/shared";
import { course, type ModuleSpec } from "../course-kit.js";
import { DESK_PREFIX } from "./prefix.js";
import { NOTE_CARDS, NOTE_LESSONS, NOTE_ORDER, type NoteCard } from "./notes/index.js";
import { DESK_TASKS } from "./tasks.generated.js";
import { OUTLINES, type Outline } from "./outlines.js";
import { titleCase } from "./title-case.js";
import { DATA_OUTLINE, dataLessons } from "./data.js";
import { ML_OUTLINE, mlLessons } from "./ml.js";
import { DL_OUTLINE, dlLessons } from "./dl.js";
import { descentLessons } from "./descent.js";
import { ZERO_OUTLINE, zeroLessons } from "./zero.js";
import { SCRATCH_OUTLINE, scratchLessons } from "./scratch.js";
import { START_OUTLINES, startLessons } from "./starts.js";
import { START_OUTLINES_TWO, startLessonsTwo } from "./starts-two.js";
import { MATHS_OUTLINE, mathsLessons } from "./maths.js";
import { PYTHON_OUTLINE, pythonLessons } from "./python.js";
import { STATS_OUTLINE, statsLessons } from "./stats.js";
import { NLP_OUTLINE, nlpLessons } from "./nlp.js";
import { GENAI_OUTLINE, genaiLessons } from "./genai.js";
import { SQL_OUTLINE, sqlLessons } from "./sql.js";
import { VIZ_OUTLINE, vizLessons } from "./viz.js";
import { CV_OUTLINE, cvLessons } from "./cv.js";
import { AGENTS_OUTLINE, agentsLessons } from "./agents.js";
import { MLOPS_OUTLINE, mlopsLessons } from "./mlops.js";

/**
 * The data science and AI/ML courses. Every course has its full outline; modules whose lessons
 * are written are ready, and the rest show as coming soon.
 */

const WRITTEN: Partial<Record<DeskCourseId, Outline>> = {
  ...START_OUTLINES,
  ...START_OUTLINES_TWO,
  python_zero: ZERO_OUTLINE,
  llm_scratch: SCRATCH_OUTLINE,
  python_ml: PYTHON_OUTLINE,
  maths_ml: MATHS_OUTLINE,
  stats_ml: STATS_OUTLINE,
  data_analysis: DATA_OUTLINE,
  ml: ML_OUTLINE,
  dl: DL_OUTLINE,
  nlp: NLP_OUTLINE,
  genai: GENAI_OUTLINE,
  sql_ds: SQL_OUTLINE,
  data_viz: VIZ_OUTLINE,
  cv: CV_OUTLINE,
  agents: AGENTS_OUTLINE,
  mlops: MLOPS_OUTLINE,
};

const toSpecs = (rows: Outline[LevelId]): ModuleSpec[] =>
  rows.map(([title, summary, lessons]) => [titleCase(title), summary, lessons ? [...lessons] : []]);

/** The three problems written for a module itself. */
const ownTasks = (id: DeskCourseId, module: number) =>
  (["easy", "medium", "hard"] as const).map((level) => `${DESK_PREFIX[id]}-${module}-${level}`);

/** A course's modules from its file, the first third as the foundation and the last as advanced. */
function thirds(id: DeskCourseId): Record<LevelId, ModuleSpec[]> {
  const cards = NOTE_CARDS[id] ?? [];
  const toSpec = (card: NoteCard): ModuleSpec => [
    titleCase(card.title ?? ""),
    card.summary ?? "",
    // With a textbook the lessons already stand in the order of the book.
    NOTE_ORDER[id]
      ? card.lessons.map(([lesson]) => lesson)
      : card.lessons.map(([lesson]) => lesson).sort((a, b) => rank(a) - rank(b)),
    card.tasks,
    card.number,
  ];
  // The textbook says which modules make which level, and in what order.
  const order = NOTE_ORDER[id];
  if (order) {
    const [foundation = [], intermediate = [], advanced = []] = order.map((numbers) =>
      numbers.flatMap((number) => cards.filter((card) => card.number === number).map(toSpec)),
    );
    return { foundation, intermediate, advanced };
  }
  const specs = cards.map(toSpec);
  const first = Math.ceil(specs.length / 3);
  const second = Math.ceil((2 * specs.length) / 3);
  return {
    foundation: specs.slice(0, first),
    intermediate: specs.slice(first, second),
    advanced: specs.slice(second),
  };
}

/** The outline with the notes' lessons in it, and the modules that only the notes have at its end. */
function levelsOf(id: DeskCourseId): Record<LevelId, ModuleSpec[]> {
  const outline = WRITTEN[id] ?? (OUTLINES as Partial<Record<DeskCourseId, Outline>>)[id];
  // A course written in a file of its own has no outline: its modules are shared out in order.
  if (!outline) return thirds(id);
  const levels = {
    foundation: toSpecs(outline.foundation),
    intermediate: toSpecs(outline.intermediate),
    advanced: toSpecs(outline.advanced),
  };
  const all = [...levels.foundation, ...levels.intermediate, ...levels.advanced];
  for (const card of NOTE_CARDS[id] ?? []) {
    const lessons = card.lessons.map(([lesson]) => lesson);
    const known = all[card.number - 1];
    // A module written by hand keeps its lessons and problems; the workbook adds to them.
    if (known?.[2]?.length)
      known.splice(2, 2, [...known[2], ...lessons], [...ownTasks(id, card.number), ...card.tasks]);
    else if (known) known.splice(2, 2, lessons, card.tasks);
    else
      levels.advanced.push([titleCase(card.title ?? ""), card.summary ?? "", lessons, card.tasks]);
  }
  // A module goes from easy to hard: the start, the notes, work, the deep end, then lab and quiz.
  for (const row of [...levels.foundation, ...levels.intermediate, ...levels.advanced])
    if (row[2]) row[2] = [...row[2]].sort((a, b) => rank(a) - rank(b));
  return levels;
}
const ORDER = ["-start", "", "-core", "-deep", "-lab", "-check"];
const rank = (id: string) => {
  const at = ORDER.findIndex((end) => end && id.endsWith(end));
  return at < 0 ? 1 : at;
};

export const DESK_COURSES: Course[] = DESK_COURSE_IDS.map((id) =>
  course(
    id,
    DESK_PREFIX[id],
    DESK_COURSES_INFO[id].title,
    DESK_COURSES_INFO[id].blurb,
    levelsOf(id),
  ),
);

/** With what `packages/content/more` adds to them. */
const withMoreText = (lessons: Lesson[]) =>
  lessons.map((lesson) => {
    const more = MORE[lesson.id];
    return more ? grown(lesson, more) : lesson;
  });

export const DESK_LESSONS: Lesson[] = [
  ...withMoreText([
    ...zeroLessons,
    ...pythonLessons,
    ...mathsLessons,
    ...descentLessons,
    ...statsLessons,
    ...dataLessons,
    ...mlLessons,
    ...dlLessons,
    ...nlpLessons,
    ...genaiLessons,
    ...sqlLessons,
    ...vizLessons,
    ...cvLessons,
    ...agentsLessons,
    ...mlopsLessons,
    ...scratchLessons,
    ...startLessons,
    ...startLessonsTwo,
  ]),
  ...NOTE_LESSONS,
];
export { DESK_TASKS, DESK_PREFIX };
