import type { TaskPrivate } from "@witness/shared";
import { cssTasksPrivate } from "./css/content.private.js";
import { cssMoreTasksPrivate } from "./css/more-tasks.private.js";
import { htmlTasksPrivate } from "./html/tasks.private.js";
import { htmlMoreTasksPrivate } from "./html/more-tasks.private.js";
import { jsTasksPrivate } from "./javascript/content.private.js";
import { jsAdvancedTasksPrivate } from "./javascript/advanced-tasks.private.js";
import { jsLevelTestsPrivate } from "./javascript/level-tests.private.js";
import { jsDomTasksPrivate } from "./javascript/dom-tasks.private.js";
import { jsIntermediateTasksPrivate } from "./javascript/intermediate-tasks.private.js";
import { jsLoopTasksPrivate } from "./javascript/loops-functions.private.js";
import { nodeAdvancedTasksPrivate } from "./node/advanced-tasks.private.js";
import { nodeIntermediateTasksPrivate } from "./node/intermediate-tasks.private.js";
import { nodeTasksPrivate } from "./node/tasks.private.js";
import { pgAdvancedTasksPrivate } from "./postgres/advanced-tasks.private.js";
import { pgIntermediateTasksPrivate } from "./postgres/intermediate-tasks.private.js";
import { pgTasksPrivate } from "./postgres/tasks.private.js";
import { mongoMorePrivate } from "./mongo/more-tasks.js";
import { mongoTasksPrivate } from "./mongo/tasks.private.js";
import { mysqlTasksPrivate } from "./mysql/tasks.js";
import { nextTasksPrivate } from "./next/tasks.js";
import { angularTasksPrivate } from "./angular/tasks.js";
import { vueTasksPrivate } from "./vue/tasks.js";
import { SERVER_COURSES } from "./server/courses.js";
import { reactAdvancedTasksPrivate } from "./react/advanced-tasks.private.js";
import { reactIntermediateTasksPrivate } from "./react/intermediate-tasks.private.js";
import { reactTasksPrivate } from "./react/tasks.private.js";

/**
 * Server only: hidden checks, reference solutions and common mistakes. Never import this from
 * the website; the bundle-size check fails the build if any of it reaches the client.
 */
import { REPO_PRIVATE } from "./repo/rounds.private.js";
import { DESK_SECRETS } from "./desk/tasks.private.js";

export const TASKS_PRIVATE: Record<string, TaskPrivate> = {
  ...REPO_PRIVATE,
  ...DESK_SECRETS,
  ...htmlTasksPrivate,
  ...htmlMoreTasksPrivate,
  ...cssTasksPrivate,
  ...cssMoreTasksPrivate,
  ...jsTasksPrivate,
  ...jsLoopTasksPrivate,
  ...jsIntermediateTasksPrivate,
  ...jsDomTasksPrivate,
  ...jsAdvancedTasksPrivate,
  ...jsLevelTestsPrivate,
  ...pgTasksPrivate,
  ...mongoTasksPrivate,
  ...mongoMorePrivate,
  ...mysqlTasksPrivate,
  ...vueTasksPrivate,
  ...nextTasksPrivate,
  ...angularTasksPrivate,
  ...Object.assign({}, ...SERVER_COURSES.map((course) => course.secrets)),
  ...pgIntermediateTasksPrivate,
  ...pgAdvancedTasksPrivate,
  ...reactTasksPrivate,
  ...reactIntermediateTasksPrivate,
  ...reactAdvancedTasksPrivate,
  ...nodeTasksPrivate,
  ...nodeIntermediateTasksPrivate,
  ...nodeAdvancedTasksPrivate,
};

export const getTaskPrivate = (id: string): TaskPrivate | undefined =>
  Object.hasOwn(TASKS_PRIVATE, id) ? TASKS_PRIVATE[id] : undefined;
