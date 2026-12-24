import type { Block, WrittenPoint } from "./curriculum.js";

/**
 * Simulations: a full interview round for an AI role, in a room of its own. The student reads the
 * problem, studies the data, tries prompts, draws the design, writes the missing file beside an AI
 * assistant, tests it and defends it. Everything here is the same in Practice and in Timed mode;
 * only the help, the clock and the score change.
 */

export const SIM_ROLES = [
  {
    id: "ai_engineer",
    title: "AI Engineer",
    line: "Builds LLM features and RAG into real products.",
    also: "AI developer, RAG engineer, full-stack AI engineer",
  },
  {
    id: "agent_developer",
    title: "Agent and GenAI Developer",
    line: "Builds agents that use tools safely and finish the job.",
    also: "Agentic AI engineer, chatbot developer",
  },
  {
    id: "ml_engineer",
    title: "ML Engineer",
    line: "Trains, ships and repairs models that predict.",
    also: "ML developer, applied ML engineer",
  },
  {
    id: "mlops_engineer",
    title: "MLOps and LLMOps Engineer",
    line: "Keeps pipelines, releases and live models healthy.",
    also: "ML platform engineer, AI operations, AI DevOps",
  },
  {
    id: "dl_engineer",
    title: "Deep Learning Engineer",
    line: "Trains and debugs networks for vision, text and speech.",
    also: "Computer vision, NLP and speech engineer",
  },
  {
    id: "llm_engineer",
    title: "LLM Engineer",
    line: "Works inside language models: attention, tuning, serving.",
    also: "Fine-tuning, inference and deep learning ops engineer",
  },
  {
    id: "data_scientist",
    title: "Data Scientist",
    line: "Turns a business question into an answer with evidence.",
    also: "Applied scientist, decision scientist",
  },
  {
    id: "ai_quality",
    title: "AI Quality, Safety and Prompts",
    line: "Tests AI, attacks it and proves it's safe to launch.",
    also: "AI tester, red teamer, prompt engineer",
  },
  {
    id: "data_analyst",
    title: "Data Analyst",
    line: "Finds out why a number moved, and shows it clearly.",
    also: "BI analyst, product analyst",
  },
  {
    id: "data_engineer",
    title: "AI Data Engineer",
    line: "Builds the clean, on-time tables every model needs.",
    also: "Data platform engineer, analytics engineer",
  },
  {
    id: "research_engineer",
    title: "Research Engineer and Intern",
    line: "Reproduces results and runs fair experiments.",
    also: "Research intern, research scientist (entry)",
  },
  {
    id: "ai_product_manager",
    title: "AI Product Manager",
    line: "Decides if AI should be there, and what good means.",
    also: "AI manager, AI consultant",
  },
] as const;
export type SimRoleId = (typeof SIM_ROLES)[number]["id"];
export const isSimRole = (value: unknown): value is SimRoleId =>
  SIM_ROLES.some((role) => role.id === value);

/** The roles of the full-stack rounds, which use the same room with JavaScript instead of Python. */
export const FS_ROLES = [
  {
    id: "frontend",
    title: "Frontend",
    line: "React screens that load, filter, save and never lie to the user.",
  },
  {
    id: "backend",
    title: "Backend",
    line: "Express APIs that check their input and answer the right way.",
  },
  {
    id: "full_stack",
    title: "Full Stack",
    line: "One feature from the button to the data and back.",
  },
] as const;
export type FsRoleId = (typeof FS_ROLES)[number]["id"];
export const isFsRole = (value: unknown): value is FsRoleId =>
  FS_ROLES.some((role) => role.id === value);
export type RoomRoleId = SimRoleId | FsRoleId;
export const roomRole = (id: RoomRoleId): { id: RoomRoleId; title: string; line: string } =>
  [...SIM_ROLES, ...FS_ROLES].find((role) => role.id === id) ?? SIM_ROLES[0];

/** What a round's code is: a Python program, an Express server, a React app, or both together. */
export type SimStack = "python" | "node" | "react" | "fullstack";

