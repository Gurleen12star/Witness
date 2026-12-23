import { ROLE_PATHS, SIM_CARDS, type AiTrackState } from "@witness/content";
import type { SimRoleId } from "@witness/shared";
import type { SimResult } from "../sim/scores";
import { courseById, courseProgress, doneSets } from "./model";

export type ReadyPart = {
  id: "learn" | "lab" | "rounds" | "talk";
  label: string;
  points: number;
  max: number;
  note: string;
};
export type Ready = { total: number; parts: ReadyPart[]; word: string };

const WORDS: [number, string][] = [
  [80, "Ready to apply"],
  [55, "Nearly there"],
  [25, "On the way"],
  [0, "Just starting"],
];

/** How many timed rounds count: the best ones. */
const COUNTED = 5;

/**
 * How ready a student is for a role, out of 100. Timed rounds weigh the most because they're the
 * closest to the real thing; practice rounds never count. The best five count, and one that hasn't
 * been taken is 0, so one good round can't make the score and nobody has to take them all.
 */
export function readyFor(
  role: SimRoleId,
  state: AiTrackState,
  results: Record<string, SimResult>,
  said: readonly string[],
): Ready {
  const path = ROLE_PATHS[role];
  const done = doneSets(state);
  const courses = [...new Set(path.steps.flatMap((step) => step.courses))].flatMap((id) => {
    const course = courseById(id);
    const progress = course ? courseProgress(course, done) : null;
    return progress && progress.total > 0 ? [progress] : [];
  });
  const learned = courses.length
    ? courses.reduce((sum, course) => sum + course.share, 0) / courses.length
    : 0;
  const labs = [...new Set(path.steps.flatMap((step) => step.labs))];
  const labsDone = labs.filter((id) => state.progress.labs.includes(id)).length;
  const rounds = SIM_CARDS.filter((card) => card.role === role);
  const counted = Math.min(COUNTED, rounds.length);
  const best = rounds
    .map((card) => Math.max(0, results[card.id]?.best ?? 0))
    .sort((a, b) => b - a)
    .slice(0, counted);
  const taken = rounds.filter((card) => (results[card.id]?.best ?? -1) >= 0).length;
  const talked = path.final.filter((_, i) => said.includes(`${role}-${i}`)).length;
  const finished = courses.filter((course) => course.share === 1).length;

  const parts: ReadyPart[] = [
    {
      id: "rounds",
      label: "Timed rounds",
      points: rounds.length
        ? Math.round((45 * best.reduce((sum, n) => sum + n, 0)) / (100 * counted))
        : 0,
      max: 45,
      note: `${taken} taken against the clock. Your best ${counted} count`,
    },
    {
      id: "learn",
      label: "Courses of the path",
      points: Math.round(35 * learned),
      max: 35,
      note: `${finished} of ${courses.length} finished`,
    },
    {
      id: "lab",
      label: "Lab modules",
      points: labs.length ? Math.round((10 * labsDone) / labs.length) : 10,
      max: 10,
      note: labs.length ? `${labsDone} of ${labs.length} done` : "None needed",
    },
    {
      id: "talk",
      label: "Final questions",
      points: Math.round((10 * talked) / path.final.length),
      max: 10,
      note: `${talked} of ${path.final.length} you can answer aloud`,
    },
  ];
  const total = parts.reduce((sum, part) => sum + part.points, 0);
  return { total, parts, word: WORDS.find(([min]) => total >= min)?.[1] ?? "Just starting" };
}

/** The role in Hiring that's closest to the one chosen in the questionnaire. */
export const PLAN_ROLE: Record<string, SimRoleId> = {
  ai_engineer: "ai_engineer",
  ml_engineer: "ml_engineer",
  applied_scientist: "research_engineer",
  data_scientist: "data_scientist",
  data_analyst: "data_analyst",
  mlops_engineer: "mlops_engineer",
  nlp_engineer: "llm_engineer",
  cv_engineer: "dl_engineer",
  genai_engineer: "agent_developer",
  research_engineer: "research_engineer",
  data_engineer: "data_engineer",
  llm_engineer: "llm_engineer",
  dl_engineer: "dl_engineer",
  agent_developer: "agent_developer",
  ai_quality: "ai_quality",
  ai_product_manager: "ai_product_manager",
};
