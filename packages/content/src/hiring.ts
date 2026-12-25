/**
 * Company hiring journeys: one company and role, the skills it looks for, and its rounds in the
 * order a candidate usually meets them, from the online assessment to HR.
 *
 * The sequences follow the pattern candidates describe in public interview reports. They are not
 * official, they change by team and year, and no question here comes from a company: every
 * question is Witness's own, written for the skill a round tests. The page says so.
 */
import type { TestDefinition } from "@witness/shared";

export type HiringRoundKind =
  | "oa"
  | "technical"
  | "machine-coding"
  | "system-design"
  | "repo"
  | "project"
  | "behavioural"
  | "depth"
  | "hr";

export type HiringRound = {
  kind: HiringRoundKind;
  title: string;
  /** What happens in it, in a line. */
  what: string;
  minutes: number;
  /** Questions of this round; without them, the usual ones for its kind. */
  prompts?: string[];
};

export type HiringSkill = {
  name: string;
  why: string;
  /** A Learn course that teaches it, when there is one. */
  course?: string;
};

export type HiringJourney = {
  id: string;
  company: string;
  role: string;
  kind: "product" | "service" | "startup";
  summary: string;
  skills: HiringSkill[];
  rounds: HiringRound[];
  /** The online assessment: its practice problems and the timed test built from the same pool. */
  oa: {
    testId: string;
    minutes: number;
    practice: string[];
    /** On a desk's track: the practice sets it draws on, and the sheet that prepares for it. */
    courses?: string[];
    sheet?: string;
  };
};

/** Questions each kind of interview round asks, in our own words. Witty adds follow-ups. */
export const ROUND_PROMPTS: Record<
  Exclude<HiringRoundKind, "oa" | "repo" | "project">,
  string[]
> = {
  technical: [
    "You're given an array of numbers and a target. Talk me through how you'd find two numbers that add up to the target, starting with the simplest idea.",
    "Your first idea works. What is its time complexity, and how could you make it faster?",
    "How would you test your solution? Name the inputs you'd try first.",
    "Explain the difference between a hash map and an array to someone who has used neither.",
    "When would you choose recursion over a loop, and what's the risk?",
  ],
  "machine-coding": [
    "Build a search box that filters a list as the user types. What components would you make, and what state does each hold?",
    "The list has 10,000 items and typing feels slow. What would you change?",
    "How would you make the search box usable by keyboard and screen readers?",
    "Where would you put the code that fetches the list, and how do you show loading and errors?",
  ],
  "system-design": [
    "Design a URL shortener for a college fest: what does it need to do, and what are the main parts?",
    "How would you generate the short codes so two links never get the same one?",
    "The fest goes viral and traffic grows a hundred times. What breaks first, and what do you add?",
    "What would you store in a cache, and what happens when the cache is wrong?",
  ],
  behavioural: [
    "Tell me about a time you disagreed with a teammate. What happened, and what did you do?",
    "Describe a deadline you nearly missed. What did you change afterwards?",
    "Tell me about a mistake you made in a project. How did you find it and fix it?",
    "Give an example of learning something new quickly because a project needed it.",
  ],
  depth: [
    "Pick the project you're proudest of. What problem does it solve, and for whom?",
    "What was the hardest bug in it, and how did you find the cause?",
    "If you rebuilt it today, what would you do differently, and why?",
    "Which part would break first with a thousand users, and how would you know?",
  ],
  hr: [
    "Why this company, and why this role?",
    "Where do you want to be in two years?",
    "Are you comfortable relocating or working in shifts if the team needs it?",
    "What questions do you have for us?",
  ],
};

const PRODUCT_OA = [
  "p-js-two-sum",
  "p-js-longest-unique-substring",
  "p-js-merge-intervals",
  "p-js-top-k-frequent",
  "p-js-product-except-self",
  "p-js-count-islands",
];
const SERVICE_OA = [
  "p-js-palindrome",
  "p-js-second-largest",
  "p-js-anagram",
  "p-pg-second-salary",
  "p-js-is-prime",
  "p-pg-duplicate-emails",
];

const round = (kind: HiringRoundKind, title: string, what: string, minutes: number) => ({
  kind,
  title,
  what,
  minutes,
});

const OA = (minutes: number, questions: string) =>
  round("oa", "Online assessment", `${questions}, on a clock, with no help.`, minutes);

