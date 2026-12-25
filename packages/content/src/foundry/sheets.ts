import type { DeskCourseId, Difficulty } from "@witness/shared";
import { DSA_COMPANIES, type TargetCompany } from "../desk/companies.js";
import { Rng } from "./kit.js";
import type { FoundryCard } from "./public.js";

/**
 * Practice sheets of the DSA track: a chosen way through the bank for a level or a company. A sheet
 * says how much of each course it takes and how hard; the problems are then drawn so that every
 * idea comes up once before any comes up twice. Only the weights are ours to judge: they follow
 * what each kind of employer is known for in public, and no sheet claims to hold a real question.
 */
export type SheetGroup = "level" | CompanyGroup;
type CompanyGroup = "product" | "bank" | "service" | "extra";
type Weights = Partial<Record<DeskCourseId, number>>;
export type SheetPlan = {
  id: string;
  title: string;
  group: SheetGroup;
  about: string;
  /** What it leans towards, as its card shows it. */
  focus: [string, string, string];
  size: number;
  /** How many of a hundred are easy, medium and hard. */
  mix: [easy: number, medium: number, hard: number];
  weights: Weights;
};

const FIRST: Weights = {
  dsa_basics: 5,
  dsa_arrays: 6,
  dsa_strings: 5,
  dsa_hashing: 4,
  dsa_search: 3,
  dsa_pointers: 2,
  dsa_lists: 2,
  dsa_stacks: 2,
};
const WHOLE: Weights = {
  dsa_arrays: 5,
  dsa_strings: 4,
  dsa_hashing: 4,
  dsa_pointers: 4,
  dsa_search: 4,
  dsa_lists: 3,
  dsa_stacks: 3,
  dsa_recursion: 3,
  dsa_trees: 5,
  dsa_heaps: 2,
  dsa_greedy: 2,
  dsa_graphs: 4,
  dsa_dp: 5,
  dsa_advanced: 1,
  dsa_bits: 1,
};
const LATE: Weights = {
  ...WHOLE,
  dsa_arrays: 3,
  dsa_strings: 2,
  dsa_lists: 2,
  dsa_graphs: 6,
  dsa_dp: 6,
  dsa_heaps: 4,
  dsa_advanced: 5,
};

const LEVELS: SheetPlan[] = [
  {
    id: "intern",
    title: "Internship",
    group: "level",
    about:
      "Second and third year students. Loops, lists and texts until they're easy, then the first tricks.",
    focus: ["Arrays", "Strings", "Hashing"],
    size: 100,
    mix: [65, 35, 0],
    weights: { ...FIRST, dsa_trees: 1, dsa_recursion: 2 },
  },
  {
    id: "placement",
    title: "Campus Placement",
    group: "level",
    about: "Final year. Every topic a campus round may touch, at the level it's usually asked.",
    focus: ["All topics", "Trees", "First DP"],
    size: 180,
    mix: [40, 55, 5],
    weights: { ...WHOLE, dsa_basics: 2 },
  },
  {
    id: "sde-1",
    title: "SDE 1",
    group: "level",
    about: "Your first job or your first switch. Mostly mediums, solved in half an hour each.",
    focus: ["Windows", "Trees", "Graphs"],
    size: 160,
    mix: [22, 68, 10],
    weights: WHOLE,
  },
  {
    id: "sde-2",
    title: "SDE 2",
    group: "level",
    about: "Two to five years in. Harder mediums, with the follow-up already in mind.",
    focus: ["Graphs", "DP", "Heaps"],
    size: 140,
    mix: [8, 72, 20],
    weights: LATE,
  },
  {
    id: "senior",
    title: "Senior and Staff",
    group: "level",
    about: "Fewer problems, all worth talking about: structures you design and tables you defend.",
    focus: ["Structures", "Hard DP", "Paths"],
    size: 110,
    mix: [0, 62, 38],
    weights: { ...LATE, dsa_advanced: 8, dsa_strings: 1, dsa_lists: 1 },
  },
];

/** What each company's sheet leans towards, on top of its group's usual mix. */
const LEANS: Record<string, { focus: SheetPlan["focus"]; more: Weights }> = {
  google: { focus: ["Graphs", "DP", "Search"], more: { dsa_graphs: 10, dsa_dp: 9, dsa_search: 7 } },
  amazon: {
    focus: ["Trees", "Heaps", "Grids"],
    more: { dsa_trees: 10, dsa_heaps: 7, dsa_graphs: 7 },
  },
  microsoft: {
    focus: ["Lists", "Trees", "Strings"],
    more: { dsa_lists: 9, dsa_trees: 8, dsa_strings: 7 },
  },
  meta: {
    focus: ["Windows", "Trees", "Arrays"],
    more: { dsa_pointers: 11, dsa_trees: 9, dsa_arrays: 8 },
  },
  apple: {
    focus: ["Arrays", "Hashing", "Lists"],
    more: { dsa_arrays: 9, dsa_hashing: 8, dsa_lists: 6 },
  },
  netflix: {
    focus: ["Structures", "Heaps", "Graphs"],
    more: { dsa_advanced: 9, dsa_heaps: 7, dsa_graphs: 7 },
  },
  adobe: { focus: ["Strings", "DP", "Bits"], more: { dsa_strings: 9, dsa_dp: 7, dsa_bits: 5 } },
  jpmorgan: {
    focus: ["Hashing", "Strings", "Greedy"],
    more: { dsa_hashing: 9, dsa_strings: 7, dsa_greedy: 6 },
  },
  goldman: { focus: ["Arrays", "Heaps", "DP"], more: { dsa_arrays: 9, dsa_heaps: 8, dsa_dp: 7 } },
  "morgan-stanley": {
    focus: ["Lists", "Search", "Trees"],
    more: { dsa_lists: 8, dsa_search: 8, dsa_trees: 7 },
  },
  deutsche: {
    focus: ["Stacks", "Hashing", "Arrays"],
    more: { dsa_stacks: 8, dsa_hashing: 8, dsa_arrays: 7 },
  },
  barclays: {
    focus: ["Strings", "Search", "Pointers"],
    more: { dsa_strings: 9, dsa_search: 7, dsa_pointers: 6 },
  },
  tcs: { focus: ["Numbers", "Arrays", "Strings"], more: { dsa_basics: 10, dsa_arrays: 8 } },
  infosys: { focus: ["Arrays", "DP", "Greedy"], more: { dsa_arrays: 8, dsa_dp: 5, dsa_greedy: 5 } },
  wipro: {
    focus: ["Numbers", "Strings", "Sorting"],
    more: { dsa_basics: 8, dsa_strings: 8, dsa_search: 6 },
  },
  accenture: {
    focus: ["Strings", "Arrays", "Bits"],
    more: { dsa_strings: 9, dsa_arrays: 7, dsa_bits: 3 },
  },
  cognizant: {
    focus: ["Arrays", "Numbers", "Lists"],
    more: { dsa_arrays: 9, dsa_basics: 7, dsa_lists: 4 },
  },
};
const GROUPS: Record<
  "product" | "bank" | "service",
  Pick<SheetPlan, "size" | "mix" | "weights"> & { about: (name: string) => string }
