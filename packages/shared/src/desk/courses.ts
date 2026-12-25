import type { DeskTrackId } from "./tracks.js";

/** The courses of the tracks on the shared desk. Ids are stored: add freely, never rename. */
export const DESK_COURSE_IDS = [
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
  "excel",
  "descriptive",
  "power_bi",
  "product_analytics",
  "predictive",
  "os",
  "oop",
  "cn",
  "dbms",
  "sys_design",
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
  "dsa_heaps",
  "dsa_greedy",
  "dsa_graphs",
  "dsa_dp",
  "dsa_advanced",
  "dsa_bits",
  "hft_markets",
  "hft_mental",
  "hft_prob",
  "hft_stats",
  "hft_options",
  "hft_cpp",
  "hft_lowlat",
  "hft_systems",
] as const;
export type DeskCourseId = (typeof DESK_COURSE_IDS)[number];
export const isDeskCourseId = (value: unknown): value is DeskCourseId =>
  typeof value === "string" && (DESK_COURSE_IDS as readonly string[]).includes(value);

export type DeskCourseInfo = {
  title: string;
  /** One line on what it gives the student. */
  blurb: string;
  /** Hours for all its lessons and problems; a test keeps it close to the content. */
  hours: number;
  /** Courses that should come first. */
  needs: DeskCourseId[];
  tracks: DeskTrackId[];
  /** Optional depth: shown under "Electives" and left out of plans unless asked for. */
  elective?: boolean;
};

