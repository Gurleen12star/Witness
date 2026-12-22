/**
 * The student's code as a flow of steps, one per statement line, for the replay studio's middle
 * column. It reads lines by their shape (keywords, assignments, prints) so it works the same for
 * JavaScript, TypeScript, Python, Java, C, C++, C#, Go and SQL, without a parser per language.
 */

export type FlowKind =
  "setup" | "define" | "data" | "input" | "decision" | "loop" | "output" | "return" | "action";

export type CodeNode = {
  id: string;
  /** 1-based line in the file. */
  line: number;
  kind: FlowKind;
  /** The line, tidied and kept short. */
  label: string;
  /** How deeply the line is nested, from its indentation. */
  depth: number;
};

export const FLOW_LABEL: Record<FlowKind, string> = {
  setup: "Setup",
  define: "Define",
  data: "Data",
  input: "Input",
  decision: "Decision",
  loop: "Loop",
  output: "Output",
  return: "Return",
  action: "Step",
};

/** The most nodes drawn: past this, a file is a project, and the code column is the map. */
export const MAX_FLOW_NODES = 120;
const LABEL_MAX = 56;

const SETUP =
  /^(#include|#import|#define|import\s|from\s+\S+\s+import|using\s|package\s|require\(|const\s+\w+\s*=\s*require\(|"use strict")/;
const DEFINE =
  /^(export\s+)?(default\s+)?(async\s+)?(function\b|def\s|class\s|interface\s|struct\s|enum\s|type\s+\w+\s*=|func\s)|^(public|private|protected|static|final|abstract|internal)\b.*\(.*\)\s*(\{|throws|$)|^(int|void|bool|string|char|double|float|long|auto)\s+\**\w+\s*\([^;]*\)\s*\{?\s*$/;
const ARROW_DEFINE = /^(export\s+)?(const|let|var)\s+\w+\s*=\s*(async\s*)?(\([^)]*\)|\w+)\s*=>/;
const DECISION =
  /^(\}?\s*else\s+if\b|if\b|elif\b|else\b|\}?\s*else\b|switch\b|case\b|default\s*:|match\b|when\b|try\b|catch\b|except\b|finally\b|\}?\s*catch\b)/;
const LOOP = /^(for\b|while\b|do\b|foreach\b|loop\b)|\.(forEach|map|filter|reduce)\(/;
const OUTPUT =
  /^(console\.(log|info|warn|error|table)|print\b|println!?|printf|puts|echo\b|cout\b|std::cout|System\.out\.|fmt\.Print|Console\.Write|res\.(send|json|status|end|render)|alert\(|document\.write)|\b(console\.log|print|printf|cout|System\.out\.print\w*|fmt\.Print\w*|Console\.Write\w*)\s*[(<]/;
const INPUT =
  /(input\(|prompt\(|scanf|cin\s*>>|Scanner\(|readline|\.nextInt\(|\.nextLine\(|fmt\.Scan|Console\.ReadLine|req\.(body|params|query))/;
const RETURN = /^(return\b|yield\b|break\b|continue\b|raise\b|throw\b|exit\()/;
const DATA =
  /^((const|let|var|int|long|double|float|char|bool|boolean|string|String|auto|final|val|my)\b|[\w.[\]"'`$]+\s*(=|\+=|-=|\*=|\/=|%=|\+\+|--|:=)(?!=)|\w+\s*:\s*\w+\s*=)|^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|WITH)\b/i;

/** True for a line that holds no statement: blank, a comment, or only brackets. */
function isEmpty(text: string): boolean {
  return (
    text === "" ||
    /^(\/\/|#(?!include|import|define)|--|\/\*|\*|\*\/|<!--|-->)/.test(text) ||
    /^[{}()[\];,]+$/.test(text) ||
    /^(end|fi|done|esac)$/.test(text)
  );
}

export function classify(text: string): FlowKind {
  if (SETUP.test(text)) return "setup";
  if (DEFINE.test(text) || ARROW_DEFINE.test(text)) return "define";
  if (RETURN.test(text)) return "return";
  if (DECISION.test(text)) return "decision";
  if (LOOP.test(text)) return "loop";
  if (OUTPUT.test(text)) return "output";
  if (INPUT.test(text)) return "input";
  if (DATA.test(text)) return "data";
  return "action";
}

function shorten(text: string): string {
  const tidy = text
    .replace(/\s+/g, " ")
    .replace(/\s*\{$/, "")
    .replace(/;$/, "")
    .trim();
  return tidy.length > LABEL_MAX ? `${tidy.slice(0, LABEL_MAX - 1)}…` : tidy;
}

/** The statement lines of a file, in written order, with what each one does. */
export function codeFlow(code: string): CodeNode[] {
  const nodes: CodeNode[] = [];
  let inBlockComment = false;
  const lines = code.split(/\r?\n/);
  for (let index = 0; index < lines.length && nodes.length < MAX_FLOW_NODES; index += 1) {
    const raw = lines[index] ?? "";
    let text = raw.trim();
    if (inBlockComment) {
      if (text.includes("*/")) inBlockComment = false;
      continue;
    }
    if (text.startsWith("/*") && !text.includes("*/")) {
      inBlockComment = true;
      continue;
    }
    if (text.startsWith('"""') || text.startsWith("'''")) {
      // A Python docstring on one line is skipped; one that opens a block skips to its end.
      const quote = text.slice(0, 3);
      if (!(text.length > 3 && text.endsWith(quote))) {
        while (index + 1 < lines.length && !(lines[index + 1] ?? "").includes(quote)) index += 1;
        index += 1;
      }
      continue;
    }
    // A closing bracket in front of a statement ("} else {") belongs to the statement.
    text = text.replace(/^\}\s*/, "").trim() || text;
    if (isEmpty(text)) continue;
    const indent = raw.length - raw.trimStart().length;
    const depth = Math.min(8, Math.floor(raw.slice(0, indent).replace(/\t/g, "    ").length / 2));
    nodes.push({
      id: `n${index + 1}`,
      line: index + 1,
      kind: classify(text),
      label: shorten(text),
      depth,
    });
  }
  // Depth relative to the shallowest line, so code inside one wrapper still starts at the left.
  const least = nodes.length ? Math.min(...nodes.map((node) => node.depth)) : 0;
  return nodes.map((node) => ({ ...node, depth: node.depth - least }));
}

/** The node standing for a line: the line itself, or the nearest statement above it. */
export function nodeAt(nodes: readonly CodeNode[], line: number | null): CodeNode | null {
  if (line === null) return null;
  let found: CodeNode | null = null;
  for (const node of nodes) {
    if (node.line > line) break;
    found = node;
  }
  return found;
}
