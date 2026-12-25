import type { DeskCourseId, DeskTrackId } from "@witness/shared";
import type { HiringJourney } from "../hiring.js";
import { BANK_CARDS } from "./bank/cards.js";
import { DSA_COMPANIES, HFT_COMPANIES } from "./companies.js";
import { journey, people, project, rotate, round } from "./hiring-kit.js";
import { COMPANY_SHEETS } from "./interview.js";
import { DESK_HIRING } from "./journeys.js";

/**
 * Hiring on the newer tracks. The order of rounds is the usual one for that kind of employer or
 * level, from what candidates describe in public; every question is Witness's own. No page here
 * claims to know what a company asks.
 */

/** Easy and medium problems of some sets, a few for each journey, for the assessment's warm-up. */
function warmUp(courses: readonly DeskCourseId[], turn: number, count = 6): string[] {
  const pool = BANK_CARDS.filter(
    (card) => courses.includes(card.course) && card.difficulty !== "hard",
  ).map((card) => card.id);
  return pool.length ? rotate(pool, turn, count) : [];
}

/* ------------------------------------------------------------------ Data science, analytics */

const SQL_ASKS = [
  "You have a table of orders with a customer and a date. How do you find customers who ordered in March and not in April?",
  "What's the difference between WHERE and HAVING? Give a question that needs both.",
  "A join doubled your revenue. How did that happen, and how do you prove it?",
  "How would you find the second highest salary in each department, and what if two people share it?",
  "Write, in words, a query for the share of new customers who order again within 30 days.",
  "When would you use a window function instead of GROUP BY?",
  "COUNT(*), COUNT(column) and COUNT(DISTINCT column): when do they differ?",
  "Your query takes four minutes. What do you look at first?",
];
const TOOL_ASKS = [
  "A manager gives you a sheet with 40,000 rows and merged cells. Walk me through the first ten minutes.",
  "XLOOKUP gives #N/A for a code you can see in the list. What do you check?",
  "Calculated column or measure in Power BI: which one for profit margin, and why?",
  "Your report's total isn't the sum of its rows. Is it wrong?",
  "What's a star schema, and why do report builders insist on it?",
  "What does CALCULATE do? Explain it to someone who knows Excel.",
  "How do you make a dashboard that a busy manager understands in ten seconds?",
  "How would you automate a report you send every Monday?",
];
const STATS_ASKS = [
  "Mean or median for delivery times? What would each hide?",
  "An A/B test gives p = 0.04 after two days. Do you launch?",
  "Orders and complaints rise together. What are three explanations?",
  "What does a 95% confidence interval mean, said to a shopkeeper?",
  "Your sample is everyone who answered a survey. What's the problem?",
  "How would you choose how long an experiment must run?",
];
const CASE_ASKS = [
  "Orders fell 12% this week. How do you find out why? Start with your first three cuts.",
  "Which three numbers would you put on the home screen of a food delivery app's city manager?",
  "Estimate how many cups of tea are sold at Pune station on a Monday.",
  "A discount doubled orders. Was it a success?",
  "A new feature raised time spent in the app. Why might that be bad news?",
  "Two teams report different revenue for the same month. What do you do?",
];

