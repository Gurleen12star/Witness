import type { Choice } from "../onboarding.js";
import { isOption } from "../profile.js";
import { DESK_COURSE_IDS, isDeskCourseId, type DeskCourseId } from "./courses.js";
import { isDeskTrack, type DeskTrackId } from "./tracks.js";

/** A change to what a question means is a new version, so old answers are read as they were given. */
export const DESK_ONBOARDING_VERSION = 1;

/* ------------------------------------------------------------------------ The questionnaire */

export const DESK_GOALS = [
  {
    id: "internship",
    label: "Get an internship",
    description: "Be ready for the rounds an internship asks for.",
  },
  {
    id: "placement",
    label: "Get placed",
    description: "Campus or off-campus, from the online test to HR.",
  },
  {
    id: "company",
    label: "Crack a specific company",
    description: "Prepare for the companies you name below.",
  },
  {
    id: "gate",
    label: "GATE Data Science and AI",
    description: "The GATE DA paper's syllabus, mapped to practice.",
  },
  {
    id: "higher_studies",
    label: "Masters or PhD",
    description: "Theory depth, from-scratch implementations and papers.",
  },
  {
    id: "projects",
    label: "Build projects",
    description: "Portfolio projects you can demo and explain.",
  },
  {
    id: "contests",
    label: "Contests and ratings",
    description: "Faster and harder problems, against the clock.",
  },
  {
    id: "university",
    label: "My university course",
    description: "Keep up with your semester's syllabus and practicals.",
  },
  {
    id: "switch",
    label: "Switch careers",
    description: "From another field or role into this one.",
  },
] as const satisfies readonly Choice<string>[];

/** The goals that make sense on each track, in the order they're offered. */
export const GOALS_FOR: Record<DeskTrackId, readonly (typeof DESK_GOALS)[number]["id"][]> = {
  ai_ml: [
    "internship",
    "placement",
    "company",
    "gate",
    "higher_studies",
    "projects",
    "university",
    "switch",
  ],
  data_science: ["internship", "placement", "company", "projects", "university", "switch", "gate"],
  fundamentals: ["internship", "placement", "university", "higher_studies", "switch"],
  dsa: ["internship", "placement", "company", "contests", "university", "switch"],
  hft: ["internship", "placement", "company", "higher_studies", "projects", "switch"],
};

