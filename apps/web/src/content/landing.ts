/**
 * Landing page copy, kept apart from layout so it can be edited (or translated later) without
 * touching components. Written for Indian engineering and computer applications students: short
 * sentences, plain words, the moments they actually face.
 */

export const hero = {
  title: ["Code with AI.", "Understand every line."],
  lead: "Witness records every run of your code and shows why it worked or failed, line by line. Use AI to go faster, and still clear your practical, answer the viva and crack placement interviews on your own.",
  audience: "For B.Tech, BCA and MCA students, from first year to placements.",
};

export type ModeId = "learn" | "prepare" | "build";
export type TrackId = "web" | "ai-ml" | "system-design" | "hft" | "data";

export type ModeDetail = {
  /** What the student does. */
  you: string;
  /** What Witness does in response. */
  witness: string;
  /** What the student walks away with. */
  outcome: string;
  /** A few lines of illustrative product output. */
  preview: readonly [command: string, result: string, insight: string];
};

export type Track = {
  id: TrackId;
  name: string;
  shortName: string;
  stack: string;
  modes: Record<ModeId, ModeDetail>;
};

export const modes: readonly { id: ModeId; name: string; summary: string }[] = [
  { id: "learn", name: "Learn", summary: "Understand concepts through your own runs." },
  {
    id: "prepare",
    name: "Prepare",
    summary: "Upload a practical, notebook or project and rehearse.",
  },
  { id: "build", name: "Build", summary: "Make a real project with AI and keep the proof." },
];