const DATA_ROLES = ["Data Analyst", "Business Analyst", "Product Analyst"] as const;
const dataHiring: HiringJourney[] = COMPANY_SHEETS.map((sheet, turn) => {
  const role = DATA_ROLES[turn % DATA_ROLES.length] ?? "Data Analyst";
  const where = sheet.where[0] ?? "its product";
  const service = sheet.kind === "services" || sheet.kind === "analytics";
  return journey({
    id: `data-${sheet.id}`,
    company: sheet.name,
    role,
    kind: service ? "service" : sheet.kind === "ai_first" ? "startup" : "product",
    summary: `Numbers behind ${where.charAt(0).toLowerCase()}${where.slice(1)}: queries, a dashboard somebody opens every morning, and answers a manager can act on.`,
    skills: [
      { name: "SQL", why: "Every data round has a query", course: "sql_ds" },
      { name: "Excel", why: "Asked for in most analyst adverts in India", course: "excel" },
      { name: "Power BI", why: "Reports, and the model beneath them", course: "power_bi" },
      { name: "Statistics", why: "To tell a change from noise", course: "stats_ml" },
      {
        name: role === "Product Analyst" ? "Experiments" : "Describing data",
        why: "Say what happened, then why",
        course: role === "Product Analyst" ? "product_analytics" : "descriptive",
      },
      { name: "Python", why: "For what a sheet can't hold", course: "data_analysis" },
    ],
    rounds: [
      round(
        "oa",
        "Online assessment",
        service
          ? "Aptitude, SQL and Excel questions on a clock."
          : "SQL, statistics and a small data problem on a clock.",
        60,
      ),
      round(
        "technical",
        "SQL and tools",
        "Queries said aloud, then how you'd work in a sheet or a report.",
        45,
        [...rotate(SQL_ASKS, turn, 3), ...rotate(TOOL_ASKS, turn, 2)],
      ),
      round(
        "depth",
        "Statistics and doubt",
        "Is the change real, and what would convince you?",
        40,
        rotate(STATS_ASKS, turn, 5),
      ),
      round(
        "system-design",
        "Business case",
        "An open question about the product. They listen for your order of thinking.",
        45,
        rotate(CASE_ASKS, turn, 5),
      ),
      project,
      round(
        "hr",
        "Hiring manager and HR",
        "How you work with people who don't like the number you bring.",
        30,
        people(
          sheet.name,
          "Tell me about a time your analysis changed what somebody did. What if it hadn't?",
        ),
      ),
    ],
    oaMinutes: 60,
    practice: warmUp(["sql_ds", "excel", "stats_ml", "data_analysis", "power_bi"], turn),
  });
});

/* --------------------------------------------------------------- Fundamentals: by role */

type Level = {
  id: string;
  role: string;
  summary: string;
  skills: HiringJourney["skills"];
  rounds: HiringJourney["rounds"];
  minutes: number;
};
const CORE: HiringJourney["skills"] = [
  { name: "OOP", why: "Design a class, then defend it", course: "oop" },
  { name: "Operating systems", why: "Processes, memory and deadlocks", course: "os" },
  { name: "DBMS", why: "Queries, normal forms and transactions", course: "dbms" },
  { name: "Networks", why: "What happens when you open a page", course: "cn" },
];
const DESIGN = { name: "System design", why: "One hour, one whole system", course: "sys_design" };

