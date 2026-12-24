import { isOption } from "./profile.js";
import type { Choice } from "./onboarding.js";

/**
 * The data science and AI/ML tracks: their courses, the questionnaire a student answers to start
 * one, and the plan built from it. The website shows these questions and the API stores the
 * answers, both from this file. Ids are stored: add freely, never rename or remove.
 */
export const AI_ONBOARDING_VERSION = 1;

/* ----------------------------------------------------------------------------- The tracks */

export const TRACK_IDS = ["full_stack", "data_science", "ai_ml"] as const;
export type TrackId = (typeof TRACK_IDS)[number];
export const AI_TRACK_IDS = ["data_science", "ai_ml"] as const;
export type AiTrackId = (typeof AI_TRACK_IDS)[number];

export const isTrackId = (value: unknown): value is TrackId =>
  typeof value === "string" && (TRACK_IDS as readonly string[]).includes(value);
export const isAiTrack = (value: unknown): value is AiTrackId =>
  typeof value === "string" && (AI_TRACK_IDS as readonly string[]).includes(value);

export const TRACKS: Record<TrackId, { label: string; short: string; description: string }> = {
  full_stack: {
    label: "Full stack development",
    short: "Full stack",
    description:
      "Web apps end to end: HTML, CSS, JavaScript, a framework, a server and a database.",
  },
  data_science: {
    label: "Data science",
    short: "Data science",
    description: "Python, statistics, SQL and machine learning to answer real questions with data.",
  },
  ai_ml: {
    label: "AI and machine learning",
    short: "AI & ML",
    description: "From Python and maths to deep learning, NLP, LLM apps, agents and MLOps.",
  },
};

/* ---------------------------------------------------------------------------- The courses */

export const AI_COURSE_IDS = [
  "ai_basics",
  "python_zero",
  "dev_tools",
  "python_ml",
  "maths_ml",
  "stats_ml",
  "sql_ds",
  "data_analysis",
  "data_viz",
  "ml",
  "dl",
  "nlp",
  "cv",
  "genai",
  "agents",
  "mlops",
  "time_series",
  "recsys",
  "rl",
  "data_eng",
  "llm_scratch",
  "llm_eval",
  "ml_design",
  "ai_safety",
  "cloud_devops",
  "dl_ops",
  "ai_pm",
  "ai_coding",
] as const;
export type AiCourseId = (typeof AI_COURSE_IDS)[number];
export const isAiCourseId = (value: unknown): value is AiCourseId =>
  typeof value === "string" && (AI_COURSE_IDS as readonly string[]).includes(value);

export type AiCourseInfo = {
  title: string;
  /** One line on what it gives the student. */
  blurb: string;
  /** Hours for all its lessons and problems; a test keeps it close to the content. */
  hours: number;
  /** Courses that should come first. */
  needs: AiCourseId[];
  tracks: AiTrackId[];
  /** Optional depth: shown under "Electives" and left out of plans unless asked for. */
  elective?: boolean;
};

