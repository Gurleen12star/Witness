import type { InterviewTopicId } from "@witness/content";
import {
  AI_ROLES,
  buildAiPlan,
  type AiAnswers,
  type AiCourseId,
  type AiDraft,
  type AiPlan,
  type AiRole,
  type AiTrackId,
} from "@witness/shared";

export type Roadmap = {
  id: string;
  kind: "goal" | "role";
  title: string;
  blurb: string;
  /** The answers this roadmap stands for; "Use this roadmap" starts the questionnaire with them. */
  answers: AiAnswers;
  topics: InterviewTopicId[];
  /** What the roadmap adds beyond the courses. */
  notes: string[];
};

const base = (track: AiTrackId, role: AiRole): AiAnswers => ({
  track,
  role,
  goals: ["placement"],
  companies: [],
  knows: [],
  start: "beginning",
  hours: "h10",
  deadline: "none",
  style: "logic_first",
  compute: "colab",
});

const ROLE_TOPICS: Partial<Record<AiRole, InterviewTopicId[]>> = {
  ai_engineer: ["python", "llm", "nlp", "system_design", "mlops"],
  ml_engineer: ["python", "ml_basics", "evaluation", "deep_learning", "system_design", "mlops"],
  applied_scientist: ["ml_basics", "deep_learning", "evaluation", "stats", "probability"],
  data_scientist: ["sql", "stats", "ml_basics", "evaluation", "case", "trees"],
  data_analyst: ["sql", "stats", "case", "python"],
  mlops_engineer: ["mlops", "system_design", "python", "ml_basics"],
  nlp_engineer: ["nlp", "llm", "deep_learning", "evaluation"],
  cv_engineer: ["cv", "deep_learning", "evaluation", "python"],
  genai_engineer: ["llm", "nlp", "system_design", "python"],
  research_engineer: ["deep_learning", "ml_basics", "probability", "llm"],
};

function roleRoadmaps(): Roadmap[] {
  return AI_ROLES.filter((role) => role.id !== "not_sure").flatMap((role) => {
    const topics = ROLE_TOPICS[role.id] ?? ["ml_basics"];
    const answers = base(role.track, role.id);
    return [
      {
        id: `role-${role.id}`,
        kind: "role" as const,
        title: role.label,
        blurb: role.description,
        answers,
        topics,
        notes: [
          "Every course in order, nothing assumed.",
          "Projects at the end of each level go in your portfolio.",
        ],
      },
      {
        id: `role-${role.id}-intern`,
        kind: "role" as const,
        title: `${role.label}: internship prep`,
        blurb: "The core of the path in three months, aimed at internship rounds.",
        answers: {
          ...answers,
          goals: ["internship"],
          hours: "h15",
          deadline: "m3",
          knows: ["python"],
          start: "known",
        },
        topics,
        notes: [
          "Assumes you can already write Python.",
          "Ends with interview sheets for the role.",
        ],
      },
      {
        id: `role-${role.id}-interview`,
        kind: "role" as const,
        title: `${role.label}: interview prep`,
        blurb:
          "For people who've learned it once: short checks on the basics, depth where interviews probe.",
        answers: {
          ...answers,
          goals: ["placement"],
          hours: "h15",
          deadline: "m1",
          knows: ["python", "maths", "statistics", "data", "ml"],
          start: "known",
        },
        topics,
        notes: [
          "Basics become short checks you can pass in an evening.",
          "Practise every topic's questions out loud.",
        ],
      },
    ];
  });
}

const custom = (
  track: AiTrackId,
  role: AiRole,
  goal: AiAnswers["goals"][number],
  courses: AiCourseId[],
  extra: Partial<AiAnswers> = {},
): AiAnswers => ({
  ...base(track, role),
  goals: [goal],
  start: "custom",
  custom: courses,
  ...extra,
});