const LEVELS: Level[] = [
  {
    id: "sde-intern",
    role: "SDE Intern",
    minutes: 45,
    summary:
      "They look for solid basics and somebody who's pleasant to teach. Definitions with an example each, no design round.",
    skills: CORE,
    rounds: [
      round("oa", "Online assessment", "Multiple choice on OS, OOP, DBMS and networks.", 45),
      round("technical", "Core subjects, first half", "OOP and databases, one example each.", 40, [
        "What are the four pillars of OOP? Take one and show it with something from daily life.",
        "Overloading or overriding: which one is decided while the program runs?",
        "Why do we normalise tables? Give a table that needs it.",
        "Primary key and unique key: what's the difference?",
        "Write, in words, a query for students who have no marks yet.",
      ]),
      round("depth", "Core subjects, second half", "Operating systems and networks.", 40, [
        "Process and thread: what do two threads share, and what not?",
        "What is a deadlock? Give one from traffic, then one from programs.",
        "What happens between typing a web address and seeing the page?",
        "TCP or UDP for a cricket live stream? Why?",
        "What's virtual memory good for?",
      ]),
      project,
      round(
        "hr",
        "HR",
        "Motivation, dates and how you learn.",
        20,
        people(
          "an internship here",
          "Which subject did you find hardest, and how did you get through it?",
        ),
      ),
    ],
  },
  {
    id: "sde-1",
    role: "SDE 1",
    minutes: 60,
    summary:
      "Your first full-time role. Every core subject at interview depth, a query on paper, and a small design to see how you think.",
    skills: [...CORE, DESIGN],
    rounds: [
      round("oa", "Online assessment", "Questions on all core subjects, some with numbers.", 60),
      round("technical", "Databases and OOP", "A schema, a query and a class diagram.", 45, [
        "Design the tables for a college library. Where does a loan belong?",
        "Which normal form does your loan table reach? What would break it?",
        "What do the letters of ACID promise? Take a money transfer.",
        "An index makes reads faster. What does it cost?",
        "Show me where you'd use an interface and where an abstract class.",
      ]),
      round("depth", "Operating systems and networks", "Numbers and reasons.", 45, [
        "Three jobs of 5, 3 and 8 ms arrive together. Average waiting time with FCFS and with SJF?",
        "How does a page table work, and what does the TLB save?",
        "Two threads add 1 to the same counter a thousand times. What can the result be?",
        "Explain the TCP handshake. Why three steps and not two?",
        "How does HTTPS keep somebody on the same Wi-Fi from reading your password?",
      ]),
      round(
        "system-design",
        "A small design",
        "A system you know from your phone, for one city.",
        45,
        [
          "Design a parking system for a mall. What are its main classes?",
          "Two cars reach the last free place at once. What does your design do?",
          "Now there are 200 malls. What moves out of the one server first?",
          "Which data must never be lost, and where do you keep it?",
        ],
      ),
      project,
      round(
        "hr",
        "Hiring manager",
        "Ownership and learning.",
        30,
        people("this team", "Tell me about something you built that nobody asked you to build."),
      ),
    ],
  },
  {
    id: "sde-2",
    role: "SDE 2",
    minutes: 60,
    summary:
      "Two to five years in. Fewer definitions, more “it's slow in production: what now?”, and a real design round.",
    skills: [DESIGN, ...CORE],
    rounds: [
      round("oa", "Screening test", "Harder questions, with cases from running systems.", 60),
      round("technical", "Low-level design", "Classes for a feature that will change.", 60, [
        "Design a rate limiter as a class. Which methods does it have, and what does it keep?",
        "Add a second rule: per user and per IP. What changes in your design?",
        "Which design pattern did you just use? When would it be too much?",
        "Is your class safe with ten threads? Where exactly isn't it?",
        "How do you test it without waiting a minute?",
      ]),
      round("depth", "Databases and performance", "Plans, locks and lost updates.", 45, [
        "A query is fast in testing and slow in production. How do you find out why?",
        "Two users buy the last ticket at the same moment. Walk me through what the database does.",
        "When does an index on (city, date) not help?",
        "Repeatable read or serializable: what can still go wrong with the first?",
        "How do you add a column to a table with 200 million rows while people use it?",
      ]),
      round("system-design", "System design", "A whole system on the board, with numbers.", 60, [
        "Design a URL shortener. What do you ask before you draw?",
        "Estimate writes and reads a second, and storage for five years.",
        "Reads are a hundred times the writes. What do you add, and where can it lie?",
        "One link goes viral. Which part gets hot, and what do you do?",
        "How do you know the system is healthy at 3 a.m.?",
      ]),
      project,
      round(
        "behavioural",
        "Working with others",
        "Disagreement, reviews and incidents.",
        40,
        people(
          "this team",
          "Tell me about an incident you caused or fixed. What changed after it?",
        ),
      ),
    ],
  },
  {
    id: "sde-senior",
    role: "Senior Engineer",
    minutes: 60,
    summary:
      "Design and trade-offs carry the decision. You're expected to lead the conversation and to name what you don't know.",
    skills: [
      DESIGN,
      { name: "DBMS", why: "Sharding, replication and consistency", course: "dbms" },
      { name: "Networks", why: "Load balancers, timeouts and retries", course: "cn" },
      { name: "Operating systems", why: "Where the milliseconds go", course: "os" },
      { name: "OOP", why: "Designs a team can change", course: "oop" },
    ],
    rounds: [
      round("oa", "Screening test", "Short cases on design, data and failures.", 60),
      round("system-design", "System design, one", "A system with heavy reads.", 60, [
        "Design the home feed of a social app for 50 million users in India. Where do you start?",
        "Build the feed when somebody posts, or when somebody reads? Defend it for a film star's account.",
        "Your cache holds yesterday's feed after a delete. How bad is that, and what do you do?",
        "The region in Mumbai goes down. What does a user in Delhi see?",
        "Which part would you build last, and why?",
      ]),
      round("depth", "System design, two", "A system where a mistake costs money.", 60, [
        "Design payments for a ticket site. What must never happen?",
        "The bank answers after 30 seconds, or not at all. What does your service store meanwhile?",
        "How do you make a retry safe?",
        "How do you prove at the end of the day that no payment was lost?",
        "Strong or eventual consistency for the seat map? For the refund list?",
      ]),
      round("technical", "Low-level design and review", "Read a design, and improve it.", 45, [
        "Here's a service with one class of 3,000 lines. Where do you cut first?",
        "How do you change its database without stopping it?",
        "What do you look for first in a code review?",
        "When is a queue between two services the wrong idea?",
      ]),
      project,
      round(
        "behavioural",
        "Leadership",
        "How you raise the work of others.",
        45,
        people(
          "this team",
          "Tell me about a technical decision you lost. How did you work with the result?",
        ),
      ),
    ],
  },
  {
    id: "architect",
    role: "Architect or CTO",
    minutes: 60,
    summary:
      "The whole picture: what to build, what to buy, what it costs, who runs it, and what happens on the worst day.",
    skills: [
      DESIGN,
      { name: "Databases at scale", why: "The hardest part to change later", course: "dbms" },
      { name: "Networks and security", why: "Every door the system has", course: "cn" },
      { name: "Operating systems", why: "Cost and capacity start here", course: "os" },
    ],
    rounds: [
      round("oa", "Written case", "Short questions on trade-offs, cost and risk.", 60),
      round("system-design", "Architecture", "A product from nothing to ten million users.", 75, [
        "You're the first engineer of a health records startup in India. What do you build in month one, and what do you refuse to build?",
        "At what point do you split the one service, and along which line?",
        "Where does patient data live, who can read it, and how would you prove that to an auditor?",
        "Your cloud bill doubled in a month. How do you find out why, and what do you change?",
        "What's your plan for the day the main database is lost?",
      ]),
      round("depth", "Build or buy", "Decisions with money in them.", 45, [
        "Search, payments, login, chat: which do you buy, and what's the way out of each contract?",
        "A vendor offers an AI feature that needs customer data. What do you ask before you say yes?",
        "How do you decide between a rewrite and another year with the old system?",
        "Which three numbers about engineering do you show the board?",
      ]),
      round("behavioural", "People and process", "Teams, hiring and incidents.", 45, [
        "Two teams both need the same database change this week. How is that decided in your company?",
        "How do you find out that a team is unhappy before people leave?",
        "Your best engineer wants to rewrite everything in a new language. What do you say?",
        "Describe how your company learns from an outage.",
      ]),
      round(
        "hr",
        "Founders and board",
        "Vision, said plainly.",
        40,
        people(
          "this company",
          "What would you want to be true about our technology in three years?",
        ),
      ),
    ],
  },
];
const roleHiring: HiringJourney[] = LEVELS.map(({ id, role, minutes, ...rest }, turn) =>
  journey({
    id: `role-${id}`,
    company: role,
    role,
    kind: "product",
    ...rest,
    oaMinutes: minutes,
    practice: warmUp(["dbms", "os", "oop", "cn"], turn),
  }),
);