export const SIM_MODES = ["practice", "timed"] as const;
export type SimMode = (typeof SIM_MODES)[number];

/** The screens of the room, in order. A round without code has a proposal instead. */
export const SIM_SCREENS = [
  { id: "question", title: "Question" },
  { id: "data", title: "Data" },
  { id: "examples", title: "Examples" },
  { id: "playground", title: "Playground" },
  { id: "board", title: "Whiteboard" },
  { id: "code", title: "Code" },
  { id: "tests", title: "Tests" },
  { id: "proposal", title: "Proposal" },
  { id: "defend", title: "Defend" },
] as const;
export type SimScreenId = (typeof SIM_SCREENS)[number]["id"];

/** A part of a design on the whiteboard. */
export const BOARD_KINDS = [
  "user",
  "app",
  "model",
  "tool",
  "memory",
  "data",
  "check",
  "human",
  "note",
  "shape",
] as const;
export type BoardKind = (typeof BOARD_KINDS)[number];
/** How a box can be drawn, whatever it stands for. */
export const BOARD_SHAPES = [
  "card",
  "rect",
  "pill",
  "diamond",
  "circle",
  "store",
  "sticky",
] as const;
export type BoardShape = (typeof BOARD_SHAPES)[number];
export const BOARD_COLOURS = [
  "white",
  "blue",
  "green",
  "yellow",
  "orange",
  "pink",
  "purple",
  "grey",
] as const;
export type BoardColour = (typeof BOARD_COLOURS)[number];
export const BOARD_LINES = ["solid", "dashed", "dotted"] as const;
export const BOARD_PATHS = ["curve", "straight", "step"] as const;
export const BOARD_HEADS = ["end", "both", "none"] as const;
export type BoardNode = {
  id: string;
  kind: BoardKind;
  text: string;
  x: number;
  y: number;
  shape?: BoardShape;
  colour?: BoardColour;
};
export type BoardEdge = {
  id: string;
  from: string;
  to: string;
  label?: string;
  line?: (typeof BOARD_LINES)[number];
  path?: (typeof BOARD_PATHS)[number];
  head?: (typeof BOARD_HEADS)[number];
};
export type Board = { nodes: BoardNode[]; edges: BoardEdge[] };
export const EMPTY_BOARD: Board = { nodes: [], edges: [] };

/** One thing a good design must show, and the words that show it. */
export type BoardNeed = { label: string; kinds: BoardKind[]; any: string[]; why: string };

/** What Witty, playing the client, knows and will tell only if asked. */
export type ClientFact = { topic: string; any: string[]; answer: string };

/** One of the AI assistant's prepared changes. A flawed one must be caught, not kept. */
export type AssistantChange = {
  id: string;
  title: string;
  file: string;
  /** The lines it adds, as the student sees them before deciding. */
  code: string;
  /** Lines already in the file that this change takes the place of. */
  replaces?: string[];
  /** The function it belongs in, when the same line is in several. */
  within?: string;
  /** Another change's id that this one builds on, offered first. */
  after?: string;
  note: string;
  /** Set when the change is wrong: what's wrong with it, shown in the report. */
  flaw?: string;
};
export type Assistant = {
  /** Answers to questions about this repo, matched on their words. */
  ask: { any: string[]; answer: string }[];
  plan: string[];
  changes: AssistantChange[];
};

export type TraceStep = { title: string; text: string; tokens: number; ms: number; bad?: boolean };
/** A prompt or setting to try before writing code, with the run it gives. */
export type PlaygroundVariant = {
  id: string;
  label: string;
  prompt: string;
  trace: TraceStep[];
  lesson: string;
};

export type DataFile = {
  path: string;
  about: string;
  columns?: { name: string; means: string }[];
  /** The first rows, or the first lines, to look at. */
  preview: string[][] | string;
};

export type Defence = { question: string; points: WrittenPoint[]; model: string };

/** A round without code: a proposal in sections, each marked on what it must hold. */
export type ProposalSection = {
  id: string;
  title: string;
  ask: string;
  points: WrittenPoint[];
  model: string;
};