function goalRoadmaps(): Roadmap[] {
  return [
    {
      id: "goal-internship",
      kind: "goal",
      title: "Internship in data or ML",
      blurb: "The shortest honest path to clearing ML and data internship rounds.",
      answers: {
        ...base("data_science", "data_scientist"),
        goals: ["internship"],
        hours: "h10",
        deadline: "m6",
      },
      topics: ["python", "sql", "stats", "ml_basics", "evaluation"],
      notes: [
        "Two portfolio projects with real data.",
        "A Kaggle notebook you can talk about for ten minutes.",
      ],
    },
    {
      id: "goal-placement",
      kind: "goal",
      title: "Campus placements, AI roles",
      blurb: "Coding, ML fundamentals and one specialisation, timed to the placement season.",
      answers: {
        ...base("ai_ml", "ml_engineer"),
        goals: ["placement"],
        hours: "h15",
        deadline: "m6",
      },
      topics: ["python", "ml_basics", "evaluation", "deep_learning", "case"],
      notes: ["Keep solving data structures problems alongside: most online tests start there."],
    },
    {
      id: "goal-gate",
      kind: "goal",
      title: "GATE Data Science and AI",
      blurb:
        "Probability, statistics, linear algebra, calculus, Python, databases, ML and AI search and reasoning.",
      answers: custom(
        "data_science",
        "data_scientist",
        "gate",
        ["maths_ml", "stats_ml", "python_ml", "sql_ds", "ml", "dl"],
        { hours: "h15", deadline: "m12" },
      ),
      topics: ["probability", "stats", "ml_basics", "sql"],
      notes: [
        "Check the official GATE DA syllabus for your exam year; it changes.",
        "AI search, logic and reasoning under uncertainty are covered in the ML course's last level.",
        "Practise numerical-answer questions under time.",
      ],
    },
    {
      id: "goal-higher",
      kind: "goal",
      title: "Masters or PhD",
      blurb: "Maths depth, research-grade ML and deep learning, and a project worth writing up.",
      answers: {
        ...base("ai_ml", "research_engineer"),
        goals: ["higher_studies"],
        hours: "h10",
        deadline: "m12",
      },
      topics: ["deep_learning", "ml_basics", "probability", "llm"],
      notes: [
        "Reproduce one paper's main result.",
        "Write it up in a short report with honest failures.",
      ],
    },
    {
      id: "goal-projects",
      kind: "goal",
      title: "Build AI projects",
      blurb: "From Python to a deployed RAG app and an agent, with free tools all the way.",
      answers: custom("ai_ml", "ai_engineer", "projects", [
        "python_ml",
        "ml",
        "nlp",
        "genai",
        "agents",
        "mlops",
      ]),
      topics: ["llm", "mlops"],
      notes: [
        "Deploy on Hugging Face Spaces for free.",
        "Use GitHub Actions to test it on every push.",
      ],
    },
    {
      id: "goal-switch",
      kind: "goal",
      title: "Switch into data",
      blurb: "For working people: SQL and analysis first, so you're useful at work within weeks.",
      answers: {
        ...base("data_science", "data_analyst"),
        goals: ["switch"],
        hours: "h6",
        deadline: "m6",
      },
      topics: ["sql", "stats", "case"],
      notes: ["Use a dataset from your current job's domain for projects."],
    },
  ];
}

export const ROADMAPS: Roadmap[] = [...goalRoadmaps(), ...roleRoadmaps()];
export const roadmapById = (id: string) => ROADMAPS.find((roadmap) => roadmap.id === id);

const plans = new Map<string, AiPlan>();
/** The plan a roadmap makes, worked out once. */
export function planOf(roadmap: Roadmap): AiPlan {
  const cached = plans.get(roadmap.id);
  if (cached) return cached;
  const plan = buildAiPlan(roadmap.answers);
  plans.set(roadmap.id, plan);
  return plan;
}

export const draftOf = (roadmap: Roadmap): AiDraft => ({ ...roadmap.answers });