export const AI_COURSES_INFO: Record<AiCourseId, AiCourseInfo> = {
  ai_basics: {
    title: "AI Fundamentals",
    blurb:
      "What AI, machine learning and generative AI really are, where they're used and where they fail. No code needed to start.",
    hours: 20,
    needs: [],
    tracks: ["data_science", "ai_ml"],
  },
  python_zero: {
    title: "Python From the First Line",
    blurb: "Never written code? Start here: what a program is, up to functions and small projects.",
    hours: 31,
    needs: [],
    tracks: ["data_science", "ai_ml"],
  },
  dev_tools: {
    title: "Developer Tools: Terminal, Git and APIs",
    blurb:
      "The terminal, Git, virtual environments, notebooks and calling an API like a developer.",
    hours: 20,
    needs: ["python_zero"],
    tracks: ["data_science", "ai_ml"],
  },
  python_ml: {
    title: "Python for Data and ML",
    blurb:
      "The Python you actually use in data work: clean functions, collections, files and classes.",
    hours: 21,
    needs: [],
    tracks: ["data_science", "ai_ml"],
  },
  maths_ml: {
    title: "Maths for Machine Learning",
    blurb:
      "Vectors, matrices, derivatives and gradients, felt through sliders before they're written down.",
    hours: 24,
    needs: ["python_ml"],
    tracks: ["data_science", "ai_ml"],
  },
  stats_ml: {
    title: "Probability and Statistics",
    blurb: "Distributions, sampling, estimation and testing, so you can tell a signal from noise.",
    hours: 24,
    needs: ["python_ml"],
    tracks: ["data_science", "ai_ml"],
  },
  sql_ds: {
    title: "SQL for Data",
    blurb: "Questions asked of real tables: joins, grouping, window functions and cohorts.",
    hours: 21,
    needs: [],
    tracks: ["data_science", "ai_ml"],
  },
  data_analysis: {
    title: "Data Analysis with NumPy and pandas",
    blurb: "Load, clean, reshape and explore a messy dataset until it tells you something true.",
    hours: 23,
    needs: ["python_ml"],
    tracks: ["data_science", "ai_ml"],
  },
  data_viz: {
    title: "Visualisation and Storytelling",
    blurb: "Charts that answer a question at a glance, and a story a manager can act on.",
    hours: 23,
    needs: ["data_analysis"],
    tracks: ["data_science", "ai_ml"],
  },
  ml: {
    title: "Machine Learning",
    blurb:
      "Regression to ensembles, built from scratch first, then with scikit-learn, judged on held-out data.",
    hours: 35,
    needs: ["maths_ml", "stats_ml", "data_analysis"],
    tracks: ["data_science", "ai_ml"],
  },
  dl: {
    title: "Deep Learning",
    blurb: "Neural networks and backprop in NumPy, then PyTorch: CNNs, sequences and attention.",
    hours: 36,
    needs: ["ml"],
    tracks: ["ai_ml"],
  },
  nlp: {
    title: "Natural Language Processing",
    blurb: "From bag of words to transformers: embeddings, language models and how LLMs read.",
    hours: 23,
    needs: ["dl"],
    tracks: ["ai_ml"],
  },
  cv: {
    title: "Computer Vision",
    blurb: "Images as numbers, convolutions, classifiers and detectors, trained on a free GPU.",
    hours: 23,
    needs: ["dl"],
    tracks: ["ai_ml"],
  },
  genai: {
    title: "Generative AI and LLMs",
    blurb: "Tokens, prompting, fine-tuning ideas, retrieval and how to judge what a model writes.",
    hours: 29,
    needs: ["nlp"],
    tracks: ["ai_ml"],
  },
  agents: {
    title: "AI Engineering and Agents",
    blurb: "Ship LLM apps: RAG, tool use, agent loops, evaluation, guardrails and cost.",
    hours: 32,
    needs: ["genai"],
    tracks: ["ai_ml"],
  },
  mlops: {
    title: "MLOps and LLMOps",
    blurb: "Reproducible training, serving, CI/CD, monitoring and drift, on free real tools.",
    hours: 27,
    needs: ["ml"],
    tracks: ["data_science", "ai_ml"],
  },
  time_series: {
    title: "Time Series and Forecasting",
    blurb: "Trends, seasonality and forecasts that hold up next month, not just on last year.",
    hours: 21,
    needs: ["ml"],
    tracks: ["data_science", "ai_ml"],
    elective: true,
  },
  recsys: {
    title: "Recommender Systems",
    blurb: "Collaborative filtering, embeddings and ranking: the systems behind every feed.",
    hours: 21,
    needs: ["ml"],
    tracks: ["data_science", "ai_ml"],
    elective: true,
  },
  rl: {
    title: "Reinforcement Learning",
    blurb: "Agents that learn by trying: bandits, value functions and policy gradients.",
    hours: 21,
    needs: ["dl"],
    tracks: ["ai_ml"],
    elective: true,
  },
  data_eng: {
    title: "Data Engineering for ML",
    blurb:
      "Pipelines that arrive on time: batch, streaming, quality checks, Airflow, Spark and dbt.",
    hours: 21,
    needs: ["sql_ds", "data_analysis"],
    tracks: ["data_science", "ai_ml"],
    elective: true,
  },
  llm_scratch: {
    title: "LLMs From Scratch",
    blurb:
      "Build a small language model yourself: tokenizer, attention, training, sampling, tuning.",
    hours: 24,
    needs: ["nlp"],
    tracks: ["ai_ml"],
    elective: true,
  },
  llm_eval: {
    title: "LLM Evaluation and Monitoring",
    blurb: "Prove an AI feature works: test sets, judges you can trust, tracing, cost and latency.",
    hours: 22,
    needs: ["genai"],
    tracks: ["ai_ml"],
    elective: true,
  },
  ml_design: {
    title: "ML System Design",
    blurb: "Design feeds, fraud checks and search end to end, the way interviews ask for it.",
    hours: 21,
    needs: ["ml"],
    tracks: ["data_science", "ai_ml"],
    elective: true,
  },
  ai_safety: {
    title: "AI Safety and Responsible AI",
    blurb: "Prompt injection, privacy, bias and guardrails: ship AI that people can trust.",
    hours: 20,
    needs: ["genai"],
    tracks: ["ai_ml"],
    elective: true,
  },
  cloud_devops: {
    title: "Cloud, Docker and DevOps for AI",
    blurb:
      "Containers, Kubernetes, CI/CD, monitoring and the cloud, taught for people who ship models.",
    hours: 21,
    needs: ["dev_tools"],
    tracks: ["ai_ml"],
    elective: true,
  },
  dl_ops: {
    title: "Deep Learning Ops",
    blurb: "GPU memory, multi-GPU training, quantisation and fast serving for big models.",
    hours: 21,
    needs: ["dl", "mlops"],
    tracks: ["ai_ml"],
    elective: true,
  },
  ai_pm: {
    title: "AI Product Management",
    blurb: "Decide where AI helps, set launch limits, count the cost and write the proposal.",
    hours: 20,
    needs: [],
    tracks: ["data_science", "ai_ml"],
    elective: true,
  },
  ai_coding: {
    title: "Coding Rounds for AI Roles",
    blurb:
      "The coding asked in AI interviews: arrays to k-means, broken training loops and agents.",
    hours: 21,
    needs: ["python_ml"],
    tracks: ["data_science", "ai_ml"],
    elective: true,
  },
};

