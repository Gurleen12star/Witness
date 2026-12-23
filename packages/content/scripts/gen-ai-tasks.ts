import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderAiTasks } from "../src/ai/render.js";
import { renderBank } from "../src/ai/bank/render.js";
import { readNotes, renderNotes } from "../src/ai/notes/render.js";

/** Writes the public half of the AI tasks and the problem bank: solutions stay on the server. */
const write = (path: string, text: string) => {
  const target = fileURLToPath(new URL(path, import.meta.url));
  writeFileSync(target, text);
  console.log(`Wrote ${target}`);
};
write("../src/ai/tasks.generated.ts", renderAiTasks());
const bank = renderBank();
write("../src/ai/bank/cards.ts", bank.cards);
write("../src/ai/bank/tasks.generated.ts", bank.tasks);
const notes = readNotes((course) => {
  const file = fileURLToPath(new URL(`../notes/${course}.txt`, import.meta.url));
  return existsSync(file) ? readFileSync(file, "utf8") : null;
});
for (const [path, text] of Object.entries(renderNotes(notes)))
  write(`../src/ai/notes/${path}`, text);

// Last, because it reads the files above.
const { renderAiCards } = await import("../src/ai/generated-render.js");
mkdirSync(fileURLToPath(new URL("../src/ai/generated/text", import.meta.url)), { recursive: true });
for (const [path, text] of Object.entries(renderAiCards()))
  write(`../src/ai/generated/${path}`, text);