export const DESK_ROLES = [
  {
    id: "ai_engineer",
    label: "AI engineer",
    description: "Builds LLM apps, RAG and agents into products.",
    tracks: ["ai_ml"],
  },
  {
    id: "ml_engineer",
    label: "ML engineer",
    description: "Trains, ships and maintains models in production.",
    tracks: ["ai_ml"],
  },
  {
    id: "applied_scientist",
    label: "Applied scientist",
    description: "Designs and evaluates new models for real problems.",
    tracks: ["ai_ml"],
  },
  {
    id: "data_scientist",
    label: "Data scientist",
    description: "Finds answers in data and builds models to act on them.",
    tracks: ["data_science"],
  },
  {
    id: "data_analyst",
    label: "Data analyst",
    description: "SQL, dashboards and clear answers for the business.",
    tracks: ["data_science"],
  },
  {
    id: "mlops_engineer",
    label: "MLOps engineer",
    description: "Pipelines, serving, monitoring and the platform under models.",
    tracks: ["ai_ml"],
  },
  {
    id: "nlp_engineer",
    label: "NLP engineer",
    description: "Language models, search and text understanding.",
    tracks: ["ai_ml"],
  },
  {
    id: "cv_engineer",
    label: "Computer vision engineer",
    description: "Models that see: images, video and documents.",
    tracks: ["ai_ml"],
  },
  {
    id: "genai_engineer",
    label: "GenAI / LLM engineer",
    description: "Prompting, fine-tuning and evaluating large models.",
    tracks: ["ai_ml"],
  },
  {
    id: "research_engineer",
    label: "Research engineer",
    description: "Implements papers and runs experiments at scale.",
    tracks: ["ai_ml"],
  },
  {
    id: "agent_developer",
    label: "Agent and GenAI developer",
    description: "Builds agents that use tools, memory and human approval.",
    tracks: ["ai_ml"],
  },
  {
    id: "dl_engineer",
    label: "Deep learning engineer",
    description: "Trains and debugs networks for vision, speech and text.",
    tracks: ["ai_ml"],
  },
  {
    id: "data_engineer",
    label: "AI data engineer",
    description: "Pipelines and clean tables that models and RAG depend on.",
    tracks: ["data_science"],
  },
  {
    id: "ai_quality",
    label: "AI quality and safety",
    description: "Tests, red-teams and measures AI before users meet it.",
    tracks: ["ai_ml"],
  },
  {
    id: "ai_product_manager",
    label: "AI product manager",
    description: "Decides where AI helps, what good means and when to launch.",
    tracks: ["ai_ml"],
  },
  {
    id: "business_analyst",
    label: "Business analyst",
    description: "Turns a business question into numbers people act on.",
    tracks: ["data_science"],
  },
  {
    id: "bi_developer",
    label: "BI developer",
    description: "Data models, DAX and the dashboards a company runs on.",
    tracks: ["data_science"],
  },
  {
    id: "product_analyst",
    label: "Product analyst",
    description: "Funnels, retention and experiments for an app.",
    tracks: ["data_science"],
  },
  {
    id: "sde_intern",
    label: "SDE intern",
    description: "The basics, solid: easy and medium rounds, and clear explanations.",
    tracks: ["dsa", "fundamentals"],
  },
  {
    id: "sde_1",
    label: "SDE 1, new graduate",
    description: "Campus and off-campus rounds for your first full-time role.",
    tracks: ["dsa", "fundamentals"],
  },
  {
    id: "sde_2",
    label: "SDE 2",
    description: "Two to five years in: harder problems and your first design rounds.",
    tracks: ["dsa", "fundamentals"],
  },
  {
    id: "sde_senior",
    label: "Senior engineer",
    description: "Design and trade-offs count as much as code.",
    tracks: ["dsa", "fundamentals"],
  },
  {
    id: "architect",
    label: "Architect or CTO",
    description: "Whole systems, their cost, their failures and the people who run them.",
    tracks: ["fundamentals"],
  },
  {
    id: "quant_trader",
    label: "Quant trader",
    description: "Fast maths, probability, market games and decisions under pressure.",
    tracks: ["hft"],
  },
  {
    id: "quant_researcher",
    label: "Quant researcher",
    description: "Finds signals in data and proves they aren't luck.",
    tracks: ["hft"],
  },
  {
    id: "quant_developer",
    label: "Quant developer",
    description: "Builds the research tools and trading code between the two.",
    tracks: ["hft"],
  },
  {
    id: "hft_engineer",
    label: "Low-latency C++ engineer",
    description: "Feed handlers, order gateways and code measured in nanoseconds.",
    tracks: ["hft"],
  },
  {
    id: "not_sure",
    label: "Not sure yet",
    description: "We'll start broad and help you choose.",
    tracks: ["ai_ml", "data_science", "fundamentals", "dsa", "hft"],
  },
] as const satisfies readonly (Choice<string> & { tracks: DeskTrackId[] })[];

/** The roles a track prepares for. */
export const rolesFor = (track: DeskTrackId) =>
  DESK_ROLES.filter((role) => (role.tracks as readonly DeskTrackId[]).includes(track));

