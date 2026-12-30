import type { DeskCourseId, TrackId } from "@witness/shared";
import { ROUND_TASKS } from "./briefs";

/**
 * How each role is hired: which rounds there are, in which order, and what each one asks. The
 * order is the usual one for the role, from what candidates and guides describe in public. The
 * questions are Witness's own.
 */
export type Length = "short" | "full" | "loop";
/** Where a round's questions come from. */
type Talk = {
  /** Questions of the hiring paths: a role there, and the kind of round. */
  from?: { role: string; kind: string };
  courses?: DeskCourseId[];
  ask?: string[];
  count: number;
};
export type Round = {
  title: string;
  line: string;
  /** The shortest interview that has it. */
  in: Length;
} & (
  | ({ kind: "talk"; board?: boolean } & Talk)
  | { kind: "code"; pool: readonly string[]; minutes: number; language?: "javascript" | "cpp" }
  | { kind: "repo"; pool: "web" | "react" | string[]; minutes: number }
);
export type Loop = { id: string; label: string; what: string; rounds: Round[] };

const RANK: Record<Length, number> = { short: 0, full: 1, loop: 2 };
export const roundsIn = (loop: Loop, length: Length) =>
  loop.rounds.filter((entry) => RANK[entry.in] <= RANK[length]);
/** An answer and its follow-up take about three minutes; work is talked through afterwards. */
export const minutesOf = (loop: Loop, length: Length) =>
  Math.ceil(
    (roundsIn(loop, length).reduce(
      (sum, entry) => sum + (entry.kind === "talk" ? entry.count * 3 : entry.minutes + 6),
      0,
    ) +
      5) /
      5,
  ) * 5;

const talk = (
  title: string,
  line: string,
  from: { role: string; kind: string } | DeskCourseId[] | string[],
  count: number,
  within: Length = "full",
  board = false,
): Round => ({
  kind: "talk",
  title,
  line,
  in: within,
  count,
  ...(Array.isArray(from)
    ? from.some((entry) => entry.includes(" "))
      ? { ask: from as string[] }
      : { courses: from as DeskCourseId[] }
    : { from }),
  ...(board ? { board } : {}),
});
const code = (
  title: string,
  line: string,
  pool: readonly string[],
  minutes: number,
  within: Length = "full",
  language?: "javascript" | "cpp",
): Round => ({
  kind: "code",
  title,
  line,
  pool,
  minutes,
  in: within,
  ...(language ? { language } : {}),
});
const repo = (
  line: string,
  pool: "web" | "react" | string[],
  minutes = 30,
  within: Length = "full",
): Round => ({ kind: "repo", title: "Repository round", line, pool, minutes, in: within });

const of = (role: string, kind: string) => ({ role, kind });
const people = (line: string, ask: string[], within: Length = "loop") =>
  talk("Working with people", line, ask, 2, within);
const STORIES = [
  "Tell me about a time you disagreed with a teammate. What happened, and what did you do?",
  "Describe a deadline you nearly missed. What did you change afterwards?",
  "Tell me about a mistake you made in a project. How did you find it and fix it?",
  "Give an example of learning something new quickly because a project needed it.",
];
const DATA_STORIES = [
  "Tell me about a time your analysis changed what somebody did. What if it hadn't?",
  "Describe a time you explained a number to somebody who didn't want to hear it.",
];
const MODEL_STORIES = [
  "Tell me about a model or an analysis that didn't work. How did you find out, and what did you do?",
  "Tell me about something you learned quickly because a project needed it.",
];
const FRONT = [
  "What happens between a click on a button and the change on the screen in a React app?",
  "When does an effect run, and what goes wrong when its list of dependencies is incomplete?",
  "Why does React ask for a key on each item of a list, and why is the index often a bad one?",
];
const BACK = [
  "A request reaches your server. Tell me everything that happens until the answer leaves it.",
  "How would you make sure that a student can only change their own order?",
  "An endpoint got slow this week. How do you find out why?",
];
const SEARCH_BOX = [
  "Build a search box that filters a list as the user types. What components would you make, and what state does each hold?",
  "The list has 10,000 items and typing feels slow. What would you change?",
  "How would you make the search box usable by keyboard and screen readers?",
  "Where would you put the code that fetches the list, and how do you show loading and errors?",
];
const SHORTENER = [
  "Design a URL shortener for a college fest: what does it need to do, and what are the main parts?",
  "How would you generate the short codes so two links never get the same one?",
  "The fest goes viral and traffic grows a hundred times. What breaks first, and what do you add?",
];
const SQL_EASY = ["pb-sch-count", "pb-shp-city-sales", "pb-hos-unpaid", "pb-sch-lazy"];
const SQL = ["pb-shp-months", "pb-sch-best", "pb-shp-never", "pb-shp-first", "pb-hos-share"];
const SQL_DEEP = ["pb-shp-gap", "pb-shp-running", "pb-sch-rank", "pb-shp-share", "pb-hos-month"];

