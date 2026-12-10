import type { TaskPrivate } from "@witness/shared";
import { cssPracticePrivate } from "./css.private.js";
import { htmlPracticePrivate } from "./html.private.js";
import { jsPracticePrivate } from "./javascript.private.js";
import { jsPractice2Private } from "./javascript-2.private.js";
import { jsPractice3Private } from "./javascript-3.private.js";
import { pgPractice2Private } from "./postgres-2.private.js";
import { pgPractice3Private } from "./postgres-3.private.js";
import { htmlPractice2Private } from "./html-2.private.js";
import { cssPractice2Private } from "./css-2.private.js";
import { cssPractice3Private } from "./css-3.private.js";
import { htmlPractice3Private } from "./html-3.private.js";
import { reactPractice2Private } from "./react-2.private.js";
import { reactPractice3Private } from "./react-3.private.js";
import { nodePractice2Private } from "./node-2.private.js";
import { nodePractice3Private } from "./node-3.private.js";
import { langPracticePrivate } from "./lang.private.js";
import { mongoPracticePrivate } from "./mongo.private.js";
import { mysqlPracticePrivate } from "./mysql.private.js";
import { nodePracticePrivate } from "./node.private.js";
import { pgPracticePrivate } from "./postgres.private.js";
import { reactPracticePrivate } from "./react.private.js";
import { angularPracticePrivate, nextPracticePrivate, vuePracticePrivate } from "./fw.private.js";

/** Server only: the practice bank's hidden tests and reference answers. */
export const PRACTICE_PRIVATE: Record<string, TaskPrivate> = {
  ...htmlPracticePrivate,
  ...cssPracticePrivate,
  ...jsPracticePrivate,
  ...jsPractice2Private,
  ...jsPractice3Private,
  ...pgPractice2Private,
  ...pgPractice3Private,
  ...htmlPractice2Private,
  ...cssPractice2Private,
  ...cssPractice3Private,
  ...htmlPractice3Private,
  ...reactPractice2Private,
  ...reactPractice3Private,
  ...nodePractice2Private,
  ...nodePractice3Private,
  ...reactPracticePrivate,
  ...nextPracticePrivate,
  ...angularPracticePrivate,
  ...vuePracticePrivate,
  ...nodePracticePrivate,
  ...pgPracticePrivate,
  ...mysqlPracticePrivate,
  ...mongoPracticePrivate,
  ...langPracticePrivate,
};

export const getPracticePrivate = (id: string): TaskPrivate | undefined =>
  Object.hasOwn(PRACTICE_PRIVATE, id) ? PRACTICE_PRIVATE[id] : undefined;
