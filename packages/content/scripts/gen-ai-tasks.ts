import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderAiTasks } from "../src/ai/render.js";

/** Writes the public half of the AI course tasks, so solutions stay on the server. */
const target = fileURLToPath(new URL("../src/ai/tasks.generated.ts", import.meta.url));
writeFileSync(target, renderAiTasks());
console.log(`Wrote ${target}`);