const FULL_STACK: Loop[] = [
  {
    id: "full_stack",
    label: "Full stack developer",
    what: "Both ends of a web app, code against the clock, then a change in a real one.",
    rounds: [
      talk(
        "Front end and back end",
        "How a page and its server really work.",
        [
          FRONT[0] ?? "",
          BACK[0] ?? "",
          FRONT[1] ?? "",
          BACK[1] ?? "",
          FRONT[2] ?? "",
          BACK[2] ?? "",
        ],
        3,
        "short",
      ),
      code(
        "Coding round",
        "One problem in the full editor.",
        ROUND_TASKS.full_stack,
        20,
        "short",
        "javascript",
      ),
      repo(
        "A feature or a bug in a React and Express app, with an AI assistant you direct.",
        "web",
      ),
      talk("Databases", "Tables, indexes and two people at once.", ["dbms"], 2),
      talk(
        "System design",
        "A whole system on the whiteboard, then a hundred times the traffic.",
        SHORTENER,
        3,
        "loop",
        true,
      ),
      people("Two real situations.", STORIES),
    ],
  },
  {
    id: "front_end",
    label: "Front-end developer",
    what: "The browser, React, a component designed aloud, and an interface you repair.",
    rounds: [
      talk("Browser and React", "What happens on the screen, and why.", FRONT, 3, "short"),
      code(
        "Coding round",
        "One problem in JavaScript.",
        ROUND_TASKS.full_stack,
        20,
        "short",
        "javascript",
      ),
      talk(
        "Component design",
        "One small part of a page, thought through to the end.",
        SEARCH_BOX,
        4,
        "full",
        true,
      ),
      repo("A change in a React app you've never seen.", "react"),
      people("Two real situations.", STORIES),
    ],
  },
  {
    id: "back_end",
    label: "Back-end developer",
    what: "Servers, SQL, code that has to hold, and a system that grows.",
    rounds: [
      talk("Servers and networks", "The way of a request, and who may do what.", BACK, 3, "short"),
      code(
        "Coding round",
        "One problem in the full editor.",
        ROUND_TASKS.full_stack,
        20,
        "short",
        "javascript",
      ),
      code("SQL round", "One query on real-looking tables.", SQL, 15),
      talk("Databases", "Transactions, indexes and slow queries.", of("SDE 2", "depth"), 3),
      repo("A bug or a feature behind an API.", "web", 30, "loop"),
      talk(
        "System design",
        "A system that is read a hundred times more than it is written.",
        of("SDE 2", "system-design"),
        4,
        "loop",
        true,
      ),
      people("Two real situations.", STORIES),
    ],
  },
];

