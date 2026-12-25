import {
  DESK_COURSE_IDS,
  pythonLiteral,
  solveCall,
  solveStarter,
  type Block,
  type DeskCourseId,
  type Difficulty,
  type SolveCase,
  type SolveFn,
  type Task,
} from "@witness/shared";

/** The half of the foundry a browser may read: what a problem says, never its hidden tests. */

/** A problem as a list shows it. */
export type FoundryCard = {
  id: string;
  title: string;
  course: DeskCourseId;
  difficulty: Difficulty;
  tags: string[];
  /** The idea behind it, which many problems share: “Two sorted lists”. */
  pattern: string;
};

/** What a student sees of one problem, as it's stored. */
export type PublicRow = {
  slug: string;
  title: string;
  level: Difficulty;
  tags: string[];
  text: string[];
  limits: string[];
  hints: Task["hints"];
  fn: SolveFn;
  cases: SolveCase[];
};

/** A course as ids write it, which know no underscore: `dsa-arrays`. */
export const courseKey = (course: DeskCourseId) => course.replaceAll("_", "-");
// Longest first, so that `ml-design-x` isn't taken for a problem of `ml`.
const BY_KEY = DESK_COURSE_IDS.map((course) => [courseKey(course), course] as const).sort(
  (a, b) => b[0].length - a[0].length,
);
export const courseOfKey = (key: string) => BY_KEY.find(([entry]) => entry === key)?.[1];

/** `pf-dsa-arrays-arr-prefix-sum`: the course is in the id, so one download finds the problem. */
export const foundryId = (course: DeskCourseId, slug: string) => `pf-${courseKey(course)}-${slug}`;
export function readFoundryId(id: string): { course: DeskCourseId; slug: string } | null {
  if (!id.startsWith("pf-")) return null;
  const rest = id.slice(3);
  const found = BY_KEY.find(([key]) => rest.startsWith(`${key}-`));
  return found ? { course: found[1], slug: rest.slice(found[0].length + 1) } : null;
}

/** Which of a course's downloads a problem is in. */
export function packOf(slug: string, packs: number): number {
  let hash = 7;
  for (const letter of slug) hash = (hash * 31 + letter.charCodeAt(0)) >>> 0;
  return hash % packs;
}

const SAY: Record<string, string> = {
  list: "The list arrives as its first node; examples write it as an array.",
  tree: "The tree arrives as its root; examples write it row by row, with `null` for a missing child.",
};

/** A stored row as a task, like any other in the workspace. */
export function taskOf(id: string, row: PublicRow): Task {
  const kinds = [...new Set([...row.fn.params.map(([, type]) => type), row.fn.returns])];
  const statement: Block[] = [
    ...row.text.map((text): Block => ({ type: "p", text })),
    ...kinds.flatMap((type): Block[] => (SAY[type] ? [{ type: "p", text: SAY[type] }] : [])),
    { type: "h", text: "Limits" },
    { type: "list", items: row.limits },
  ];
  return {
    id,
    moduleId: "ai-bank",
    difficulty: row.level,
    title: row.title,
    language: "python",
    statement,
    examples: row.cases.map(({ args, expected }) => ({
      input: solveCall(row.fn, args),
      output: pythonLiteral(expected),
    })),
    starter: solveStarter(row.fn, "python"),
    visibleChecks: [],
    hints: row.hints,
    flowchartRequired: false,
    tags: row.tags,
    solve: { fn: row.fn, cases: row.cases },
  };
}
