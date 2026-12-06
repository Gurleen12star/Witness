/** Landing page copy, kept apart from layout so it can be edited without touching components. */

export const hero = {
  title: "Every run has a witness.",
  lead: "Witness records each run of your code, answers why it failed from what actually happened, and shows which lines you truly understand. Use AI to go faster and still own every line you ship.",
  audience: "For students in web development, AI/ML, system design, HFT and data analytics.",
};

export const problem = {
  title: "AI writes the code. You still have to explain it.",
  lead: "Students finish assignments with AI, then get stuck at the moments that count.",
  moments: [
    {
      name: "Lab practicals",
      detail: "Boilerplate, five TODOs and no AI allowed. Most of the class can't finish.",
    },
    {
      name: "Vivas",
      detail: "The examiner asks why line 14 exists. The answer is still in a chat window.",
    },
    {
      name: "Interviews",
      detail:
        "Google, Meta and HackerRank now test how you work with AI: reading, debugging and defending code.",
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
    detail:
      "Show how a project was built, run by run, so nobody has to wonder whether AI built it.",
  },
];

export const tracks = [
  {
    name: "Web development",
    practise: "HTML, CSS, JavaScript, React, Node, Java and Spring Boot",
    preparesFor: "Full-stack practicals, machine coding rounds, backend interviews",
  },
  {
    name: "AI/ML",
    practise: "scikit-learn, PyTorch, transformers, RAG, AI agents and evaluations",
    preparesFor: "AI engineer and ML interviews, GenAI projects",
  },
  {
    name: "System design",
    practise: "High-level and low-level design, concurrency and estimation",
    preparesFor: "System design and LLD rounds, project design discussions",
  },
  {
    name: "HFT and low-level",
    practise: "C++, assembly, CPU caches, memory layout, lock-free code and Linux",
    preparesFor: "HFT and quant developer interviews",
  },
  {
    name: "Data analytics",
    practise: "SQL, pandas, statistics, A/B tests and dashboards",
    preparesFor: "DBMS practicals, SQL screens, analyst case rounds",
  },
];

export const modes = [
  {
    name: "Learn",
    detail:
      "Understand concepts through your own code: guided runs, hints that point at real moments, and practice that grows with you.",
  },
  {
    name: "Prepare",
    detail:
      "Upload a lab manual, notebook or project, or pick a topic. Witness sets up the environment and runs the practical, viva or interview with you.",
  },
  {
    name: "Build",
    detail:
      "Start from an empty folder. Witness breaks the project into milestones, reviews the architecture from real runs and helps you ship it.",
  },
];

export const colleges = {
  title: "Built for colleges, not against students",
  lead: "Give a class the practice environment it needs and see where understanding breaks down, without watching anyone.",
  points: [
    "Class insights show the most common misconceptions, drawn from real runs.",
    "Teachers choose how much help students get in each course.",
    "Lab manuals become practice courses automatically.",
    "Practice only: Witness never runs inside exam software and never reports students.",
  ],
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
    { name: "DPDP ready", detail: "Designed around India's Digital Personal Data Protection Act." },
  ],
};