const AI: Loop[] = [
  {
    id: "ml_engineer",
    label: "ML engineer",
    what: "Fundamentals, an algorithm from scratch, a model repository, then ML system design.",
    rounds: [
      talk(
        "ML fundamentals",
        "From first principles, until you run out of answers.",
        of("ML Engineer", "depth"),
        3,
        "short",
      ),
      code("ML coding", "A small algorithm from scratch, no library.", ROUND_TASKS.ai_ml, 20),
      repo("A model or a pipeline that misbehaves: find out why, fix it, defend it.", [
        "ml_engineer",
        "data_scientist",
      ]),
      talk(
        "ML system design",
        "From the question to a model that runs: data, metric, serving, watching.",
        of("ML Engineer", "system-design"),
        4,
        "loop",
        true,
      ),
      people("A model that failed, and what you did.", MODEL_STORIES),
    ],
  },
  {
    id: "genai_engineer",
    label: "GenAI and agent engineer",
    what: "Language models, retrieval and agents: how they work, break, and get measured.",
    rounds: [
      talk(
        "Language models and agents",
        "Prompts, retrieval, tools, and wrong answers said with confidence.",
        ["genai", "agents", "llm_eval"],
        3,
        "short",
      ),
      code(
        "Coding round",
        "Python on text and records.",
        ["pf-python-ml-py-log", "pf-data-analysis-cl-dedupe", "pf-dsa-pointers-win-text-no-repeat"],
        20,
      ),
      repo("An agent or an LLM feature in a real repository.", [
        "ai_engineer",
        "agent_developer",
        "llm_engineer",
      ]),
      talk(
        "LLM system design",
        "An assistant for a company: sources, cost, safety and evaluation.",
        ["llm_eval", "ai_safety", "ml_design"],
        3,
        "loop",
        true,
      ),
      people("A model that failed, and what you did.", MODEL_STORIES),
    ],
  },
  {
    id: "dl_engineer",
    label: "Deep learning and research engineer",
    what: "Networks in depth, training that goes wrong, and honest experiments.",
    rounds: [
      talk(
        "Deep learning in depth",
        "Architectures, gradients, and a loss that's stuck.",
        of("AI Engineer", "depth"),
        3,
        "short",
      ),
      code(
        "ML coding",
        "Numbers and arrays, written by hand.",
        ["pf-ml-ml-knn", "pf-time-series-ts-gap-fill", "pf-dsa-heaps-heap-near-euclid-list"],
        20,
      ),
      repo("Training code with a silent mistake.", ["dl_engineer", "research_engineer"]),
      talk(
        "Experiments and papers",
        "What would convince you, and what fooled you before?",
        ["dl", "cv", "nlp"],
        3,
        "loop",
      ),
      people("A model that failed, and what you did.", MODEL_STORIES),
    ],
  },
  {
    id: "mlops_engineer",
    label: "MLOps engineer",
    what: "Getting models out, watching them, and getting back quickly when they fail.",
    rounds: [
      talk(
        "Running models",
        "Releases, drift, and serving that holds.",
        ["mlops", "dl_ops"],
        3,
        "short",
      ),
      code(
        "Coding round",
        "Logs, records and limits.",
        ["pf-python-ml-py-log", "pf-hft-systems-limit-log-through", "pf-data-analysis-cl-dedupe"],
        20,
      ),
      repo("A release, a registry or an alarm that cried wolf.", ["mlops_engineer"]),
      talk("Cloud and containers", "Images, clusters and pipelines.", ["cloud_devops"], 2),
      talk(
        "Platform design",
        "From a notebook to a service people rely on.",
        ["ml_design", "sys_design"],
        3,
        "loop",
        true,
      ),
      people("Something that broke, and what you changed.", MODEL_STORIES),
    ],
  },
  {
    id: "ai_product_manager",
    label: "AI product manager",
    what: "No code: which problem, which number, what it costs, and when to say no to AI.",
    rounds: [
      talk(
        "Product case",
        "A problem, a user, and whether AI is the answer at all.",
        ["ai_pm"],
        3,
        "short",
      ),
      talk(
        "Metrics",
        "How you'd know that it works.",
        of("Data Analyst", "system-design"),
        3,
        "short",
      ),
      talk("AI judgement", "Mistakes, cost, safety and trust.", ["ai_safety", "llm_eval"], 3),
      talk(
        "Launch and trade-offs",
        "On the whiteboard: what comes first, what never.",
        ["ai_pm", "product_analytics"],
        3,
        "loop",
        true,
      ),
      people("People who disagree with you.", STORIES, "full"),
    ],
  },
];

