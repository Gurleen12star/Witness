import type { FilePath, Files } from "@witness/shared";
import { EXPLAIN } from "./explain.js";

/**
 * Witty's rules and its built-in brain. The rules are the same whichever brain answers: in
 * lessons Witty may write and fix code; in tasks it gives hints only until the student has
 * submitted, then it may write too; in tests it's off.
 *
 * The built-in brain answers without any AI service: it explains errors, failing tests and
 * words, points at the next step, and in lessons can write small pieces of code. With Azure
 * OpenAI configured, the API uses a model instead, under the same rules.
 */
export type CoachMode = "lesson" | "task" | "test";

export type CoachRun = {
  /** Errors the code hit, with where. */
  errors: { text: string; file?: string | undefined; line?: number | undefined }[];
  /** Tests that failed, as the student saw them. */
  failing: { label: string; expected?: string | undefined; got?: string | undefined }[];
  printed: string[];
  passed: number;
  total: number;
};

export type CoachContext = {
  mode: CoachMode;
  /** For tasks: submitted at least once, so Witty may write code. */
  submitted: boolean;
  title: string;
  files: Files;
  activeFile: FilePath;
  cursorLine: number;
  run: CoachRun | null;
};

export type CoachEdit = { file: FilePath; content: string; lines: number[]; summary: string };

export type CoachReply = {
  text: string;
  edit: CoachEdit | null;
  mood: "idle" | "happy" | "thinking";
  /** Something worth remembering about how this student learns. */
  note: string | null;
};

/** The lines of `after` that are new or changed compared with `before`. */
export function changedLines(before: string, after: string): number[] {
  const a = before.split("\n");
  const b = after.split("\n");
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length - 1;
  let endB = b.length - 1;
  while (endA >= start && endB >= start && a[endA] === b[endB]) {
    endA -= 1;
    endB -= 1;
  }
  const lines: number[] = [];
  for (let line = start; line <= endB; line += 1) lines.push(line + 1);
  return lines.slice(0, 200);
}

/** Whether Witty may change the student's code here. */
export const mayWrite = (context: Pick<CoachContext, "mode" | "submitted">) =>
  context.mode === "lesson" || (context.mode === "task" && context.submitted);

/** What Witty may do, said to the student. */
export function coachRule(mode: CoachMode, submitted: boolean): string {
  if (mode === "test") return "Witty is off during tests. You've got this.";
  if (mode === "task") {
    return submitted
      ? "You've submitted, so Witty can now fix code with you."
      : "Hints only until you submit. Then Witty can fix code with you.";
  }
  return "Ask anything. Witty can write and fix code with you here.";
}

const reply = (text: string, extra: Partial<CoachReply> = {}): CoachReply => ({
  text,
  edit: null,
  mood: "idle",
  note: null,
  ...extra,
});

/** Small, correct examples Witty can add in lessons when asked to write one. */
const SNIPPETS: { words: string[]; html: string; say: string }[] = [
  {
    words: ["numbered", "ordered", "steps", "ol"],
    html: "<ol>\n  <li>First step</li>\n  <li>Second step</li>\n</ol>",
    say: "a numbered list",
  },
  {
    words: ["list", "bullet", "ul"],
    html: "<ul>\n  <li>First</li>\n  <li>Second</li>\n</ul>",
    say: "a bulleted list",
  },
  {
    words: ["subheading", "section heading", "h2"],
    html: "<h2>A section</h2>",
    say: "a section heading",
  },
  { words: ["heading", "title", "h1"], html: "<h1>My heading</h1>", say: "a main heading" },
  { words: ["paragraph", "para", "text"], html: "<p>A paragraph of text.</p>", say: "a paragraph" },
  {
    words: ["link", "anchor"],
    html: '<a href="https://example.com">Visit the site</a>',
    say: "a link",
  },
  {
    words: ["image", "picture", "photo", "img"],
    html: '<img src="photo.jpg" alt="Describe the picture here">',
    say: "an image with alt text",
  },
  { words: ["button"], html: '<button type="button">Click me</button>', say: "a button" },
  {
    words: ["form"],
    html: '<form>\n  <label for="name">Name</label>\n  <input id="name" name="name">\n  <button type="submit">Send</button>\n</form>',
    say: "a small form with a labelled field",
  },
  {
    words: ["table"],
    html: '<table>\n  <caption>Marks</caption>\n  <thead><tr><th scope="col">Name</th><th scope="col">Marks</th></tr></thead>\n  <tbody><tr><td>Asha</td><td>88</td></tr></tbody>\n</table>',
    say: "a table with a header row",
  },
];

