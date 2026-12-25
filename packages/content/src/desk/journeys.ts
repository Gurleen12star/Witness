import type { HiringJourney, HiringRound, HiringRoundKind } from "../hiring.js";
import { BANK_CARDS } from "./bank/cards.js";
import {
  COMPANY_KINDS,
  COMPANY_SHEETS,
  topicById,
  type CompanyKind,
  type CompanySheet,
  type InterviewTopicId,
} from "./interview.js";

/**
 * A hiring journey for every company on the AI and data track, in the shape the full stack track
 * uses: the skills, a timed online assessment, and each round with questions Witty asks. Rounds
 * are the usual ones for that kind of employer, and every question is Witness's own.
 */
const KIND: Record<CompanyKind, HiringJourney["kind"]> = {
  big_tech: "product",
  product_india: "product",
  fintech: "product",
  ai_first: "startup",
  analytics: "service",
  services: "service",
};

const SKILL: Record<InterviewTopicId, { name: string; why: string }> = {
  python: { name: "Python for Data", why: "Coding rounds and take-home work" },
  sql: { name: "SQL", why: "Almost every data round has a query" },
  stats: { name: "Statistics", why: "Tests, experiments and doubt" },
  probability: { name: "Probability", why: "Quick puzzles in early rounds" },
  ml_basics: { name: "Machine Learning Basics", why: "Asked from first principles" },
  evaluation: { name: "Model Evaluation", why: "Which measure, and why" },
  trees: { name: "Trees and Boosting", why: "The workhorse for tables" },
  deep_learning: { name: "Deep Learning", why: "Training, and what goes wrong" },
  nlp: { name: "Language Models of Text", why: "Search, tagging and text products" },
  llm: { name: "LLMs and RAG", why: "Building with large models" },
  cv: { name: "Computer Vision", why: "Pictures and video in the product" },
  recsys: { name: "Recommenders", why: "Ranking what each person sees" },
  system_design: { name: "ML System Design", why: "One hour, one whole system" },
  mlops: { name: "MLOps", why: "Models that stay healthy in production" },
  case: { name: "Case Questions", why: "An open problem from their product" },
};

/** Questions of the topics a round is about, one topic after another. */
function ask(sheet: CompanySheet, topics: InterviewTopicId[], turn: number, count = 5): string[] {
  const list = (id: InterviewTopicId) => {
    const questions = (topicById(id)?.questions ?? []).map((question) => question.q);
    // Companies start at different questions, so two journeys don't read the same.
    const from = questions.length ? turn % questions.length : 0;
    return [...questions.slice(from), ...questions.slice(0, from)];
  };
  // First what this company asks about, then the round's other topics, until there are enough.
  const mine = topics.filter((id) => sheet.topics.includes(id));
  const others = topics.filter((id) => !mine.includes(id));
  const out: string[] = [];
  for (const group of [mine, others]) {
    const lists = group.map(list);
    for (let i = 0; out.length < count && lists.some((questions) => i < questions.length); i += 1)
      for (const questions of lists) {
        const question = questions[i];
        if (question && out.length < count) out.push(question);
      }
  }
  return out;
}

/** A product area inside a sentence: "Search ranking" as "search ranking", "ETA prediction" as is. */
const inside = (area: string) =>
  /^[A-Z][a-z]/.test(area) && !/^(Alexa|Siri|Office|Bing|Azure|Google|Open|Indian)/.test(area)
    ? area.charAt(0).toLowerCase() + area.slice(1)
    : area;

type Plan = (sheet: CompanySheet, turn: number) => HiringRound[];

const round = (
  kind: HiringRoundKind,
  title: string,
  what: string,
  minutes: number,
  prompts?: string[],
): HiringRound => ({ kind, title, what, minutes, ...(prompts ? { prompts } : {}) });

const ML_TOPICS: InterviewTopicId[] = [
  "ml_basics",
  "evaluation",
  "trees",
  "deep_learning",
  "llm",
  "nlp",
  "cv",
  "recsys",
  "mlops",
];
const PEOPLE = (name: string, where: string) => [
  `Why ${name}, and why this role?`,
  `${name} uses machine learning for ${inside(where)}. What would you want to understand first if you joined that team?`,
  "Tell me about a model or an analysis that didn't work. How did you find out, and what did you do?",
  "Describe a time you explained a number to somebody who didn't want to hear it.",
  "Tell me about something you learned quickly because a project needed it.",
];
const repo = round(
  "repo",
  "Repo round",
  "A codebase you've never seen, with an AI assistant: find the problem, fix it, defend it.",
  60,
);
const project = round(
  "project",
  "Your project in depth",
  "Your best project, questioned line by line: data, choices, mistakes.",
  40,
);