export const DESK_KNOWS = [
  {
    id: "python",
    label: "Python",
    description: "Functions, lists, dicts and classes without looking them up.",
  },
  {
    id: "maths",
    label: "Linear algebra and calculus",
    description: "Matrices, derivatives and gradients.",
  },
  {
    id: "statistics",
    label: "Probability and statistics",
    description: "Distributions, expectation and hypothesis tests.",
  },
  { id: "sql", label: "SQL", description: "Joins, GROUP BY and window functions." },
  {
    id: "data",
    label: "NumPy and pandas",
    description: "Cleaning and reshaping data comfortably.",
  },
  {
    id: "ml",
    label: "Classical ML",
    description: "Regression, trees, evaluation and scikit-learn.",
  },
  { id: "dl", label: "Deep learning", description: "Backprop, PyTorch, CNNs and training loops." },
  {
    id: "nlp",
    label: "NLP and transformers",
    description: "Embeddings, attention and language models.",
  },
  { id: "excel", label: "Excel", description: "Lookups, SUMIFS and pivot tables." },
  { id: "power_bi", label: "Power BI", description: "A star schema and a few DAX measures." },
  { id: "os", label: "Operating systems", description: "Scheduling, paging and deadlocks." },
  { id: "oop", label: "OOP", description: "The four pillars, and a class you designed." },
  { id: "cn", label: "Computer networks", description: "The layers, TCP and subnetting." },
  { id: "dbms", label: "DBMS", description: "Normal forms, joins and transactions." },
  { id: "arrays", label: "Arrays and strings", description: "Two pointers, windows and hashing." },
  {
    id: "lists",
    label: "Lists, stacks and queues",
    description: "You can reverse a list on paper.",
  },
  { id: "recursion", label: "Recursion", description: "Subsets and permutations without help." },
  { id: "trees", label: "Trees and heaps", description: "Every walk, and top K." },
  { id: "graphs", label: "Graphs", description: "BFS, DFS and shortest paths." },
  { id: "dp", label: "Dynamic programming", description: "Knapsack and edit distance." },
  { id: "cpp", label: "C++", description: "Pointers, RAII and the standard library." },
  { id: "probability", label: "Probability", description: "Bayes and expected value, quickly." },
  { id: "markets", label: "How markets work", description: "Order books, spreads and margins." },
] as const satisfies readonly Choice<string>[];

type KnowId = (typeof DESK_KNOWS)[number]["id"];
/** What each track asks about, so nobody is asked about NLP on the way to DSA. */
export const KNOWS_FOR: Record<DeskTrackId, readonly KnowId[]> = {
  ai_ml: ["python", "maths", "statistics", "sql", "data", "ml", "dl", "nlp"],
  data_science: ["excel", "sql", "python", "statistics", "data", "power_bi", "ml"],
  fundamentals: ["oop", "os", "dbms", "cn"],
  dsa: ["arrays", "lists", "recursion", "trees", "graphs", "dp"],
  hft: ["probability", "statistics", "markets", "cpp"],
};

/** Which course each "I already know this" lets a student skip to a short check. */
export const KNOWN_COURSE: Record<(typeof DESK_KNOWS)[number]["id"], DeskCourseId[]> = {
  python: ["python_ml"],
  maths: ["maths_ml"],
  statistics: ["stats_ml"],
  sql: ["sql_ds"],
  data: ["data_analysis"],
  ml: ["ml"],
  dl: ["dl"],
  nlp: ["nlp"],
  excel: ["excel"],
  power_bi: ["power_bi"],
  os: ["os"],
  oop: ["oop"],
  cn: ["cn"],
  dbms: ["dbms"],
  arrays: ["dsa_basics", "dsa_arrays", "dsa_strings", "dsa_hashing", "dsa_pointers"],
  lists: ["dsa_lists", "dsa_stacks"],
  recursion: ["dsa_recursion"],
  trees: ["dsa_trees", "dsa_heaps"],
  graphs: ["dsa_graphs"],
  dp: ["dsa_dp"],
  cpp: ["hft_cpp"],
  probability: ["hft_prob"],
  markets: ["hft_markets"],
};

export const DESK_STARTS = [
  {
    id: "witness",
    label: "Let Witness choose",
    description: "We build the roadmap from your goals, companies, level, timeline and stack.",
  },
  {
    id: "beginning",
    label: "From the beginning",
    description: "Every course in order, nothing assumed.",
  },
  {
    id: "known",
    label: "Skip what I know",
    description: "What you ticked above becomes a short check.",
  },
  {
    id: "course",
    label: "Straight to one course",
    description: "Start where you choose; we add short refreshers for anything it needs.",
  },
  {
    id: "custom",
    label: "Build my own track",
    description: "Pick the courses yourself; we put them in order and flag gaps.",
  },
] as const satisfies readonly Choice<string>[];

