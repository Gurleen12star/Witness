import {
  pythonLiteral,
  type Block,
  type Difficulty,
  type Task,
  type TaskPrivate,
} from "@witness/shared";
import { EXPLAIN } from "./explain.js";

/**
 * “Solved Problems”: a section for each module with practice problems solved in full. Statement,
 * way of thinking, program, the cases it must stand and the usual mistakes are the problem's own;
 * this file only chooses the problems that fit a module and sets them as a textbook would.
 */
export type SolvedProblem = {
  task: Task;
  secret: TaskPrivate;
  /** Why the answer works, where somebody wrote it down. */
  idea?: string;
};
export type SolvedModule = { id: string; title: string; text: string };

const COMMON = new Set(
  "a an and are as at be by do for from give given has have how if in is it its of on one or return that the then this to use what when which with write you your not each every all no than so can must into there their out only them they value values function list name number numbers".split(
    " ",
  ),
);
/** Words as they're compared: small letters, no endings, no everyday words. */
export const wordsOf = (text: string): string[] =>
  (text.toLowerCase().match(/[a-z][a-z0-9+#]+/g) ?? [])
    .filter((word) => !COMMON.has(word))
    .map((word) => word.replace(/(?:ies|es|s|ing|ed)$/, "").slice(0, 9))
    .filter((word) => word.length > 1);

const plain = (block: Block): string =>
  block.type === "p" || block.type === "h" || block.type === "note"
    ? block.text
    : block.type === "list"
      ? block.items.join(" ")
      : block.type === "table"
        ? block.head.join(" ")
        : block.type === "define"
          ? `${block.term} ${block.simple}`
          : "";
export const textOf = (blocks: readonly Block[]) => blocks.map(plain).join(" ");

/**
 * The problems that fit each module best, no problem twice. A word counts the more, the fewer
 * modules use it; a problem's tags and title count more than its text.
 */
export function allocate(
  modules: readonly SolvedModule[],
  problems: readonly SolvedProblem[],
  most = 3,
): Map<string, SolvedProblem[]> {
  const counts = modules.map((module) => {
    const count = new Map<string, number>();
    const add = (text: string, weight: number) => {
      for (const word of wordsOf(text)) count.set(word, (count.get(word) ?? 0) + weight);
    };
    add(module.title, 12);
    add(module.text, 1);
    return count;
  });
  const rare = (word: string) => {
    const known = counts.filter((count) => (count.get(word) ?? 0) > 0).length;
    return known ? Math.log(1 + modules.length / known) - 0.65 : 0;
  };
  const pairs = problems.flatMap((problem, at) => {
    const weights = new Map<string, number>();
    const add = (text: string, weight: number) => {
      for (const word of wordsOf(text)) weights.set(word, Math.max(weights.get(word) ?? 0, weight));
    };
    add(`${textOf(problem.task.statement)} ${problem.task.hints.join(" ")}`, 1);
    add(`${problem.task.title} ${(problem.task.tags ?? []).join(" ")}`, 3);
    return counts.map((count, module) => {
      let score = 0;
      for (const [word, weight] of weights) {
        const here = count.get(word) ?? 0;
        if (here) score += weight * Math.max(0, rare(word)) * (1 + Math.log(here));
      }
      return { at, module, score: score / Math.sqrt(weights.size + 4) };
    });
  });
  pairs.sort((a, b) => b.score - a.score || a.at - b.at || a.module - b.module);
  const used = new Set<number>();
  const chosen: number[][] = modules.map(() => []);
  // Everybody gets a second problem before anybody gets a third.
  for (let round = 1; round <= most; round += 1)
    for (const { at, module, score } of pairs) {
      const mine = chosen[module];
      if (!mine || used.has(at) || mine.length >= round || score < 0.9) continue;
      if (
        problems[at]?.task.language === "shell" &&
        !TERMINAL.test(modules[module]?.title.split("\n")[0] ?? "")
      )
        continue;
      mine.push(at);
      used.add(at);
    }
  const order: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };
  return new Map(
    modules.flatMap((module, i) => {
      const mine = (chosen[i] ?? []).flatMap((at) => problems[at] ?? []);
      // One problem alone is an example, not a section.
      return mine.length < 2
        ? []
        : [
            [
              module.id,
              mine.sort((a, b) => order[a.task.difficulty] - order[b.task.difficulty]),
            ] as const,
          ];
    }),
  );
}

/** Work in a terminal belongs where the system is used, not where its insides are explained. */
const TERMINAL =
  /linux|files|network|dns|names|tcp|address|physical|security|processes and|git|shell/i;

const HOW_HARD: Record<Difficulty, string> = {
  easy: "to warm up",
  medium: "as interviews ask it",
  hard: "takes patience",
};
const CODE = {
  python: "python",
  sql: "sql",
  mysql: "sql",
  mongo: "javascript",
  node: "javascript",
  javascript: "javascript",
  react: "jsx",
  nextjs: "jsx",
  html: "html",
  css: "css",
  shell: "shell",
  go: "go",
  java: "java",
  csharp: "csharp",
  vue: "html",
  angular: "javascript",
} as const;
const EXPLAINED = {
  python: "python",
  sql: "sql",
  mysql: "sql",
  html: "html",
  css: "css",
  javascript: "javascript",
  node: "javascript",
  react: "javascript",
  nextjs: "javascript",
} as const;
const DULL_WORDS = new Set(
  "return def if for in print import from as const let function".split(" "),
);

/** The words of the programs that need a word of explanation, the rarest first. */
function wordRows(problems: readonly SolvedProblem[]): string[][] {
  const seen = new Map<string, { count: number; means: string; shown: string }>();
  for (const { task, secret } of problems) {
    const known = EXPLAINED[task.language as keyof typeof EXPLAINED];
    if (!known) continue;
    const meanings = EXPLAIN[known];
    const code = Object.values(secret.solution).join("\n");
    // Neither what stands in quotes nor a note is part of the language.
    const bare = known === "html" ? code : code.replace(/#.*|"[^"\n]*"|'[^'\n]*'/g, " ");
    for (const word of bare.match(/[A-Za-z][\w-]*/g) ?? []) {
      const key = word.toLowerCase();
      const means = Object.hasOwn(meanings, key) ? meanings[key] : undefined;
      if (!means || DULL_WORDS.has(key)) continue;
      const row = seen.get(key);
      if (row) row.count += 1;
      else seen.set(key, { count: 1, means, shown: word });
    }
  }
  return [...seen.values()]
    .sort((a, b) => a.count - b.count)
    .slice(0, 7)
    .map(({ shown, means }) => [`\`${shown}\``, means]);
}

/** Names of checks that say nothing to a reader. */
const DULL_LABEL =
  /^(?:Hidden case|Another (?:input|sheet)|This sheet|These tables|The same (?:tables|folders)|Gives the right rows|Works on other rows|It runs$|Test \d)/i;
/** A tag in running text is shown as code, or the page would show its letters bare. */
const asCode = (text: string) =>
  text
    .split(/(`[^`]*`)/)
    .map((part) =>
      part.startsWith("`")
        ? part
        : part.replace(/<\/?[a-z][^<>`]*>|<!--.*?-->|<!doctype[^<>`]*>/gi, "`$&`"),
    )
    .join("");
const HELP = /^One way to begin:/;

/** What lists of nodes and trees need around them, short enough to be read. */
const NODES = {
  list: `

class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def nodes(values):
    head = None
    for value in reversed(values):
        head = ListNode(value, head)
    return head


def shown(node):
    values = []
    while node:
        values.append(node.val)
        node = node.next
    return values
`,
  tree: `

class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def grown(values):
    if not values:
        return None
    root = TreeNode(values[0])
    row, rest = [root], iter(values[1:])
    while row:
        node = row.pop(0)
        for side in ("left", "right"):
            value = next(rest, None)
            if value is not None:
                child = TreeNode(value)
                setattr(node, side, child)
                row.append(child)
    return root


def drawn(node, depth=0):
    if node:
        drawn(node.right, depth + 1)
        print("    " * depth + str(node.val))
        drawn(node.left, depth + 1)
`,
};
/** A problem whose function takes or gives nodes: its examples, called with real ones. */
function calledWithNodes(task: Task): string | null {
  const solve = task.solve;
  if (!solve) return null;
  const types = [...solve.fn.params.map(([, type]) => type), solve.fn.returns];
  const kinds = (["list", "tree"] as const).filter((kind) => types.includes(kind));
  if (!kinds.length) return null;
  const calls = solve.cases.slice(0, 2).map(({ args }) => {
    const given = args.map((value, i) => {
      const type = solve.fn.params[i]?.[1];
      const text = pythonLiteral(value);
      return type === "list" ? `nodes(${text})` : type === "tree" ? `grown(${text})` : text;
    });
    const call = `${solve.fn.name}(${given.join(", ")})`;
    return solve.fn.returns === "list"
      ? `print(shown(${call}))`
      : solve.fn.returns === "tree"
        ? `drawn(${call})  # the root stands on the left`
        : `print(${call})`;
  });
  return `${kinds.map((kind) => NODES[kind]).join("")}\n\n${calls.join("\n")}\n`;
}

/** Calls of the examples, printed under the finished program. */
function printed(task: Task): string {
  const nodes = calledWithNodes(task);
  if (nodes) return nodes;
  const calls = task.examples
    .map(({ input }) => input)
    .filter(
      (input) => /^[\w.]+\(.*\)$/s.test(input) && !input.includes("\n") && input.length < 400,
    );
  return calls.length ? `\n${calls.map((call) => `print(${call})`).join("\n")}\n` : "";
}

const OPENING = [
  "Cover the solution and try each one for ten minutes first: a solution you've only read teaches you to recognise it, not to write it.",
  "Read the problem, close the book, and write down at least one idea of your own before you go on. A wrong idea is worth more here than none.",
  "Work with a pencil: write down what goes in, what must come out, and one example you make up yourself. Then read on, step by step, and stop as soon as you can finish alone.",
  "The programs are short. What you should take with you is the way there: which question came first, and why.",
];
const CLOSING = [
  "Tomorrow, write one of these again from an empty page. If you get stuck, note at which step: that step is what to revise, not the whole chapter.",
  "Change one rule in a problem above, such as the order or what counts as equal, and solve it again. Whoever can bend a solution has understood it.",
  "Explain one of the solutions aloud, as if to a friend on the phone who can't see your screen. Where you start to say “and then somehow”, read again.",
  "In an exam or an interview, say the cases it must stand before you write the program. It shows that you think ahead, and it saves you from half the mistakes.",
];
const COUNT = ["No", "One", "Two", "Three", "Four"];

export function solvedBlocks(
  problems: readonly SolvedProblem[],
  about: string,
  turn: number,
): Block[] {
  const blocks: Block[] = [
    {
      type: "p",
      text: `${COUNT[problems.length] ?? String(problems.length)} problems about ${about}, solved from the first thought to the finished answer. ${OPENING[turn % OPENING.length] ?? ""}`,
    },
  ];
  problems.forEach(({ task, secret, idea }, at) => {
    blocks.push(
      {
        type: "h",
        text: `Problem ${String(at + 1)}: ${task.title} (${HOW_HARD[task.difficulty]})`,
      },
      ...task.statement,
    );
    if (task.language === "python")
      blocks.push({
        type: "table",
        head: ["When it's called like this", "It must give"],
        rows: task.examples
          .slice(0, 3)
          .map(({ input, output }) => [`\`${input}\``, `\`${output}\``])
          .filter((row) => row.every((cell) => cell.length < 260 && !/[\n|]/.test(cell))),
      });
    const hints = task.hints.filter((hint) => !HELP.test(hint));
    if (hints.length)
      blocks.push(
        { type: "p", text: "**How to think about it**" },
        { type: "list", ordered: true, items: hints.map(asCode) },
      );
    if (idea) blocks.push({ type: "p", text: `**Why it works.** ${idea}` });
    const files = Object.entries(secret.solution).filter(
      ([path, code]) => (task.starter as Record<string, string>)[path] !== code,
    );
    const calls = task.language === "python" ? printed(task) : "";
    for (const [path, code] of files) {
      const text = String(code).trimEnd();
      blocks.push(
        calls && files.length === 1
          ? {
              type: "tryit",
              language: "python",
              code: `${text}\n${calls.startsWith("\n\n") ? "" : "\n"}${calls}`,
              prompt:
                "The finished program. Run it, then change an input and guess the output first",
            }
          : {
              type: "code",
              language: CODE[task.language as keyof typeof CODE] ?? "text",
              code: `${text}\n`,
              caption: files.length > 1 ? `The finished answer: ${path}` : "The finished answer",
            },
      );
    }
    const labels = [...task.visibleChecks, ...secret.hiddenChecks]
      .map(({ label }) => label)
      .filter((label, i, all) => !DULL_LABEL.test(label) && all.indexOf(label) === i);
    if (labels.length > 1)
      blocks.push(
        { type: "p", text: "**The cases it must stand**" },
        { type: "list", items: labels.slice(0, 7).map(asCode) },
      );
    for (const text of (secret.commonMistakes ?? []).slice(0, 3))
      blocks.push({ type: "note", tone: "warning", text: `A common mistake: ${asCode(text)}` });
  });
  const rows = wordRows(problems);
  if (rows.length > 1)
    blocks.push(
      { type: "h", text: "Words these answers use" },
      { type: "table", head: ["Word", "What it means"], rows },
    );
  blocks.push({ type: "note", tone: "tip", text: CLOSING[turn % CLOSING.length] ?? "" });
  // Tables that lost every row to their length say nothing.
  return blocks.filter((block) => block.type !== "table" || block.rows.length > 0);
}