/** Small CSS rules Witty can add to style.css in lessons. */
const CSS_SNIPPETS: { words: string[]; css: string; say: string }[] = [
  {
    words: ["centre", "center", "middle"],
    css: ".page {\n  max-width: 640px;\n  margin: 0 auto;\n}",
    say: 'a rule that centres a column (give an element class="page")',
  },
  {
    words: ["card", "box", "border", "padding"],
    css: ".card {\n  padding: 16px;\n  border: 1px solid #cbd5e1;\n  border-radius: 8px;\n}",
    say: 'a card with padding and a border (give an element class="card")',
  },
  {
    words: ["button"],
    css: ".button {\n  display: inline-block;\n  padding: 10px 16px;\n  background-color: #2563eb;\n  color: white;\n  text-decoration: none;\n}",
    say: 'a button style (give a link class="button")',
  },
  {
    words: ["font", "text", "readable", "colour", "color"],
    css: "body {\n  font-family: Arial, sans-serif;\n  line-height: 1.5;\n  color: #222222;\n}",
    say: "readable body text",
  },
  {
    words: ["hide", "hidden"],
    css: ".hidden {\n  display: none;\n}",
    say: "a class that hides things",
  },
];

/** What a for loop in the student's code does, in words, from its three parts. */
function explainLoop(code: string): string | null {
  const counted = /for\s*\(\s*(?:let|var)?\s*(\w+)\s*=\s*([^;]+);\s*([^;]+);\s*([^)]+)\)/.exec(
    code,
  );
  if (counted) {
    const [, name, start, condition, step] = counted;
    return `Your for loop starts with ${name} = ${start?.trim()}. Before every round it checks ${condition?.trim()}: while that's true, the body runs. After each round, ${step?.trim()} changes ${name}. When the check is false, the loop ends. Run it and open Replay to watch ${name} change round by round.`;
  }
  const looping = /while\s*\(([^)]+)\)/.exec(code);
  if (looping)
    return `Your while loop repeats as long as ${looping[1]?.trim()} is true. Something inside the loop must change that, or it never ends. Replay shows each round.`;
  return null;
}

const WORDS = {
  git: Object.keys(EXPLAIN.git),
  html: Object.keys(EXPLAIN.html),
  css: Object.keys(EXPLAIN.css),
  javascript: Object.keys(EXPLAIN.javascript),
};

const has = (text: string, ...patterns: RegExp[]) => patterns.some((pattern) => pattern.test(text));

/** Edit distance, for spotting a misspelt name. */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0] ?? 0;
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = row[j] ?? 0;
      row[j] = Math.min(
        (row[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        previous + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      previous = temp;
    }
  }
  return row[b.length] ?? 0;
}

/** Names the code declares: variables, functions and parameters. */
function declaredNames(code: string): string[] {
  const names = new Set<string>();
  for (const match of code.matchAll(/\b(?:let|const|var|function)\s+([A-Za-z_$][\w$]*)/g))
    if (match[1]) names.add(match[1]);
  for (const match of code.matchAll(/function\s*[A-Za-z_$]*\s*\(([^)]*)\)/g)) {
    for (const part of (match[1] ?? "").split(",")) {
      const name = part.trim().split("=")[0]?.trim();
      if (name && /^[A-Za-z_$][\w$]*$/.test(name)) names.add(name);
    }
  }
  return [...names];
}