export const DESK_HOURS = [
  { id: "h3", label: "About 3 hours a week", description: "Half an hour most days." },
  { id: "h6", label: "About 6 hours a week", description: "An hour most days." },
  { id: "h10", label: "About 10 hours a week", description: "A serious side commitment." },
  { id: "h15", label: "About 15 hours a week", description: "Two hours most days." },
  { id: "h25", label: "25 hours or more", description: "Close to full time." },
] as const satisfies readonly Choice<string>[];

export const DESK_DEADLINES = [
  { id: "m1", label: "Within a month", description: "An interview or exam is close." },
  { id: "m3", label: "In about 3 months", description: "A season of placements or internships." },
  { id: "m6", label: "In about 6 months", description: "Enough time to go deep." },
  { id: "m12", label: "In a year", description: "The full track, properly." },
  { id: "none", label: "No deadline", description: "At my own pace." },
] as const satisfies readonly Choice<string>[];

export const DESK_STYLES = [
  {
    id: "logic_first",
    label: "Logic first",
    description: "Plan the idea and the steps, then write code.",
  },
  {
    id: "syntax_first",
    label: "Syntax first",
    description: "See the code pattern first, then use it.",
  },
  {
    id: "visual_first",
    label: "Visual first",
    description: "Pictures, sliders and graphs before the detail.",
  },
] as const satisfies readonly Choice<string>[];

/** The language a student solves in, asked where rounds let them choose. */
export const SOLVE_LANGUAGES = [
  { id: "python", label: "Python", description: "Shortest to write. Runs in your browser." },
  { id: "java", label: "Java", description: "The most common in Indian placement rounds." },
  { id: "cpp", label: "C++", description: "Fastest; what contests and trading firms expect." },
  { id: "javascript", label: "JavaScript", description: "Handy if you build for the web." },
] as const satisfies readonly Choice<string>[];
export type SolveLanguage = (typeof SOLVE_LANGUAGES)[number]["id"];

export const DESK_COMPUTE = [
  {
    id: "laptop",
    label: "Just my laptop",
    description: "Everything runs in your browser; GPU work becomes guided reading.",
  },
  {
    id: "colab",
    label: "Laptop plus free Colab or Kaggle",
    description: "Free GPU notebooks for training tasks.",
  },
  { id: "gpu", label: "My own GPU", description: "Run training locally as well." },
] as const satisfies readonly Choice<string>[];

export type DeskGoal = (typeof DESK_GOALS)[number]["id"];
export type DeskRole = (typeof DESK_ROLES)[number]["id"];
export type DeskKnow = (typeof DESK_KNOWS)[number]["id"];
export type DeskStart = (typeof DESK_STARTS)[number]["id"];
export type DeskHours = (typeof DESK_HOURS)[number]["id"];
export type DeskDeadline = (typeof DESK_DEADLINES)[number]["id"];
export type DeskStyle = (typeof DESK_STYLES)[number]["id"];
export type DeskCompute = (typeof DESK_COMPUTE)[number]["id"];

export const DESK_LEVELS = [
  { id: "new", label: "New to it", description: "I'm starting from zero, or close to it." },
  { id: "some", label: "Some experience", description: "I've done a course or a small project." },
  {
    id: "strong",
    label: "Confident",
    description: "I've built and shipped things; I need depth and interviews.",
  },
] as const;
export type DeskLevel = (typeof DESK_LEVELS)[number]["id"];

export const DESK_FRAMEWORKS = [
  { id: "pytorch", label: "PyTorch", description: "What most research and new AI teams use." },
  {
    id: "tensorflow",
    label: "TensorFlow and Keras",
    description: "Common in older production systems.",
  },
  {
    id: "either",
    label: "No preference",
    description: "Witness teaches PyTorch and shows Keras side by side.",
  },
] as const;
export type DeskFramework = (typeof DESK_FRAMEWORKS)[number]["id"];