export const tracks: readonly Track[] = [
  {
    id: "web",
    name: "Web development",
    shortName: "Web dev",
    stack: "HTML, CSS, JavaScript, React, Node, Express, SQL",
    modes: {
      learn: {
        you: "Build a login page step by step, one small task at a time.",
        witness:
          "Shows every click, request, state change and database query as it happens, then asks what will happen next.",
        outcome: "You can trace any bug from the button to the database.",
        preview: [
          "witness run login.jsx",
          "3 requests, 1 failed: POST /api/login 401",
          "Why: password compared before hashing (auth.js:18)",
        ],
      },
      prepare: {
        you: "Upload your lab practical, or the boilerplate with TODOs your teacher gives.",
        witness:
          "Sets up the same project, checks each TODO by running it, and asks viva questions on your own code.",
        outcome: "Ready for the practical exam and the viva.",
        preview: [
          "witness prepare fullstack-lab-4.zip",
          "5 TODOs found: 3 pass, 2 fail",
          "Viva: why does line 32 await inside the loop?",
        ],
      },
      build: {
        you: "Make a full-stack project with AI, from an empty folder to a deployed app.",
        witness:
          "Records every run, reviews the architecture and marks the code you can't explain yet.",
        outcome: "A project you can defend line by line, with a proof page for your resume.",
        preview: [
          "witness build campus-events",
          "Milestone 2 of 5: sign-in and sessions",
          "4 files written by AI are not understood yet",
        ],
      },
    },
  },
  {
    id: "ai-ml",
    name: "AI/ML",
    shortName: "AI/ML",
    stack: "Python, pandas, scikit-learn, PyTorch, LLMs, RAG, agents",
    modes: {
      learn: {
        you: "Train a model or build a RAG chatbot in small steps.",
        witness:
          "Shows the data, tensor shapes, loss and retrieved chunks at every step of the run.",
        outcome: "You know why your model gives the numbers it gives.",
        preview: [
          "witness run train.py",
          "Epoch 3: validation loss rose from 0.41 to 0.58",
          "Why: test rows leaked into training (prep.py:27)",
        ],
      },
      prepare: {
        you: "Upload your Colab or Jupyter notebook, or pick an interview topic.",
        witness:
          "Replays the notebook, finds where results changed and asks what an AI engineer interview asks.",
        outcome: "You can explain your model, not just show its accuracy.",
        preview: [
          "witness prepare churn.ipynb",
          "14 cells replayed: accuracy changed in cell 9",
          "Viva: why did you scale before splitting?",
        ],
      },
      build: {
        you: "Build a GenAI app with retrieval, agents and evaluations.",
        witness:
          "Records each prompt, retrieval and answer, so you can show why the model said what it said.",
        outcome: "A GenAI project with evaluations you can defend in an interview.",
        preview: [
          "witness build notes-assistant",
          "120 questions evaluated: 9 answers unsupported",
          "Why: chunk size cuts tables in half",
        ],
      },
    },
  },
  {
    id: "system-design",
    name: "System design",
    shortName: "System design",
    stack: "HLD, LLD, caching, queues, databases, concurrency",
    modes: {
      learn: {
        you: "Design a URL shortener, a chat app or a UPI-style payment flow.",
        witness: "Runs your design in a sandbox under load and shows where requests wait, and why.",
        outcome: "You reason about scale with numbers, not buzzwords.",
        preview: [
          "witness simulate shortener.yaml",
          "5,000 requests/s: p99 latency 840 ms",
          "Why: every read misses the cache (TTL is 0)",
        ],
      },
      prepare: {
        you: "Pick a company-style HLD or LLD round.",
        witness:
          "Gives you the problem, runs your design and asks the follow-up questions interviewers ask.",
        outcome: "Confidence for system design and LLD rounds.",
        preview: [
          "witness prepare lld/parking-lot",
          "4 classes, 2 race conditions found",
          "Follow-up: two cars take the last spot. What happens?",
        ],
      },
      build: {
        you: "Turn your design into running services.",
        witness: "Traces each request across services and shows where the time goes.",
        outcome: "A working system with a design document backed by real runs.",
        preview: [
          "witness build order-service",
          "3 services traced end to end",
          "62% of each request is spent checking inventory",
        ],
      },
    },
  },
  {
    id: "hft",
    name: "HFT and low-level",
    shortName: "HFT",
    stack: "C++, assembly, CPU caches, memory layout, Linux",
    modes: {
      learn: {
        you: "Write C++ and look underneath it.",
        witness:
          "Shows the assembly, cache misses and branch behaviour behind each line you write.",
        outcome: "You understand what the CPU actually does with your code.",
        preview: [
          "witness run vector_sum.cpp",
          "38% cache misses in the loop at line 12",
          "Why: struct padding wastes 40 bytes per element",
        ],
      },
      prepare: {
        you: "Practise latency-focused interview rounds.",
        witness: "Measures every run, so you can explain why one version is faster than another.",
        outcome: "Ready for HFT and quant developer interviews.",
        preview: [
          "witness prepare latency/order-book",
          "Version 2 is 3.1x faster than version 1",
          "Asked: why did removing the virtual call help?",
        ],
      },
      build: {
        you: "Build an order book or a matching engine.",
        witness: "Profiles each run and keeps a record of how your numbers improved.",
        outcome: "Performance claims on your resume that you can prove.",
        preview: [
          "witness build matching-engine",
          "Median 410 ns per order (was 1.9 µs)",
          "12 runs saved as proof",
        ],
      },
    },
  },
  {
    id: "data",
    name: "Data analyst",
    shortName: "Data",
    stack: "SQL, Excel, Python, pandas, statistics, Power BI",
    modes: {
      learn: {
        you: "Write SQL and pandas on real datasets.",
        witness:
          "Shows the rows at every step of your query, so joins and GROUP BY stop feeling like magic.",
        outcome: "You can explain every number in your result.",
        preview: [
          "witness run sales.sql",
          "The JOIN turned 1,200 rows into 4,800",
          "Why: customers has duplicate ids",
        ],
      },
      prepare: {
        you: "Upload a DBMS practical, a case study or an assignment.",
        witness: "Sets up the data and asks you to defend each query and each insight.",
        outcome: "Ready for DBMS practicals, SQL screens and analyst case rounds.",
        preview: [
          "witness prepare dbms-practical-6.sql",
          "8 queries checked: 2 give wrong results",
          "Viva: why HAVING here instead of WHERE?",
        ],
      },
      build: {
        you: "Make a portfolio analysis or a dashboard.",
        witness: "Keeps a record of the query behind every chart and every number.",
        outcome: "A portfolio piece where every insight can be traced to its data.",
        preview: [
          "witness build ipl-analysis",
          "6 charts, each linked to its query",
          "1 chart uses a filtered sample: flagged",
        ],
      },
    },
  },
];

export const problem = {
  title: "AI writes the code. The viva asks you.",
  lead: "Most students can finish an assignment with ChatGPT. The trouble starts at the moments that count.",
  moments: [
    {
      name: "Lab practicals",
      detail: "Boilerplate, five TODOs and no AI allowed. Most of the lab gets stuck.",
    },
    {
      name: "Vivas",
      detail: "The examiner asks why line 14 exists. The answer is still in a ChatGPT tab.",
    },
    {
      name: "Placement interviews",
      detail:
        "Companies now hand you an AI tool and judge how you read, debug and defend the code it writes.",
    },
  ],
};

