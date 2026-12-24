import type { Task, TaskPrivate } from "@witness/shared";
import { bankOne } from "./one.private.js";
import { bankTwo } from "./two.private.js";
import { bankThree } from "./three.private.js";
import { bankFour } from "./four.private.js";
import { bankFive } from "./five.private.js";
import { bankSix } from "./six.private.js";
import { bankSeven } from "./seven.private.js";
import { buildRow } from "../workbook/build.js";
import { WORK_ROWS } from "../workbook/generated/all.private.js";

/** Server only: every bank problem with its hidden tests and solution. */
export const BANK_BUILT = [
  ...bankOne,
  ...bankTwo,
  ...bankThree,
  ...bankFour,
  ...bankFive,
  ...bankSix,
  ...bankSeven,
  ...WORK_ROWS.map(buildRow),
];

export const BANK_FROM_SOURCE: Task[] = BANK_BUILT.map((built) => built.task);

const byId = new Map(BANK_BUILT.map((built) => [built.task.id, built]));
export const getBankTask = (id: string): Task | undefined => byId.get(id)?.task;
export const getBankPrivate = (id: string): TaskPrivate | undefined => byId.get(id)?.secret;
