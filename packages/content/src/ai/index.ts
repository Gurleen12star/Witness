import {
  AI_COURSE_IDS,
  AI_COURSES_INFO,
  type AiCourseId,
  type Course,
  type Lesson,
  type LevelId,
} from "@witness/shared";
import { course, type ModuleSpec } from "../course-kit.js";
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

/** Each course's id prefix: modules are `ai-py-1`, lessons `ai-py-1-l1`, tasks `ai-py-1-easy`. */
export const AI_PREFIX: Record<AiCourseId, string> = {
  python_ml: "ai-py",
  maths_ml: "ai-mth",
  stats_ml: "ai-st",
  sql_ds: "ai-sql",
  data_analysis: "ai-da",
  data_viz: "ai-viz",
  ml: "ai-ml",
  dl: "ai-dl",
  nlp: "ai-nlp",
  cv: "ai-cv",
  genai: "ai-gen",
  agents: "ai-agt",
  mlops: "ai-ops",
  time_series: "ai-ts",
  recsys: "ai-rec",
  rl: "ai-rl",
  python_zero: "ai-zero",
  dev_tools: "ai-tools",
  data_eng: "ai-de",
  llm_scratch: "ai-llm",
  llm_eval: "ai-eval",
  ml_design: "ai-dsn",
  ai_safety: "ai-safe",
  cloud_devops: "ai-cld",
  dl_ops: "ai-dlo",
  ai_pm: "ai-pm",
  ai_coding: "ai-code",
};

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

export const AI_COURSES: Course[] = AI_COURSE_IDS.map((id) => {
  const outline = WRITTEN[id] ?? OUTLINES[id];
  return course(id, AI_PREFIX[id], AI_COURSES_INFO[id].title, AI_COURSES_INFO[id].blurb, {
    foundation: toSpecs(outline.foundation),
    intermediate: toSpecs(outline.intermediate),
    advanced: toSpecs(outline.advanced),
  });
});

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
];
export { AI_TASKS };
