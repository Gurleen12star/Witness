import type { Task, TaskPrivate } from "@witness/shared";
import { collect, type Built } from "./kit.js";
import { dataBuilt } from "./data.tasks.private.js";
import { descentBuilt } from "./descent.tasks.private.js";
import { zeroBuilt } from "./zero.tasks.private.js";
import { startBuilt } from "./starts.tasks.private.js";
import { startBuiltTwo } from "./starts-two.tasks.private.js";
import { startBuiltThree } from "./starts-three.tasks.private.js";
import { scratchBuilt } from "./scratch.tasks.private.js";
import { dlBuilt } from "./dl.tasks.private.js";
import { mathsBuilt } from "./maths.tasks.private.js";
import { mlBuilt } from "./ml.tasks.private.js";
import { pythonBuilt } from "./python.tasks.private.js";
import { statsBuilt } from "./stats.tasks.private.js";
import { nlpBuilt } from "./nlp.tasks.private.js";
import { genaiBuilt } from "./genai.tasks.private.js";
import { sqlBuilt } from "./sql.tasks.private.js";
import { vizBuilt } from "./viz.tasks.private.js";
import { cvBuilt } from "./cv.tasks.private.js";
import { agentsBuilt } from "./agents.tasks.private.js";
import { mlopsBuilt } from "./mlops.tasks.private.js";

/**
 * Server only: every AI course task with its hidden checks and solution. The public half of each
 * task is generated into `tasks.generated.ts` (run `pnpm gen:desk`), so solutions never reach the
 * website's bundle; a test fails if the generated file falls behind.
 */
export const DESK_BUILT: Built[] = [
  ...zeroBuilt,
  ...pythonBuilt,
  ...mathsBuilt,
  ...descentBuilt,
  ...statsBuilt,
  ...dataBuilt,
  ...mlBuilt,
  ...dlBuilt,
  ...nlpBuilt,
  ...genaiBuilt,
  ...sqlBuilt,
  ...vizBuilt,
  ...cvBuilt,
  ...agentsBuilt,
  ...mlopsBuilt,
  ...scratchBuilt,
  ...startBuilt,
  ...startBuiltTwo,
  ...startBuiltThree,
];

const collected = collect(DESK_BUILT);

export const DESK_TASKS_FROM_SOURCE: Task[] = collected.tasks;
export const DESK_SECRETS: Record<string, TaskPrivate> = collected.secrets;
