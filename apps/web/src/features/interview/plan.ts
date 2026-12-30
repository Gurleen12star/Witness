import { SKILLS } from "@witness/content";
import { isDeskCourseId, type DeskCourseId, type TrackId } from "@witness/shared";
import { withAnswers, type StudioQuestion } from "../hiring/studio/questions";

/**
 * An interview made for one job: the advert is read in the browser for the skills it names, and
 * the plan takes its questions from the courses behind them. Without an advert, it's the track's
 * usual interview.
 */
export type Length = "short" | "full" | "loop";
export const LENGTHS: Record<Length, { label: string; minutes: number; line: string }> = {
  short: { label: "First call", minutes: 20, line: "Your background, your skills, one problem." },
  full: {
    label: "Full interview",
    minutes: 60,
    line: "Skills, live coding, and a change in a real repository with an AI assistant.",
  },
  loop: {
    label: "The whole day",
    minutes: 100,
    line: "All of that, then a design on the whiteboard and how you work with people.",
  },
};

type Topic = { label: string; words: string[]; courses: DeskCourseId[] };
const topic = (label: string, words: string, courses: DeskCourseId[]): Topic => ({
  label,
  words: words.split(","),
  courses,
});
/** Skills outside the data tracks, whose words an advert would use. */
const MORE: Topic[] = [
  topic(
    "Data structures and algorithms",
    "data structures,algorithms,dsa,problem solving,leetcode",
    ["dsa_arrays", "dsa_trees", "dsa_basics"],
  ),
  topic(
    "Operating systems",
    "operating systems,operating system,linux,threads,concurrency,multithreading",
    ["os"],
  ),
  topic("Databases", "dbms,database,databases,rdbms,transactions,indexing,mongodb,nosql", ["dbms"]),
  topic("Computer networks", "networking,networks,tcp,http,dns,rest,rest api,rest apis", ["cn"]),
  topic(
    "Object-oriented design",
    "oop,oops,object oriented,object-oriented,design patterns,solid,java,c++,c#",
    ["oop"],
  ),
  topic(
    "System design",
    "system design,scalable,scalability,distributed,microservices,architecture,high availability",
    ["sys_design"],
  ),
  topic("C++", "c++,cpp,modern c++", ["hft_cpp"]),
  topic("Low latency", "low latency,low-latency,lock-free,performance engineering", ["hft_lowlat"]),
  topic("Probability", "probability,stochastic,quantitative", ["hft_prob"]),
  topic("Options", "options,derivatives,volatility,trading", ["hft_options"]),
];

const DEFAULTS: Record<TrackId, { role: string; courses: DeskCourseId[]; web?: boolean }> = {
  full_stack: { role: "Full stack developer", courses: ["dbms", "cn", "oop"], web: true },
  ai_ml: { role: "Machine learning engineer", courses: ["ml", "dl", "stats_ml"] },
  data_science: { role: "Data analyst", courses: ["sql_ds", "descriptive", "excel"] },
  fundamentals: { role: "Software engineer", courses: ["os", "dbms", "oop", "cn"] },
  dsa: { role: "Software engineer", courses: ["dsa_basics", "dsa_arrays", "dsa_trees"] },
  hft: { role: "Quant developer", courses: ["hft_prob", "hft_cpp", "hft_lowlat"] },
};
export const usualRole = (track: TrackId) => DEFAULTS[track].role;

/** What a web interview asks beside the core subjects; each has an answer key. */
const WEB: { words: RegExp; label: string; questions: string[] }[] = [
  {
    words: /\breact|next\.?js|front.?end|angular|vue/i,
    label: "Front end",
    questions: [
      "What happens between a click on a button and the change on the screen in a React app?",
      "When does an effect run, and what goes wrong when its list of dependencies is incomplete?",
      "Why does React ask for a key on each item of a list, and why is the index often a bad one?",
    ],
  },
  {
    words: /\bnode|express|back.?end|api\b|django|fastapi|spring|\.net|golang|\bgo\b/i,
    label: "Back end",
    questions: [
      "A request reaches your server. Tell me everything that happens until the answer leaves it.",
      "How would you make sure that a student can only change their own order?",
      "An endpoint got slow this week. How do you find out why?",
    ],
  },
];

export type InterviewPlan = {
  title: string;
  role: string;
  minutes: number;
  /** The skills it will ask about, and whether the advert named them. */
  skills: { label: string; named: boolean }[];
  sections: { title: string; line: string }[];
  questions: StudioQuestion[];
};

