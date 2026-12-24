import type { AiCourseId } from "@witness/shared";

/** Each course's colour and monogram, the way the full-stack practice shelf has them. */
const LOOK: Record<AiCourseId, { colour: string; ink: "dark" | "light"; monogram: string }> = {
  ai_basics: { colour: "#0284c7", ink: "light", monogram: "AI" },
  python_ml: { colour: "#3776ab", ink: "light", monogram: "Py" },
  maths_ml: { colour: "#7c3aed", ink: "light", monogram: "∑x" },
  stats_ml: { colour: "#0f766e", ink: "light", monogram: "σ²" },
  sql_ds: { colour: "#336791", ink: "light", monogram: "SQL" },
  data_analysis: { colour: "#150458", ink: "light", monogram: "pd" },
  data_viz: { colour: "#c2470a", ink: "light", monogram: "Viz" },
  ml: { colour: "#f7931e", ink: "dark", monogram: "ML" },
  dl: { colour: "#c2381c", ink: "light", monogram: "DL" },
  nlp: { colour: "#ffd21e", ink: "dark", monogram: "Aa" },
  cv: { colour: "#5c3ee8", ink: "light", monogram: "CV" },
  genai: { colour: "#0b7a5f", ink: "light", monogram: "Gen" },
  agents: { colour: "#1f2937", ink: "light", monogram: "AG" },
  mlops: { colour: "#006fae", ink: "light", monogram: "Ops" },
  time_series: { colour: "#b45309", ink: "light", monogram: "t→" },
  recsys: { colour: "#be185d", ink: "light", monogram: "★" },
  rl: { colour: "#166534", ink: "light", monogram: "RL" },
  python_zero: { colour: "#ffd43b", ink: "dark", monogram: ">_" },
  dev_tools: { colour: "#334155", ink: "light", monogram: "git" },
  data_eng: { colour: "#0e7490", ink: "light", monogram: "ETL" },
  llm_scratch: { colour: "#9f1239", ink: "light", monogram: "GPT" },
  llm_eval: { colour: "#4d7c0f", ink: "light", monogram: "✓%" },
  ml_design: { colour: "#1d4ed8", ink: "light", monogram: "Sys" },
  ai_safety: { colour: "#b91c1c", ink: "light", monogram: "Safe" },
  cloud_devops: { colour: "#2563eb", ink: "light", monogram: "K8s" },
  dl_ops: { colour: "#3f6212", ink: "light", monogram: "GPU" },
  ai_pm: { colour: "#a21caf", ink: "light", monogram: "PM" },
  ai_coding: { colour: "#fb923c", ink: "dark", monogram: "{ }" },
};

export const lookOf = (id: string) =>
  LOOK[id as AiCourseId] ?? { colour: "#f97316", ink: "dark" as const, monogram: "AI" };

/** The colour a course wears on its cards and pages. */
export const colourOf = (id: string) => lookOf(id).colour;

export type Look = { colour: string; ink: "dark" | "light"; monogram: string };

/** The letters at the start of a set's IDs. */
export const SET_CODES: Record<AiCourseId, string> = {
  ai_basics: "AI",
  python_zero: "PYZ",
  dev_tools: "GIT",
  python_ml: "PY",
  maths_ml: "MTH",
  stats_ml: "STA",
  sql_ds: "SQL",
  data_analysis: "PD",
  data_viz: "VIZ",
  ml: "ML",
  dl: "DL",
  nlp: "NLP",
  cv: "CV",
  genai: "GEN",
  agents: "AGT",
  llm_eval: "EVL",
  time_series: "TS",
  recsys: "REC",
  rl: "RL",
  data_eng: "ETL",
  mlops: "OPS",
  ai_coding: "COD",
  ai_pm: "PM",
  llm_scratch: "LLM",
  ml_design: "SYS",
  ai_safety: "SAF",
  cloud_devops: "K8S",
  dl_ops: "GPU",
};