export const steps = [
  {
    name: "Run",
    detail: "Run your code as usual. Witness records every line, value and error, with no setup.",
  },
  {
    name: "Ask why",
    detail:
      "Ask why something happened, or why it didn't. Every answer points to the exact line and moment in your run.",
  },
  {
    name: "Understand",
    detail:
      "Code you pasted from AI stays marked as not yet understood until you can predict and explain it.",
  },
  {
    name: "Defend",
    detail: "Practise the viva, the practical or the interview on your own code before it counts.",
  },
];

export const years = [
  {
    name: "First year",
    detail:
      "Not sure where to start? Launchpad picks your first project and walks you through it with AI, one step at a time.",
  },
  {
    name: "Second year",
    detail:
      "Labs and practicals begin. Upload the lab manual and rehearse each experiment and its viva before the exam.",
  },
  {
    name: "Third year",
    detail:
      "Projects and internships. Build real projects with AI and keep proof that you understand them.",
  },
  {
    name: "Final year",
    detail:
      "Placements. Practise the rounds companies run now: coding with AI, debugging, HLD, LLD and project vivas.",
  },
];

export const capabilities = [
  {
    name: "Why-not answers",
    detail: "Ask why something didn't happen and get the exact condition that stopped it.",
  },
  {
    name: "Understanding map",
    detail: "See which parts of a project you understand and which you only pasted.",
  },
  {
    name: "Coach-complete",
    detail:
      "Autocomplete that nudges first, shows a skeleton next, and completes only when you need it.",
  },
  {
    name: "Time-travel viva",
    detail: "Practise viva questions pinned to moments in your own run.",
  },
  {
    name: "Paste any error",
    detail:
      "Paste an error or share a screenshot from WhatsApp, and Witness opens the run behind it.",
  },
  {
    name: "Build replay",
    detail: "Show how a project was built, run by run, so nobody wonders whether AI built it.",
  },
];

export const colleges = {
  title: "Built for colleges, not against students",
  lead: "Give every lab the practice environment it needs, and see where understanding breaks down without watching anyone.",
  points: [
    {
      name: "Class insights",
      detail: "The most common misconceptions in a class, drawn from real runs.",
    },
    {
      name: "Lab manuals to courses",
      detail: "Upload a lab manual and Witness turns each experiment into guided practice.",
    },
    {
      name: "Help that teachers set",
      detail: "Faculty choose how much AI help students get in each course.",
    },
    {
      name: "Placement readiness",
      detail: "Training and placement cells see readiness by track, not just marks.",
    },
  ],
  note: "Practice only: Witness never runs inside exam software and never reports students.",
};

export const privacy = {
  title: "Your code stays yours",
  points: [
    {
      name: "Local first",
      detail: "Recordings stay on your laptop unless you choose to share them.",
    },
    {
      name: "Masked by default",
      detail: "Keys, passwords and personal data are masked before anything is saved.",
    },
    {
      name: "Your choice",
      detail: "Pick which projects are recorded and delete any recording in one click.",
    },
    {
      name: "DPDP ready",
      detail: "Designed around India's Digital Personal Data Protection Act.",
    },
  ],
};

export const faqs = [
  {
    question: "Does Witness write code for me?",
    answer:
      "It can help, the way any AI assistant does. The difference is that Witness tracks which lines you understand and asks you to explain the rest, so the code stays yours.",
  },
  {
    question: "Which languages does it support?",
    answer: "Python comes first, followed by JavaScript, Java, C++ and SQL across the five tracks.",
  },
  {
    question: "Do I need a powerful laptop?",
    answer:
      "No. Witness is designed for the laptops students actually have, and it works next to the editor you already use.",
  },
  {
    question: "Can my college see my code?",
    answer:
      "Only if you share it. Recordings stay on your laptop by default, and teachers see class-level patterns, not your private work.",
  },
  {
    question: "Can I use it in exams?",
    answer:
      "No, and that is on purpose. Witness is for practice. It never runs inside exam software and never reports students.",
  },
  {
    question: "When can I start?",
    answer:
      "Early access opens to students in batches. Join the list and we'll email you when your spot is ready.",
  },
];
