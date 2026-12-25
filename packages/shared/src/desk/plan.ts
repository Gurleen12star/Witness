import { DESK_COURSES_INFO, prerequisitesOf, type DeskCourseId } from "./courses.js";
import {
  COMPANY_FOCUS,
  DESK_ONBOARDING_VERSION,
  DESK_ROLES,
  KNOWN_COURSE,
  type DeskAnswers,
  type DeskDeadline,
  type DeskHours,
  type DeskRole,
} from "./questionnaire.js";
import type { DeskTrackId } from "./tracks.js";

/* -------------------------------------------------------------------------------- The plan */

/** The courses each role's path is made of, in order. Prerequisites are added when missing. */
const PATHS: Partial<Record<DeskRole, DeskCourseId[]>> = {
  ai_engineer: [
    "python_ml",
    "maths_ml",
    "stats_ml",
    "data_analysis",
    "ml",
    "dl",
    "nlp",
    "genai",
    "agents",
    "mlops",
  ],
  ml_engineer: ["python_ml", "maths_ml", "stats_ml", "data_analysis", "ml", "dl", "mlops"],
  applied_scientist: [
    "python_ml",
    "maths_ml",
    "stats_ml",
    "data_analysis",
    "ml",
    "dl",
    "nlp",
    "cv",
  ],
  data_scientist: [
    "python_ml",
    "stats_ml",
    "sql_ds",
    "data_analysis",
    "data_viz",
    "maths_ml",
    "ml",
    "time_series",
  ],
  data_analyst: [
    "excel",
    "sql_ds",
    "descriptive",
    "power_bi",
    "python_ml",
    "stats_ml",
    "data_analysis",
    "data_viz",
    "predictive",
  ],
  business_analyst: ["excel", "sql_ds", "descriptive", "power_bi", "product_analytics"],
  bi_developer: ["excel", "sql_ds", "descriptive", "power_bi", "data_eng"],
  product_analyst: [
    "excel",
    "sql_ds",
    "descriptive",
    "product_analytics",
    "python_ml",
    "stats_ml",
    "predictive",
  ],
  architect: ["cn", "os", "dbms", "oop", "sys_design"],
  quant_trader: ["hft_markets", "hft_mental", "hft_prob", "hft_stats", "hft_options"],
  quant_researcher: ["hft_markets", "hft_prob", "python_ml", "hft_stats", "hft_options"],
  quant_developer: ["hft_markets", "hft_prob", "hft_cpp", "hft_stats", "hft_lowlat"],
  hft_engineer: ["hft_markets", "hft_cpp", "hft_lowlat", "hft_systems"],
  mlops_engineer: [
    "python_ml",
    "maths_ml",
    "stats_ml",
    "data_analysis",
    "ml",
    "mlops",
    "dl",
    "nlp",
    "genai",
    "agents",
  ],
  nlp_engineer: ["python_ml", "maths_ml", "stats_ml", "data_analysis", "ml", "dl", "nlp", "genai"],
  cv_engineer: ["python_ml", "maths_ml", "stats_ml", "data_analysis", "ml", "dl", "cv"],
  genai_engineer: [
    "python_ml",
    "maths_ml",
    "stats_ml",
    "data_analysis",
    "ml",
    "dl",
    "nlp",
    "genai",
    "agents",
  ],
  research_engineer: [
    "python_ml",
    "maths_ml",
    "stats_ml",
    "data_analysis",
    "ml",
    "dl",
    "nlp",
    "rl",
  ],
  agent_developer: [
    "python_ml",
    "maths_ml",
    "stats_ml",
    "data_analysis",
    "ml",
    "dl",
    "nlp",
    "genai",
    "agents",
    "llm_eval",
    "ai_safety",
  ],
  dl_engineer: [
    "python_ml",
    "maths_ml",
    "stats_ml",
    "data_analysis",
    "ml",
    "dl",
    "cv",
    "nlp",
    "mlops",
    "dl_ops",
  ],
  data_engineer: ["python_ml", "sql_ds", "data_analysis", "data_eng"],
  ai_quality: [
    "python_ml",
    "maths_ml",
    "stats_ml",
    "data_analysis",
    "ml",
    "dl",
    "nlp",
    "genai",
    "llm_eval",
    "ai_safety",
  ],
  ai_product_manager: ["python_ml", "stats_ml", "sql_ds", "ai_pm"],
  not_sure: ["python_ml", "maths_ml", "stats_ml", "data_analysis", "ml", "dl"],
};

const DSA_CORE: DeskCourseId[] = [
  "dsa_basics",
  "dsa_arrays",
  "dsa_hashing",
  "dsa_strings",
  "dsa_pointers",
  "dsa_search",
  "dsa_lists",
  "dsa_stacks",
  "dsa_recursion",
  "dsa_trees",
];
const DSA_FULL: DeskCourseId[] = [...DSA_CORE, "dsa_heaps", "dsa_greedy", "dsa_graphs", "dsa_dp"];