export const DESK_COURSES_INFO: Record<DeskCourseId, DeskCourseInfo> = {
  ai_basics: {
    title: "AI Fundamentals",
    blurb:
      "What AI, machine learning and generative AI really are, where they're used and where they fail. No code needed to start.",
    hours: 20,
    needs: [],
    tracks: ["ai_ml"],
  },
  python_zero: {
    title: "Python From the First Line",
    blurb: "Never written code? Start here: what a program is, up to functions and small projects.",
    hours: 32,
    needs: [],
    tracks: ["data_science", "ai_ml", "dsa", "hft"],
  },
  dev_tools: {
    title: "Developer Tools: Terminal, Git and APIs",
    blurb:
      "The terminal, Git, virtual environments, notebooks and calling an API like a developer.",
    hours: 22,
    needs: ["python_zero"],
    tracks: ["ai_ml"],
  },
  python_ml: {
    title: "Python for Data and ML",
    blurb:
      "The Python you actually use in data work: clean functions, collections, files and classes.",
    hours: 23,
    needs: [],
    tracks: ["data_science", "ai_ml", "hft"],
  },
  maths_ml: {
    title: "Maths for Machine Learning",
    blurb:
      "Vectors, matrices, derivatives and gradients, felt through sliders before they're written down.",
    hours: 25,
    needs: ["python_ml"],
    tracks: ["data_science", "ai_ml"],
  },
  stats_ml: {
    title: "Probability and Statistics",
    blurb: "Distributions, sampling, estimation and testing, so you can tell a signal from noise.",
    hours: 26,
    needs: ["python_ml"],
    tracks: ["data_science", "ai_ml"],
  },
  sql_ds: {
    title: "SQL for Data",
    blurb: "Questions asked of real tables: joins, grouping, window functions and cohorts.",
    hours: 22,
    needs: [],
    tracks: ["data_science", "ai_ml"],
  },
  data_analysis: {
    title: "Data Analysis with NumPy and pandas",
    blurb: "Load, clean, reshape and explore a messy dataset until it tells you something true.",
    hours: 25,
    needs: ["python_ml"],
    tracks: ["data_science", "ai_ml"],
  },
  data_viz: {
    title: "Visualisation and Storytelling",
    blurb: "Charts that answer a question at a glance, and a story a manager can act on.",
    hours: 24,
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
    hours: 25,
    needs: ["dl"],
    tracks: ["ai_ml"],
  },
  cv: {
    title: "Computer Vision",
    blurb: "Images as numbers, convolutions, classifiers and detectors, trained on a free GPU.",
    hours: 24,
    needs: ["dl"],
    tracks: ["ai_ml"],
  },
  genai: {
    title: "Generative AI and LLMs",
    blurb: "Tokens, prompting, fine-tuning ideas, retrieval and how to judge what a model writes.",
    hours: 32,
    needs: ["nlp"],
    tracks: ["ai_ml"],
  },
  agents: {
    title: "AI Engineering and Agents",
    blurb: "Ship LLM apps: RAG, tool use, agent loops, evaluation, guardrails and cost.",
    hours: 35,
    needs: ["genai"],
    tracks: ["ai_ml"],
  },
  mlops: {
    title: "MLOps and LLMOps",
    blurb: "Reproducible training, serving, CI/CD, monitoring and drift, on free real tools.",
    hours: 29,
    needs: ["ml"],
    tracks: ["ai_ml"],
  },
  time_series: {
    title: "Time Series and Forecasting",
    blurb: "Trends, seasonality and forecasts that hold up next month, not just on last year.",
    hours: 23,
    needs: ["ml"],
    tracks: ["data_science", "ai_ml"],
    elective: true,
  },
  recsys: {
    title: "Recommender Systems",
    blurb: "Collaborative filtering, embeddings and ranking: the systems behind every feed.",
    hours: 22,
    needs: ["ml"],
    tracks: ["ai_ml"],
    elective: true,
  },
  rl: {
    title: "Reinforcement Learning",
    blurb: "Agents that learn by trying: bandits, value functions and policy gradients.",
    hours: 22,
    needs: ["dl"],
    tracks: ["ai_ml"],
    elective: true,
  },
  data_eng: {
    title: "Data Engineering for ML",
    blurb:
      "Pipelines that arrive on time: batch, streaming, quality checks, Airflow, Spark and dbt.",
    hours: 22,
    needs: ["sql_ds", "data_analysis"],
    tracks: ["data_science", "ai_ml"],
    elective: true,
  },
  llm_scratch: {
    title: "LLMs From Scratch",
    blurb:
      "Build a small language model yourself: tokenizer, attention, training, sampling, tuning.",
    hours: 25,
    needs: ["nlp"],
    tracks: ["ai_ml"],
    elective: true,
  },
  llm_eval: {
    title: "LLM Evaluation and Monitoring",
    blurb: "Prove an AI feature works: test sets, judges you can trust, tracing, cost and latency.",
    hours: 24,
    needs: ["genai"],
    tracks: ["ai_ml"],
    elective: true,
  },
  ml_design: {
    title: "ML System Design",
    blurb: "Design feeds, fraud checks and search end to end, the way interviews ask for it.",
    hours: 22,
    needs: ["ml"],
    tracks: ["ai_ml"],
    elective: true,
  },
  ai_safety: {
    title: "AI Safety and Responsible AI",
    blurb: "Prompt injection, privacy, bias and guardrails: ship AI that people can trust.",
    hours: 22,
    needs: ["genai"],
    tracks: ["ai_ml"],
    elective: true,
  },
  cloud_devops: {
    title: "Cloud, Docker and DevOps for AI",
    blurb:
      "Containers, Kubernetes, CI/CD, monitoring and the cloud, taught for people who ship models.",
    hours: 22,
    needs: ["dev_tools"],
    tracks: ["ai_ml"],
    elective: true,
  },
  dl_ops: {
    title: "Deep Learning Ops",
    blurb: "GPU memory, multi-GPU training, quantisation and fast serving for big models.",
    hours: 22,
    needs: ["dl", "mlops"],
    tracks: ["ai_ml"],
    elective: true,
  },
  ai_pm: {
    title: "AI Product Management",
    blurb: "Decide where AI helps, set launch limits, count the cost and write the proposal.",
    hours: 22,
    needs: [],
    tracks: ["ai_ml"],
    elective: true,
  },
  ai_coding: {
    title: "Coding Rounds for AI Roles",
    blurb:
      "The coding asked in AI interviews: arrays to k-means, broken training loops and agents.",
    hours: 22,
    needs: ["python_ml"],
    tracks: ["ai_ml"],
    elective: true,
  },
  excel: {
    title: "Excel for Analysts",
    blurb:
      "Formulas, lookups, clean-up, pivots and what-if, in a real sheet that checks your answer.",
    hours: 16,
    needs: [],
    tracks: ["data_science"],
  },
  descriptive: {
    title: "Descriptive Analytics",
    blurb:
      "What happened and why: averages that don't lie, spread, segments, cohorts and root causes.",
    hours: 14,
    needs: ["excel"],
    tracks: ["data_science"],
  },
  power_bi: {
    title: "Power BI and DAX",
    blurb:
      "Shape data, model a star schema, write DAX measures and build a report people open twice.",
    hours: 18,
    needs: ["excel"],
    tracks: ["data_science"],
  },
  product_analytics: {
    title: "Product Analytics and Experiments",
    blurb: "Metrics, funnels, retention and A/B tests: decide what to build with numbers.",
    hours: 14,
    needs: ["descriptive"],
    tracks: ["data_science"],
  },
  predictive: {
    title: "Predictive Analytics",
    blurb:
      "Forecasts, churn and demand models a business can use, and how to say how sure you are.",
    hours: 15,
    needs: ["descriptive", "stats_ml"],
    tracks: ["data_science"],
  },
  os: {
    title: "Operating Systems",
    blurb:
      "Processes, scheduling, memory, deadlocks and files, with a Linux terminal to try them in.",
    hours: 24,
    needs: [],
    tracks: ["fundamentals"],
  },
  oop: {
    title: "Object-Oriented Programming",
    blurb:
      "Classes to clean design: the four pillars, SOLID, patterns and low-level design rounds.",
    hours: 20,
    needs: [],
    tracks: ["fundamentals"],
  },
  cn: {
    title: "Computer Networks",
    blurb: "From a cable to HTTPS, layer by layer, with a network you wire up and test yourself.",
    hours: 22,
    needs: [],
    tracks: ["fundamentals"],
  },
  dbms: {
    title: "Database Management Systems",
    blurb:
      "ER diagrams, SQL, normal forms, transactions and indexes, on the board and in the editor.",
    hours: 24,
    needs: [],
    tracks: ["fundamentals"],
  },
  sys_design: {
    title: "System Design",
    blurb: "Draw it, size it, defend it: from one server to systems that serve millions.",
    hours: 28,
    needs: ["cn", "dbms"],
    tracks: ["fundamentals"],
  },
  dsa_basics: {
    title: "Big-O and First Patterns",
    blurb:
      "Count the work before you write it: complexity, loops, and the maths of small problems.",
    hours: 10,
    needs: [],
    tracks: ["dsa"],
  },
  dsa_arrays: {
    title: "Arrays and Prefix Sums",
    blurb:
      "The shape under everything: scans, running totals, Kadane, matrices and in-place tricks.",
    hours: 16,
    needs: ["dsa_basics"],
    tracks: ["dsa"],
  },
  dsa_hashing: {
    title: "Hashing",
    blurb: "Trade memory for time: counts, sets, groups and the subarray trick interviewers love.",
    hours: 12,
    needs: ["dsa_arrays"],
    tracks: ["dsa"],
  },
  dsa_strings: {
    title: "Strings",
    blurb: "Palindromes, anagrams, parsing and pattern matching, one character at a time.",
    hours: 14,
    needs: ["dsa_hashing"],
    tracks: ["dsa"],
  },
  dsa_pointers: {
    title: "Two Pointers and Sliding Window",
    blurb: "Two markers and one pass: the quickest way to turn O(n²) into O(n).",
    hours: 14,
    needs: ["dsa_arrays"],
    tracks: ["dsa"],
  },
  dsa_search: {
    title: "Searching and Sorting",
    blurb: "Binary search on lists and on answers, and the sorts worth knowing by heart.",
    hours: 15,
    needs: ["dsa_arrays"],
    tracks: ["dsa"],
  },
  dsa_lists: {
    title: "Linked Lists",
    blurb: "Nodes and links: reverse, merge, find the middle and catch a loop.",
    hours: 11,
    needs: ["dsa_basics"],
    tracks: ["dsa"],
  },
  dsa_stacks: {
    title: "Stacks and Queues",
    blurb:
      "Last in, first out; first in, first out; and the monotonic stack that solves the hard ones.",
    hours: 13,
    needs: ["dsa_arrays"],
    tracks: ["dsa"],
  },
  dsa_recursion: {
    title: "Recursion and Backtracking",
    blurb: "Solve it by asking a smaller you: subsets, permutations, boards and pruning.",
    hours: 15,
    needs: ["dsa_basics"],
    tracks: ["dsa"],
  },
  dsa_trees: {
    title: "Trees and Binary Search Trees",
    blurb: "Walks, depths, paths and ancestors: most tree questions are one of four shapes.",
    hours: 17,
    needs: ["dsa_recursion"],
    tracks: ["dsa"],
  },
  dsa_heaps: {
    title: "Heaps and Priority Queues",
    blurb: "Always know the smallest: top K, merging streams and the running median.",
    hours: 11,
    needs: ["dsa_trees"],
    tracks: ["dsa"],
  },
  dsa_greedy: {
    title: "Greedy and Intervals",
    blurb: "Take the best step now, and know when that's safe.",
    hours: 12,
    needs: ["dsa_search"],
    tracks: ["dsa"],
  },
  dsa_graphs: {
    title: "Graphs",
    blurb:
      "BFS, DFS, shortest paths, ordering and islands: maps of anything connected to anything.",
    hours: 20,
    needs: ["dsa_trees", "dsa_stacks"],
    tracks: ["dsa"],
  },
  dsa_dp: {
    title: "Dynamic Programming",
    blurb: "Remember what you've worked out: from stairs to knapsacks to edit distance.",
    hours: 22,
    needs: ["dsa_recursion"],
    tracks: ["dsa"],
  },
  dsa_advanced: {
    title: "Tries, Segment Trees and Union-Find",
    blurb: "The structures behind autocomplete, range questions and connected groups.",
    hours: 16,
    needs: ["dsa_trees"],
    tracks: ["dsa"],
  },
  dsa_bits: {
    title: "Bits and Number Theory",
    blurb: "XOR tricks, masks, primes, gcd and modular powers.",
    hours: 11,
    needs: ["dsa_basics"],
    tracks: ["dsa"],
  },
  hft_markets: {
    title: "Markets and Microstructure",
    blurb: "Exchanges, order books, spreads and market making, with NSE and BSE as the examples.",
    hours: 16,
    needs: [],
    tracks: ["hft"],
  },
  hft_mental: {
    title: "Mental Maths and Trading Games",
    blurb: "The speed rounds: arithmetic, sequences, estimates and making a market.",
    hours: 12,
    needs: [],
    tracks: ["hft"],
  },
  hft_prob: {
    title: "Probability for Trading",
    blurb: "Expected value, Bayes, Markov chains and the puzzles every quant round opens with.",
    hours: 20,
    needs: [],
    tracks: ["hft"],
  },
  hft_stats: {
    title: "Statistics and Quant Research",
    blurb: "Signals, regressions, time series and a backtest that doesn't fool you.",
    hours: 20,
    needs: ["hft_prob"],
    tracks: ["hft"],
  },
  hft_options: {
    title: "Options and Risk",
    blurb: "Payoffs, put-call parity, Black–Scholes, Greeks and how much to bet.",
    hours: 16,
    needs: ["hft_prob"],
    tracks: ["hft"],
  },
  hft_cpp: {
    title: "Modern C++",
    blurb: "Memory, moves, templates and the standard library, as trading firms ask it.",
    hours: 24,
    needs: [],
    tracks: ["hft"],
  },
  hft_lowlat: {
    title: "Low-Latency Programming",
    blurb: "Caches, branches, lock-free queues and measuring in nanoseconds.",
    hours: 20,
    needs: ["hft_cpp"],
    tracks: ["hft"],
  },
  hft_systems: {
    title: "Trading Systems",
    blurb: "Feed handlers, order books, matching engines and the network path between them.",
    hours: 20,
    needs: ["hft_lowlat", "hft_markets"],
    tracks: ["hft"],
  },
};

