import type { InterviewTopicId } from "@witness/content";
import {
  DESK_ROLES,
  buildDeskPlan,
  KNOWS_FOR,
  type DeskAnswers,
  type DeskCourseId,
  type DeskDraft,
  type DeskPlan,
  type DeskRole,
  type DeskTrackId,
} from "@witness/shared";

export type Roadmap = {
  id: string;
  kind: "goal" | "role";
  title: string;
  blurb: string;
  /** The answers this roadmap stands for; "Use this roadmap" starts the questionnaire with them. */
  answers: DeskAnswers;
  topics: InterviewTopicId[];
  /** What the roadmap adds beyond the courses. */
  notes: string[];
};

const base = (track: DeskTrackId, role: DeskRole): DeskAnswers => ({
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

const ROLE_TOPICS: Partial<Record<DeskRole, InterviewTopicId[]>> = {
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

/** Roles that two tracks share get an id for each; the first tracks' ids stay as they were. */
const roadId = (track: DeskTrackId, role: DeskRole) =>
  track === "ai_ml" || track === "data_science" ? `role-${role}` : `role-${track}-${role}`;

function roleRoadmaps(): Roadmap[] {
  return DESK_ROLES.filter((role) => role.id !== "not_sure").flatMap((role) => {
    const topics = ROLE_TOPICS[role.id] ?? ["ml_basics"];
    return role.tracks.flatMap((track) => {
      const answers = base(track, role.id);
      return [
        {
          id: roadId(track, role.id),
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
          id: `${roadId(track, role.id)}-intern`,
          kind: "role" as const,
          title: `${role.label}: internship prep`,
          blurb: "The core of the path in three months, aimed at internship rounds.",
          answers: {
            ...answers,
            goals: ["internship"],
            hours: "h15",
            deadline: "m3",
            knows: [...KNOWS_FOR[track].slice(0, 1)],
            start: "known",
          },
          topics,
          notes: [
            "Assumes you've met the first course already.",
            "Ends with interview sheets for the role.",
          ],
        },
        {
          id: `${roadId(track, role.id)}-interview`,
          kind: "role" as const,
          title: `${role.label}: interview prep`,
          blurb:
            "For people who've learned it once: short checks on the basics, depth where interviews probe.",
          answers: {
            ...answers,
            goals: ["placement"],
            hours: "h15",
            deadline: "m1",
            knows: [...KNOWS_FOR[track].slice(0, 5)],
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
  });
}

const custom = (
  track: DeskTrackId,
  role: DeskRole,
  goal: DeskAnswers["goals"][number],
  courses: DeskCourseId[],
  extra: Partial<DeskAnswers> = {},
): DeskAnswers => ({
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

/** The goals of the newer tracks: what most students come for, with the time it honestly takes. */
function moreGoals(): Roadmap[] {
  const goal = (
    id: string,
    title: string,
    blurb: string,
    answers: DeskAnswers,
    notes: string[],
  ): Roadmap => ({ id: `goal-${id}`, kind: "goal", title, blurb, answers, topics: [], notes });
  return [
    goal(
      "data-analyst-fast",
      "Data analyst in three months",
      "Excel, SQL and Power BI first: what most Indian job adverts for analysts ask.",
      { ...base("data_science", "data_analyst"), hours: "h15", deadline: "m3" },
      ["Three projects on real data, at the top of a one-page resume.", "Apply from week eight."],
    ),
    goal(
      "bi",
      "Power BI developer",
      "From a clean sheet to a star schema, DAX and a report a company runs on.",
      { ...base("data_science", "bi_developer"), deadline: "m3" },
      ["Publish one report to the web and link it in your resume."],
    ),
    goal(
      "cs-placement",
      "Placement fundamentals",
      "OS, OOP, DBMS and networks at the depth campus interviews ask.",
      { ...base("fundamentals", "sde_1"), deadline: "m3" },
      ["Say every answer aloud once.", "Do DSA alongside: online tests start there."],
    ),
    goal(
      "design-rounds",
      "Crack design rounds",
      "Networks and databases as a refresher, then system design on the whiteboard.",
      custom("fundamentals", "sde_senior", "placement", ["cn", "dbms", "sys_design"]),
      ["Draw first, talk while you draw, and end with numbers."],
    ),
    goal(
      "semester",
      "Semester exams, CSE and IT",
      "The five core subjects, unit by unit, with the numericals exams love.",
      { ...base("fundamentals", "sde_intern"), goals: ["university"], deadline: "m6" },
      ["Build a roadmap from your own syllabus for the exact order."],
    ),
    goal(
      "dsa-placement",
      "Campus placement in six months",
      "Every pattern from arrays to dynamic programming, in the order that sticks.",
      { ...base("dsa", "sde_1"), deadline: "m6" },
      ["Two problems a day beat fourteen on a Sunday.", "Start a company sheet in month four."],
    ),
    goal(
      "dsa-intern",
      "Internship in ten weeks",
      "The structures internship rounds use, without the parts they don't.",
      { ...base("dsa", "sde_intern"), goals: ["internship"], hours: "h15", deadline: "m3" },
      ["Take one timed set a week."],
    ),
    goal(
      "dsa-contest",
      "Contests and hard rounds",
      "Graphs, dynamic programming, segment trees and number theory.",
      custom("dsa", "sde_2", "contests", [
        "dsa_search",
        "dsa_greedy",
        "dsa_graphs",
        "dsa_dp",
        "dsa_advanced",
        "dsa_bits",
      ]),
      ["Read other people's solutions after each contest."],
    ),
    goal(
      "hft-trader",
      "Quant trader",
      "Speed maths, probability, market games and options.",
      { ...base("hft", "quant_trader"), deadline: "m6" },
      ["Ten minutes of mental maths every single day."],
    ),
    goal(
      "hft-cpp",
      "Low-latency C++ engineer",
      "Modern C++, the machine underneath, and the systems trading firms build.",
      { ...base("hft", "hft_engineer"), deadline: "m6" },
      ["Measure everything you claim.", "Keep DSA warm: the first round is still coding."],
    ),
    goal(
      "hft-researcher",
      "Quant researcher",
      "Probability and statistics to signals and honest backtests.",
      { ...base("hft", "quant_researcher"), deadline: "m12" },
      ["Write one signal up as a two-page paper."],
    ),
  ];
}

export const ROADMAPS: Roadmap[] = [...goalRoadmaps(), ...moreGoals(), ...roleRoadmaps()];
export const roadmapsFor = (track: DeskTrackId) =>
  ROADMAPS.filter((roadmap) => roadmap.answers.track === track);
export const roadmapById = (id: string) => ROADMAPS.find((roadmap) => roadmap.id === id);

const plans = new Map<string, DeskPlan>();
/** The plan a roadmap makes, worked out once. */
export function planOf(roadmap: Roadmap): DeskPlan {
  const cached = plans.get(roadmap.id);
  if (cached) return cached;
  const plan = buildDeskPlan(roadmap.answers);
  plans.set(roadmap.id, plan);
  return plan;
}

export const draftOf = (roadmap: Roadmap): DeskDraft => ({ ...roadmap.answers });