/** Paths that depend on the track as well as the role: an SDE 1 needs both DSA and fundamentals. */
const TRACK_PATHS: Partial<Record<DeskTrackId, Partial<Record<DeskRole, DeskCourseId[]>>>> = {
  dsa: {
    sde_intern: DSA_CORE,
    sde_1: DSA_FULL,
    sde_2: [...DSA_FULL, "dsa_advanced"],
    sde_senior: [...DSA_FULL, "dsa_advanced", "dsa_bits"],
    not_sure: DSA_FULL,
  },
  fundamentals: {
    sde_intern: ["oop", "os", "dbms", "cn"],
    sde_1: ["oop", "os", "dbms", "cn", "sys_design"],
    sde_2: ["oop", "dbms", "os", "cn", "sys_design"],
    sde_senior: ["cn", "dbms", "sys_design", "oop", "os"],
    not_sure: ["oop", "os", "dbms", "cn", "sys_design"],
  },
  data_science: {
    not_sure: ["excel", "sql_ds", "descriptive", "power_bi", "python_ml", "stats_ml"],
  },
  hft: { not_sure: ["hft_markets", "hft_mental", "hft_prob", "hft_cpp"] },
};

/** The courses that lead to a role on a track, in order. */
export const pathFor = (track: DeskTrackId, role: DeskRole): DeskCourseId[] =>
  TRACK_PATHS[track]?.[role] ?? PATHS[role] ?? TRACK_PATHS[track]?.not_sure ?? PATHS.not_sure ?? [];

/** The first steps for someone who has never coded, on each track that needs code from the start. */
const FROM_ZERO: Partial<Record<DeskTrackId, DeskCourseId[]>> = {
  ai_ml: ["python_zero", "dev_tools"],
  data_science: ["python_zero"],
  dsa: ["python_zero"],
};

export type DeskPace = "full" | "check" | "refresher";

export type DeskPlanCourse = {
  id: DeskCourseId;
  title: string;
  pace: DeskPace;
  hours: number;
  /** Why it's in the plan, in a few words. */
  reason: string;
};

export type DeskPlan = {
  version: number;
  track: DeskTrackId;
  role: DeskRole;
  courses: DeskPlanCourse[];
  /** The course where learning starts: the first that isn't a check. */
  startCourse: DeskCourseId;
  hoursPerWeek: number;
  totalHours: number;
  weeks: number;
  deadlineWeeks: number | null;
  pace: { status: "no_deadline" | "on_track" } | { status: "tight"; hoursNeeded: number };
  /** Off-platform tasks (Colab, Kaggle) are in the plan only with free GPU access or better. */
  gpuTasks: boolean;
};

const HOURS_PER_WEEK: Record<DeskHours, number> = { h3: 3, h6: 6, h10: 10, h15: 15, h25: 25 };
const DEADLINE_WEEKS: Record<DeskDeadline, number | null> = {
  m1: 4,
  m3: 13,
  m6: 26,
  m12: 52,
  none: null,
};

const hoursAt = (pace: DeskPace, full: number) =>
  pace === "full" ? full : pace === "refresher" ? Math.max(2, Math.round(full * 0.2)) : 1;

/** Puts courses in an order where everything comes after what it needs. */
export function orderCourses(courses: readonly DeskCourseId[]): DeskCourseId[] {
  const wanted = new Set(courses);
  const out: DeskCourseId[] = [];
  const placed = new Set<DeskCourseId>();
  const place = (id: DeskCourseId) => {
    if (placed.has(id)) return;
    for (const need of DESK_COURSES_INFO[id].needs) if (wanted.has(need)) place(need);
    placed.add(id);
    out.push(id);
  };
  for (const id of courses) place(id);
  return out;
}

/** The groundwork courses a confident student only needs a refresher of. */
const FOUNDATIONS = new Set<DeskCourseId>([
  "python_ml",
  "maths_ml",
  "stats_ml",
  "data_analysis",
  "sql_ds",
]);