/** The stages a beginner goes through, zero to hired; every course sits in one. */
/** The courses by how much a student needs to know first: what the Learn page shows. */
export const COURSE_LEVELS = [
  {
    id: "beginner",
    title: "Beginner",
    lead: "You're new to this. Start here: what AI is, your first line of Python, and the maths and data skills everything else stands on.",
    courses: [
      "ai_basics",
      "python_zero",
      "dev_tools",
      "python_ml",
      "maths_ml",
      "stats_ml",
      "sql_ds",
      "data_analysis",
      "data_viz",
    ],
  },
  {
    id: "intermediate",
    title: "Intermediate",
    lead: "You can code and read a chart. Now build what companies hire for: models, language and image systems, agents, and the work of shipping them.",
    courses: [
      "ml",
      "dl",
      "nlp",
      "cv",
      "genai",
      "agents",
      "llm_eval",
      "time_series",
      "recsys",
      "data_eng",
      "mlops",
      "ai_coding",
      "ai_pm",
    ],
  },
  {
    id: "advanced",
    title: "Advanced",
    lead: "You've built models. Go down to how they work and up to how they scale: the ground research and senior interviews stand on.",
    courses: ["llm_scratch", "rl", "ml_design", "ai_safety", "cloud_devops", "dl_ops"],
  },
] as const satisfies readonly {
  id: string;
  title: string;
  lead: string;
  courses: readonly AiCourseId[];
}[];
export type CourseLevelId = (typeof COURSE_LEVELS)[number]["id"];