/** Explains an error in plain words, and fixes a misspelt name where Witty may write. */
function explainError(error: CoachRun["errors"][number], context: CoachContext): CoachReply {
  const where = error.line ? ` on line ${error.line}${error.file ? ` of ${error.file}` : ""}` : "";
  const notDefined = /([A-Za-z_$][\w$]*) is not defined/.exec(error.text);
  if (notDefined?.[1]) {
    const missing = notDefined[1];
    const file = (error.file as FilePath | undefined) ?? context.activeFile;
    const code = context.files[file] ?? "";
    const close = declaredNames(code)
      .map((name) => ({ name, score: distance(name.toLowerCase(), missing.toLowerCase()) }))
      .filter((entry) => entry.score > 0 && entry.score <= 2)
      .sort((a, b) => a.score - b.score)[0];
    const text = close
      ? `\`${missing}\` isn't defined${where}. You declared \`${close.name}\`: it looks like a spelling slip. JavaScript treats different spellings (and capitals) as different names.`
      : `\`${missing}\` isn't defined${where}. Either it's misspelt, or it's used before it's created with let, const or function.`;
    if (close && mayWrite(context) && error.line) {
      const lines = code.split("\n");
      const index = error.line - 1;
      const before = lines[index];
      if (
        before !== undefined &&
        new RegExp(`\\b${missing.replace(/\$/g, "\\$")}\\b`).test(before)
      ) {
        lines[index] = before.replace(
          new RegExp(`\\b${missing.replace(/\$/g, "\\$")}\\b`, "g"),
          close.name,
        );
        return reply(`${text} I've fixed line ${error.line} for you; read it, then run again.`, {
          edit: {
            file,
            content: lines.join("\n"),
            lines: [error.line],
            summary: `Changed \`${missing}\` to \`${close.name}\` on line ${error.line}`,
          },
          note: "Watch for misspelt names (a typo makes a new, undefined name).",
        });
      }
    }
    return reply(text, { note: "Watch for misspelt names (a typo makes a new, undefined name)." });
  }
  if (/is not a function/.test(error.text)) {
    return reply(
      `${error.text}${where}. Check the name is spelt exactly as you declared it, and that it really is a function.`,
    );
  }
  if (
    /Unexpected token|Unexpected end|Missing|Invalid or unexpected|Unterminated/i.test(error.text)
  ) {
    return reply(
      `That's a syntax error${where}: the code can't even start. Look for a missing bracket, quote or comma on that line or just before it. Brackets come in pairs: ( ), { }, [ ].`,
      { note: "Check brackets and quotes come in pairs." },
    );
  }
  if (/too long|never ends/i.test(error.text)) {
    return reply(
      "Your code ran for too long, so it was stopped. A loop whose condition never becomes false runs forever. Check what changes on each turn of the loop.",
      { note: "Make sure every loop changes what its condition checks." },
    );
  }
  if (/Cannot read propert|of undefined|of null/i.test(error.text)) {
    return reply(
      `${error.text}${where}. Something is undefined or null where you expected a value. Print it with console.log just before that line to see what it really is.`,
    );
  }
  return reply(
    `The code stopped with: ${error.text}${where}. Read the message slowly: it usually names the exact thing that went wrong.`,
  );
}

function explainWords(question: string): string | null {
  const lower = question.toLowerCase();
  const found: string[] = [];
  for (const [language, words] of Object.entries(WORDS) as [keyof typeof EXPLAIN, string[]][]) {
    for (const word of words) {
      const pattern = new RegExp(`(^|[^a-z!-])<?${word.replace(/[!-]/g, "\\$&")}>?($|[^a-z-])`);
      if (pattern.test(lower) && word.length > 1)
        found.push(`\`${word}\`: ${EXPLAIN[language][word as never] as string}`);
      if (found.length >= 3) break;
    }
  }
  return found.length ? found.join("\n") : null;
}