const DATA: Loop[] = [
  {
    id: "data_analyst",
    label: "Data analyst",
    what: "SQL first, then what the numbers mean, then a manager who doesn't believe them.",
    rounds: [
      code("SQL round, one", "A query to warm up.", SQL_EASY, 8, "short"),
      code("SQL round, two", "Groups, joins or dates.", SQL, 15, "short"),
      talk(
        "SQL and tools",
        "Said aloud: joins, sheets and reports.",
        of("Data Analyst", "technical"),
        3,
        "short",
      ),
      talk("Statistics", "Is the change real?", of("Data Analyst", "depth"), 2),
      talk(
        "Business case",
        "A number fell. How do you find out why?",
        of("Data Analyst", "system-design"),
        3,
      ),
      code("Python round", "Records that need cleaning.", ROUND_TASKS.data_science, 20, "loop"),
      repo("A small analysis project with a question in it.", ["data_analyst"], 25, "loop"),
      people("Bringing numbers to people.", DATA_STORIES, "full"),
    ],
  },
  {
    id: "business_analyst",
    label: "Business analyst",
    what: "Excel and Power BI, one query, and open business questions.",
    rounds: [
      talk(
        "Sheets and reports",
        "Excel, Power BI, and a messy file.",
        ["excel", "power_bi"],
        3,
        "short",
      ),
      code("SQL round", "One query on real-looking tables.", SQL_EASY, 10, "short"),
      talk(
        "Business case",
        "Open questions. The order of your thinking counts.",
        of("Business Analyst", "system-design"),
        4,
      ),
      talk(
        "Describing data",
        "Say it to a manager in one sentence.",
        ["descriptive", "data_viz"],
        2,
      ),
      people("Bringing numbers to people.", DATA_STORIES, "full"),
      code("SQL round, two", "Groups, joins or dates.", SQL, 15, "loop"),
      talk("Statistics", "Is the change real?", of("Business Analyst", "depth"), 2, "loop"),
    ],
  },
  {
    id: "product_analyst",
    label: "Product analyst",
    what: "Queries on events, experiments, and product sense.",
    rounds: [
      code("SQL round", "Customers, orders and time.", SQL_DEEP, 15, "short"),
      talk(
        "Product sense",
        "Which number, for whom, and why?",
        of("Product Analyst", "system-design"),
        3,
        "short",
      ),
      talk(
        "Experiments",
        "A/B tests, and what can fool you.",
        ["product_analytics", "stats_ml"],
        3,
      ),
      code(
        "Event log round",
        "Cut a log into what users really did.",
        ["pf-product-analytics-log-visits", "pf-python-ml-py-log"],
        20,
      ),
      repo(
        "An analysis project with a question in it.",
        ["data_analyst", "data_scientist"],
        25,
        "loop",
      ),
      people("Bringing numbers to people.", DATA_STORIES, "loop"),
    ],
  },
  {
    id: "data_scientist",
    label: "Data scientist",
    what: "Statistics, a model, code, and a case that ends in a decision.",
    rounds: [
      talk("Statistics", "Tests, chance, and causes.", of("Data Analyst", "depth"), 3, "short"),
      code(
        "Coding round",
        "A small method by hand.",
        ["pf-ml-ml-knn", "pf-time-series-ts-gap-fill", "pf-data-analysis-cl-dedupe"],
        20,
      ),
      talk("Machine learning", "Models, metrics and leaks.", ["predictive", "ml"], 3),
      code("SQL round", "Groups, joins or dates.", SQL, 15),
      repo("A forecast, a test or a cause to pin down.", ["data_scientist"], 30, "loop"),
      talk(
        "Business case",
        "From a question to a decision.",
        of("Data Analyst", "system-design"),
        3,
        "loop",
      ),
      people("Bringing numbers to people.", DATA_STORIES),
    ],
  },
  {
    id: "data_engineer",
    label: "Data engineer",
    what: "SQL in depth, pipelines that may run twice, and tables a team can trust.",
    rounds: [
      code("SQL round", "Windows, dates and running totals.", SQL_DEEP, 15, "short"),
      talk(
        "Pipelines",
        "Late data, runs that repeat, and quality checks.",
        ["data_eng"],
        3,
        "short",
      ),
      code(
        "Python round",
        "Records and logs.",
        ["pf-data-analysis-cl-dedupe", "pf-python-ml-py-log", "pf-product-analytics-log-visits"],
        20,
      ),
      repo("A pipeline that has to survive Monday.", ["data_engineer"]),
      talk(
        "Data platform design",
        "From the source to the report.",
        ["data_eng", "dbms"],
        3,
        "loop",
        true,
      ),
      people("Two real situations.", STORIES),
    ],
  },
];