const PLANS: Record<CompanyKind, Plan> = {
  big_tech: (s, t) => [
    round("oa", "Online assessment", "Python problems on a clock, with no help.", 60),
    round(
      "technical",
      "Coding with Python",
      "Write it, say what it costs, then make it faster.",
      45,
      ask(s, ["python", "sql", "probability"], t),
    ),
    round(
      "depth",
      "Machine learning in depth",
      "Fundamentals from first principles, until you run out of answers.",
      60,
      ask(s, ML_TOPICS, t),
    ),
    repo,
    round(
      "system-design",
      "ML system design",
      `Design a system such as ${inside(s.where[0] ?? "ranking")}, end to end.`,
      60,
      [
        `Design a system for ${inside(s.where[0] ?? "ranking")}. What do you ask before you draw anything?`,
        ...ask(s, ["system_design", "mlops", "recsys"], t, 4),
      ],
    ),
    round(
      "behavioural",
      "Behavioural",
      "Stories about ownership, conflict and mistakes.",
      45,
      PEOPLE(s.name, s.where[0] ?? "its product"),
    ),
  ],
  product_india: (s, t) => [
    round("oa", "Online assessment", "Python, SQL and quick ML questions on a clock.", 60),
    round(
      "technical",
      "Machine learning and coding",
      "A problem in code, then questions about models you've used.",
      60,
      ask(s, ["python", "ml_basics", "evaluation", "trees", "sql"], t),
    ),
    repo,
    round(
      "system-design",
      "Case round",
      `An open problem from their product, such as ${inside(s.where[0] ?? "ranking")}: frame it, measure it, model it.`,
      45,
      [
        `Think of ${inside(s.where[0] ?? "ranking")}. How would you turn it into a prediction problem, and what would you measure?`,
        ...ask(s, ["case", "recsys", "system_design"], t, 4),
      ],
    ),
    project,
    round(
      "hr",
      "Hiring manager",
      "How you'd work with the team, and why here.",
      30,
      PEOPLE(s.name, s.where[0] ?? "its product"),
    ),
  ],
  fintech: (s, t) => [
    round("oa", "Online assessment", "Code, probability and statistics on a clock.", 60),
    round(
      "technical",
      "Statistics and machine learning",
      "Tests, rare classes, and explaining a model to a regulator.",
      60,
      ask(s, ["stats", "evaluation", "probability", "ml_basics", "sql"], t),
    ),
    repo,
    round(
      "system-design",
      "Risk case",
      "A credit or fraud problem: labels, features, and what a mistake costs.",
      45,
      ask(s, ["case", "evaluation", "system_design"], t),
    ),
    round(
      "behavioural",
      "Behavioural",
      "Judgement when a rule and a target disagree.",
      40,
      PEOPLE(s.name, s.where[0] ?? "its product"),
    ),
  ],
  ai_first: (s, t) => [
    round("oa", "Coding screen", "Short Python problems, some about model code.", 60),
    repo,
    round(
      "depth",
      "Deep learning in depth",
      "Architectures, training that goes wrong, papers you've read.",
      60,
      ask(s, ["deep_learning", "llm", "nlp", "cv"], t),
    ),
    project,
    round(
      "behavioural",
      "Working here",
      "How you learn fast with little structure around you.",
      40,
      PEOPLE(s.name, s.where[0] ?? "its product"),
    ),
  ],
  analytics: (s, t) => [
    round("oa", "SQL and reasoning test", "Queries, numbers and puzzles on a clock.", 60),
    round(
      "technical",
      "Technical",
      "Statistics, regression, and Python or SQL.",
      45,
      ask(s, ["sql", "stats", "python", "ml_basics"], t),
    ),
    round(
      "system-design",
      "Business case",
      "Size a market, or explain why a number fell.",
      45,
      ask(s, ["case", "stats", "evaluation"], t),
    ),
    project,
    round(
      "hr",
      "HR",
      "Communication, motivation and moving city.",
      25,
      PEOPLE(s.name, s.where[0] ?? "its product"),
    ),
  ],
  services: (s, t) => [
    round("oa", "Online test", "Reasoning and one or two coding problems on a clock.", 60),
    round(
      "technical",
      "Technical",
      "Programming basics, then ML basics for AI roles.",
      40,
      ask(s, ["python", "sql", "ml_basics"], t),
    ),
    project,
    round(
      "hr",
      "HR",
      "Communication, flexibility and joining dates.",
      25,
      PEOPLE(s.name, s.where[0] ?? "its product"),
    ),
  ],
};

/** Six problems to practise before the assessment, from the skills this company asks about. */
function warmUp(sheet: CompanySheet, turn: number): string[] {
  const courses = new Set(sheet.topics.flatMap((id) => topicById(id)?.courses ?? []));
  const pool = BANK_CARDS.filter((card) => card.difficulty !== "hard" && courses.has(card.course));
  // Spread over the pool, from a different place for each company.
  const step = Math.max(1, Math.floor(pool.length / 6));
  return Array.from({ length: 6 }, (_, i) => pool[(turn * 5 + i * step) % pool.length]?.id ?? "");
}

/** What the coding part of an AI role's online assessment draws on, in turn. */
const OA_COURSES = [
  ["python_ml", "sql_ds", "ml"],
  ["python_ml", "stats_ml", "sql_ds"],
  ["data_analysis", "sql_ds", "ml"],
];

export const DESK_HIRING: HiringJourney[] = COMPANY_SHEETS.map((sheet, turn) => {
  const [first = "its product", second] = sheet.where;
  return {
    id: `ai-${sheet.id}`,
    company: sheet.name,
    role: sheet.roles[0] ?? "Data Scientist",
    kind: KIND[sheet.kind],
    summary: `${COMPANY_KINDS[sheet.kind].blurb} You'd work on things like ${inside(first)}${second ? `, or ${inside(second)}` : ""}.`,
    skills: sheet.topics.map((id) => {
      const course = topicById(id)?.courses[0];
      return { ...SKILL[id], ...(course ? { course } : {}) };
    }),
    rounds: PLANS[sheet.kind](sheet, turn),
    oa: {
      testId: `oa-ai-${sheet.id}`,
      minutes: 60,
      practice: warmUp(sheet, turn),
      courses: OA_COURSES[turn % OA_COURSES.length] ?? [],
    },
  };
});

export const aiJourney = (id: string) => DESK_HIRING.find((journey) => journey.id === id);