/** Witty's answer from its built-in brain. */
export function offlineCoach(question: string, context: CoachContext): CoachReply {
  const q = question.trim().toLowerCase();
  if (context.mode === "test") return reply(coachRule("test", false), { mood: "idle" });
  if (!q)
    return reply("I'm listening. Ask me about your code, an error, or a word you don't know.");

  const run = context.run;
  const askedError = has(
    q,
    /\berror\b/,
    /\bwhy\b/,
    /not work/,
    /\bfix\b/,
    /\bwrong\b/,
    /\bgalti\b/,
    /\bgalat\b/,
    /\bkyu\b/,
    /\bkyon\b/,
    /\bbug\b/,
    /\bstuck\b/,
    /\bhelp\b/,
    /\bmadad\b/,
  );
  const askedHint = has(
    q,
    /\bhint\b/,
    /\bnext\b/,
    /\bstuck\b/,
    /\bclue\b/,
    /aage kya/,
    /\bkaise\b/,
    /\bhow\b/,
  );
  const askedWrite = has(
    q,
    /\bwrite\b/,
    /\badd\b/,
    /\bcreate\b/,
    /\bmake\b/,
    /\blikho\b/,
    /\bbana\b/,
    /\bdaalo\b/,
    /\binsert\b/,
  );
  const askedExplain = has(
    q,
    /what is/,
    /what's/,
    /what does/,
    /\bexplain\b/,
    /\bmeaning\b/,
    /kya hai/,
    /kya hota/,
    /samjha/,
    /\bmatlab\b/,
  );

  if (askedError && run?.errors[0]) return explainError(run.errors[0], context);

  // The most common CSS problem: the page never loads the stylesheet.
  const page = context.files["index.html"] ?? "";
  if (
    (askedError || /\bstyle\b|\bcss\b/.test(q)) &&
    (context.files["style.css"] ?? "").trim() &&
    page.trim() &&
    !/<link[^>]+href=["']?\.?\/?style\.css/i.test(page)
  ) {
    return reply(
      'Your styles are in style.css, but the page never loads it. Add <link rel="stylesheet" href="style.css" /> inside the head of index.html, then run it again.',
      { mood: "thinking" },
    );
  }

  if ((askedError || askedHint) && run && run.failing.length > 0) {
    const first = run.failing[0];
    if (first) {
      const detail =
        first.expected !== undefined
          ? ` It expected ${first.expected} but got ${first.got ?? "nothing"}.`
          : "";
      const nudge =
        context.mode === "task" && !context.submitted
          ? " Compare your output with the example in the task, character by character: spacing, capitals and punctuation all count. Your flowchart is a good place to check each step."
          : " Replay the run and jump to the difference to see the exact step where it goes off course.";
      return reply(
        `${run.passed} of ${run.total} tests pass. The first one failing is "${first.label}".${detail}${nudge}`,
        { mood: "thinking" },
      );
    }
  }

  if (askedWrite && !mayWrite(context)) {
    return reply(
      "I can't write code for a task before you submit it: the points are for your own work. Tell me which step you're on, and I'll help you think it through. After you submit, I can fix code with you.",
    );
  }

  if (askedWrite && context.activeFile === "index.html") {
    const snippet = SNIPPETS.find((entry) =>
      entry.words.some((word) => new RegExp(`(^|[^a-z])<?${word}>?([^a-z]|$)`).test(q)),
    );
    if (snippet) {
      const code = context.files["index.html"] ?? "";
      const lines = code.split("\n");
      const bodyClose = lines.findIndex((line) => /<\/body>/i.test(line));
      const at =
        bodyClose >= 0 ? bodyClose : Math.min(Math.max(context.cursorLine, 0), lines.length);
      const indent = bodyClose >= 0 ? "    " : "";
      const added = snippet.html.split("\n").map((line) => `${indent}${line}`);
      lines.splice(at, 0, ...added);
      const first = at + 1;
      return reply(
        `Here's ${snippet.say}, added on line ${first}. The lines I wrote are tinted. Change the words to make it yours, and look at the preview.`,
        {
          edit: {
            file: "index.html",
            content: lines.join("\n"),
            lines: added.map((_, index) => first + index),
            summary: `Added ${snippet.say}`,
          },
          mood: "happy",
        },
      );
    }
  }

  // CSS examples go in style.css, when the page has one: from its tab, or when no HTML example fits.
  if (askedWrite && context.files["style.css"] !== undefined) {
    const snippet = CSS_SNIPPETS.find((entry) => entry.words.some((word) => q.includes(word)));
    if (snippet) {
      const code = context.files["style.css"] ?? "";
      const lines = code.replace(/\s+$/, "").split("\n");
      const start = code.trim() ? lines.length + 2 : 1;
      const added = snippet.css.split("\n");
      const content = `${code.trim() ? `${lines.join("\n")}\n\n` : ""}${snippet.css}\n`;
      return reply(
        `Here's ${snippet.say}, from line ${start}. The lines I wrote are tinted: change the values and watch the preview.`,
        {
          edit: {
            file: "style.css",
            content,
            lines: added.map((_, index) => start + index),
            summary: `Added ${snippet.say.replace(/ \(.*$/, "")}`,
          },
          mood: "happy",
        },
      );
    }
  }

  if (/\bloop\b/.test(q)) {
    const loop = explainLoop(context.files["script.js"] ?? "");
    if (loop) return reply(loop);
  }

  if (askedExplain || q.split(/\s+/).length <= 3) {
    const words = explainWords(question);
    if (words) return reply(words);
  }

  if (run && run.total > 0 && run.passed === run.total) {
    return reply(
      context.mode === "task" && !context.submitted
        ? "Every test you can see passes. Check your flowchart follows the rules, then submit: hidden tests check a few more cases."
        : "Everything passes. Nice work! Try changing one thing to see what breaks: that's how it sticks.",
      { mood: "happy" },
    );
  }

  if (askedHint || askedError) {
    return reply(
      context.mode === "task" && !context.submitted
        ? "Start from your flowchart: what's the very first step? Write just that, run it, and check the output. Small steps make mistakes easy to find."
        : "Run your code first; then I can see what happened and help with the exact line.",
      { mood: "thinking" },
    );
  }

  return reply(
    `I can explain an error, a failing test, or any tag or keyword (try "what is href?").${mayWrite(context) ? ' I can also write a small example for you: try "add a list".' : " I'll give hints now, and fix code with you after you submit."}`,
  );
}