type Shelf<Id extends string> = {
  id: Id;
  title: string;
  /** Who it's for and what it gives them. */
  lead: string;
  courses: readonly DeskCourseId[];
};
export type CourseLevelId = "beginner" | "intermediate" | "advanced";

const AI_LEVEL_SHELVES: Shelf<CourseLevelId>[] = [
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
];

/** The courses by how much a student needs to know first: what each track's Learn page shows. */
export const COURSE_LEVELS: Record<DeskTrackId, Shelf<CourseLevelId>[]> = {
  ai_ml: AI_LEVEL_SHELVES,
  data_science: [
    {
      id: "beginner",
      title: "Beginner",
      lead: "No code needed to start. A sheet, a query and an honest average already answer most questions at work.",
      courses: ["excel", "sql_ds", "descriptive", "python_zero", "python_ml", "power_bi"],
    },
    {
      id: "intermediate",
      title: "Intermediate",
      lead: "You can get an answer. Now test it, chart it and decide with it.",
      courses: ["stats_ml", "data_analysis", "data_viz", "product_analytics", "predictive"],
    },
    {
      id: "advanced",
      title: "Advanced",
      lead: "From reports to models: what data scientists and data engineers add.",
      courses: ["maths_ml", "ml", "time_series", "data_eng"],
    },
  ],
  fundamentals: [
    {
      id: "beginner",
      title: "Beginner",
      lead: "The two subjects every interviewer opens with, from the first idea.",
      courses: ["oop", "os"],
    },
    {
      id: "intermediate",
      title: "Intermediate",
      lead: "How data travels, and how it's kept. System design stands on both.",
      courses: ["dbms", "cn"],
    },
    {
      id: "advanced",
      title: "Advanced",
      lead: "Put it all together on a whiteboard.",
      courses: ["sys_design"],
    },
  ],
  dsa: [
    {
      id: "beginner",
      title: "Beginner",
      lead: "New to coding rounds? Start here, in this order. Most first-round questions live on this shelf.",
      courses: [
        "python_zero",
        "dsa_basics",
        "dsa_arrays",
        "dsa_hashing",
        "dsa_strings",
        "dsa_pointers",
        "dsa_lists",
      ],
    },
    {
      id: "intermediate",
      title: "Intermediate",
      lead: "The structures and patterns that decide most placements.",
      courses: [
        "dsa_search",
        "dsa_stacks",
        "dsa_recursion",
        "dsa_trees",
        "dsa_heaps",
        "dsa_greedy",
      ],
    },
    {
      id: "advanced",
      title: "Advanced",
      lead: "What the hardest rounds add. Come here once the shelf above feels easy.",
      courses: ["dsa_graphs", "dsa_dp", "dsa_advanced", "dsa_bits"],
    },
  ],
  hft: [
    {
      id: "beginner",
      title: "Beginner",
      lead: "How a market works, and the quick maths every trading firm tests first.",
      courses: ["hft_markets", "hft_mental", "python_zero"],
    },
    {
      id: "intermediate",
      title: "Intermediate",
      lead: "Two roads: probability and research for traders, C++ for engineers. Take both if you're unsure.",
      courses: ["hft_prob", "python_ml", "hft_stats", "hft_cpp"],
    },
    {
      id: "advanced",
      title: "Advanced",
      lead: "Pricing risk, and code that answers in microseconds.",
      courses: ["hft_options", "hft_lowlat", "hft_systems"],
    },
  ],
};

