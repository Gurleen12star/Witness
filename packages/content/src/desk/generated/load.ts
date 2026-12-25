import type { Lesson } from "@witness/shared";

/** Written by `pnpm gen:desk`: don't edit. */
// prettier-ignore
export const LESSON_FILES: Record<string, () => Promise<{ LESSONS: Lesson[] }>> = {
  python_zero: () => import("./text/python_zero.js"),
  dev_tools: () => import("./text/dev_tools.js"),
  python_ml: () => import("./text/python_ml.js"),
  maths_ml: () => import("./text/maths_ml.js"),
  stats_ml: () => import("./text/stats_ml.js"),
  sql_ds: () => import("./text/sql_ds.js"),
  data_analysis: () => import("./text/data_analysis.js"),
  data_viz: () => import("./text/data_viz.js"),
  ml: () => import("./text/ml.js"),
  dl: () => import("./text/dl.js"),
  nlp: () => import("./text/nlp.js"),
  cv: () => import("./text/cv.js"),
  genai: () => import("./text/genai.js"),
  agents: () => import("./text/agents.js"),
  mlops: () => import("./text/mlops.js"),
  time_series: () => import("./text/time_series.js"),
  recsys: () => import("./text/recsys.js"),
  rl: () => import("./text/rl.js"),
  data_eng: () => import("./text/data_eng.js"),
  llm_scratch: () => import("./text/llm_scratch.js"),
  llm_eval: () => import("./text/llm_eval.js"),
  ml_design: () => import("./text/ml_design.js"),
  ai_safety: () => import("./text/ai_safety.js"),
  cloud_devops: () => import("./text/cloud_devops.js"),
  dl_ops: () => import("./text/dl_ops.js"),
  ai_pm: () => import("./text/ai_pm.js"),
  ai_coding: () => import("./text/ai_coding.js"),
};