/* ---------------------------------------------------------------- DSA: software engineers */

const CODING = [
  "You're given prices for each day. Find the best day to buy and to sell. Start with the simplest idea and say what it costs.",
  "Find the longest stretch of a text without a repeated letter. What do you keep while you move along?",
  "Merge overlapping meeting times. What must be true before you start merging?",
  "Tell whether a linked list has a loop, with no extra memory. Why must the two meet?",
  "Print a binary tree level by level. What do you store, and how much of it at worst?",
  "Find the k largest numbers in a stream. Why a heap, and which kind?",
  "Count the islands in a grid. What changes if the grid doesn't fit into memory?",
  "In how many ways can you climb n stairs with steps of 1 or 2? What's the pattern behind it?",
  "Courses need other courses first. Find an order, or prove there is none.",
  "Find a number in a sorted list that was turned at some point. Which half do you trust?",
  "Check whether brackets match. Why is counting them not enough?",
  "Find the smallest window of a text that holds all letters of a word.",
  "Given coins, make an amount with as few as possible. When does taking the biggest first fail?",
  "Serialise a tree and build it again. What about missing children?",
];
const FOLLOW = [
  "What's the time and the space of your solution? Say it before you write it.",
  "Which inputs would you test first, and why those?",
  "Can you do it in one pass?",
  "What if the input is a hundred times larger?",
];
const SERVICE_CODING = [
  "Reverse a text without a built-in function. What does your loop do at the middle?",
  "Check whether a number is prime. Why can you stop at its square root?",
  "Find the second largest number in a list in one pass.",
  "Count the vowels in a sentence, capitals too.",
  "What's the difference between an array and a linked list? When is each better?",
  "Print the first n Fibonacci numbers. Why is the simple recursion slow?",
  "Explain bubble sort, and why nobody uses it.",
];
const DESIGNS = [
  "Design a service that shortens links. What do you ask first?",
  "Design the seat map of a cinema site. Two people click the same seat: what happens?",
  "Design notifications for an app with ten million users.",
  "Design a leaderboard that updates while a contest runs.",
];
const dsaHiring: HiringJourney[] = DSA_COMPANIES.map((company, turn) => {
  const skills: HiringJourney["skills"] = [
    { name: "Arrays and hashing", why: "Most first rounds", course: "dsa_hashing" },
    { name: "Two pointers and windows", why: "Turns O(n²) into O(n)", course: "dsa_pointers" },
    { name: "Trees and graphs", why: "The usual second round", course: "dsa_graphs" },
  ];
  if (company.group === "service")
    return journey({
      id: `dsa-${company.id}`,
      company: company.name,
      role: "Software Engineer, campus",
      kind: "service",
      summary:
        "Large campus drives: an aptitude and coding test for thousands, then one or two short interviews on basics and communication.",
      skills: [
        {
          name: "Loops, strings and arrays",
          why: "The coding part of the test",
          course: "dsa_strings",
        },
        { name: "Searching and sorting", why: "Asked by name", course: "dsa_search" },
        { name: "Big-O", why: "One honest sentence about cost", course: "dsa_basics" },
      ],
      rounds: [
        round("oa", "Online test", "Reasoning, verbal and two coding problems on a clock.", 90),
        round(
          "technical",
          "Technical",
          "Basics of code, one core subject and your project.",
          35,
          rotate(SERVICE_CODING, turn, 5),
        ),
        project,
        round("hr", "HR", "Communication, shifts and moving city.", 20, [
          "Tell me about yourself in one minute.",
          "Are you comfortable with moving to another city or working in shifts?",
          `Why ${company.name}?`,
          "Where do you see yourself in two years?",
        ]),
      ],
      oaMinutes: 60,
      practice: warmUp(["dsa_arrays", "dsa_strings", "python_zero"], turn),
    });
  const bank = company.group === "bank";
  return journey({
    id: `dsa-${company.id}`,
    company: company.name,
    role: bank ? "Software Engineer, technology analyst" : turn % 2 ? "SDE 1" : "Software Engineer",
    kind: "product",
    summary: bank
      ? "Coding with numbers in mind: correctness first, then speed, with questions on databases and what happens when a system fails during trading hours."
      : "Two to four coding rounds, each one or two problems with follow-ups, then design at your level and a round about how you work.",
    skills: [
      ...skills,
      { name: "Dynamic programming", why: "Decides close calls", course: "dsa_dp" },
      bank
        ? { name: "Heaps and streams", why: "Prices never stop coming", course: "dsa_heaps" }
        : {
            name: "Searching on answers",
            why: "The trick behind many mediums",
            course: "dsa_search",
          },
    ],
    rounds: [
      round(
        "oa",
        "Online assessment",
        bank ? "Two or three problems, plus maths questions." : "Two problems on a clock.",
        90,
      ),
      round("technical", "Coding, one", "Talk while you write. Follow-ups count.", 45, [
        ...rotate(CODING, turn, 3),
        ...rotate(FOLLOW, turn, 2),
      ]),
      round(
        "machine-coding",
        "Coding, two",
        "A harder problem, or a small program that runs.",
        60,
        [...rotate(CODING, turn + 2, 3), ...rotate(FOLLOW, turn + 1, 2)],
      ),
      round(
        "system-design",
        bank ? "Systems and databases" : "Design at your level",
        "One system you know, for more users than one server can hold.",
        45,
        [
          DESIGNS[turn % DESIGNS.length] ?? "",
          "Where does the data live, and how do you find it quickly?",
          "What breaks first when traffic grows ten times?",
          bank
            ? "The system stops at 9:20 in the morning. What do you want to have ready?"
            : "Which part would you cut to ship in two weeks?",
        ],
      ),
      project,
      round(
        "behavioural",
        "Hiring manager",
        "Ownership, conflict and curiosity.",
        40,
        people(company.name, "Tell me about the hardest bug you ever found. How did you find it?"),
      ),
    ],
    oaMinutes: 90,
    practice: warmUp(
      ["dsa_arrays", "dsa_hashing", "dsa_pointers", "dsa_strings", "dsa_trees", "dsa_search"],
      turn,
    ),
  });
});

