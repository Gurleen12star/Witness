import type { DeskCourseId, SimRoleId } from "@witness/shared";
import {
  COMPANY_KINDS,
  COMPANY_SHEETS,
  type CompanyKind,
  type InterviewTopicId,
} from "./interview.js";
import { ROLE_PATHS } from "./role-paths.js";

/**
 * The company check: a job advert goes in, and out comes what it asks for, what kind of employer
 * it looks like, and a day-by-day plan. It only reads the text it's given. It knows nothing about
 * the company that isn't in the advert, and says so.
 */

export type Skill = {
  id: string;
  label: string;
  /** Words in an advert that ask for it, matched as whole words. */
  words: string[];
  courses: DeskCourseId[];
  topics: InterviewTopicId[];
};

const skill = (
  id: string,
  label: string,
  words: string,
  courses: DeskCourseId[],
  topics: InterviewTopicId[] = [],
): Skill => ({ id, label, words: words.split(",").map((w) => w.trim()), courses, topics });

export const SKILLS: Skill[] = [
  skill("python", "Python", "python", ["python_ml"], ["python"]),
  skill(
    "sql",
    "SQL",
    "sql, postgres, postgresql, mysql, bigquery, snowflake, redshift",
    ["sql_ds"],
    ["sql"],
  ),
  skill(
    "pandas",
    "pandas and NumPy",
    "pandas, numpy, data wrangling",
    ["data_analysis"],
    ["python"],
  ),
  skill(
    "viz",
    "Dashboards and charts",
    "power bi, tableau, looker, dashboard, dashboards, data visualization, data visualisation, matplotlib",
    ["data_viz"],
    ["case"],
  ),
  skill(
    "stats",
    "Statistics",
    "statistics, statistical, hypothesis testing, probability, regression analysis",
    ["stats_ml"],
    ["stats", "probability"],
  ),
  skill(
    "ab",
    "Experiments and A/B tests",
    "a/b, ab testing, experimentation, experiments, causal inference",
    ["stats_ml"],
    ["stats"],
  ),
  skill(
    "ml",
    "Machine learning",
    "machine learning, ml, scikit-learn, sklearn, xgboost, lightgbm, supervised, classification, predictive models",
    ["ml"],
    ["ml_basics", "evaluation", "trees"],
  ),
  skill(
    "dl",
    "Deep learning",
    "deep learning, neural network, neural networks, pytorch, tensorflow, keras, jax",
    ["dl"],
    ["deep_learning"],
  ),
  skill(
    "cv",
    "Computer vision",
    "computer vision, opencv, image processing, object detection, segmentation, ocr",
    ["cv"],
    ["cv"],
  ),
  skill(
    "nlp",
    "Language and text",
    "nlp, natural language processing, text classification, spacy, named entity",
    ["nlp"],
    ["nlp"],
  ),
  skill(
    "llm",
    "Language models",
    "llm, llms, large language models, gpt, genai, generative ai, prompt engineering, prompting, hugging face, openai",
    ["genai"],
    ["llm"],
  ),
  skill(
    "rag",
    "Search over documents (RAG)",
    "rag, retrieval augmented, retrieval-augmented, vector database, vector databases, embeddings, pinecone, faiss, chroma, weaviate, semantic search",
    ["genai"],
    ["llm"],
  ),
  skill(
    "agents",
    "Agents",
    "agent, agents, agentic, langchain, langgraph, crewai, autogen, mcp, tool calling, function calling",
    ["agents"],
    ["llm", "system_design"],
  ),
  skill(
    "tuning",
    "Fine-tuning and serving models",
    "fine-tuning, fine tuning, finetuning, lora, qlora, peft, rlhf, dpo, vllm, quantization, inference optimization",
    ["llm_scratch", "dl_ops"],
    ["llm"],
  ),
  skill(
    "eval",
    "Evaluation and safety of AI",
    "evaluation, evals, guardrails, red teaming, responsible ai, ai safety, hallucination, hallucinations, bias",
    ["llm_eval", "ai_safety"],
    ["evaluation"],
  ),
  skill(
    "mlops",
    "MLOps",
    "mlops, mlflow, kubeflow, sagemaker, vertex ai, model monitoring, model deployment, feature store, dvc",
    ["mlops"],
    ["mlops"],
  ),
  skill(
    "cloud",
    "Containers and cloud",
    "docker, kubernetes, k8s, aws, azure, gcp, terraform, ci/cd, github actions, jenkins",
    ["cloud_devops"],
    ["mlops"],
  ),
  skill(
    "data",
    "Data pipelines",
    "airflow, dbt, spark, pyspark, kafka, etl, elt, data pipeline, data pipelines, data warehouse, databricks",
    ["data_eng"],
    ["sql"],
  ),
  skill(
    "forecast",
    "Forecasting",
    "forecasting, time series, demand planning",
    ["time_series"],
    ["case"],
  ),
  skill(
    "recsys",
    "Recommendations and ranking",
    "recommendation, recommendations, recommender, ranking, personalization, personalisation, search relevance",
    ["recsys"],
    ["recsys", "system_design"],
  ),
  skill(
    "dsa",
    "Data structures and algorithms",
    "data structures, algorithms, dsa, competitive programming, problem solving",
    ["ai_coding"],
    ["python"],
  ),
  skill(
    "design",
    "System design",
    "system design, scalable, distributed systems, low latency, architecture",
    ["ml_design"],
    ["system_design"],
  ),
  skill(
    "api",
    "APIs and backend",
    "fastapi, flask, django, rest, rest api, apis, microservices",
    ["dev_tools"],
    ["python"],
  ),
  skill(
    "research",
    "Research and papers",
    "research, publications, papers, neurips, icml, acl, phd",
    ["llm_eval"],
    ["deep_learning"],
  ),
  skill(
    "product",
    "Product thinking",
    "product manager, product management, stakeholders, roadmap, prd, user research, go-to-market",
    ["ai_pm"],
    ["case"],
  ),
];

