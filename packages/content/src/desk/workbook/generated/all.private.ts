import { ROWS as ai_basics } from "./ai_basics.private.js";
import { ROWS as python_zero } from "./python_zero.private.js";
import { ROWS as dev_tools } from "./dev_tools.private.js";
import { ROWS as python_ml } from "./python_ml.private.js";
import { ROWS as maths_ml } from "./maths_ml.private.js";
import { ROWS as stats_ml } from "./stats_ml.private.js";
import { ROWS as sql_ds } from "./sql_ds.private.js";
import { ROWS as data_analysis } from "./data_analysis.private.js";
import { ROWS as data_viz } from "./data_viz.private.js";
import { ROWS as ml } from "./ml.private.js";
import { ROWS as dl } from "./dl.private.js";
import { ROWS as nlp } from "./nlp.private.js";
import { ROWS as cv } from "./cv.private.js";
import { ROWS as genai } from "./genai.private.js";
import { ROWS as agents } from "./agents.private.js";
import { ROWS as mlops } from "./mlops.private.js";
import { ROWS as time_series } from "./time_series.private.js";
import { ROWS as recsys } from "./recsys.private.js";
import { ROWS as rl } from "./rl.private.js";
import { ROWS as data_eng } from "./data_eng.private.js";
import { ROWS as llm_scratch } from "./llm_scratch.private.js";
import { ROWS as llm_eval } from "./llm_eval.private.js";
import { ROWS as ml_design } from "./ml_design.private.js";
import { ROWS as ai_safety } from "./ai_safety.private.js";
import { ROWS as cloud_devops } from "./cloud_devops.private.js";
import { ROWS as dl_ops } from "./dl_ops.private.js";
import { ROWS as ai_pm } from "./ai_pm.private.js";
import { ROWS as ai_coding } from "./ai_coding.private.js";
import { ROWS as excel } from "./excel.private.js";
import { ROWS as power_bi } from "./power_bi.private.js";
import { ROWS as os } from "./os.private.js";
import { ROWS as cn } from "./cn.private.js";
import { ROWS as dbms } from "./dbms.private.js";
import type { WorkRow } from "../build.js";

/** Written by `pnpm gen:desk` from packages/content/workbook: don't edit. */
export const WORK_ROWS: WorkRow[] = [
  ...ai_basics,
  ...python_zero,
  ...dev_tools,
  ...python_ml,
  ...maths_ml,
  ...stats_ml,
  ...sql_ds,
  ...data_analysis,
  ...data_viz,
  ...ml,
  ...dl,
  ...nlp,
  ...cv,
  ...genai,
  ...agents,
  ...mlops,
  ...time_series,
  ...recsys,
  ...rl,
  ...data_eng,
  ...llm_scratch,
  ...llm_eval,
  ...ml_design,
  ...ai_safety,
  ...cloud_devops,
  ...dl_ops,
  ...ai_pm,
  ...ai_coding,
  ...excel,
  ...power_bi,
  ...os,
  ...cn,
  ...dbms,
];
