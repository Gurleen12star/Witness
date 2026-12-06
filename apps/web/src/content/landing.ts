/**
 * Landing page copy, kept apart from layout so it can be edited (or translated later) without
 * touching components. Written for Indian engineering and computer applications students: short
 * sentences, plain words, the moments they actually face.
 */

export const hero = {
  title: ["AI can write code.", "Can you?"],
  tagline: "Learn to code. Not to prompt.",
  journey: { steps: ["Learn", "Prepare", "Build"], end: "yourself." },
  lead: "Witness records every run of your code and shows why it worked or failed, line by line. Use AI as a tool, and keep the skill for yourself.",
  audience: "For B.Tech, BCA and MCA students, from first year to placements.",
};

/** The three ways to use Witness in every track. */
export const modes = [
  { id: "learn", name: "Learn", summary: "Understand concepts through your own runs." },
  {
    id: "prepare",
    name: "Prepare",
    summary: "Upload a practical, notebook or project and rehearse.",
  },
  { id: "build", name: "Build", summary: "Make a real project with AI and keep the proof." },
] as const;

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

/** "Works where you already code": the tools Witness connects to, and the workflow across them. */
export const integrations = {
  title: "Works where you already code",
  lead: "No new editor, no new habits. Witness plugs into the tools you already use and follows your code from the first run to GitHub.",
  workflow: [
    {
      id: "code",
      name: "Code in VS Code",
      detail:
        "Install the extension and code as usual. Every run is recorded on your laptop, in VS Code, Jupyter or the terminal.",
      nodes: ["vscode", "jupyter", "terminal"],
    },
    {
      id: "ai",
      name: "Use your AI, coached",
      detail:
        "Copilot, ChatGPT or Claude can still help. Witness marks which lines came from AI and coaches you until you can explain them.",
      nodes: ["ai"],
    },
    {
      id: "practise",
      name: "Practise for labs",
      detail:
        "Upload your lab manual or practical. Witness turns it into guided practice and viva questions on your own code.",
      nodes: ["labs"],
    },
    {
      id: "ship",
      name: "Push to GitHub, with proof",
      detail:
        "Push as usual. Witness adds a proof page that shows how the project was built, run by run, for recruiters and teachers.",
      nodes: ["github", "proof"],
    },
  ],
} as const;

/** "Why Witness": shown under the flowing lines. */
export const advantages = {
  title: "Learn with AI, without losing the skill",
  lead: "Chat tools only see the code you paste. Witness sees what really ran, so everything it tells you is grounded and everything you build is provably yours.",
  points: [
    {
      name: "Evidence",
      detail:
        "Every answer comes from your recorded run, with the line and moment it points to. Not a guess.",
    },
    {
      name: "Ownership",
      detail:
        "Lines you wrote and understood are marked as yours. Pasted lines wait until you can explain them.",
    },
    {
      name: "Privacy",
      detail: "Recordings stay on your laptop. Nothing leaves it unless you choose to share it.",
    },
  ],
} as const;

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