const EASY_CODE = [
  "pf-dsa-hashing-hash-idea-chain-1",
  "pf-dsa-search-iv-merge",
  "pf-dsa-pointers-win-text-no-repeat",
];
const HARD_CODE = [
  "pf-dsa-search-bin-answer-ship",
  "pf-dsa-graphs-gra-wave-rot",
  "pf-dsa-heaps-heap-near-euclid-list",
  "pf-dsa-graphs-gra-arrow-possible",
  "pf-dsa-greedy-gre-walk-jump-few",
];
const FUNDAMENTALS: Loop[] = [
  {
    id: "sde_intern",
    label: "SDE intern",
    what: "Clear definitions with an example each, and one calm problem.",
    rounds: [
      talk(
        "OOP and databases",
        "One example for each answer.",
        of("SDE Intern", "technical"),
        3,
        "short",
      ),
      code("Coding round", "One problem, solved cleanly.", EASY_CODE, 20),
      talk(
        "Operating systems and networks",
        "What happens under your program.",
        of("SDE Intern", "depth"),
        3,
      ),
      people(
        "How you learn.",
        ["Which subject did you find hardest, and how did you get through it?", STORIES[3] ?? ""],
        "full",
      ),
      code("SQL round", "One short query.", SQL_EASY, 10, "loop"),
    ],
  },
  {
    id: "sde_1",
    label: "SDE 1, new graduate",
    what: "Every core subject at interview depth, a problem, a query and a small design.",
    rounds: [
      talk(
        "Databases and OOP",
        "A schema, a class, and why.",
        of("SDE 1", "technical"),
        3,
        "short",
      ),
      code("Coding round", "One problem in the full editor.", ROUND_TASKS.fundamentals, 20),
      talk("Operating systems and networks", "Numbers and reasons.", of("SDE 1", "depth"), 3),
      code("SQL round", "One query on real-looking tables.", SQL, 15),
      talk(
        "A small design",
        "A system you know from your phone, on the whiteboard.",
        of("SDE 1", "system-design"),
        4,
        "loop",
        true,
      ),
      people("Ownership and learning.", [
        "Tell me about something you built that nobody asked you to build.",
        ...STORIES.slice(0, 2),
      ]),
    ],
  },
  {
    id: "sde_2",
    label: "SDE 2",
    what: "Classes that will change, a database under load, and a real design round.",
    rounds: [
      talk(
        "Low-level design",
        "Classes for a feature that grows, on the whiteboard.",
        of("SDE 2", "technical"),
        4,
        "short",
        true,
      ),
      code(
        "Coding round",
        "One problem in the full editor.",
        ["pf-hft-systems-limit-log-through", ...HARD_CODE],
        25,
      ),
      talk("Databases and performance", "Plans, locks and lost updates.", of("SDE 2", "depth"), 3),
      repo("A change in a codebase you don't know, with an AI assistant.", "web"),
      talk(
        "System design",
        "A whole system, with numbers.",
        of("SDE 2", "system-design"),
        5,
        "loop",
        true,
      ),
      people("Incidents and reviews.", [
        "Tell me about an incident you caused or fixed. What changed after it?",
        STORIES[0] ?? "",
      ]),
    ],
  },
  {
    id: "sde_senior",
    label: "Senior engineer",
    what: "Design and trade-offs carry the decision. You lead the talk.",
    rounds: [
      talk(
        "System design, one",
        "Many readers.",
        of("Senior Engineer", "system-design"),
        4,
        "short",
        true,
      ),
      talk(
        "Design review",
        "Read a design, and improve it.",
        of("Senior Engineer", "technical"),
        3,
      ),
      repo("A change in a codebase you don't know. They watch how you judge the assistant.", "web"),
      talk(
        "System design, two",
        "A mistake costs money here.",
        of("Senior Engineer", "depth"),
        4,
        "loop",
        true,
      ),
      people(
        "How you raise the work of others.",
        [
          "Tell me about a technical decision you lost. How did you work with the result?",
          STORIES[0] ?? "",
        ],
        "full",
      ),
    ],
  },
  {
    id: "architect",
    label: "Architect or CTO",
    what: "What to build, what to buy, what it costs, and the worst day.",
    rounds: [
      talk(
        "Architecture",
        "A product from nothing to ten million users.",
        of("Architect or CTO", "system-design"),
        4,
        "short",
        true,
      ),
      talk("Build or buy", "Decisions with money in them.", of("Architect or CTO", "depth"), 4),
      talk(
        "People and process",
        "Teams, hiring and incidents.",
        of("Architect or CTO", "behavioural"),
        4,
      ),
      talk(
        "The second system",
        "A system where a mistake costs money.",
        of("Senior Engineer", "depth"),
        4,
        "loop",
        true,
      ),
    ],
  },
];