/** A round about an AI agent: the student talks to it and watches every step it takes. */
export type AgentLab = {
  /** What the agent is for, as its chat window says it. */
  title: string;
  /** Messages worth trying, with what to watch for. */
  tries: { message: string; watch: string }[];
};

export type SimRound = {
  /** Set for AI agent rounds: `play.py` runs the given agent and the student's. */
  agent?: AgentLab;
  /** Also its task's id, when it has code: `sim-refund-agent`. */
  id: string;
  role: RoomRoleId;
  /** Python when it isn't said. */
  stack?: SimStack;
  difficulty: "easy" | "medium" | "hard";
  minutes: number;
  title: string;
  /** The invented company the round is set in. */
  company: string;
  /** One line for its card. */
  hook: string;
  /** What it practises, for its card and for search. */
  skills: string[];
  question: {
    story: string[];
    goals: string[];
    must: string[];
    nice: string[];
    /** Background the student needs, taught here so nobody has to leave the room. */
    theory: Block[];
    client: ClientFact[];
  };
  data: { files: DataFile[]; look: string[]; ignore: string[]; traps: string[] };
  examples: {
    items: { input: string; output: string; why: string }[];
    bad: { output: string; why: string };
    tools?: { name: string; does: string; returns: string }[];
  };
  playground: PlaygroundVariant[];
  board: { needs: BoardNeed[]; model: Board };
  /** Files the student writes; every other file is given. Empty for a proposal round. */
  write: string[];
  assistant: Assistant;
  proposal?: ProposalSection[];
  defend: Defence[];
};

/** A round's card: everything the list needs, without the round itself. */
export type SimCard = Pick<
  SimRound,
  "id" | "difficulty" | "minutes" | "title" | "company" | "hook" | "skills"
> & { role: SimRoleId; code: boolean; agent: boolean };

/* ------------------------------------------------------------------------- Whiteboard */

export type BoardReview = {
  needs: { label: string; found: boolean; why: string }[];
  /** Boxes that connect to nothing. */
  loose: string[];
  /** From 0 to 1. */
  share: number;
};

const words = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;

/** Checks a design for the parts it needs and for boxes that connect to nothing. */
export function reviewBoard(board: Board, needs: readonly BoardNeed[]): BoardReview {
  const linked = new Set(board.edges.flatMap((edge) => [edge.from, edge.to]));
  const loose = board.nodes
    .filter((node) => node.kind !== "note" && !linked.has(node.id))
    .map((node) => node.text || node.kind);
  const checked = needs.map((need) => ({
    label: need.label,
    why: need.why,
    found: board.nodes.some(
      (node) =>
        // A plain shape can stand for anything its words say; without words it says nothing.
        (need.kinds.length === 0 ||
          need.kinds.includes(node.kind) ||
          (node.kind === "shape" && need.any.length > 0)) &&
        (need.any.length === 0 ||
          need.any.some((phrase) => words(node.text).includes(words(phrase).trimEnd()))),
    ),
  }));
  const parts = checked.length ? checked.filter((n) => n.found).length / checked.length : 1;
  const real = board.nodes.filter((node) => node.kind !== "note").length;
  const joined = real ? 1 - loose.length / real : 0;
  return { needs: checked, loose, share: real < 2 ? 0 : parts * 0.8 + parts * joined * 0.2 };
}

/* ------------------------------------------------------------------------------ Score */

/** What the student did in the room, counted as they worked. */
export type SimWork = {
  /** Visible and hidden tests of the submitted code. */
  tests: { passed: number; total: number };
  board: number;
  /** Prompts sent to the assistant, as typed. */
  prompts: string[];
  /** Asked for a plan before the first change was requested. */
  plannedFirst: boolean;
  /** The assistant's changes the student decided on. */
  decisions: { id: string; kept: boolean; flawed: boolean }[];
  /** Runs of the code after keeping one of the assistant's changes. */
  testedAfterKeeping: boolean;
  /** Test cases the student wrote themselves, and prompts tried in the playground. */
  ownTests: number;
  tried: number;
  /** Ideas covered when defending, out of all of them. */
  defence: { score: number; max: number };
  /** For a round without code: ideas covered in the proposal. */
  proposal?: { score: number; max: number };
  /** Questions answered by the client that uncovered a fact. */
  factsFound: number;
  factsTotal: number;
};

