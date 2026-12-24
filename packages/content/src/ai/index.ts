import {
  AI_COURSE_IDS,
  AI_COURSES_INFO,
  type AiCourseId,
  type Course,
  type Lesson,
  type LevelId,
} from "@witness/shared";
import { course, type ModuleSpec } from "../course-kit.js";
import { AI_PREFIX } from "./prefix.js";
import { NOTE_CARDS, NOTE_LESSONS } from "./notes/index.js";
import { AI_TASKS } from "./tasks.generated.js";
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

const WRITTEN: Partial<Record<AiCourseId, Outline>> = {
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
const ownTasks = (id: AiCourseId, module: number) =>
  (["easy", "medium", "hard"] as const).map((level) => `${AI_PREFIX[id]}-${module}-${level}`);

/** The outline with the notes' lessons in it, and the modules that only the notes have at its end. */
function levelsOf(id: AiCourseId): Record<LevelId, ModuleSpec[]> {
  const outline = WRITTEN[id] ?? OUTLINES[id];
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

export const AI_COURSES: Course[] = AI_COURSE_IDS.map((id) =>
  course(id, AI_PREFIX[id], AI_COURSES_INFO[id].title, AI_COURSES_INFO[id].blurb, levelsOf(id)),
);

export const AI_LESSONS: Lesson[] = [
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
  ...NOTE_LESSONS,
];
export { AI_TASKS, AI_PREFIX };