const KIND_WORDS: Record<CompanyKind, string[]> = {
  fintech: [
    "credit",
    "fraud",
    "lending",
    "payments",
    "bank",
    "banking",
    "insurance",
    "loan",
    "loans",
    "risk",
    "underwriting",
    "trading",
    "fintech",
  ],
  ai_first: [
    "foundation models",
    "foundation model",
    "research lab",
    "state-of-the-art",
    "pre-training",
    "pretraining",
    "frontier",
    "generative ai startup",
  ],
  analytics: [
    "consulting",
    "clients",
    "client-facing",
    "business analytics",
    "insights to clients",
    "analytics firm",
    "consultant",
  ],
  services: [
    "service based",
    "it services",
    "client location",
    "shifts",
    "bond",
    "digital transformation",
    "willing to relocate",
    "global delivery",
  ],
  product_india: [
    "our app",
    "marketplace",
    "e-commerce",
    "ecommerce",
    "delivery",
    "riders",
    "sellers",
    "quick commerce",
    "our users",
    "consumers",
  ],
  big_tech: ["billions of users", "global scale", "worldwide", "world's largest", "petabytes"],
};

/** Titles first, because an advert's title says more than its long list of wishes. */
const ROLE_WORDS: [SimRoleId, string[]][] = [
  ["ai_product_manager", ["product manager", "ai consultant", "product owner"]],
  [
    "ai_quality",
    [
      "ai tester",
      "red team",
      "red teamer",
      "prompt engineer",
      "ai quality",
      "ai safety",
      "llm evaluation",
    ],
  ],
  ["mlops_engineer", ["mlops", "llmops", "ml platform", "ml infrastructure"]],
  [
    "agent_developer",
    [
      "agent developer",
      "agentic",
      "ai agents",
      "chatbot developer",
      "genai developer",
      "generative ai developer",
    ],
  ],
  [
    "llm_engineer",
    ["llm engineer", "fine-tuning", "inference engineer", "language model engineer"],
  ],
  [
    "research_engineer",
    ["research engineer", "research intern", "research scientist", "applied scientist"],
  ],
  [
    "dl_engineer",
    ["deep learning", "computer vision", "nlp engineer", "speech engineer", "perception"],
  ],
  ["data_engineer", ["data engineer", "analytics engineer", "etl developer"]],
  [
    "data_analyst",
    ["data analyst", "business analyst", "product analyst", "bi analyst", "bi developer"],
  ],
  ["data_scientist", ["data scientist", "decision scientist", "data science"]],
  ["ml_engineer", ["ml engineer", "machine learning engineer", "machine learning"]],
  ["ai_engineer", ["ai engineer", "ai developer", "genai engineer", "llm", "rag", "full stack ai"]],
];

const count = (text: string, words: readonly string[]): number =>
  words.reduce((sum, word) => {
    const safe = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return sum + [...text.matchAll(new RegExp(`(?<![a-z0-9])${safe}(?![a-z0-9])`, "g"))].length;
  }, 0);

export type SkillFound = Skill & { times: number; must: boolean };
export type CompanyCheck = {
  company: string;
  /** The sheet, if the company is one we have a sheet for. */
  sheetId: string | null;
  kind: CompanyKind;
  /** Why this kind was chosen, in words. */
  kindBecause: string;
  role: SimRoleId;
  roleBecause: string;
  skills: SkillFound[];
  /** Years of experience named in the advert. */
  years: number | null;
  /** Things in the advert worth asking about. */
  flags: string[];
};

const NICE = /(?:nice to have|good to have|preferred|bonus|plus)\b/;