const DSA: Loop[] = [
  {
    id: "sde_1",
    label: "Software engineer, product company",
    what: "Two coding rounds decide. Then how you think about size, and how you work.",
    rounds: [
      code("Coding round, one", "A problem with a clean idea in it.", EASY_CODE, 20, "short"),
      talk(
        "Thinking aloud",
        "Cost, tests, and the next larger input.",
        of("SDE 1", "technical"),
        2,
        "short",
      ),
      code("Coding round, two", "Harder: graphs, heaps or searching the answer.", HARD_CODE, 25),
      talk(
        "Hiring manager",
        "Bugs, projects, and people.",
        ["Tell me about the hardest bug you ever found. How did you find it?", ...STORIES],
        2,
      ),
      repo("The newer round: a real codebase and an AI assistant.", "web", 30, "loop"),
      talk(
        "Design at your level",
        "A small system on the whiteboard.",
        of("SDE 1", "system-design"),
        3,
        "loop",
        true,
      ),
    ],
  },
  {
    id: "sde_intern",
    label: "SDE intern",
    what: "One problem, solved cleanly and explained well.",
    rounds: [
      code("Coding round", "Say the simple idea first.", EASY_CODE, 25, "short"),
      talk("Basics", "Arrays, maps, and what they cost.", ["dsa_basics", "dsa_arrays"], 3, "short"),
      code(
        "Coding round, two",
        "A second one, a little harder.",
        ["pf-dsa-greedy-gre-text-labels", "pf-dsa-hashing-hash-piece-sum-count"],
        20,
      ),
      people("How you learn.", STORIES, "full"),
      talk(
        "Core subjects",
        "Operating systems and networks, one example each.",
        of("SDE Intern", "depth"),
        3,
        "loop",
      ),
    ],
  },
  {
    id: "service",
    label: "Software engineer, campus drive",
    what: "Basics, one problem, one query, and a talk with HR.",
    rounds: [
      talk(
        "Technical basics",
        "Small programs, said aloud.",
        of("Software Engineer, campus", "technical"),
        3,
        "short",
      ),
      code("Coding round", "One problem in the full editor.", EASY_CODE, 20),
      code("SQL round", "One short query.", SQL_EASY, 10),
      talk(
        "HR",
        "Who you are, and where you want to go.",
        [
          "Tell me about yourself in one minute.",
          "Where do you want to be in two years?",
          ...STORIES,
        ],
        3,
        "short",
      ),
      talk(
        "Core subjects",
        "Object orientation and databases, one example each.",
        of("SDE Intern", "technical"),
        3,
        "loop",
      ),
    ],
  },
  {
    id: "sde_2",
    label: "SDE 2",
    what: "Two harder problems, a design, and a codebase.",
    rounds: [
      code("Coding round, one", "Straight into it.", HARD_CODE, 25, "short"),
      code(
        "Coding round, two",
        "Another idea, the same clock.",
        [
          "pf-dsa-hashing-hash-piece-sum-count",
          "pf-hft-systems-limit-log-through",
          "pf-dsa-greedy-gre-text-labels",
        ],
        20,
      ),
      talk(
        "System design",
        "A whole system, with numbers.",
        of("SDE 2", "system-design"),
        4,
        "full",
        true,
      ),
      repo("A change in a codebase you don't know.", "web", 30, "loop"),
      people("Two real situations.", STORIES),
    ],
  },
];

