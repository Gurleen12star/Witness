import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DESK_COURSES_INFO, type DeskCourseId, type DeskTrackId } from "@witness/shared";
import { BANK_CARDS } from "../src/desk/bank/cards.js";
import { DESK_TASK_CARDS } from "../src/desk/generated/cards.js";
import { DESK_COURSES } from "../src/desk/generated/cards.js";
import { loadFixes } from "../src/desk/fixes/index.js";
import { courseQuestions } from "../src/desk/questions.js";
import type { SeriesKind } from "../src/desk/series/index.js";

/**
 * Draws the placement and interview sheets of every track. Run it after new problems, quick fixes
 * or questions, with the package built: the problems of the foundry are read from `dist`.
 */
type Row = [kind: "p" | "f" | "q", id: string, title: string, course: string, note: string];
type Entry = { row: Row; idea: string; level: number };
type Plan = { id: string; kind: SeriesKind; title: string; about: string; level: number };

const PLANS: Plan[] = [
  {
    id: "placement-1",
    kind: "placement",
    title: "Placement Sheet 1: The Online Round",
    about: "What a first round sifts by: clean basics, read quickly and written without slips.",
    level: 1,
  },
  {
    id: "placement-2",
    kind: "placement",
    title: "Placement Sheet 2: The Technical Round",
    about: "One step deeper in every subject, at the level a campus panel asks for.",
    level: 2,
  },
  {
    id: "interview-1",
    kind: "interview",
    title: "Interview Sheet 1: Your First Job",
    about: "Things to explain aloud and to write while somebody watches.",
    level: 2,
  },
  {
    id: "interview-2",
    kind: "interview",
    title: "Interview Sheet 2: One Step Up",
    about: "Harder follow-ups, the ones that separate a good answer from an offer.",
    level: 3,
  },
];
/** The subjects a track's rounds are about, first the ones that matter most. */
const SUBJECTS: Record<DeskTrackId, DeskCourseId[]> = {
  fundamentals: ["os", "dbms", "cn", "oop", "sys_design"],
  dsa: DESK_COURSES.map((course) => course.id as DeskCourseId).filter((id) =>
    id.startsWith("dsa_"),
  ),
  hft: DESK_COURSES.map((course) => course.id as DeskCourseId).filter((id) =>
    id.startsWith("hft_"),
  ),
  data_science: [
    "sql_ds",
    "stats_ml",
    "python_ml",
    "data_analysis",
    "excel",
    "power_bi",
    "descriptive",
    "predictive",
    "product_analytics",
    "data_viz",
  ],
  ai_ml: [
    "ml",
    "dl",
    "python_ml",
    "stats_ml",
    "maths_ml",
    "nlp",
    "genai",
    "agents",
    "mlops",
    "ml_design",
  ],
};
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const rank = (text: string) => createHash("sha256").update(text).digest().readUInt32BE(0);
const LEVEL = { easy: 1, medium: 2, hard: 3 } as const;