/** What an advert asks for. `role` and `kind` can be given when the student knows better. */
export function checkCompany(input: {
  company: string;
  advert: string;
  role?: SimRoleId | undefined;
  kind?: CompanyKind | undefined;
}): CompanyCheck {
  const text = input.advert.toLowerCase().replace(/\s+/g, " ");
  const name = input.company.trim();
  const sheet = COMPANY_SHEETS.find((entry) => entry.name.toLowerCase() === name.toLowerCase());
  const nice = text.search(NICE);
  const main = nice > 80 ? text.slice(0, nice) : text;

  const skills = SKILLS.map((entry) => ({
    ...entry,
    times: count(text, entry.words),
    must: count(main, entry.words) > 0,
  }))
    .filter((entry) => entry.times > 0)
    .sort((a, b) => Number(b.must) - Number(a.must) || b.times - a.times);

  const kinds = (Object.keys(KIND_WORDS) as CompanyKind[])
    .map((kind) => ({ kind, hits: KIND_WORDS[kind].filter((word) => count(text, [word]) > 0) }))
    .sort((a, b) => b.hits.length - a.hits.length);
  const best = kinds[0];
  const kind =
    input.kind ?? sheet?.kind ?? (best && best.hits.length > 0 ? best.kind : "product_india");
  const kindBecause = input.kind
    ? "You chose it."
    : sheet
      ? `We have a sheet for ${sheet.name}.`
      : best && best.hits.length > 0
        ? `The advert mentions ${best.hits.slice(0, 3).join(", ")}.`
        : "The advert doesn't say, so this is a guess. Change it if you know better.";

  const head = text.slice(0, 160);
  const named =
    ROLE_WORDS.find(([, words]) => count(head, words) > 0) ??
    ROLE_WORDS.map(([role, words]) => [role, words, count(text, words)] as const)
      .filter(([, , hits]) => hits > 0)
      .sort((a, b) => b[2] - a[2])[0];
  const role = input.role ?? named?.[0] ?? "ai_engineer";
  const seen = named?.[1].find((word) => count(text, [word]) > 0);
  const roleBecause = input.role
    ? "You chose it."
    : seen
      ? `The advert says “${seen}”.`
      : "The advert doesn't name a role we know. Choose the closest one.";

  const years = /(\d{1,2})\s*(?:\+|-|–|to)?\s*(?:\d{1,2}\s*)?\+?\s*(?:years|yrs)/.exec(text);
  const flags = [
    ...(count(text, ["bond", "service agreement"])
      ? ["It mentions a bond or service agreement. Ask how long, and what leaving early costs."]
      : []),
    ...(count(text, ["unpaid"])
      ? ["It says unpaid. Ask what you'd learn, from whom, and for how long."]
      : []),
    ...(count(text, ["registration fee", "security deposit", "training fee", "refundable deposit"])
      ? ["It asks for money. Real employers never charge you for a job. Be careful."]
      : []),
    ...(skills.length >= 12
      ? [
          `It asks for ${skills.length} different skills. Nobody has them all: ask what the first three months look like.`,
        ]
      : []),
    ...(count(text, ["rockstar", "ninja", "guru"])
      ? ["It looks for a “rockstar”. Ask how many people are on the team."]
      : []),
  ];
  return {
    company: name || "This company",
    sheetId: sheet?.id ?? null,
    kind,
    kindBecause,
    role,
    roleBecause,
    skills,
    years: years?.[1] ? Number(years[1]) : null,
    flags,
  };
}

export const PLAN_DAYS = [7, 30, 90] as const;
export type PlanDays = (typeof PLAN_DAYS)[number];
export type PlanTask = {
  text: string;
  /** Where it's done. */
  to:
    | { kind: "course"; id: DeskCourseId }
    | { kind: "topic"; id: InterviewTopicId }
    | { kind: "sim"; id: string; mode: "practice" | "timed" }
    | { kind: "lab"; id: string }
    | { kind: "say"; id: string };
};
export type PlanBlock = { from: number; to: number; title: string; why: string; tasks: PlanTask[] };

const unique = <T>(items: readonly T[]) => [...new Set(items)];

/**
 * A plan for the days that are left: drill what they ask, take rounds, rehearse. The shorter the
 * time, the less that's new: in the last week nobody learns a new subject.
 */