const CPP = "cpp" as const;
const HFT: Loop[] = [
  {
    id: "quant_trader",
    label: "Quant trader",
    what: "Quick numbers, games of chance, prices you have to stand by. Hardly any code.",
    rounds: [
      talk("Mental maths", "Short questions, quick answers, no paper.", ["hft_mental"], 4, "short"),
      talk(
        "Probability",
        "Dice, cards, and what a game is worth.",
        of("Quant Trader", "technical"),
        3,
        "short",
      ),
      talk("Market making", "You quote, I trade against you.", of("Quant Trader", "depth"), 4),
      talk(
        "Risk and options",
        "What are you afraid of overnight?",
        of("Quant Trader", "system-design"),
        3,
      ),
      code(
        "A small script",
        "The one bit of code traders are asked for.",
        ["pf-hft-markets-mk-walk"],
        15,
        "loop",
      ),
      people("Bets you lost.", [
        "Tell me about a bet, of any kind, that you got wrong. Was it a bad decision or bad luck?",
        STORIES[2] ?? "",
      ]),
    ],
  },
  {
    id: "quant_researcher",
    label: "Quant researcher",
    what: "Probability and statistics, numbers in code, and doubt about your own results.",
    rounds: [
      talk(
        "Probability and statistics",
        "On paper, aloud.",
        of("Quant Researcher", "technical"),
        3,
        "short",
      ),
      code(
        "Data coding",
        "A series that isn't clean.",
        ["pf-time-series-ts-gap-fill", "pf-dsa-hashing-hash-piece-sum-count", "pf-ml-ml-knn"],
        20,
      ),
      talk("Research case", "Signals, tests, and luck.", of("Quant Researcher", "depth"), 4),
      talk(
        "Design a backtest",
        "On the whiteboard: where does tomorrow leak into today?",
        of("Quant Researcher", "system-design"),
        4,
        "loop",
        true,
      ),
      people("Results you had to take back.", MODEL_STORIES),
    ],
  },
  {
    id: "quant_developer",
    label: "Quant developer",
    what: "Correct, quick C++, a trading component, and how you measure.",
    rounds: [
      talk(
        "C++ in depth",
        "Memory, ownership, threads.",
        of("C++ Developer", "technical"),
        3,
        "short",
      ),
      code(
        "Coding round",
        "Order books, feeds and limits.",
        ["pf-hft-markets-mk-walk", "pf-hft-systems-sy-reorder", "pf-hft-systems-limit-log-through"],
        25,
        "short",
        CPP,
      ),
      talk(
        "Low latency and systems",
        "Where do the nanoseconds go?",
        of("C++ Developer", "depth"),
        3,
      ),
      code("Coding round, two", "A general problem.", ROUND_TASKS.dsa, 20, "loop", CPP),
      talk(
        "Design a trading component",
        "On the whiteboard, down to the messages.",
        of("C++ Developer", "system-design"),
        4,
        "loop",
        true,
      ),
      people("Two real situations.", STORIES),
    ],
  },
  {
    id: "hft_engineer",
    label: "Low-latency C++ engineer",
    what: "The machine under the program: caches, queues, networks, and proof by measuring.",
    rounds: [
      talk(
        "The machine",
        "Caches, branches, and threads without locks.",
        ["hft_lowlat"],
        3,
        "short",
      ),
      code(
        "Coding round",
        "Caches and streams, in C++.",
        ["pf-hft-lowlat-ll-direct", "pf-hft-systems-sy-reorder"],
        25,
        "short",
        CPP,
      ),
      talk("C++ in depth", "What does this line cost?", of("C++ Developer", "technical"), 3),
      talk(
        "Low latency and systems",
        "From the wire to the order.",
        of("C++ Developer", "depth"),
        3,
      ),
      talk(
        "Design a trading component",
        "On the whiteboard, down to the messages.",
        of("C++ Developer", "system-design"),
        4,
        "loop",
        true,
      ),
      people("Two real situations.", STORIES),
    ],
  },
];

