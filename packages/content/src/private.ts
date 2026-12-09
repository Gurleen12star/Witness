import type { TaskPrivate } from "@witness/shared";
import { cssTasksPrivate } from "./css/content.private.js";
import { htmlTasksPrivate } from "./html/tasks.private.js";
import { jsTasksPrivate } from "./javascript/content.private.js";
import { jsLoopTasksPrivate } from "./javascript/loops-functions.private.js";

/**
 * Server only: hidden checks, reference solutions and common mistakes. Never import this from
 * the website; the bundle-size check fails the build if any of it reaches the client.
 */
export const TASKS_PRIVATE: Record<string, TaskPrivate> = {
  ...htmlTasksPrivate,
  ...cssTasksPrivate,
  ...jsTasksPrivate,
  ...jsLoopTasksPrivate,
};

export const getTaskPrivate = (id: string): TaskPrivate | undefined =>
  Object.hasOwn(TASKS_PRIVATE, id) ? TASKS_PRIVATE[id] : undefined;