const JOURNEYS: Omit<HiringJourney, "oa">[] = [
  {
    id: "microsoft-sde",
    company: "Microsoft",
    role: "Software engineer (full stack)",
    kind: "product",
    summary:
      "Coding problems first, then interview rounds on data structures, design and how you work with others.",
    skills: [
      { name: "Data structures and algorithms", why: "Every coding round", course: "javascript" },
      {
        name: "JavaScript and TypeScript",
        why: "Front-end and full-stack teams",
        course: "javascript",
      },
      { name: "React", why: "Most web teams' UI", course: "react" },
      {
        name: "APIs with Node.js",
        why: "Back-end questions and the project round",
        course: "node",
      },
      { name: "SQL", why: "Data questions come up in design", course: "postgres" },
      { name: "Communication", why: "Interviewers score how you explain" },
    ],
    rounds: [
      OA(90, "Two or three coding problems"),
      round("technical", "Coding interview 1", "A problem solved aloud, then edge cases.", 60),
      round("technical", "Coding interview 2", "A harder problem, with complexity.", 60),
      round("system-design", "Design", "A small system, its parts and its limits.", 60),
      round("behavioural", "Behavioural", "Teamwork, ownership and learning.", 45),
      round("hr", "Hiring manager and HR", "Fit, team and offer.", 30),
    ],
  },
  {
    id: "google-swe",
    company: "Google",
    role: "Software engineer, early career",
    kind: "product",
    summary: "Algorithm-heavy rounds where clear thinking aloud counts as much as the final code.",
    skills: [
      { name: "Algorithms and complexity", why: "Each coding round", course: "javascript" },
      { name: "Graphs and trees", why: "Common in harder rounds", course: "javascript" },
      { name: "Testing your own code", why: "Interviewers ask for test cases" },
      { name: "Communication", why: "Thinking aloud is scored" },
    ],
    rounds: [
      OA(90, "Two coding problems"),
      round("technical", "Technical phone screen", "One problem in a shared doc.", 45),
      round("technical", "Onsite coding 1", "Arrays, strings and hashing.", 45),
      round("technical", "Onsite coding 2", "Graphs, trees or dynamic programming.", 45),
      round("behavioural", "Googleyness and leadership", "How you work with people.", 45),
    ],
  },
  {
    id: "amazon-sde",
    company: "Amazon",
    role: "SDE 1",
    kind: "product",
    summary: "An online assessment, then rounds that mix coding with stories about how you work.",
    skills: [
      { name: "Data structures and algorithms", why: "Every round has code", course: "javascript" },
      { name: "Telling a story with STAR", why: "Behavioural questions in each round" },
      { name: "Design basics", why: "Scaling questions for SDE roles" },
      { name: "SQL", why: "Data handling questions", course: "postgres" },
    ],
    rounds: [
      OA(105, "Two coding problems and a work-style survey"),
      round("technical", "Coding and principles 1", "A problem, then a story.", 60),
      round("technical", "Coding and principles 2", "A harder problem, then a story.", 60),
      round("behavioural", "Bar raiser", "Ownership, judgment and depth.", 60),
    ],
  },
  {
    id: "atlassian-fs",
    company: "Atlassian",
    role: "Full stack engineer",
    kind: "product",
    summary: "Practical coding, a machine-coding style build and a values round.",
    skills: [
      { name: "JavaScript depth", why: "Practical coding rounds", course: "javascript" },
      { name: "React", why: "The build round", course: "react" },
      { name: "APIs and data", why: "Full-stack design", course: "node" },
      { name: "Working in a codebase", why: "Code design and review questions" },
    ],
    rounds: [
      OA(90, "Coding problems"),
      round("machine-coding", "Code design", "Build and extend a small feature.", 60),
      round("repo", "Codebase round", "Change a repository you've never seen.", 60),
      round("system-design", "System design", "A product feature end to end.", 60),
      round("behavioural", "Values", "How you work with a team.", 45),
    ],
  },
  {
    id: "flipkart-ui",
    company: "Flipkart",
    role: "UI engineer",
    kind: "product",
    summary: "JavaScript fundamentals, a machine-coding build, and front-end design.",
    skills: [
      {
        name: "JavaScript internals",
        why: "Closures, the event loop, promises",
        course: "javascript",
      },
      { name: "React", why: "Machine coding", course: "react" },
      { name: "CSS layout", why: "Building the UI from a picture", course: "css" },
      { name: "Performance", why: "Lists, images and slow networks" },
    ],
    rounds: [
      OA(90, "Coding problems"),
      round("machine-coding", "Machine coding", "Build a working UI in about 90 minutes.", 90),
      round("technical", "Problem solving", "Data structures with JavaScript.", 60),
      round("system-design", "Front-end design", "Design a page or component system.", 60),
      round("hr", "Hiring manager", "Projects and fit.", 45),
    ],
  },
  {
    id: "razorpay-fs",
    company: "Razorpay",
    role: "Software engineer (full stack)",
    kind: "startup",
    summary:
      "Practical problem solving, then a project deep dive and design for payments-scale systems.",
    skills: [
      { name: "APIs with Node.js", why: "Back-end rounds", course: "node" },
      { name: "SQL and transactions", why: "Money must never go missing", course: "postgres" },
      { name: "Data structures", why: "The coding round", course: "javascript" },
      { name: "Explaining your project", why: "A full round goes deep on it" },
    ],
    rounds: [
      OA(75, "Coding problems"),
      round("technical", "Problem solving", "A practical coding problem.", 60),
      round("project", "Project deep dive", "Your own project, questioned in depth.", 45),
      round("system-design", "Design", "Reliable services and data.", 60),
      round("behavioural", "Culture", "Ownership and pace.", 30),
    ],
  },
  {
    id: "zoho-dev",
    company: "Zoho",
    role: "Member technical staff",
    kind: "product",
    summary: "Several written and coding rounds, then advanced programming and HR.",
    skills: [
      { name: "Programming basics", why: "Written and coding rounds", course: "javascript" },
      { name: "Logic and puzzles", why: "The first written round" },
      { name: "Object-oriented design", why: "Advanced programming round" },
    ],
    rounds: [
      OA(90, "Aptitude and coding problems"),
      round("technical", "Basic programming", "Short programs, solved fully.", 90),
      round("machine-coding", "Advanced programming", "A small application, built in stages.", 120),
      round("depth", "Technical interview", "Your code and projects, in depth.", 45),
      round("hr", "HR", "Fit and expectations.", 30),
    ],
  },
  {
    id: "tcs-digital",
    company: "TCS",
    role: "Digital / Prime",
    kind: "service",
    summary: "A national-level online test, then technical, managerial and HR interviews.",
    skills: [
      { name: "Programming basics", why: "Coding section of the test", course: "javascript" },
      { name: "SQL", why: "Technical interview staple", course: "postgres" },
      { name: "Web basics", why: "Asked about your projects", course: "html" },
      { name: "Your final-year project", why: "Most of the technical interview" },
    ],
    rounds: [
      OA(90, "Aptitude, reasoning and two coding problems"),
      round("technical", "Technical interview", "Programming, SQL and your project.", 40),
      round("behavioural", "Managerial", "Situations and teamwork.", 25),
      round("hr", "HR", "Documents, relocation and shifts.", 20),
    ],
  },
  {
    id: "infosys-sp",
    company: "Infosys",
    role: "Specialist programmer",
    kind: "service",
    summary: "A hard coding test, then a technical round on problem solving and your projects.",
    skills: [
      {
        name: "Data structures and algorithms",
        why: "The coding test is hard",
        course: "javascript",
      },
      { name: "SQL", why: "Technical round", course: "postgres" },
      { name: "Explaining your project", why: "The technical interview" },
    ],
    rounds: [
      OA(180, "Three coding problems of rising difficulty"),
      round("technical", "Technical interview", "Problem solving and projects.", 45),
      round("hr", "HR", "Fit and joining.", 20),
    ],
  },
  {
    id: "accenture-ase",
    company: "Accenture",
    role: "Associate software engineer",
    kind: "service",
    summary:
      "Cognitive and technical assessments with coding, then a communication round and an interview.",
    skills: [
      { name: "Programming basics", why: "Two coding problems", course: "javascript" },
      { name: "Spoken English", why: "A communication assessment" },
      { name: "Web and SQL basics", why: "Technical questions", course: "html" },
    ],
    rounds: [
      OA(90, "Cognitive questions and two coding problems"),
      round("behavioural", "Communication", "Speaking and listening tasks.", 20),
      round("technical", "Interview", "Technical basics and your project.", 30),
      round("hr", "HR", "Fit and joining.", 15),
    ],
  },
];