/** The first screen has a problem in it whenever the role is asked to code before the last day. */
const withCode = (loops: Loop[]): Loop[] =>
  loops.map((loop) => {
    const first = loop.rounds.find((entry) => entry.kind === "code" && entry.in !== "loop");
    return {
      ...loop,
      rounds: loop.rounds.map((entry) => (entry === first ? { ...entry, in: "short" } : entry)),
    };
  });
export const LOOPS: Record<TrackId, Loop[]> = {
  full_stack: withCode(FULL_STACK),
  ai_ml: withCode(AI),
  data_science: withCode(DATA),
  fundamentals: withCode(FUNDAMENTALS),
  dsa: withCode(DSA),
  hft: withCode(HFT),
};

/** Roles of the questionnaire that are hired like another one. */
const LIKE: Record<string, string> = {
  ai_engineer: "genai_engineer",
  agent_developer: "genai_engineer",
  ai_quality: "genai_engineer",
  applied_scientist: "ml_engineer",
  nlp_engineer: "dl_engineer",
  cv_engineer: "dl_engineer",
  research_engineer: "dl_engineer",
  bi_developer: "business_analyst",
  sde_senior: "sde_2",
};
/** The way a track hires for a role; its first one when the role isn't among them. */
export function loopFor(track: TrackId, role: string | null | undefined): Loop {
  const all = LOOPS[track];
  const found =
    all.find((loop) => loop.id === role) ?? all.find((loop) => loop.id === LIKE[role ?? ""]);
  return found ?? (all[0] as Loop);
}

/** The role an advert's title is for. */
const TITLES: [RegExp, string][] = [
  [/front.?end|\bui\b|react/i, "front_end"],
  [/back.?end/i, "back_end"],
  [/full.?stack|web developer/i, "full_stack"],
  [/product manager/i, "ai_product_manager"],
  [/ml ?ops|platform/i, "mlops_engineer"],
  [/gen ?ai|generative|llm|agent|prompt|\bai engineer/i, "genai_engineer"],
  [/deep learning|vision|nlp|speech|research/i, "dl_engineer"],
  [/machine learning|\bml\b|applied scientist/i, "ml_engineer"],
  [/product analyst|growth/i, "product_analyst"],
  [/business|power bi|\bbi\b/i, "business_analyst"],
  [/data engineer/i, "data_engineer"],
  [/data scientist/i, "data_scientist"],
  [/data analyst|analyst/i, "data_analyst"],
  [/quant.*(?:research)/i, "quant_researcher"],
  [/quant.*(?:dev|engineer)/i, "quant_developer"],
  [/trader|trading/i, "quant_trader"],
  [/low.?latency|c\+\+/i, "hft_engineer"],
  [/architect|cto/i, "architect"],
  [/senior|staff|lead/i, "sde_senior"],
  [/\bsde ?2\b|\bii\b/i, "sde_2"],
  [/intern/i, "sde_intern"],
];
export function loopOfTitle(track: TrackId, title: string): Loop | null {
  for (const [test, id] of TITLES) {
    if (!test.test(title)) continue;
    const loop = LOOPS[track].find((entry) => entry.id === id);
    if (loop) return loop;
  }
  return null;
}
