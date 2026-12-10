import type { Task } from "@witness/shared";
import { mongoTask } from "./mongo-build.js";
import { MONGO_SPECS } from "./mongo.data.js";

/** MongoDB practice: 120 small problems over eight small databases, one function each. */
export const mongoPractice: Task[] = MONGO_SPECS.map(mongoTask);