/** The same courses by subject: the shapes and colours of the roadmaps' maps. */
export const AI_STAGES = [
  {
    id: "zero",
    title: "Start From Zero",
    lead: "Your first line of Python and a developer's tools.",
    courses: ["ai_basics", "python_zero", "dev_tools"],
  },
  {
    id: "foundations",
    title: "Foundations",
    lead: "The Python, maths, statistics and SQL under everything.",
    courses: ["python_ml", "maths_ml", "stats_ml", "sql_ds"],
  },
  {
    id: "data",
    title: "Working With Data",
    lead: "Clean it, explore it, chart it and move it.",
    courses: ["data_analysis", "data_viz", "data_eng"],
  },
  {
    id: "ml",
    title: "Machine Learning",
    lead: "Models that predict, forecast and recommend.",
    courses: ["ml", "time_series", "recsys"],
  },
  {
    id: "deep",
    title: "Deep Learning",
    lead: "Networks for language, images and decisions.",
    courses: ["dl", "nlp", "cv", "rl"],
  },
  {
    id: "llm",
    title: "LLMs and AI Engineering",
    lead: "Language models, RAG, agents and proof they work.",
    courses: ["genai", "llm_scratch", "agents", "llm_eval"],
  },
  {
    id: "production",
    title: "Production",
    lead: "Ship, scale, watch and secure AI systems.",
    courses: ["mlops", "cloud_devops", "dl_ops", "ml_design", "ai_safety"],
  },
  {
    id: "career",
    title: "Product and Interviews",
    lead: "Decide what to build, and clear the rounds.",
    courses: ["ai_pm", "ai_coding"],
  },
] as const satisfies readonly {
  id: string;
  title: string;
  lead: string;
  courses: readonly AiCourseId[];
}[];
export type AiStageId = (typeof AI_STAGES)[number]["id"];

/** Every course a course needs, nearest first, without repeats. */
export function prerequisitesOf(course: AiCourseId): AiCourseId[] {
  const seen = new Set<AiCourseId>();
  const visit = (id: AiCourseId) => {
    for (const need of AI_COURSES_INFO[id].needs) {
      if (seen.has(need)) continue;
      visit(need);
      seen.add(need);
    }
  };
  visit(course);
  return [...seen];
}

/* ------------------------------------------------------------------------ The questionnaire */

export const AI_GOALS = [
  {
    id: "internship",
    label: "Get an internship",
    description: "Be ready for ML and data internship rounds.",
  },
  {
    id: "placement",
    label: "Get placed",
    description: "Campus or off-campus placements for AI and data roles.",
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
    id: "university",
    label: "My university course",
    description: "Keep up with your semester's ML or data syllabus.",
  },
  {
    id: "switch",
    label: "Switch careers",
    description: "From another field or role into data or AI.",
  },
] as const satisfies readonly Choice<string>[];