> = {
  product: {
    size: 150,
    mix: [15, 70, 15],
    weights: WHOLE,
    about: (name) =>
      `Mediums with a follow-up, the way product companies such as ${name} run their coding rounds.`,
  },
  bank: {
    size: 120,
    mix: [32, 62, 6],
    weights: { ...WHOLE, dsa_advanced: 0, dsa_graphs: 2 },
    about: (name) =>
      `Correct first, then fast: the balance technology teams at banks such as ${name} look for.`,
  },
  service: {
    size: 110,
    mix: [66, 34, 0],
    weights: FIRST,
    about: (name) =>
      `Clean basics on a clock, as in the large campus drives of companies such as ${name}.`,
  },
};
const forCompany = ({ id, name, group }: TargetCompany): SheetPlan[] => {
  const lean = LEANS[id];
  if (!lean || !(group === "product" || group === "bank" || group === "service")) return [];
  const { about, weights, ...rest } = GROUPS[group];
  return [
    {
      id,
      title: name,
      group,
      about: about(name),
      focus: lean.focus,
      ...rest,
      weights: { ...weights, ...lean.more },
    },
  ];
};

const EXTRA: SheetPlan[] = [
  {
    id: "product-core",
    title: "Product Companies: The Core",
    group: "extra",
    about: "Not sure which product company yet? The ideas that come up at nearly all of them.",
    focus: ["All topics", "Mediums", "Follow-ups"],
    size: 200,
    mix: [18, 70, 12],
    weights: WHOLE,
  },
  {
    id: "service-core",
    title: "Service Companies: The Core",
    group: "extra",
    about: "One sheet for every mass drive: numbers, texts, lists and a little sorting.",
    focus: ["Numbers", "Strings", "Arrays"],
    size: 150,
    mix: [70, 30, 0],
    weights: { ...FIRST, dsa_basics: 7 },
  },
];

/** Every sheet, levels first. */
export const SHEET_PLANS: readonly SheetPlan[] = [
  ...LEVELS,
  ...DSA_COMPANIES.flatMap(forCompany),
  ...EXTRA,
];
export const sheetPlan = (id: string) => SHEET_PLANS.find((plan) => plan.id === id);

/** Shares of a whole number that add up to it exactly. */
function shares(total: number, weights: number[]): number[] {
  const all = weights.reduce((a, b) => a + b, 0);
  const exact = weights.map((weight) => (total * weight) / all);
  const out = exact.map(Math.floor);
  const order = exact.map((value, i) => [value % 1, i] as const).sort((a, b) => b[0] - a[0]);
  let left = total - out.reduce((a, b) => a + b, 0);
  for (const [, i] of order) {
    if (left <= 0) break;
    out[i] = (out[i] ?? 0) + 1;
    left -= 1;
  }
  return out;
}

/** The problems of a sheet, course by course, each idea once before any comes twice. */
export function drawSheet(
  plan: SheetPlan,
  cardsOf: (course: DeskCourseId) => readonly FoundryCard[],
): string[] {
  const rng = new Rng(`sheet-${plan.id}`);
  const courses = (Object.keys(plan.weights) as DeskCourseId[]).filter((id) => plan.weights[id]);
  const counts = shares(
    plan.size,
    courses.map((id) => plan.weights[id] ?? 0),
  );
  return courses.flatMap((course, i) => {
    const cards = cardsOf(course);
    const wanted = shares(counts[i] ?? 0, plan.mix);
    return (["easy", "medium", "hard"] as Difficulty[]).flatMap((level, at) => {
      const patterns = new Map<string, string[]>();
      for (const card of cards)
        if (card.difficulty === level)
          patterns.set(card.pattern, [...(patterns.get(card.pattern) ?? []), card.id]);
      const piles = [...patterns.values()]
        .map((ids) => ({ ids, at: rng.next() }))
        .sort((a, b) => a.at - b.at)
        .map(({ ids }) => ids);
      const out: string[] = [];
      while (out.length < (wanted[at] ?? 0) && piles.some((ids) => ids.length))
        for (const ids of piles) {
          if (out.length >= (wanted[at] ?? 0)) break;
          const [id] = ids.splice(Math.floor(rng.next() * ids.length), 1);
          if (id) out.push(id);
        }
      return out;
    });
  });
}
