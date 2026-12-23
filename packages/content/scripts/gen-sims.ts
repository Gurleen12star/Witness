import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSims } from "../src/sim/render.js";
import { stackCards } from "../src/stack/index.js";

/** Writes the public half of every simulation, which the website downloads one role at a time. */
const dir = join(dirname(fileURLToPath(import.meta.url)), "../src/sim/generated");
mkdirSync(dir, { recursive: true });
for (const [name, text] of Object.entries(renderSims())) writeFileSync(join(dir, name), text);
console.log(`Wrote ${Object.keys(renderSims()).length} files to ${dir}`);

const cards = join(dir, "../../stack/cards.ts");
writeFileSync(
  cards,
  `import type { RepoCard } from "../repo/types.js";\n\n/** Written by \`pnpm gen:sims\`: don't edit. */\n// prettier-ignore\nexport const STACK_CARDS: RepoCard[] = [\n${stackCards()
    .map((card) => `  ${JSON.stringify(card)},`)
    .join("\n")}\n];\n`,
);