export const AI_ROLES = [
  {
    id: "ai_engineer",
    label: "AI engineer",
    description: "Builds LLM apps, RAG and agents into products.",
    track: "ai_ml",
  },
  {
    id: "ml_engineer",
    label: "ML engineer",
    description: "Trains, ships and maintains models in production.",
    track: "ai_ml",
  },
  {
    id: "applied_scientist",
    label: "Applied scientist",
    description: "Designs and evaluates new models for real problems.",
    track: "ai_ml",
  },
  {
    id: "data_scientist",
    label: "Data scientist",
    description: "Finds answers in data and builds models to act on them.",
    track: "data_science",
  },
  {
    id: "data_analyst",
    label: "Data analyst",
    description: "SQL, dashboards and clear answers for the business.",
    track: "data_science",
  },
  {
    id: "mlops_engineer",
    label: "MLOps engineer",
    description: "Pipelines, serving, monitoring and the platform under models.",
    track: "ai_ml",
  },
  {
    id: "nlp_engineer",
    label: "NLP engineer",
    description: "Language models, search and text understanding.",
    track: "ai_ml",
  },
  {
    id: "cv_engineer",
    label: "Computer vision engineer",
    description: "Models that see: images, video and documents.",
    track: "ai_ml",
  },
  {
    id: "genai_engineer",
    label: "GenAI / LLM engineer",
    description: "Prompting, fine-tuning and evaluating large models.",
    track: "ai_ml",
  },
  {
    id: "research_engineer",
    label: "Research engineer",
    description: "Implements papers and runs experiments at scale.",
    track: "ai_ml",
  },
  {
    id: "agent_developer",
    label: "Agent and GenAI developer",
    description: "Builds agents that use tools, memory and human approval.",
    track: "ai_ml",
  },
  {
    id: "dl_engineer",
    label: "Deep learning engineer",
    description: "Trains and debugs networks for vision, speech and text.",
    track: "ai_ml",
  },
  {
    id: "data_engineer",
    label: "AI data engineer",
    description: "Pipelines and clean tables that models and RAG depend on.",
    track: "data_science",
  },
  {
    id: "ai_quality",
    label: "AI quality and safety",
    description: "Tests, red-teams and measures AI before users meet it.",
    track: "ai_ml",
  },
  {
    id: "ai_product_manager",
    label: "AI product manager",
    description: "Decides where AI helps, what good means and when to launch.",
    track: "ai_ml",
  },
  {
    id: "not_sure",
    label: "Not sure yet",
    description: "We'll start broad and help you choose.",
    track: "ai_ml",
  },
] as const satisfies readonly (Choice<string> & { track: AiTrackId })[];

export const AI_KNOWS = [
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
] as const satisfies readonly Choice<string>[];

/** Which course each "I already know this" lets a student skip to a short check. */
const KNOWN_COURSE: Record<(typeof AI_KNOWS)[number]["id"], AiCourseId[]> = {
  python: ["python_ml"],
  maths: ["maths_ml"],
  statistics: ["stats_ml"],
  sql: ["sql_ds"],
  data: ["data_analysis"],
  ml: ["ml"],
  dl: ["dl"],
  nlp: ["nlp"],
};

export const AI_STARTS = [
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

export const AI_HOURS = [
  { id: "h3", label: "About 3 hours a week", description: "Half an hour most days." },
  { id: "h6", label: "About 6 hours a week", description: "An hour most days." },
  { id: "h10", label: "About 10 hours a week", description: "A serious side commitment." },
  { id: "h15", label: "About 15 hours a week", description: "Two hours most days." },
  { id: "h25", label: "25 hours or more", description: "Close to full time." },
] as const satisfies readonly Choice<string>[];

export const AI_DEADLINES = [
  { id: "m1", label: "Within a month", description: "An interview or exam is close." },
  { id: "m3", label: "In about 3 months", description: "A season of placements or internships." },
  { id: "m6", label: "In about 6 months", description: "Enough time to go deep." },
  { id: "m12", label: "In a year", description: "The full track, properly." },
  { id: "none", label: "No deadline", description: "At my own pace." },
] as const satisfies readonly Choice<string>[];

export const AI_STYLES = [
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
    description: "Play with sliders and graphs before the maths.",
  },
] as const satisfies readonly Choice<string>[];

