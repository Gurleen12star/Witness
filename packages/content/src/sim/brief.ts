import type { Block, BoardKind, RoomRoleId, SimCard, WrittenPoint } from "@witness/shared";
import { defineRound, drawBoard, need, type BuiltRound, type PyTest } from "./kit.js";

/**
 * A round written briefly: the same parts as `RoundSpec`, as short lists, so a role's file reads
 * like the round itself. `brief` turns it into the full shape.
 */
export type Points = [label: string, ...any: string[]][];
type Rows = string[][] | string;

export type Brief = {
  id: string;
  role: RoomRoleId;
  difficulty: SimCard["difficulty"];
  minutes: number;
  title: string;
  company: string;
  hook: string;
  skills: string[];
  story: string[];
  goals: string[];
  must: string[];
  nice?: string[];
  theory: Block[];
  /** What the client says when asked, with the words that ask for it. */
  client: [topic: string, words: string, answer: string][];
  data: [path: string, about: string, columns: Record<string, string>, preview: Rows][];
  look: string[];
  ignore: string[];
  traps: string[];
  examples: [input: string, output: string, why: string][];
  bad: [output: string, why: string];
  given?: [name: string, does: string, returns: string][];
  /** Versions to try: the trace's steps are title, text, tokens, ms and `true` where it fails. */
  play: [
    label: string,
    prompt: string,
    trace: [title: string, text: string, tokens: number, ms: number, bad?: boolean][],
    lesson: string,
  ][];
  needs: [label: string, kinds: BoardKind[], words: string, why: string][];
  board: string[][];
  arrows?: [from: string, to: string, label?: string][];
  files?: Record<string, string>;
  solution?: Record<string, string>;
  visible?: PyTest[];
  hidden?: PyTest[];
  hints?: [string, string, string];
  mistakes?: string[];
  ask?: [words: string, answer: string][];
  plan?: string[];
  changes?: {
    title: string;
    code: string;
    note: string;
    replaces?: string[];
    within?: string;
    after?: string;
    flaw?: string;
    file?: string;
  }[];
  proposal?: [title: string, ask: string, points: Points, model: string][];
  defend: [question: string, points: Points, model: string][];
};

const words = (text: string) =>
  text
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean);
const points = (list: Points): WrittenPoint[] => list.map(([label, ...any]) => ({ label, any }));
const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function brief(b: Brief): BuiltRound {
  const main = Object.keys(b.solution ?? {})[0] ?? "";
  return defineRound({
    id: b.id,
    role: b.role,
    difficulty: b.difficulty,
    minutes: b.minutes,
    title: b.title,
    company: b.company,
    hook: b.hook,
    skills: b.skills,
    question: {
      story: b.story,
      goals: b.goals,
      must: b.must,
      nice: b.nice ?? [],
      theory: b.theory,
      client: b.client.map(([topic, any, answer]) => ({ topic, any: words(any), answer })),
    },
    data: {
      files: b.data.map(([path, about, columns, preview]) => ({
        path,
        about,
        columns: Object.entries(columns).map(([name, means]) => ({ name, means })),
        preview,
      })),
      look: b.look,
      ignore: b.ignore,
      traps: b.traps,
    },
    examples: {
      items: b.examples.map(([input, output, why]) => ({ input, output, why })),
      bad: { output: b.bad[0], why: b.bad[1] },
      ...(b.given
        ? { tools: b.given.map(([name, does, returns]) => ({ name, does, returns })) }
        : {}),
    },
    playground: b.play.map(([label, prompt, trace, lesson]) => ({
      id: slug(label),
      label,
      prompt,
      trace: trace.map(([title, text, tokens, ms, bad]) => ({
        title,
        text,
        tokens,
        ms,
        ...(bad ? { bad } : {}),
      })),
      lesson,
    })),
    board: {
      needs: b.needs.map(([label, kinds, any, why]) => need(label, kinds, words(any), why)),
      model: drawBoard(b.board, b.arrows ?? []),
    },
    ...(b.files ? { files: b.files } : {}),
    ...(b.solution ? { solution: b.solution } : {}),
    ...(b.visible ? { visible: b.visible } : {}),
    ...(b.hidden ? { hidden: b.hidden } : {}),
    ...(b.hints ? { hints: b.hints } : {}),
    mistakes: b.mistakes ?? [],
    assistant: {
      ask: (b.ask ?? []).map(([any, answer]) => ({ any: words(any), answer })),
      plan: b.plan ?? [],
      changes: (b.changes ?? []).map((change) => ({
        id: slug(change.title),
        file: change.file ?? main,
        ...change,
      })),
    },
    ...(b.proposal
      ? {
          proposal: b.proposal.map(([title, ask, list, model]) => ({
            id: slug(title),
            title,
            ask,
            points: points(list),
            model,
          })),
        }
      : {}),
    defend: b.defend.map(([question, list, model]) => ({ question, points: points(list), model })),
  });
}
