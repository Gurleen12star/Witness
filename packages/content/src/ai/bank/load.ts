import type { Task } from "@witness/shared";

/** Written by `pnpm gen:ai`: don't edit. */
// prettier-ignore
export const BANK_FILES: Record<string, () => Promise<{ TASKS: Task[] }>> = {
  agents: () => import("./text/agents.js"),
  ai_basics: () => import("./text/ai_basics.js"),
  ai_coding: () => import("./text/ai_coding.js"),
  ai_pm: () => import("./text/ai_pm.js"),
  ai_safety: () => import("./text/ai_safety.js"),
  cloud_devops: () => import("./text/cloud_devops.js"),
  cv: () => import("./text/cv.js"),
  data_analysis: () => import("./text/data_analysis.js"),
  data_eng: () => import("./text/data_eng.js"),
  data_viz: () => import("./text/data_viz.js"),
  dev_tools: () => import("./text/dev_tools.js"),
  dl: () => import("./text/dl.js"),
  dl_ops: () => import("./text/dl_ops.js"),
  genai: () => import("./text/genai.js"),
  llm_eval: () => import("./text/llm_eval.js"),
  llm_scratch: () => import("./text/llm_scratch.js"),
  maths_ml: () => import("./text/maths_ml.js"),
  ml: () => import("./text/ml.js"),
  ml_design: () => import("./text/ml_design.js"),
  mlops: () => import("./text/mlops.js"),
  nlp: () => import("./text/nlp.js"),
  python_ml: () => import("./text/python_ml.js"),
  python_zero: () => import("./text/python_zero.js"),
  recsys: () => import("./text/recsys.js"),
  rl: () => import("./text/rl.js"),
  sql_ds: () => import("./text/sql_ds.js"),
  stats_ml: () => import("./text/stats_ml.js"),
  time_series: () => import("./text/time_series.js"),
};