export const AI_COMPUTE = [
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

export type AiGoal = (typeof AI_GOALS)[number]["id"];
export type AiRole = (typeof AI_ROLES)[number]["id"];
export type AiKnow = (typeof AI_KNOWS)[number]["id"];
export type AiStart = (typeof AI_STARTS)[number]["id"];
export type AiHours = (typeof AI_HOURS)[number]["id"];
export type AiDeadline = (typeof AI_DEADLINES)[number]["id"];
export type AiStyle = (typeof AI_STYLES)[number]["id"];
export type AiCompute = (typeof AI_COMPUTE)[number]["id"];

export const AI_LEVELS = [
  { id: "new", label: "New to it", description: "I'm starting from zero, or close to it." },
  { id: "some", label: "Some experience", description: "I've done a course or a small project." },
  {
    id: "strong",
    label: "Confident",
    description: "I've built and shipped things; I need depth and interviews.",
  },
] as const;
export type AiLevel = (typeof AI_LEVELS)[number]["id"];

export const AI_FRAMEWORKS = [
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
export type AiFramework = (typeof AI_FRAMEWORKS)[number]["id"];

/**
 * Where each company's products lean on a specialism, so "Let Witness choose" adds that course.
 * Ids match the company sheets on the Interview tab.
 */
export const COMPANY_FOCUS: Record<string, AiCourseId[]> = {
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

export const MAX_AI_GOALS = 3;
export const MAX_AI_COMPANIES = 5;
export const MAX_CUSTOM_COURSES = AI_COURSE_IDS.length;

export type AiAnswers = {
  track: AiTrackId;
  goals: AiGoal[];
  role: AiRole;
  /** Company sheet ids from the Interview tab, for "crack a specific company". */
  companies: string[];
  knows: AiKnow[];
  start: AiStart;
  /** With start "course": where to begin. */
  startCourse?: AiCourseId;
  /** With start "custom": the courses picked. */
  custom?: AiCourseId[];
  hours: AiHours;
  deadline: AiDeadline;
  style: AiStyle;
  compute: AiCompute;
  /** How far along the student says they are. */
  level?: AiLevel;
  /** The deep learning framework they want to work in. */
  framework?: AiFramework;
};

export type AiDraft = Partial<AiAnswers>;
export type AiField = keyof AiAnswers;

export const AI_MESSAGES: Record<AiField, string> = {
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
};

type Problem = { field: AiField; message: string };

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
export function readAiDraft(
  input: unknown,
): { ok: true; draft: AiDraft } | ({ ok: false } & Problem) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, field: "track", message: "Answers must be an object." };
  }
  const value = input as Record<string, unknown>;
  const draft: AiDraft = {};
  const bad = (field: AiField): { ok: false } & Problem => ({
    ok: false,
    field,
    message: AI_MESSAGES[field],
  });
  const present = (key: string) => value[key] !== undefined && value[key] !== null;

  if (present("track")) {
    if (!isAiTrack(value.track)) return bad("track");
    draft.track = value.track;
  }
  const singles: [AiField, readonly { id: string; label: string }[]][] = [
    ["role", AI_ROLES],
    ["start", AI_STARTS],
    ["hours", AI_HOURS],
    ["deadline", AI_DEADLINES],
    ["style", AI_STYLES],
    ["compute", AI_COMPUTE],
    ["level", AI_LEVELS],
    ["framework", AI_FRAMEWORKS],
  ];
  for (const [key, options] of singles) {
    if (!present(key)) continue;
    if (!isOption(options, value[key])) return bad(key);
    (draft as Record<string, unknown>)[key] = value[key];
  }
  if (present("goals")) {
    const goals = listOf(AI_GOALS, value.goals, MAX_AI_GOALS);
    if (!goals) return bad("goals");
    draft.goals = goals;
  }
  if (present("knows")) {
    const knows = listOf(AI_KNOWS, value.knows, AI_KNOWS.length);
    if (!knows) return bad("knows");
    draft.knows = knows;
  }
  if (present("companies")) {
    const companies = value.companies;
    if (
      !Array.isArray(companies) ||
      companies.length > MAX_AI_COMPANIES ||
      !companies.every((id) => typeof id === "string" && COMPANY_ID.test(id)) ||
      new Set(companies).size !== companies.length
    )
      return bad("companies");
    draft.companies = companies as string[];
  }
  if (present("startCourse")) {
    if (!isAiCourseId(value.startCourse)) return bad("startCourse");
    draft.startCourse = value.startCourse;
  }
  if (present("custom")) {
    const custom = value.custom;
    if (
      !Array.isArray(custom) ||
      custom.length > MAX_CUSTOM_COURSES ||
      !custom.every(isAiCourseId) ||
      new Set(custom).size !== custom.length
    )
      return bad("custom");
    draft.custom = custom;
  }
  return { ok: true, draft };
}

