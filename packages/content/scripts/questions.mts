/** Counts each course's questions, so that a list can show the number without their text. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DESK_COURSE_IDS } from "@witness/shared";
import { courseQuestions } from "../src/desk/questions.js";

const target = fileURLToPath(new URL("../src/desk/generated/question-counts.ts", import.meta.url));
const rows: string[] = [];
for (const id of DESK_COURSE_IDS) rows.push(`  ${id}: ${(await courseQuestions(id)).length},`);
const text = `import type { DeskCourseId } from "@witness/shared";\n\n/** Written by \`pnpm gen:desk\`: don't edit. */\nexport const QUESTION_COUNTS: Record<DeskCourseId, number> = {\n${rows.join("\n")}\n};\n`;
if (!existsSync(target) || readFileSync(target, "utf8") !== text) {
  writeFileSync(target, text);
  console.log("Wrote src/desk/generated/question-counts.ts");
}