export type SimPart = { id: string; label: string; points: number; max: number; note: string };
export type SimScore = { total: number; parts: SimPart[]; decision: SimDecision };
export type SimDecision = "strong_hire" | "hire" | "borderline" | "not_yet";

export const SIM_DECISIONS: Record<SimDecision, { label: string; min: number }> = {
  strong_hire: { label: "Strong hire", min: 85 },
  hire: { label: "Hire", min: 70 },
  borderline: { label: "Borderline", min: 55 },
  not_yet: { label: "Not yet", min: 0 },
};

const share = (part: number, whole: number) =>
  whole > 0 ? Math.min(1, Math.max(0, part / whole)) : 0;

/** How well the assistant was directed: a plan first, then clear, specific, small requests. */
function directing(work: SimWork): { share: number; note: string } {
  const real = work.prompts.map((text) => text.trim()).filter((text) => text.length > 0);
  if (real.length === 0)
    // Working alone is allowed: it earns most of these marks when the code works.
    return {
      share: 0.7 * share(work.tests.passed, work.tests.total),
      note: "You worked without the assistant. That's fine; interviews now often want to see you direct one.",
    };
  const clear = real.filter((text) => text.split(/\s+/).length >= 7).length / real.length;
  const plan = work.plannedFirst ? 1 : 0;
  const note = !work.plannedFirst
    ? "Ask for a plan before asking for code, so you can correct the direction early."
    : clear < 0.6
      ? "Say what you want, where, and what must not change. Short prompts leave the model guessing."
      : "You planned first and asked for clear, specific things.";
  return { share: plan * 0.4 + clear * 0.6, note };
}

/** How well its work was checked: bad changes caught, good ones tested. */
function checking(work: SimWork): { share: number; note: string } {
  const flawed = work.decisions.filter((d) => d.flawed);
  const caught = flawed.filter((d) => !d.kept).length;
  const kept = work.decisions.some((d) => d.kept);
  if (work.decisions.length === 0)
    return {
      share: 0.7 * share(work.tests.passed, work.tests.total),
      note: "You kept none of the assistant's changes, so there was nothing to check.",
    };
  const catching = flawed.length ? caught / flawed.length : 0.8;
  const tested = !kept || work.testedAfterKeeping ? 1 : 0;
  const note =
    flawed.length > caught
      ? "You kept a change that was wrong. Read every line before you accept it."
      : !tested
        ? "Run the tests after each change you keep."
        : flawed.length
          ? "You caught the assistant's mistake and tested what you kept."
          : "You tested what you kept.";
  return { share: catching * 0.7 + tested * 0.3, note };
}

export const SIM_PARTS = {
  tests: 35,
  directing: 15,
  checking: 15,
  design: 15,
  evaluation: 10,
  defence: 10,
} as const;
/** A round without code moves the marks for code and the assistant to the written work. */
export const SIM_PROPOSAL_PARTS = { proposal: 50, client: 15, design: 15, defence: 20 } as const;