const has = (text: string, word: string) =>
  new RegExp(
    `(?:^|[^a-z0-9+#])${word.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9+#])`,
    "i",
  ).test(text);

/** The skills an advert names, those of the track first. */
export function skillsIn(advert: string): Topic[] {
  const all: Topic[] = [
    ...SKILLS.map(({ label, words, courses }) => ({ label, words, courses })),
    ...MORE,
  ];
  return all.filter(
    (entry) => entry.courses.length && entry.words.some((word) => has(advert, word)),
  );
}
/** The role an advert is for, when its first lines say it. */
export function roleIn(advert: string): string | null {
  const line = advert
    .split("\n")
    .slice(0, 6)
    .map((entry) => entry.replace(/^(?:job title|role|position|title)\s*[:-]\s*/i, "").trim())
    .find((entry) =>
      /\b(?:engineer|developer|analyst|scientist|trader|manager|intern|architect|researcher)\b/i.test(
        entry,
      ),
    );
  return line && line.length <= 70 ? line : null;
}

const NEEDS_MORE = /```|\b(?:above|below|this (?:graph|table|code|picture|lesson|plot|query))\b/i;
const pick = <T>(list: readonly T[], turn: number, count: number): T[] => {
  const seen = new Set<number>();
  for (let i = 0; seen.size < Math.min(count, list.length); i++)
    seen.add((turn * 11 + i * 5 + Math.floor(i / list.length)) % list.length);
  return [...seen].flatMap((at) => list[at] ?? []);
};

async function skillQuestions(course: DeskCourseId, turn: number, count: number) {
  const { courseQuestions } = await import("@witness/content/questions");
  const written = (await courseQuestions(course)).flatMap(({ block }) =>
    block.type === "written" &&
    block.question.length < 240 &&
    !block.question.includes("\n") &&
    !NEEDS_MORE.test(block.question)
      ? [{ text: block.question, points: block.points, model: block.model }]
      : [],
  );
  return pick(written, turn, count);
}

/** A problem for the editor: one of medium difficulty from the courses that have code. */
async function codingTask(track: TrackId, courses: DeskCourseId[], turn: number) {
  if (track === "full_stack") {
    const { PRACTICE_LIST } = await import("@witness/content/practice/list");
    return pick(
      PRACTICE_LIST.filter(
        (entry) => entry.courseId === "javascript" && entry.difficulty === "medium",
      ),
      turn,
      1,
    )[0]?.id;
  }
  const from: DeskCourseId[] =
    track === "dsa" || track === "fundamentals"
      ? ["dsa_arrays", "dsa_hashing", "dsa_strings", "dsa_trees"]
      : track === "hft"
        ? ["hft_cpp", "hft_prob"]
        : [...courses, track === "ai_ml" ? "python_ml" : "sql_ds"];
  const { loadFoundryCards } = await import("@witness/content/foundry");
  const { BANK_CARDS } = await import("@witness/content/bank");
  for (let i = 0; i < from.length; i++) {
    const course = from[(turn + i) % from.length];
    if (!course) continue;
    const cards = [
      ...BANK_CARDS.filter((card) => card.course === course),
      ...(await loadFoundryCards(course)),
    ].filter((card) => card.difficulty === "medium");
    const found = pick(cards, turn, 1)[0];
    if (found) return found.id;
  }
  return undefined;
}

async function repository(track: TrackId, turn: number): Promise<string | undefined> {
  const { SIM_CARDS, STACK_CARDS } = await import("@witness/content");
  if (track === "full_stack" || track === "fundamentals" || track === "dsa")
    return pick(
      STACK_CARDS.filter((card) => card.difficulty !== "hard"),
      turn,
      1,
    )[0]?.id;
  const roles =
    track === "ai_ml"
      ? ["ml_engineer", "ai_engineer"]
      : track === "hft"
        ? ["data_engineer"]
        : ["data_analyst", "data_scientist"];
  const cards = SIM_CARDS.filter((card) => card.code && roles.includes(card.role));
  const calm = cards.filter((card) => card.difficulty !== "hard");
  return pick(calm.length ? calm : cards, turn, 1)[0]?.id;
}

export async function planInterview({
  track,
  advert,
  length,
  turn,
}: {
  track: TrackId;
  advert: string;
  length: Length;
  /** Grows with every interview, so that the next one asks other questions. */
  turn: number;
}): Promise<InterviewPlan> {
  const usual = DEFAULTS[track];
  const named = skillsIn(advert);
  const role = roleIn(advert) ?? usual.role;
  const wanted = named.length ? named : [];
  const courses = [
    ...new Set([...wanted.flatMap((entry) => entry.courses.slice(0, 1)), ...usual.courses]),
  ]
    .filter(isDeskCourseId)
    .slice(0, length === "short" ? 3 : 5);
  const web = WEB.filter((entry) => (advert.trim() ? entry.words.test(advert) : usual.web));
  const [perCourse, task, repo, story, design] = await Promise.all([
    Promise.all(
      courses.map((course, i) =>
        skillQuestions(course, turn + i, length !== "short" && i === 0 ? 2 : 1).catch(() => []),
      ),
    ),
    codingTask(track, courses, turn).catch(() => undefined),
    length === "short" ? undefined : repository(track, turn).catch(() => undefined),
    withAnswers([STORIES[turn % STORIES.length] ?? "", STORIES[(turn + 3) % STORIES.length] ?? ""]),
    withAnswers([
      DESIGNS[turn % DESIGNS.length] ?? "",
      "Where does this design break first when the traffic grows ten times, and what do you add?",
    ]),
  ]);
  const webAsked = await withAnswers(web.flatMap((entry) => pick(entry.questions, turn, 1)));
  const inPart = (part: string, list: readonly StudioQuestion[]): StudioQuestion[] =>
    list.map((entry) => ({ ...entry, part }));
  const questions: StudioQuestion[] = [
    ...inPart("Introduction", [
      {
        text: `Tell me about yourself, and about one thing you built that fits the role of ${role}.`,
      },
      ...(length === "short"
        ? []
        : [{ text: "What did you do on it yourself, and what was the hardest part?" }]),
    ]),
    ...inPart("Skills", [...webAsked, ...perCourse.flat()].slice(0, length === "short" ? 4 : 6)),
    ...(task
      ? inPart("Live coding", [
          {
            text: "Let's write some code. The problem is under Code. Tell me your idea first, then write it. I'll be watching, and I may ask something while you work.",
            task,
          },
        ])
      : []),
    ...(repo
      ? inPart("Repository", [
          {
            text: "Here is a real repository with a ticket. Work as you would on the job: read first, make a plan, and use the assistant if it helps. You answer for every line it writes.",
            repo,
          },
        ])
      : []),
    ...(length === "loop" ? inPart("Design", design) : []),
    ...(length === "loop" ? inPart("Working with people", story) : []),
    ...inPart("Closing", [
      { text: "Last one. What would you like to ask me about the team or the work?" },
    ]),
  ];
  const parts = new Set(questions.map((entry) => entry.part));
  return {
    title: advert.trim() ? `${role}: AI Interview` : `${role}: ${LENGTHS[length].label}`,
    role,
    minutes: LENGTHS[length].minutes,
    skills: unique([
      ...wanted.map((entry) => ({ label: entry.label, named: true })),
      ...web
        .filter(() => Boolean(advert.trim()))
        .map((entry) => ({ label: entry.label, named: true })),
    ]),
    sections: SECTIONS.filter((entry) => parts.has(entry.title)),
    questions,
  };
}

const unique = (list: InterviewPlan["skills"]) =>
  list.filter((entry, i) => list.findIndex((other) => other.label === entry.label) === i);

const SECTIONS = [
  { title: "Introduction", line: "Who you are and what you've built, in two minutes." },
  {
    title: "Skills",
    line: "Short questions from the skills the job names, with a follow-up where an answer leaves something out.",
  },
  {
    title: "Live coding",
    line: "One problem in the editor. Witty reads along, then asks about your own code.",
  },
  {
    title: "Repository",
    line: "A ticket in a codebase you've never seen, with an AI assistant you direct and check.",
  },
  { title: "Design", line: "A system on the whiteboard, then what happens when it grows." },
  { title: "Working with people", line: "Two real situations: what you did, and how it ended." },
  { title: "Closing", line: "Your questions." },
];
const STORIES = [
  "Tell me about a time you disagreed with a teammate. What happened, and what did you do?",
  "Describe a deadline you nearly missed. What did you change afterwards?",
  "Tell me about a mistake you made in a project. How did you find it and fix it?",
  "Give an example of learning something new quickly because a project needed it.",
];
const DESIGNS = [
  "Design a URL shortener for a college fest: what does it need to do, and what are the main parts?",
  "Design the seat booking of a train app. Two people must never get the same seat.",
  "Design a notification service that sends messages by app, SMS and mail to a million students.",
];
