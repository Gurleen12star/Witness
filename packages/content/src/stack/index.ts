import type { Task } from "@witness/shared";
import { titleCase } from "../desk/title-case.js";
import { h, list, p } from "../helpers.js";
import type { RepoCard } from "../repo/types.js";
import { brief } from "../sim/brief.js";
import type { PublicSim } from "../sim/index.js";
import { FRONT_FAMILIES } from "./front.js";
import { FULL_FAMILIES } from "./full.js";
import { cap, domain, some, words, type StackFamily } from "./kit.js";
import type { Domain } from "../repo/domains.js";

/** The stack rounds, put together: each family told for each of its companies. */
export const STACK_FAMILIES: StackFamily[] = [...FULL_FAMILIES, ...FRONT_FAMILIES];

export const STACK_ROUNDS = STACK_FAMILIES.flatMap((family) =>
  family.domains.map((id) => ({ id: `fs-${family.id}-${id}`, family, domain: domain(id) })),
);
const byId = new Map(STACK_ROUNDS.map((entry) => [entry.id, entry]));
export const stackEntry = (id: string) => byId.get(id);

const LABEL = { react: "React", fullstack: "React and Express" } as const;

/** What the list of rounds shows of each, written to a small file so the page needn't load these. */
export const stackCards = (): RepoCard[] =>
  STACK_ROUNDS.map(({ id, family, domain: d }) => ({
    id,
    taskId: id,
    title: titleCase(family.title(d)),
    company: d.company,
    kind: family.kind,
    stack: LABEL[family.stack],
    difficulty: family.difficulty,
    minutes: family.minutes,
    summary: family.hook(d),
    skills: family.skills,
  }));

const tasks = new Map<string, Task>();

export function stackTask(id: string): Task | undefined {
  const done = tasks.get(id);
  if (done) return done;
  const entry = byId.get(id);
  if (!entry) return undefined;
  const { family, domain: d } = entry;
  const room = family.room(d);
  const task: Task = {
    id,
    moduleId: "repo",
    difficulty: family.difficulty,
    title: `${d.company}: ${titleCase(family.title(d))}`,
    language: "react",
    statement: [
      ...room.story.map(p),
      h("It must"),
      list(room.must),
      h("The repository"),
      list(family.tour.map(([path, about]) => `\`${path}\`: ${about}`)),
    ],
    examples: room.examples.map(([input, output, explanation]) => ({ input, output, explanation })),
    starter: family.starter(d),
    visibleChecks: family.visible(d),
    hints: family.hints,
    flowchartRequired: false,
    tags: ["repo round", family.kind, ...family.skills.map((skill) => skill.toLowerCase())],
  };
  tasks.set(id, task);
  return task;
}

const dataOf = (family: StackFamily, d: Domain) => {
  const { P, T, C, N, F } = words(d);
  const fields = ["id", T, C, N, F, ...(family.id === "last-place" ? ["left"] : [])];
  const left = [3, 1, 0, 8];
  return {
    data: [
      [
        family.stack === "fullstack"
          ? "server/store.js"
          : family.starter(d)[`data/${P}.js`]
            ? `data/${P}.js`
            : `GET /api/${P}`,
        `${cap(P)} from ${d.about}.`,
        {
          id: "A whole number that never changes",
          [T]: `What the ${d.one} is called`,
          [C]: d.cat.values.map((value) => `\`${value}\``).join(", "),
          [N]: `A whole number: ${d.num.label}`,
          [F]: `True when it's ${d.flag.label}`,
          ...(family.id === "last-place" ? { left: "How many places are free now" } : {}),
        },
        [
          fields,
          ...some(d, 4).map((row, i) =>
            fields.map((field) => String(field === "left" ? left[i] : row[field])),
          ),
        ],
      ],
    ] as Parameters<typeof brief>[0]["data"],
    look: family.tour.map(([path, about]) => `\`${path}\`: ${about}`),
    ignore: ["`styles.css` is linked for you and does its work already."],
  };
};

const rooms = new Map<string, PublicSim>();

export function stackRoom(id: string): PublicSim | undefined {
  const done = rooms.get(id);
  if (done) return done;
  const entry = byId.get(id);
  const task = stackTask(id);
  if (!entry || !task) return undefined;
  const { family, domain: d } = entry;
  const built = brief({
    id,
    role: family.stack === "react" ? "frontend" : "full_stack",
    difficulty: family.difficulty,
    minutes: family.minutes,
    title: family.title(d),
    company: d.company,
    hook: family.hook(d),
    skills: family.skills,
    ...family.room(d),
    ...dataOf(family, d),
    plan: family.plan,
  });
  const room: PublicSim = {
    round: { ...built.round, stack: family.stack, write: family.write },
    task,
  };
  rooms.set(id, room);
  return room;
}