/**
 * Where each company's products lean on a specialism, so "Let Witness choose" adds that course.
 * Ids match the company sheets on the Interview tab.
 */
export const COMPANY_FOCUS: Record<string, DeskCourseId[]> = {
  amazon: ["recsys"],
  flipkart: ["recsys"],
  netflix: ["recsys"],
  meesho: ["recsys"],
  myntra: ["recsys", "cv"],
  sharechat: ["recsys", "nlp"],
  linkedin: ["recsys", "nlp"],
  makemytrip: ["recsys"],
  meta: ["recsys"],
  walmart: ["time_series", "recsys"],
  swiggy: ["time_series"],
  zomato: ["time_series"],
  zepto: ["time_series"],
  uber: ["time_series"],
  apple: ["cv"],
  nvidia: ["cv", "genai"],
  qualcomm: ["cv"],
  samsung: ["cv"],
  intel: ["cv"],
  adobe: ["cv", "genai"],
  microsoft: ["genai", "nlp"],
  google: ["nlp", "genai"],
  salesforce: ["genai", "agents"],
  atlassian: ["genai", "agents"],
  intuit: ["genai", "nlp"],
  freshworks: ["nlp", "genai"],
  zoho: ["nlp"],
  ibm: ["genai", "mlops"],
  sarvam: ["nlp", "genai"],
  krutrim: ["nlp", "genai"],
  jpmorgan: ["nlp"],
  tiger: ["mlops"],
  fractal: ["genai"],
  accenture: ["genai"],
  infosys: ["genai"],
};

export const MAX_DESK_GOALS = 3;
export const MAX_DESK_COMPANIES = 5;
export const MAX_CUSTOM_COURSES = DESK_COURSE_IDS.length;

export type DeskAnswers = {
  track: DeskTrackId;
  goals: DeskGoal[];
  role: DeskRole;
  /** Company sheet ids from the Interview tab, for "crack a specific company". */
  companies: string[];
  knows: DeskKnow[];
  start: DeskStart;
  /** With start "course": where to begin. */
  startCourse?: DeskCourseId;
  /** With start "custom": the courses picked. */
  custom?: DeskCourseId[];
  hours: DeskHours;
  deadline: DeskDeadline;
  style: DeskStyle;
  compute: DeskCompute;
  /** How far along the student says they are. */
  level?: DeskLevel;
  /** The deep learning framework they want to work in. */
  framework?: DeskFramework;
  /** The language they solve in, on tracks that let them choose. */
  language?: SolveLanguage;
};

export type DeskDraft = Partial<DeskAnswers>;
export type DeskField = keyof DeskAnswers;

export const DESK_MESSAGES: Record<DeskField, string> = {
  track: "Choose a track.",
  goals: "Choose at least one goal.",
  role: "Choose the role you're aiming for.",
  companies: "Choose up to five companies.",
  knows: "Tick what you already know, or nothing.",
  start: "Choose where to start.",
  startCourse: "Choose the course to start with.",
  custom: "Choose at least one course.",
  hours: "Choose how much time a week.",
  deadline: "Choose when you want to be ready.",
  style: "Choose how you like to learn.",
  compute: "Choose what you can run code on.",
  level: "Choose how experienced you are.",
  framework: "Choose a framework, or no preference.",
  language: "Choose the language you'll solve in.",
};

type Problem = { field: DeskField; message: string };

const COMPANY_ID = /^[a-z0-9][a-z0-9-]{1,40}$/;

const listOf = <Id extends string>(
  options: readonly { id: Id }[],
  value: unknown,
  max: number,
): Id[] | null => {
  if (!Array.isArray(value) || value.length > max) return null;
  if (!value.every((item) => isOption(options as readonly { id: Id; label: string }[], item)))
    return null;
  return new Set(value).size === value.length ? (value as Id[]) : null;
};