export function companyPlan(
  check: CompanyCheck,
  days: PlanDays,
  rounds: readonly { id: string; title: string }[],
  courseTitle: (id: DeskCourseId) => string,
  topicTitle: (id: InterviewTopicId) => string,
): PlanBlock[] {
  const path = ROLE_PATHS[check.role];
  const asked = check.skills.filter((entry) => entry.must);
  const wanted = asked.length ? asked : check.skills;
  const topics = unique([
    ...wanted.flatMap((s) => s.topics),
    ...path.steps.flatMap((s) => s.topics),
  ]);
  const courses = unique([
    ...wanted.flatMap((s) => s.courses),
    ...path.steps.flatMap((s) => s.courses),
  ]);
  const labs = unique(path.steps.flatMap((s) => s.labs));
  const learn = (ids: readonly DeskCourseId[]): PlanTask[] =>
    ids.map((id) => ({
      text: `${courseTitle(id)}: the modules you haven't done`,
      to: { kind: "course", id },
    }));
  const drill = (ids: readonly InterviewTopicId[]): PlanTask[] =>
    ids.map((id) => ({
      text: `Answer the ${topicTitle(id)} questions aloud`,
      to: { kind: "topic", id },
    }));
  const sim = (index: number, mode: "practice" | "timed"): PlanTask[] => {
    const round = rounds[index % Math.max(1, rounds.length)];
    return round
      ? [
          {
            text: `${mode === "timed" ? "Timed" : "Practice"} round: ${round.title}`,
            to: { kind: "sim", id: round.id, mode },
          },
        ]
      : [];
  };
  const play = (ids: readonly string[]): PlanTask[] =>
    ids.map((id) => ({ text: "Lab module to see it move", to: { kind: "lab", id } }));
  const say = (from: number, to: number): PlanTask[] =>
    path.final
      .slice(from, to)
      .map((text, i) => ({ text, to: { kind: "say", id: `${check.role}-${from + i}` } }));
  const company = COMPANY_KINDS[check.kind].label.toLowerCase();

  if (days === 7)
    return [
      {
        from: 1,
        to: 2,
        title: "Know what's coming",
        why: "Nothing new this week. Sharpen what you have.",
        tasks: [...drill(topics.slice(0, 2)), ...sim(0, "practice")],
      },
      {
        from: 3,
        to: 4,
        title: "Drill the gaps",
        why: "The topics they name most often in the advert.",
        tasks: [...drill(topics.slice(2, 5)), ...sim(1, "timed")],
      },
      {
        from: 5,
        to: 6,
        title: "Rehearse",
        why: `One full round under the clock, in the style of ${company} employers.`,
        tasks: [...sim(2, "timed"), ...say(0, 3)],
      },
      {
        from: 7,
        to: 7,
        title: "Rest and read",
        why: "Read your own project once more, look up who you'll meet, sleep.",
        tasks: [
          {
            text: "Tell your best project in two minutes, twice",
            to: { kind: "say", id: "project" },
          },
        ],
      },
    ];
  if (days === 30)
    return [
      {
        from: 1,
        to: 10,
        title: "Close the largest gaps",
        why: "What the advert asks for and you haven't learned.",
        tasks: [...learn(courses.slice(0, 3)), ...play(labs.slice(0, 2))],
      },
      {
        from: 11,
        to: 18,
        title: "Build something they'd recognise",
        why: "One project close to their work beats five tutorials.",
        tasks: [
          ...path.projects.slice(0, 1).map((project): PlanTask => ({
            text: `Project: ${project.title}. ${project.proves}`,
            to: { kind: "say", id: "build" },
          })),
          ...drill(topics.slice(0, 3)),
        ],
      },
      {
        from: 19,
        to: 25,
        title: "Rounds",
        why: "First without a clock, then with one.",
        tasks: [...sim(0, "practice"), ...sim(1, "timed"), ...drill(topics.slice(3, 6))],
      },
      {
        from: 26,
        to: 30,
        title: "Rehearse and rest",
        why: "The last days are for calm, not for new things.",
        tasks: [...sim(2, "timed"), ...say(0, 3)],
      },
    ];
  return [
    {
      from: 1,
      to: 30,
      title: "Foundations",
      why: "Enough time to do it properly. Learn in the order of the path.",
      tasks: [...learn(courses.slice(0, 4)), ...play(labs.slice(0, 3))],
    },
    {
      from: 31,
      to: 55,
      title: "Depth in what they ask",
      why: "The advert's own words, one after the other.",
      tasks: [
        ...learn(courses.slice(4, 7)),
        ...drill(topics.slice(0, 4)),
        ...play(labs.slice(3, 5)),
      ],
    },
    {
      from: 56,
      to: 72,
      title: "Two projects",
      why: "One that's close to them, one that's yours.",
      tasks: path.projects.map((project): PlanTask => ({
        text: `Project: ${project.title}. ${project.proves}`,
        to: { kind: "say", id: "build" },
      })),
    },
    {
      from: 73,
      to: 84,
      title: "Rounds",
      why: "Practice first, then the clock, then the report.",
      tasks: [
        ...sim(0, "practice"),
        ...sim(1, "timed"),
        ...sim(2, "timed"),
        ...drill(topics.slice(4, 7)),
      ],
    },
    {
      from: 85,
      to: 90,
      title: "Rehearse and rest",
      why: "Everything is there. Now say it calmly.",
      tasks: say(0, 3),
    },
  ];
}