/** Builds the plan from complete answers. Pure: the same answers always give the same plan. */
export function buildDeskPlan(answers: DeskAnswers): DeskPlan {
  const known = new Set(answers.knows.flatMap((know) => KNOWN_COURSE[know]));
  const path = pathFor(answers.track, answers.role);
  let chosen: DeskCourseId[];
  const reasons = new Map<DeskCourseId, string>();
  if (answers.start === "custom" && answers.custom?.length) {
    chosen = [...answers.custom];
    for (const id of chosen) reasons.set(id, "You chose it");
  } else if (answers.start === "course" && answers.startCourse) {
    const target = answers.startCourse;
    const rest = path.filter((id) => !prerequisitesOf(target).includes(id));
    const after = rest.slice(Math.max(0, rest.indexOf(target)));
    chosen = [...prerequisitesOf(target), ...(after.includes(target) ? after : [target, ...after])];
    reasons.set(target, "Where you chose to start");
  } else if (answers.start === "witness") {
    // Witness chooses: the role's path, then what the student's companies and goals lean on.
    chosen = [...path];
    for (const company of answers.companies)
      for (const id of COMPANY_FOCUS[company] ?? [])
        if (!chosen.includes(id)) {
          chosen.push(id);
          reasons.set(id, "Your target companies use it");
        }
    if (answers.goals.includes("higher_studies") && answers.track === "ai_ml")
      for (const id of ["maths_ml", "stats_ml", "dl"] as const)
        if (!chosen.includes(id)) chosen.push(id);
    if (
      answers.goals.includes("projects") &&
      answers.track === "ai_ml" &&
      !chosen.includes("mlops")
    ) {
      chosen.push("mlops");
      reasons.set("mlops", "To deploy what you build");
    }
  } else {
    chosen = [...path];
  }
  if (
    answers.goals.includes("gate") &&
    (answers.track === "ai_ml" || answers.track === "data_science")
  )
    for (const id of ["maths_ml", "stats_ml", "ml", "dl"] as const) chosen.push(id);

  // Someone who has never coded starts at the very first line, not at "Python for data".
  const zero = FROM_ZERO[answers.track] ?? [];
  if (
    answers.level === "new" &&
    answers.start !== "custom" &&
    !known.has("python_ml") &&
    zero.length
  ) {
    const first = chosen.filter((id) => id === "excel" || id === "sql_ds" || id === "descriptive");
    chosen = [...first, ...zero, ...chosen.filter((id) => ![...zero, ...first].includes(id))];
    reasons.set("python_zero", "You're new to code, so we start at the first line");
    reasons.set("dev_tools", "The tools every developer uses");
  }

  // Anything a chosen course needs comes too, before it.
  const all = new Set<DeskCourseId>();
  for (const id of chosen) {
    for (const need of prerequisitesOf(id)) {
      if (!all.has(need) && !chosen.includes(need))
        reasons.set(need, `Needed for ${DESK_COURSES_INFO[id].title}`);
      all.add(need);
    }
    all.add(id);
  }
  const ordered = orderCourses([...all]);
  const startAt = answers.start === "course" ? answers.startCourse : undefined;
  const beforeStart = startAt ? new Set(prerequisitesOf(startAt)) : new Set<DeskCourseId>();

  const courses: DeskPlanCourse[] = ordered.map((id) => {
    const info = DESK_COURSES_INFO[id];
    let pace: DeskPace = "full";
    if (answers.start !== "beginning" && known.has(id)) pace = "check";
    else if (beforeStart.has(id)) pace = known.has(id) ? "check" : "refresher";
    else if (answers.start === "witness" && answers.level === "strong" && FOUNDATIONS.has(id))
      pace = "refresher";
    const reason =
      reasons.get(id) ??
      (pace === "check"
        ? "You know this: a short check"
        : pace === "refresher"
          ? "A short refresher first"
          : `Part of the ${DESK_ROLES.find((role) => role.id === answers.role)?.label ?? ""} path`.trim());
    const framework =
      answers.framework &&
      answers.framework !== "either" &&
      ["dl", "cv", "nlp", "genai"].includes(id)
        ? answers.framework === "pytorch"
          ? ", in PyTorch"
          : ", with Keras alongside"
        : "";
    return {
      id,
      title: info.title,
      pace,
      hours: hoursAt(pace, info.hours),
      reason: reason + framework,
    };
  });

  const start = courses.find((course) => course.pace !== "check") ?? courses[0];
  const hoursPerWeek = HOURS_PER_WEEK[answers.hours];
  const totalHours = courses.reduce((sum, course) => sum + course.hours, 0);
  const weeks = Math.max(1, Math.ceil(totalHours / hoursPerWeek));
  const deadlineWeeks = DEADLINE_WEEKS[answers.deadline];
  let pace: DeskPlan["pace"] = { status: "no_deadline" };
  if (deadlineWeeks !== null) {
    pace =
      weeks <= deadlineWeeks
        ? { status: "on_track" }
        : { status: "tight", hoursNeeded: Math.ceil(totalHours / deadlineWeeks) };
  }
  return {
    version: DESK_ONBOARDING_VERSION,
    track: answers.track,
    role: answers.role,
    courses,
    // A student who chose where to start begins there; what comes before is there to look up.
    startCourse: startAt ?? start?.id ?? path[0] ?? "python_ml",
    hoursPerWeek,
    totalHours,
    weeks,
    deadlineWeeks,
    pace,
    gpuTasks: answers.compute !== "laptop",
  };
}