/** Checks a draft as it's saved: every answer given must be real, but any may be missing. */
export function readDeskDraft(
  input: unknown,
): { ok: true; draft: DeskDraft } | ({ ok: false } & Problem) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, field: "track", message: "Answers must be an object." };
  }
  const value = input as Record<string, unknown>;
  const draft: DeskDraft = {};
  const bad = (field: DeskField): { ok: false } & Problem => ({
    ok: false,
    field,
    message: DESK_MESSAGES[field],
  });
  const present = (key: string) => value[key] !== undefined && value[key] !== null;

  if (present("track")) {
    if (!isDeskTrack(value.track)) return bad("track");
    draft.track = value.track;
  }
  const singles: [DeskField, readonly { id: string; label: string }[]][] = [
    ["role", DESK_ROLES],
    ["start", DESK_STARTS],
    ["hours", DESK_HOURS],
    ["deadline", DESK_DEADLINES],
    ["style", DESK_STYLES],
    ["compute", DESK_COMPUTE],
    ["level", DESK_LEVELS],
    ["framework", DESK_FRAMEWORKS],
    ["language", SOLVE_LANGUAGES],
  ];
  for (const [key, options] of singles) {
    if (!present(key)) continue;
    if (!isOption(options, value[key])) return bad(key);
    (draft as Record<string, unknown>)[key] = value[key];
  }
  if (present("goals")) {
    const goals = listOf(DESK_GOALS, value.goals, MAX_DESK_GOALS);
    if (!goals) return bad("goals");
    draft.goals = goals;
  }
  if (present("knows")) {
    const knows = listOf(DESK_KNOWS, value.knows, DESK_KNOWS.length);
    if (!knows) return bad("knows");
    draft.knows = knows;
  }
  if (present("companies")) {
    const companies = value.companies;
    if (
      !Array.isArray(companies) ||
      companies.length > MAX_DESK_COMPANIES ||
      !companies.every((id) => typeof id === "string" && COMPANY_ID.test(id)) ||
      new Set(companies).size !== companies.length
    )
      return bad("companies");
    draft.companies = companies as string[];
  }
  if (present("startCourse")) {
    if (!isDeskCourseId(value.startCourse)) return bad("startCourse");
    draft.startCourse = value.startCourse;
  }
  if (present("custom")) {
    const custom = value.custom;
    if (
      !Array.isArray(custom) ||
      custom.length > MAX_CUSTOM_COURSES ||
      !custom.every(isDeskCourseId) ||
      new Set(custom).size !== custom.length
    )
      return bad("custom");
    draft.custom = custom;
  }
  return { ok: true, draft };
}

/** Checks every question is answered. Returns the answers, or the first unanswered one. */
export function readDeskAnswers(
  input: unknown,
): { ok: true; answers: DeskAnswers } | ({ ok: false } & Problem) {
  const read = readDeskDraft(input);
  if (!read.ok) return read;
  const d = read.draft;
  const missing = (field: DeskField) => ({
    ok: false as const,
    field,
    message: DESK_MESSAGES[field],
  });
  if (!d.track) return missing("track");
  if (!d.goals?.length) return missing("goals");
  if (!d.role) return missing("role");
  if (!d.start) return missing("start");
  if (d.start === "course" && !d.startCourse) return missing("startCourse");
  if (d.start === "custom" && !d.custom?.length) return missing("custom");
  if (!d.hours) return missing("hours");
  if (!d.deadline) return missing("deadline");
  if (!d.style) return missing("style");
  return {
    ok: true,
    answers: {
      track: d.track,
      goals: d.goals,
      role: d.role,
      companies: d.companies ?? [],
      knows: d.knows ?? [],
      start: d.start,
      ...(d.start === "course" && d.startCourse ? { startCourse: d.startCourse } : {}),
      ...(d.start === "custom" && d.custom ? { custom: d.custom } : {}),
      hours: d.hours,
      deadline: d.deadline,
      style: d.style,
      // Only the data and AI tracks ask, and only their GPU work depends on it.
      compute: d.compute ?? "laptop",
      ...(d.level ? { level: d.level } : {}),
      ...(d.framework ? { framework: d.framework } : {}),
      ...(d.language ? { language: d.language } : {}),
    },
  };
}