const { loadFoundryCards } = (await import(at("../dist/foundry/index.js"))) as {
  loadFoundryCards: (
    course: DeskCourseId,
  ) => Promise<{ id: string; title: string; difficulty: keyof typeof LEVEL; pattern: string }[]>;
};
const short = (text: string) => {
  const plain = text.replace(/`/g, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  return plain.length > 130 ? `${plain.slice(0, 127).replace(/\s+\S*$/, "")}…` : plain;
};

async function entriesOf(course: DeskCourseId) {
  const problems: Entry[] = [];
  const seen = new Set<string>();
  const inModules = new Set(
    DESK_COURSES.filter((entry) => entry.id === course)
      .flatMap((entry) => entry.levels.flatMap((level) => level.modules))
      .flatMap((module) => module.taskIds),
  );
  const own = [
    ...BANK_CARDS.filter((card) => card.course === course),
    ...DESK_TASK_CARDS.filter((card) => inModules.has(card.id)),
  ];
  for (const card of [
    ...own.map((entry) => ({ ...entry, pattern: entry.tags?.[0] ?? entry.id })),
    ...(await loadFoundryCards(course).catch(() => [])),
  ]) {
    if (!card.difficulty || seen.has(card.id)) continue;
    seen.add(card.id);
    problems.push({
      row: ["p", card.id, card.title, course, card.difficulty],
      idea: card.pattern,
      level: LEVEL[card.difficulty],
    });
  }
  const fixes: Entry[] = (await loadFixes(course)).map((fix) => ({
    row: ["f", fix.id, fix.title, course, fix.kind],
    idea: fix.title,
    level: { predict: 1, choose: 1, write: 2, repair: 3 }[fix.kind],
  }));
  const texts = new Set<string>();
  const questions: Entry[] = (await courseQuestions(course)).flatMap(
    ({ id, module, block }): Entry[] => {
      const text = short(block.type === "check" ? block.question : block.question);
      if (texts.has(text)) return [];
      texts.add(text);
      return [
        {
          row: ["q", id, text, course, block.type === "check" ? "choice" : "written"],
          idea: String(module),
          level: block.type === "check" ? (module <= 3 ? 1 : 2) : 3,
        },
      ];
    },
  );
  return { problems, fixes, questions };
}

const tracks = Object.keys(SUBJECTS) as DeskTrackId[];
for (const track of tracks) {
  const subjects = SUBJECTS[track].filter((id) => DESK_COURSES_INFO[id]);
  const all = new Map(
    await Promise.all(subjects.map(async (id) => [id, await entriesOf(id)] as const)),
  );
  const used = new Set<string>();
  const made = PLANS.map((plan) => {
    const rows = new Map<DeskCourseId, Row[]>(subjects.map((id) => [id, []]));
    const ideas = new Map<string, number>();
    const draw = (what: "problems" | "fixes" | "questions", many: number) => {
      let left = many;
      for (let round = 0; left > 0 && round < 40; round++) {
        let found = false;
        for (const subject of subjects) {
          if (left === 0) break;
          const pool = (all.get(subject)?.[what] ?? []).filter((entry) => !used.has(entry.row[1]));
          const cost = (entry: Entry) =>
            Math.abs(entry.level - plan.level) * 2 +
            (ideas.get(`${subject}:${entry.idea}`) ?? 0) * 3 +
            rank(`${plan.id}:${entry.row[1]}`) / 2 ** 33;
          const [best] = pool.sort((a, b) => cost(a) - cost(b));
          if (!best) continue;
          found = true;
          left -= 1;
          used.add(best.row[1]);
          ideas.set(`${subject}:${best.idea}`, (ideas.get(`${subject}:${best.idea}`) ?? 0) + 1);
          rows.get(subject)?.push(best.row);
        }
        if (!found) break;
      }
      return many - left;
    };
    const problems = draw("problems", plan.kind === "placement" ? 48 : 42);
    const fixes = draw("fixes", 36);
    draw("questions", 126 - problems - fixes);
    const { level: _level, ...rest } = plan;
    return { ...rest, rows: [...rows.values()].flat() };
  });
  for (const sheet of made)
    if (sheet.rows.length < 100)
      throw new Error(`${track}, ${sheet.id}: only ${String(sheet.rows.length)}`);
  console.log(track, made.map((sheet) => sheet.rows.length).join(" "));
  writeFileSync(
    at(`../src/desk/series/data/${track}.ts`),
    `import type { SeriesFile } from "../index.js";

/** Written by \`pnpm gen:series\`: don't edit. */
// prettier-ignore
export const SERIES: SeriesFile["SERIES"] = [
${made
  .map(
    ({ rows, ...rest }) =>
      `  { ...${JSON.stringify(rest)}, rows: [\n${rows.map((row) => `    ${JSON.stringify(row)},`).join("\n")}\n  ] },`,
  )
  .join("\n")}
];
`,
  );
}
const load = `import type { DeskTrackId } from "@witness/shared";
import type { SeriesFile } from "../index.js";

/** Written by \`pnpm gen:series\`: don't edit. */
export const SERIES_FILES: Record<DeskTrackId, () => Promise<SeriesFile>> = {
${tracks.map((track) => `  ${track}: () => import("./${track}.js"),`).join("\n")}
};
`;
const target = at("../src/desk/series/data/load.ts");
if (!existsSync(target) || readFileSync(target, "utf8") !== load) writeFileSync(target, load);