export function scoreSim(work: SimWork): SimScore {
  const parts: SimPart[] = [];
  const add = (id: string, label: string, value: number, max: number, note: string) =>
    parts.push({ id, label, points: Math.round(Math.min(1, Math.max(0, value)) * max), max, note });
  const facts = share(work.factsFound, Math.min(3, work.factsTotal));
  const defence = share(work.defence.score, work.defence.max);

  if (work.proposal) {
    const written = share(work.proposal.score, work.proposal.max);
    add(
      "proposal",
      "Proposal",
      written,
      SIM_PROPOSAL_PARTS.proposal,
      written >= 0.8
        ? "Clear, complete and specific."
        : "Some sections miss ideas a leader needs to decide.",
    );
    add(
      "client",
      "Questions to the client",
      facts,
      SIM_PROPOSAL_PARTS.client,
      facts >= 1
        ? "You uncovered what the brief left out."
        : "Ask more before you write. The brief left things out on purpose.",
    );
    add(
      "design",
      "Design",
      work.board,
      SIM_PROPOSAL_PARTS.design,
      work.board >= 0.8
        ? "The drawing shows every part and how they connect."
        : "The drawing misses parts, or leaves boxes unconnected.",
    );
    add(
      "defence",
      "Defence",
      defence,
      SIM_PROPOSAL_PARTS.defence,
      defence >= 0.75
        ? "You explained your choices well."
        : "Give the reason behind each choice, not just the choice.",
    );
  } else {
    const tests = share(work.tests.passed, work.tests.total);
    const direct = directing(work);
    const check = checking(work);
    const evals =
      Math.min(1, work.ownTests / 2) * 0.6 + Math.min(1, work.tried / 2) * 0.2 + facts * 0.2;
    add(
      "tests",
      "Tests, including hidden ones",
      tests,
      SIM_PARTS.tests,
      tests === 1
        ? "Everything passes, awkward inputs included."
        : `${work.tests.passed} of ${work.tests.total} tests pass.`,
    );
    add("directing", "Directing the AI", direct.share, SIM_PARTS.directing, direct.note);
    add("checking", "Checking the AI", check.share, SIM_PARTS.checking, check.note);
    add(
      "design",
      "Design",
      work.board,
      SIM_PARTS.design,
      work.board >= 0.8
        ? "Your whiteboard shows every part and how they connect."
        : work.board > 0
          ? "Your whiteboard misses parts, or leaves boxes unconnected."
          : "Draw the design before you code. A few joined boxes earn most of these marks.",
    );
    add(
      "evaluation",
      "Evaluation",
      evals,
      SIM_PARTS.evaluation,
      work.ownTests >= 2
        ? "You wrote your own cases before submitting."
        : "Write at least two test cases of your own, one of them awkward.",
    );
    add(
      "defence",
      "Defence",
      defence,
      SIM_PARTS.defence,
      defence >= 0.75
        ? "You explained your choices well."
        : "Give the reason behind each choice, not just the choice.",
    );
  }
  const total = parts.reduce((sum, part) => sum + part.points, 0);
  // Code that fails most of its tests is never a hire, however well the rest went.
  const working = work.proposal ? 1 : share(work.tests.passed, work.tests.total);
  const reached = (Object.keys(SIM_DECISIONS) as SimDecision[]).find(
    (id) => total >= SIM_DECISIONS[id].min,
  );
  const decision =
    working < 0.5 ? "not_yet" : working < 0.8 && reached !== "not_yet" ? "borderline" : reached;
  return { total, parts, decision: decision ?? "not_yet" };
}

/* ----------------------------------------------------------------------------- Client */

/** The client's answer to a question: the fact asked about, or a nudge to be more specific. */
export function askClient(
  question: string,
  facts: readonly ClientFact[],
): { answer: string; topic: string | null } {
  const text = words(question);
  if (text.trim().split(" ").length < 2)
    return { answer: "Could you say a bit more? I'm not technical.", topic: null };
  const hit = facts
    .map((fact) => ({
      fact,
      hits: fact.any.filter((phrase) => text.includes(words(phrase).trimEnd())).length,
    }))
    .sort((a, b) => b.hits - a.hits)[0];
  if (hit && hit.hits > 0) return { answer: hit.fact.answer, topic: hit.fact.topic };
  return {
    answer:
      "I'm not sure. I can tell you about the customers, the rules we follow, what goes wrong today, and what would worry us.",
    topic: null,
  };
}

/** The assistant's answer to a question about the repo. */
export function askAssistant(question: string, assistant: Assistant): string {
  const text = words(question);
  const hit = assistant.ask
    .map((entry) => ({
      entry,
      hits: entry.any.filter((phrase) => text.includes(words(phrase).trimEnd())).length,
    }))
    .sort((a, b) => b.hits - a.hits)[0];
  return hit && hit.hits > 0
    ? hit.entry.answer
    : "I can explain any file here, a failing test, or how the pieces call each other. Which one?";
}