/** The same courses by subject: the shapes and colours of the roadmaps' maps. */
export const DESK_STAGES = [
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
  {
    id: "analyst",
    title: "Analysing Data",
    lead: "Sheets, dashboards, metrics and forecasts for a business.",
    courses: ["excel", "descriptive", "power_bi", "product_analytics", "predictive"],
  },
  {
    id: "machine",
    title: "The Machine and the Network",
    lead: "What runs your code, and what carries it.",
    courses: ["os", "cn"],
  },
  {
    id: "design",
    title: "Design",
    lead: "Classes, tables and whole systems on a board.",
    courses: ["oop", "dbms", "sys_design"],
  },
  {
    id: "linear",
    title: "Lines of Data",
    lead: "Arrays, strings, lists, stacks and queues.",
    courses: [
      "dsa_basics",
      "dsa_arrays",
      "dsa_hashing",
      "dsa_strings",
      "dsa_pointers",
      "dsa_search",
      "dsa_lists",
      "dsa_stacks",
    ],
  },
  {
    id: "branching",
    title: "Trees and Graphs",
    lead: "Data that branches and connects.",
    courses: ["dsa_recursion", "dsa_trees", "dsa_heaps", "dsa_graphs", "dsa_advanced"],
  },
  {
    id: "optimising",
    title: "Best Answers",
    lead: "Greedy steps, remembered answers and bits.",
    courses: ["dsa_greedy", "dsa_dp", "dsa_bits"],
  },
  {
    id: "markets",
    title: "Markets and Odds",
    lead: "Order books, fast maths, probability and pricing.",
    courses: ["hft_markets", "hft_mental", "hft_prob", "hft_stats", "hft_options"],
  },
  {
    id: "lowlevel",
    title: "Close to the Machine",
    lead: "C++, caches and the path of an order.",
    courses: ["hft_cpp", "hft_lowlat", "hft_systems"],
  },
] as const satisfies readonly {
  id: string;
  title: string;
  lead: string;
  courses: readonly DeskCourseId[];
}[];
export type DeskStageId = (typeof DESK_STAGES)[number]["id"];

/** Every course a course needs, nearest first, without repeats. */
export function prerequisitesOf(course: DeskCourseId): DeskCourseId[] {
  const seen = new Set<DeskCourseId>();
  const visit = (id: DeskCourseId) => {
    for (const need of DESK_COURSES_INFO[id].needs) {
      if (seen.has(need)) continue;
      visit(need);
      seen.add(need);
    }
  };
  visit(course);
  return [...seen];
}
