import { SKILLS } from "@witness/content";
import { isDeskCourseId, type DeskCourseId, type DeskTrackId, type TrackId } from "@witness/shared";
import {
  codingIntro,
  repoIntro,
  withAnswers,
  type StudioQuestion,
} from "../hiring/studio/questions";
import { loopOfTitle, minutesOf, roundsIn, type Length, type Loop, type Round } from "./loops";

/**
 * An interview made for one role: its rounds come from the way that role is hired (`loops.ts`), and
 * an advert, read in the browser, can name the role and add questions on the skills it asks for.
 */
export type { Length } from "./loops";
export const LENGTHS: Record<Length, { label: string; line: string }> = {
  short: { label: "First call", line: "The first screen for this role." },
  full: { label: "Full interview", line: "Every round that decides, one after the other." },
  loop: { label: "The whole day", line: "The complete loop, with the rounds for the last few." },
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

export type InterviewPlan = {
  title: string;
  role: string;
  minutes: number;
  /** The skills it will ask about, and whether the advert named them. */
  skills: { label: string; named: boolean }[];
  sections: { title: string; line: string; minutes: number }[];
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

const DROP = /uses machine learning for|^Why .*(?:this role|this company|this team)/i;

/** What a role is asked in one kind of round, from the hiring paths. */
async function asksOf(track: TrackId, role: string, kind: string, inOrder: boolean, turn: number) {
  const { hiringFor } = await import("@witness/content/journeys");
  const tracks: DeskTrackId[] = ["fundamentals", "dsa", "data_science", "ai_ml", "hft"];
  const own = tracks.filter((entry) => entry === track);
  for (const entry of [...own, ...tracks]) {
    const lists = hiringFor(entry)
      .filter((journey) => journey.role === role)
      .flatMap(({ rounds }) =>
        rounds
          .filter((round) => round.kind === kind)
          .map((round) => (round.prompts ?? []).filter((text) => !DROP.test(text))),
      )
      .filter((list) => list.length > 0);
    // A design is one story, told in order; short questions may come from anywhere.
    if (lists.length)
      return inOrder ? (lists[turn % lists.length] ?? []) : [...new Set(lists.flat())];
  }
  return [];
}

async function talkOf(
  track: TrackId,
  round: Extract<Round, { kind: "talk" }>,
  turn: number,
): Promise<StudioQuestion[]> {
  const mark = (list: StudioQuestion[]) =>
    round.board ? list.map((entry) => ({ ...entry, board: true })) : list;
  if (round.courses) {
    const per = await Promise.all(
      round.courses.map((course, i) =>
        skillQuestions(
          course,
          turn + i,
          Math.ceil(round.count / (round.courses?.length ?? 1)),
        ).catch(() => []),
      ),
    );
    // One from each course in turn, until there are enough.
    const mixed = Array.from({ length: round.count }, (_, i) => per.flatMap((l) => l[i] ?? []));
    return mark(mixed.flat().slice(0, round.count));
  }
  const texts = round.from
    ? await asksOf(track, round.from.role, round.from.kind, Boolean(round.board), turn)
    : (round.ask ?? []);
  return mark(
    await withAnswers(
      round.board
        ? texts.slice(0, round.count)
        : pick(texts, turn, Math.min(round.count, texts.length)),
    ),
  );
}

async function repoOf(pool: "web" | "react" | string[], turn: number): Promise<string | undefined> {
  const { SIM_CARDS, STACK_CARDS } = await import("@witness/content");
  const cards =
    typeof pool === "string"
      ? STACK_CARDS.filter((card) => pool === "web" || card.stack === "React")
      : SIM_CARDS.filter((card) => card.code && pool.includes(card.role));
  const calm = cards.filter((card) => card.difficulty !== "hard");
  return pick(calm.length ? calm : cards, turn, 1)[0]?.id;
}

export async function planInterview({
  track,
  loop: chosen,
  advert,
  length,
  turn,
}: {
  track: TrackId;
  loop: Loop;
  advert: string;
  length: Length;
  /** Grows with every interview, so that the next one asks other questions. */
  turn: number;
}): Promise<InterviewPlan> {
  const title = roleIn(advert);
  const loop = (title && loopOfTitle(track, title)) || chosen;
  const role = title ?? loop.label;
  const named = skillsIn(advert);
  const rounds = roundsIn(loop, length);
  // The advert's own skills get a round when no other round talks about them.
  const covered = new Set(
    rounds.flatMap((entry) => (entry.kind === "talk" ? (entry.courses ?? []) : [])),
  );
  const extra = [...new Set(named.flatMap((entry) => entry.courses.slice(0, 1)))]
    .filter(isDeskCourseId)
    .filter((course) => !covered.has(course))
    .slice(0, length === "short" ? 1 : 3);

  const asked = await Promise.all(
    rounds.map(async (round, i): Promise<StudioQuestion[]> => {
      const inRound = (list: StudioQuestion[]) =>
        list.map((entry) => ({ ...entry, part: round.title }));
      if (round.kind === "talk") return inRound(await talkOf(track, round, turn));
      if (round.kind === "code") {
        const task = round.pool[turn % round.pool.length];
        return task
          ? inRound([
              {
                text: codingIntro(
                  round.minutes,
                  rounds.slice(0, i).some((e) => e.kind === "code"),
                ),
                task,
                minutes: round.minutes,
                ...(round.language ? { language: round.language } : {}),
              },
            ])
          : [];
      }
      const repo = await repoOf(round.pool, turn).catch(() => undefined);
      return repo
        ? inRound([{ text: repoIntro(round.minutes), repo, minutes: round.minutes }])
        : [];
    }),
  );
  const advertAsked = (
    await Promise.all(extra.map((course, i) => skillQuestions(course, turn + i, 1).catch(() => [])))
  )
    .flat()
    .map((entry) => ({ ...entry, part: "Skills in the advert" }));

  const intro: StudioQuestion[] = [
    {
      text: `Tell me about yourself, and about one thing you built that fits the role of ${role}.`,
      part: "Introduction",
    },
  ];
  const closing: StudioQuestion[] = [
    {
      text: "Last one. What would you like to ask me about the team or the work?",
      part: "Closing",
    },
  ];
  const main = asked.flatMap((list, i) => (i === 0 ? [...list, ...advertAsked] : list));
  return {
    title: advert.trim() ? `${role}: AI Interview` : `${role}: ${LENGTHS[length].label}`,
    role,
    minutes: minutesOf(loop, length) + advertAsked.length * 3,
    skills: named.map((entry) => ({ label: entry.label, named: true })),
    sections: [
      { title: "Introduction", line: "Who you are, and one thing you built.", minutes: 2 },
      ...rounds.flatMap((round, i) =>
        asked[i]?.length
          ? [
              {
                title: round.title,
                line: round.line,
                minutes: round.kind === "talk" ? round.count * 3 : round.minutes + 6,
              },
              ...(i === 0 && advertAsked.length
                ? [
                    {
                      title: "Skills in the advert",
                      line: named.map((entry) => entry.label).join(", "),
                      minutes: advertAsked.length * 3,
                    },
                  ]
                : []),
            ]
          : [],
      ),
      { title: "Closing", line: "Your questions.", minutes: 2 },
    ],
    questions: [...intro, ...main, ...closing],
  };
}