export const HIRING: HiringJourney[] = JOURNEYS.map((journey) => {
  const pool = journey.kind === "service" ? SERVICE_OA : PRODUCT_OA;
  const minutes = journey.rounds.find((entry) => entry.kind === "oa")?.minutes ?? 90;
  return { ...journey, oa: { testId: `oa-${journey.id}`, minutes, practice: pool } };
});

export const getHiring = (id: string): HiringJourney | undefined =>
  HIRING.find((journey) => journey.id === id);

/**
 * Each journey's online assessment as a test the test room runs: three problems from its pool,
 * on its clock, with a second set for a retake.
 */
export const OA_TESTS: TestDefinition[] = HIRING.map((journey) => {
  const pool = journey.oa.practice;
  return {
    id: journey.oa.testId,
    title: `${journey.company} online assessment`,
    minutes: Math.min(journey.oa.minutes, 90),
    passMark: 60,
    sets: [pool.slice(0, 3), pool.slice(3, 6)],
  };
});

/**
 * The campus "AI agent round": a file of helper-function stubs (similarity, retrieval, routing)
 * to finish in 45 minutes with no AI. Run in the test room like any assessment.
 */
export const AGENT_ROUND_TEST: TestDefinition = {
  id: "oa-ai-agent-round",
  title: "AI agent round",
  minutes: 45,
  passMark: 60,
  sets: [
    ["ai-agt-4-easy", "ai-agt-4-medium", "ai-agt-4-hard"],
    ["ai-agt-4-easy", "ai-agt-4-medium", "ai-agt-4-hard"],
  ],
};

export const getOaTest = (id: string): TestDefinition | undefined =>
  id === AGENT_ROUND_TEST.id ? AGENT_ROUND_TEST : OA_TESTS.find((test) => test.id === id);