/* ------------------------------------------------------------------------------- HFT */

const PROB_ASKS = [
  "You roll a die and may roll once more if you don't like it. What's the game worth?",
  "Two children, at least one is a girl. What's the chance that both are? What did you assume?",
  "You toss a coin until two heads come in a row. How many tosses do you expect?",
  "A stick is broken at two random points. What's the chance that the pieces make a triangle?",
  "I draw cards from a shuffled pack. When do you expect the first ace?",
  "A test is right 99% of the time, and one in a thousand is ill. You test positive. How worried are you?",
  "Three doors, one prize, and I open an empty one. Do you switch? Why?",
  "A drunk man stands one step from a cliff and walks randomly. Does he fall?",
];
const GAME_ASKS = [
  "Make me a market on the number of petrol pumps in Mumbai. How wide, and why?",
  "I buy from you at your price, twice. Where's your new market?",
  "You're long 50 contracts at the close. What do you do, and what does it cost?",
  "I'm thinking of the sum of three dice. Quote it. Now I tell you that one is a 6.",
  "How sure are you of your last number, in percent? What would you bet on it?",
];
const CPP_ASKS = [
  "What does a virtual call cost, and when does it matter?",
  "std::vector or std::list for a million small items that you walk through? Why?",
  "What does std::move do? What does it not do?",
  "Explain RAII with a file and a lock.",
  "Two threads write to two different variables and slow each other down. How?",
  "What's the difference between a reference and a pointer, below the language?",
  "When does push_back move your data, and what happens to pointers into it?",
  "What is undefined behaviour? Give one that passes every test.",
];
const SYSTEM_ASKS = [
  "Design an order book for one instrument. Which operations must be fastest?",
  "A packet arrives at the network card. Walk me through its way into your code.",
  "Your feed skips a sequence number. What do you do in the next microsecond, and in the next second?",
  "How do you measure a latency of 800 nanoseconds without changing it?",
  "Which part of the hot path may allocate memory? How do you make sure?",
];
const RESEARCH_ASKS = [
  "Your backtest makes money every month. What do you suspect first?",
  "You tried 200 signals and one has p = 0.01. What does that tell you?",
  "Which assumptions of linear regression break for prices, and what do you do?",
  "How would you find out whether a signal is only a cost you forgot?",
  "Two signals work alone and not together. Why might that be?",
];
const HFT_ROLES = ["Quant Trader", "C++ Developer", "Quant Researcher"] as const;
const hftHiring: HiringJourney[] = HFT_COMPANIES.map((firm, turn) => {
  const role = HFT_ROLES[turn % HFT_ROLES.length] ?? "Quant Trader";
  const trader = role === "Quant Trader";
  const engineer = role === "C++ Developer";
  return journey({
    id: `hft-${firm.id}`,
    company: firm.name,
    role,
    kind: "product",
    summary: trader
      ? "Speed and judgement: arithmetic on a clock, probability said aloud, and games where every price you quote can be traded against you."
      : engineer
        ? "A systems interview with a clock in it: C++ to the bottom, the machine beneath it, and a design where microseconds are the budget."
        : "Statistics with money behind it: find an effect, prove it isn't luck, and say what would change your mind.",
    skills: trader
      ? [
          { name: "Mental maths", why: "The first filter", course: "hft_mental" },
          { name: "Probability", why: "Every round", course: "hft_prob" },
          { name: "Markets", why: "What you'd actually do all day", course: "hft_markets" },
          { name: "Options", why: "Risk, in one language", course: "hft_options" },
        ]
      : engineer
        ? [
            { name: "Modern C++", why: "Asked to the bottom", course: "hft_cpp" },
            { name: "Low latency", why: "Caches, branches and locks", course: "hft_lowlat" },
            { name: "Trading systems", why: "The design round", course: "hft_systems" },
            { name: "Probability", why: "One or two questions still", course: "hft_prob" },
          ]
        : [
            { name: "Statistics", why: "The core of the job", course: "hft_stats" },
            { name: "Probability", why: "Said aloud, step by step", course: "hft_prob" },
            { name: "Markets", why: "Where the data comes from", course: "hft_markets" },
            { name: "Python", why: "The take-home", course: "python_ml" },
          ],
    rounds: [
      round(
        "oa",
        "Online assessment",
        trader
          ? "Arithmetic and sequences against the clock, then probability."
          : engineer
            ? "Coding on a clock, with C++ questions."
            : "Probability, statistics and one coding problem.",
        engineer ? 90 : 60,
      ),
      round(
        "technical",
        trader ? "Probability" : engineer ? "C++ in depth" : "Probability and statistics",
        "They want the way, not only the number.",
        45,
        rotate(engineer ? CPP_ASKS : PROB_ASKS, turn, 5),
      ),
      round(
        "depth",
        trader ? "Market making games" : engineer ? "Low latency and systems" : "Research case",
        trader
          ? "Quote a price, get traded, adjust."
          : engineer
            ? "Where do the microseconds go?"
            : "A data set, a claim, and your doubt.",
        60,
        rotate(trader ? GAME_ASKS : engineer ? SYSTEM_ASKS : RESEARCH_ASKS, turn, 5),
      ),
      round(
        "system-design",
        trader ? "Risk and options" : engineer ? "Design a trading component" : "Design a backtest",
        "One system or book, from nothing.",
        45,
        trader
          ? [
              "You sold a call. What are you afraid of, and how do you hedge?",
              "Volatility doubles overnight. What happens to your book?",
              "How much of your money do you bet on a coin that lands heads 55% of the time?",
              "Which position would you close first, and why?",
            ]
          : engineer
            ? [
                "Design a matching engine for one exchange segment. What's its input and output?",
                "How do you make its answer the same every time for the same orders?",
                "It must restart in ten seconds without losing an order. How?",
                "What do you log, and how do you log it without slowing the hot path?",
              ]
            : [
                "Design a backtest for a signal that trades every minute. What do you simulate?",
                "Where can tomorrow's data leak into today?",
                "How do you charge costs, and how wrong may they be?",
                "When do you stop researching and start trading?",
              ],
      ),
      round(
        "behavioural",
        "Final talk",
        "Curiosity, honesty about mistakes, and why this work.",
        40,
        people(
          firm.name,
          "Tell me about a bet, of any kind, that you got wrong. Was it a bad decision or bad luck?",
        ),
      ),
    ],
    oaMinutes: engineer ? 90 : 60,
    practice: warmUp(
      engineer ? ["hft_cpp", "hft_lowlat", "hft_systems"] : ["hft_prob", "hft_mental", "hft_stats"],
      turn,
    ),
  });
});

const HIRING: Record<DeskTrackId, readonly HiringJourney[]> = {
  ai_ml: DESK_HIRING,
  data_science: dataHiring,
  fundamentals: roleHiring,
  dsa: dsaHiring,
  hft: hftHiring,
};
export const hiringFor = (track: DeskTrackId): readonly HiringJourney[] => HIRING[track];
