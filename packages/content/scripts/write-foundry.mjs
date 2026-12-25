import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { publicRow } from "../dist/foundry/build.js";
import { FAMILIES } from "../dist/foundry/families/index.js";
import { foundryId, packOf } from "../dist/foundry/public.js";
import { drawSheet, SHEET_PLANS } from "../dist/foundry/sheets.js";

/**
 * Writes what the website downloads of the foundry, into `dist/foundry/data`. Runs at the end of
 * `pnpm build`. Nothing here holds a hidden test: `publicRow` is the only way in.
 */
const PER_PACK = 400;
const folder = fileURLToPath(new URL("../dist/foundry/data/", import.meta.url));
mkdirSync(folder, { recursive: true });
for (const name of readdirSync(folder)) if (/^(cards|rows)-/.test(name)) rmSync(`${folder}${name}`);

const courses = new Map();
for (const { course, pattern, make } of FAMILIES)
  courses.set(course, [...(courses.get(course) ?? []), { pattern, problems: make() }]);

const text = (value) => `export default JSON.parse(${JSON.stringify(JSON.stringify(value))});\n`;
const RANK = { easy: 0, medium: 1, hard: 2 };
const counts = {};
const cardFiles = [];
const rowFiles = [];
for (const [course, groups] of courses) {
  const all = groups.flatMap((group) => group.problems);
  const count = { easy: 0, medium: 0, hard: 0 };
  for (const problem of all) count[problem.level] += 1;
  counts[course] = count;
  // Module by module, and within one the easy ideas first.
  const lines = groups.flatMap(({ pattern, problems }) => [
    `=${pattern}`,
    ...[...problems]
      .sort((a, b) => a.module - b.module || RANK[a.level] - RANK[b.level])
      .map((p) => `${p.level[0]}|${p.slug}|${p.title}|${p.tags.join(",")}`),
  ]);
  if (all.some((p) => /[|\n]/.test(`${p.title}${p.tags.join("")}`)))
    throw new Error(`${course}: a title or a tag holds a “|”`);
  writeFileSync(`${folder}cards-${course}.js`, text(lines.join("\n")));
  cardFiles.push(`  ${course}: () => import("./cards-${course}.js"),`);
  const packs = Array.from({ length: Math.ceil(all.length / PER_PACK) }, () => []);
  for (const problem of all) packs[packOf(problem.slug, packs.length)].push(publicRow(problem));
  packs.forEach((rows, i) => writeFileSync(`${folder}rows-${course}-${i + 1}.js`, text(rows)));
  rowFiles.push(
    `  ${course}: [${packs.map((_, i) => `() => import("./rows-${course}-${i + 1}.js")`).join(", ")}],`,
  );
}
// The sheets, drawn from the same lists.
const cardsOf = (course) =>
  (courses.get(course) ?? []).flatMap(({ pattern, problems }) =>
    problems.map(({ slug, level }) => ({
      id: foundryId(course, slug),
      difficulty: level,
      pattern,
    })),
  );
const sheets = Object.fromEntries(SHEET_PLANS.map((plan) => [plan.id, drawSheet(plan, cardsOf)]));
for (const plan of SHEET_PLANS)
  if (sheets[plan.id].length < plan.size * 0.9)
    throw new Error(`The sheet ${plan.id} has only ${sheets[plan.id].length} problems`);
writeFileSync(`${folder}sheets.js`, text(sheets));
writeFileSync(
  `${folder}load.js`,
  `/** Written by \`pnpm build\` from the foundry's families. */
export const COUNTS = ${JSON.stringify(counts)};
export const CARD_FILES = {\n${cardFiles.join("\n")}\n};
export const ROW_FILES = {\n${rowFiles.join("\n")}\n};
export const SHEET_SIZES = ${JSON.stringify(Object.fromEntries(Object.entries(sheets).map(([id, ids]) => [id, ids.length])))};
export const SHEET_FILE = () => import("./sheets.js");\n`,
);
const total = [...courses.values()].flat().reduce((sum, group) => sum + group.problems.length, 0);
console.log(`Foundry: ${total} problems of ${FAMILIES.length} families.`);