/** Checks every question is answered. Returns the answers, or the first unanswered one. */
export function readAiAnswers(
  input: unknown,
): { ok: true; answers: AiAnswers } | ({ ok: false } & Problem) {
  const read = readAiDraft(input);
  if (!read.ok) return read;
  const d = read.draft;
  const missing = (field: AiField) => ({ ok: false as const, field, message: AI_MESSAGES[field] });
  if (!d.track) return missing("track");
  if (!d.goals?.length) return missing("goals");
  if (!d.role) return missing("role");
  if (!d.start) return missing("start");
  if (d.start === "course" && !d.startCourse) return missing("startCourse");
  if (d.start === "custom" && !d.custom?.length) return missing("custom");
  if (!d.hours) return missing("hours");
  if (!d.deadline) return missing("deadline");
  if (!d.style) return missing("style");
  if (!d.compute) return missing("compute");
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
      compute: d.compute,
      ...(d.level ? { level: d.level } : {}),
      ...(d.framework ? { framework: d.framework } : {}),
    },
  };
}

/* -------------------------------------------------------------------------------- The plan */

/** The courses each role's path is made of, in order. Prerequisites are added when missing. */
export const ROLE_COURSES: Record<AiRole, AiCourseId[]> = {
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
  data_analyst: ["python_ml", "sql_ds", "stats_ml", "data_analysis", "data_viz"],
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

export type AiPace = "full" | "check" | "refresher";

export type AiPlanCourse = {
  id: AiCourseId;
  title: string;
  pace: AiPace;
  hours: number;
  /** Why it's in the plan, in a few words. */
  reason: string;
};

export type AiPlan = {
  version: number;
  track: AiTrackId;
  role: AiRole;
  courses: AiPlanCourse[];
  /** The course where learning starts: the first that isn't a check. */
  startCourse: AiCourseId;
  hoursPerWeek: number;
  totalHours: number;
  weeks: number;
  deadlineWeeks: number | null;
  pace: { status: "no_deadline" | "on_track" } | { status: "tight"; hoursNeeded: number };
  /** Off-platform tasks (Colab, Kaggle) are in the plan only with free GPU access or better. */
  gpuTasks: boolean;
};

const HOURS_PER_WEEK: Record<AiHours, number> = { h3: 3, h6: 6, h10: 10, h15: 15, h25: 25 };
const DEADLINE_WEEKS: Record<AiDeadline, number | null> = {
  m1: 4,
  m3: 13,
  m6: 26,
  m12: 52,
  none: null,
};

const hoursAt = (pace: AiPace, full: number) =>
  pace === "full" ? full : pace === "refresher" ? Math.max(2, Math.round(full * 0.2)) : 1;

/** Puts courses in an order where everything comes after what it needs. */
export function orderCourses(courses: readonly AiCourseId[]): AiCourseId[] {
  const wanted = new Set(courses);
  const out: AiCourseId[] = [];
  const placed = new Set<AiCourseId>();
  const place = (id: AiCourseId) => {
    if (placed.has(id)) return;
    for (const need of AI_COURSES_INFO[id].needs) if (wanted.has(need)) place(need);
    placed.add(id);
    out.push(id);
  };
  for (const id of courses) place(id);
  return out;
}

/** The groundwork courses a confident student only needs a refresher of. */
const FOUNDATIONS = new Set<AiCourseId>([
  "python_ml",
  "maths_ml",
  "stats_ml",
  "data_analysis",
  "sql_ds",
]);

/** Builds the plan from complete answers. Pure: the same answers always give the same plan. */
export function buildAiPlan(answers: AiAnswers): AiPlan {
  const known = new Set(answers.knows.flatMap((know) => KNOWN_COURSE[know]));
  let chosen: AiCourseId[];
  const reasons = new Map<AiCourseId, string>();
  if (answers.start === "custom" && answers.custom?.length) {
    chosen = [...answers.custom];
    for (const id of chosen) reasons.set(id, "You chose it");
  } else if (answers.start === "course" && answers.startCourse) {
    const target = answers.startCourse;
    const rest = ROLE_COURSES[answers.role].filter((id) => !prerequisitesOf(target).includes(id));
    const after = rest.slice(Math.max(0, rest.indexOf(target)));
    chosen = [...prerequisitesOf(target), ...(after.includes(target) ? after : [target, ...after])];
    reasons.set(target, "Where you chose to start");
  } else if (answers.start === "witness") {
    // Witness chooses: the role's path, then what the student's companies and goals lean on.
    chosen = [...ROLE_COURSES[answers.role]];
    for (const company of answers.companies)
      for (const id of COMPANY_FOCUS[company] ?? [])
        if (!chosen.includes(id)) {
          chosen.push(id);
          reasons.set(id, "Your target companies use it");
        }
    if (answers.goals.includes("higher_studies"))
      for (const id of ["maths_ml", "stats_ml", "dl"] as const)
        if (!chosen.includes(id)) chosen.push(id);
    if (answers.goals.includes("projects") && !chosen.includes("mlops")) {
      chosen.push("mlops");
      reasons.set("mlops", "To deploy what you build");
    }
  } else {
    chosen = [...ROLE_COURSES[answers.role]];
  }
  if (answers.goals.includes("gate"))
    for (const id of ["maths_ml", "stats_ml", "ml", "dl"] as const) chosen.push(id);

  // Someone who has never coded starts at the very first line, not at "Python for data".
  if (
    answers.level === "new" &&
    answers.start !== "custom" &&
    !known.has("python_ml") &&
    chosen.length > 0
  ) {
    chosen = ["python_zero", "dev_tools", ...chosen.filter((id) => id !== "python_zero")];
    reasons.set("python_zero", "You're new to code, so we start at the first line");
    reasons.set("dev_tools", "The tools every developer uses");
  }

  // Anything a chosen course needs comes too, before it.
  const all = new Set<AiCourseId>();
  for (const id of chosen) {
    for (const need of prerequisitesOf(id)) {
      if (!all.has(need) && !chosen.includes(need))
        reasons.set(need, `Needed for ${AI_COURSES_INFO[id].title}`);
      all.add(need);
    }
    all.add(id);
  }
  const ordered = orderCourses([...all]);
  const startAt = answers.start === "course" ? answers.startCourse : undefined;
  const beforeStart = startAt ? new Set(prerequisitesOf(startAt)) : new Set<AiCourseId>();

  const courses: AiPlanCourse[] = ordered.map((id) => {
    const info = AI_COURSES_INFO[id];
    let pace: AiPace = "full";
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
          : `Part of the ${AI_ROLES.find((role) => role.id === answers.role)?.label ?? ""} path`.trim());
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
  let pace: AiPlan["pace"] = { status: "no_deadline" };
  if (deadlineWeeks !== null) {
    pace =
      weeks <= deadlineWeeks
        ? { status: "on_track" }
        : { status: "tight", hoursNeeded: Math.ceil(totalHours / deadlineWeeks) };
  }
  return {
    version: AI_ONBOARDING_VERSION,
    track: answers.track,
    role: answers.role,
    courses,
    // A student who chose where to start begins there; what comes before is there to look up.
    startCourse: startAt ?? start?.id ?? "python_ml",
    hoursPerWeek,
    totalHours,
    weeks,
    deadlineWeeks,
    pace,
    gpuTasks: answers.compute !== "laptop",
  };
}
