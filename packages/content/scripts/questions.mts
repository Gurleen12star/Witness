/** Counts each course's questions, so that a list can show the number without their text. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AI_COURSE_IDS } from "@witness/shared";
import { courseQuestions } from "../src/ai/questions.js";

const target = fileURLToPath(new URL("../src/ai/generated/question-counts.ts", import.meta.url));
const rows: string[] = [];
for (const id of AI_COURSE_IDS) rows.push(`  ${id}: ${(await courseQuestions(id)).length},`);
const text = `import type { AiCourseId } from "@witness/shared";\n\n/** Written by \`pnpm gen:ai\`: don't edit. */\nexport const QUESTION_COUNTS: Record<AiCourseId, number> = {\n${rows.join("\n")}\n};\n`;
if (!existsSync(target) || readFileSync(target, "utf8") !== text) {
  writeFileSync(target, text);
  console.log("Wrote src/ai/generated/question-counts.ts");
}
