/**
 * What a line of code does, in plain words, for any project a student opens: read from the line's
 * shape and the names in it, with no language model. It says what the line does and, where it's
 * known, why programs have such a line. A line it can't read gets an honest, general answer.
 */

export type CodeLanguage =
  | "javascript"
  | "typescript"
  | "python"
  | "java"
  | "c"
  | "cpp"
  | "csharp"
  | "go"
  | "php"
  | "ruby"
  | "kotlin"
  | "html"
  | "css"
  | "sql"
  | "json"
  | "shell"
  | "yaml"
  | "markdown"
  | "text";

const ENDINGS: Record<string, CodeLanguage> = {
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  vue: "javascript",
  svelte: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  ipynb: "json",
  java: "java",
  c: "c",
  h: "c",
  cpp: "cpp",
  cc: "cpp",
  hpp: "cpp",
  cs: "csharp",
  go: "go",
  php: "php",
  rb: "ruby",
  kt: "kotlin",
  html: "html",
  htm: "html",
  xml: "html",
  css: "css",
  scss: "css",
  sql: "sql",
  json: "json",
  sh: "shell",
  yml: "yaml",
  yaml: "yaml",
  toml: "yaml",
  env: "shell",
  md: "markdown",
};

export const codeLanguage = (path: string): CodeLanguage =>
  /(^|\/)dockerfile$/i.test(path)
    ? "shell"
    : (ENDINGS[/\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase() ?? ""] ?? "text");

export const LANGUAGE_NAME: Record<CodeLanguage, string> = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  java: "Java",
  c: "C",
  cpp: "C++",
  csharp: "C#",
  go: "Go",
  php: "PHP",
  ruby: "Ruby",
  kotlin: "Kotlin",
  html: "HTML",
  css: "CSS",
  sql: "SQL",
  json: "JSON",
  shell: "Shell",
  yaml: "settings",
  markdown: "Markdown",
  text: "text",
};

type Rule = [test: RegExp, say: (m: RegExpExecArray) => string];

const q = (text: string | undefined, most = 48) => {
  const t = (text ?? "").trim().replace(/`/g, "'");
  return `\`${t.length > most ? `${t.slice(0, most - 1)}…` : t}\``;
};
/** `userName` and `user_name` as words. */
const words = (name: string | undefined) =>
  (name ?? "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .trim();
const args = (list: string | undefined) => {
  const names = (list ?? "")
    .split(",")
    .map((part) =>
      part
        .replace(/=.*$/, "")
        .replace(/:.*$/, "")
        .replace(/[{}[\]]/g, "")
        .trim(),
    )
    .map(
      (part) =>
        part
          .split(/\s+/)
          .pop()
          ?.replace(/^[*&]+/, "") ?? "",
    )
    .filter((part) => part && part !== "self" && part !== "void");
  return names.length === 0
    ? "It takes nothing."
    : `It takes ${names.map((name) => q(name)).join(", ")}.`;
};

/** What the right side of an assignment brings in. */
function value(text: string): string {
  const v = text.trim().replace(/;$/, "");
  if (/^(["'`]).*\1$/.test(v)) return `the text ${q(v)}`;
  if (/^-?[\d_.]+[fFlLuU]*$/.test(v)) return `the number ${v}`;
  if (/^(true|false|True|False)$/.test(v)) return `the yes/no value ${v}`;
  if (/^(null|None|nullptr|NULL|undefined|nil)$/.test(v)) return "nothing yet";
  if (/^(\[\]|list\(\)|new ArrayList<.*>\(\))$/.test(v)) return "an empty list, to be filled later";
  if (/^(\{\}|dict\(\)|new (Map|HashMap<.*>)\(\))$/.test(v))
    return "an empty lookup table, to be filled later";
  if (/^new (Set|HashSet<.*>)\(\)|^set\(\)$/.test(v))
    return "an empty set, which keeps each value once";
  if (/^\[/.test(v)) return `a list: ${q(v)}`;
  if (/^\{[^:]*\}$/.test(v)) return `these values: ${q(v)}`;
  if (/^\{/.test(v)) return `an object with named parts: ${q(v)}`;
  const awaited = /^await\s+(.*)$/s.exec(v);
  if (awaited)
    return `the result of ${q(awaited[1])}, once it has arrived (\`await\` waits without blocking the rest)`;
  const room = /^new\s+([\w.]+)\[(.+?)\]/.exec(v);
  if (room) return `room for ${q(room[2])} values of type ${q(room[1])}`;
  const made = /^new\s+([\w.]+)/.exec(v);
  if (made) return `a new ${q(made[1])} object`;
  const called = /^([\w.$]+)\((.*)\)$/s.exec(v);
  if (called && !/\)\s*\./.test(called[2] ?? ""))
    return `what ${q(`${called[1] ?? ""}()`)} gives back${called[2] ? ` for ${q(called[2])}` : ""}`;
  if (/[?].*:/.test(v)) return `one of two values, chosen by a condition: ${q(v)}`;
  if (/[+\-*/%]/.test(v)) return `the result of ${q(v)}`;
  return q(v);
}

const LIBRARY: Record<string, string> = {
  react: "React, which builds the page from components",
  "react-dom": "the part of React that puts components on the page",
  "react-router-dom": "the router, which shows a page for each address",
  express: "Express, which answers web requests in Node",
  mongoose: "Mongoose, which talks to MongoDB with a fixed shape for each document",
  cors: "CORS, which says which other sites may call this server",
  dotenv: "dotenv, which reads secrets from a .env file",
  jsonwebtoken: "tokens that prove who is logged in",
  bcrypt: "bcrypt, which turns passwords into hashes that can't be turned back",
  bcryptjs: "bcrypt, which turns passwords into hashes that can't be turned back",
  axios: "Axios, which sends web requests",
  numpy: "NumPy, fast arithmetic on whole arrays",
  pandas: "pandas, tables you can filter and group",
  sklearn: "scikit-learn, ready-made machine learning models",
  matplotlib: "Matplotlib, which draws charts",
  tensorflow: "TensorFlow, which trains neural networks",
  torch: "PyTorch, which trains neural networks",
  flask: "Flask, a small web server for Python",
  django: "Django, a full web framework for Python",
  fastapi: "FastAPI, which builds web APIs with checked inputs",
  requests: "requests, which fetches web addresses",
  streamlit: "Streamlit, which turns a script into a web page",
  tkinter: "Tkinter, which draws windows and buttons",
  sqlite3: "SQLite, a database in one file",
  os: "the operating system: files, folders and settings",
  sys: "Python itself: arguments, exit and paths",
  json: "JSON reading and writing",
  re: "patterns for searching text",
  random: "random numbers",
  math: "mathematical functions",
  datetime: "dates and times",
  cv2: "OpenCV, which reads and changes images",
  "stdio.h": "printf and scanf, to print and read",
  "stdlib.h": "malloc, free and number conversion",
  "string.h": "functions for text, such as strlen and strcpy",
  "math.h": "mathematical functions",
  "bits/stdc++.h": "the whole standard library at once (handy in contests, slow to compile)",
  iostream: "cin and cout, to read and print",
  vector: "vector, a list that grows",
  string: "string, text that grows",
  map: "map, a sorted lookup table",
  algorithm: "sort, max, reverse and other ready algorithms",
  "java.util": "lists, maps, Scanner and other helpers",
  "java.io": "reading and writing files",
  "java.sql": "talking to a database",
};
const library = (name: string | undefined) => {
  const key = (name ?? "").replace(/["'<>;]/g, "").trim();
  return (
    LIBRARY[key] ??
    LIBRARY[key.split(/[./]/)[0] ?? ""] ??
    LIBRARY[key.split(".").slice(0, 2).join(".")]
  );
};
const brings = (name: string | undefined) => {
  const known = library(name);
  return known
    ? `so this file can use ${known}`
    : /^["']?[.@]/.test(name ?? "")
      ? `from ${q(name)}, another file of this project`
      : `from ${q(name)}`;
};

/** `if (a) return b;` on one line: the condition ends where its bracket closes. */
function shortIf(text: string): [condition: string, rest: string] | null {
  if (!/^if\s*\(/.test(text)) return null;
  let depth = 0;
  for (let i = text.indexOf("("); i < text.length; i += 1) {
    if (text[i] === "(") depth += 1;
    else if (text[i] === ")" && --depth === 0) {
      const rest = text.slice(i + 1).trim();
      return rest && rest !== "{" ? [text.slice(text.indexOf("(") + 1, i), rest] : null;
    }
  }
  return null;
}
const a = (type: string | undefined) => `${/^[aeiou]/i.test(type ?? "") ? "an" : "a"} ${q(type)}`;

const COMMON: Rule[] = [
  [
    /^(\/\/|#(?!include|define|if|endif|pragma)|\/\*|\*|--|<!--)\s*(.*?)(\*\/|-->)?$/,
    (m) =>
      m[2]?.trim()
        ? `A note for people: ${q(m[2], 70)}. The computer skips it.`
        : "Part of a note for people. The computer skips it.",
  ],
  [/^[)\]}]+[;,)]*$/, () => "Closes the block or list opened above."],
  [
    /^else\s*:?\s*\{?$|^\}\s*else\s*\{?$/,
    () => "Otherwise: runs when the condition above was false.",
  ],
  [
    /^(?:\}\s*)?(?:else if|elif)\s*\(?(.+?)\)?\s*[:{]?$/,
    (m) => `If the ones above were false, checks ${q(m[1])} next.`,
  ],
  [
    /^if\s*\(?(.+?)\)?\s*[:{]?$/,
    (m) => `Asks a question: ${q(m[1])}. Only if it's true does the block below run.`,
  ],
  [
    /^while\s*\(?(.+?)\)?\s*[:{]?$/,
    (m) => `Repeats the block below as long as ${q(m[1])} is true.`,
  ],
  [
    /^for\s+(\w+)(?:\s*,\s*(\w+))?\s+in\s+range\((.+)\)\s*:$/,
    (m) => `Counts: repeats the block with ${q(m[1])} going through range(${m[3] ?? ""}).`,
  ],
  [
    /^for\s+(.+?)\s+in\s+(.+?)\s*:$/,
    (m) => `Goes through ${q(m[2])} one by one, calling each ${q(m[1])}.`,
  ],
  [
    /^for\s*(?:await\s*)?\(\s*(?:const|let|var)\s+(.+?)\s+(of|in)\s+(.+)\)\s*\{?$/,
    (m) =>
      m[2] === "of"
        ? `Goes through ${q(m[3])} one by one, calling each ${q(m[1])}.`
        : `Goes through the names of the parts of ${q(m[3])}, one by one.`,
  ],
  [
    /^for\s*\(\s*(.*?)\s*;\s*(.*?)\s*;\s*(.*?)\s*\)\s*\{?$/,
    (m) =>
      `A counted loop: starts with ${q(m[1])}, goes on while ${q(m[2])}, and does ${q(m[3])} after each round.`,
  ],
  [
    /^for\s*\(\s*(?:final\s+|const\s+)?(.+?)\s*:\s*(.+?)\)\s*\{?$/,
    (m) => `Goes through ${q(m[2])} one by one, calling each ${q(m[1])}.`,
  ],
  [
    /^do\s*\{?$/,
    () => "Runs the block once, and then again while the condition at its end is true.",
  ],
  [/^break;?$/, () => "Leaves the loop (or the switch) at once."],
  [/^continue;?$/, () => "Skips the rest of this round and goes on with the next."],
  [/^pass$/, () => "Does nothing: Python needs a line here."],
  [
    /^try\s*[:{]$/,
    () =>
      "Tries the block below. If something in it fails, the program goes to the handler instead of stopping.",
  ],
  [
    /^(?:\}\s*)?(?:catch|except)\b\s*\(?(.*?)\)?\s*[:{]$/,
    (m) =>
      `Runs only if the block above failed${m[1] ? `, with ${q(m[1])}` : ""}: here the error is handled.`,
  ],
  [
    /^(?:\}\s*)?finally\s*[:{]$/,
    () => "Runs in the end, whether it worked or failed: the place to tidy up.",
  ],
  [
    /^(?:throw|raise)\b\s*(.*?);?$/,
    (m) =>
      `Stops here and reports an error${m[1] ? `: ${q(m[1])}` : ""}. Whoever called decides what to do.`,
  ],
  [/^return\s*;?$/, () => "Leaves the function here, giving nothing back."],
  [/^return\s*\($/, () => "Gives back what follows, up to the closing bracket."],
  [/^return\s+(.+?);?$/, (m) => `Ends the function and gives back ${value(m[1] ?? "")}.`],
  [/^switch\s*\((.+)\)\s*\{?$/, (m) => `Looks at ${q(m[1])} and jumps to the case that fits.`],
  [/^case\s+(.+?):$/, (m) => `The case for ${q(m[1])}.`],
  [/^default\s*:$/, () => "The case for everything else."],
];

const JS: Rule[] = [
  [
    /^["']use (strict|client|server)["'];?$/,
    (m) => `Tells the tool to treat this file in “${m[1] ?? ""}” mode.`,
  ],
  [/^import\s+(.+?)\s+from\s+(["'].+["']);?$/, (m) => `Brings in ${q(m[1])} ${brings(m[2])}.`],
  [
    /^import\s+(["'].+["']);?$/,
    (m) => `Loads ${q(m[1])}, for what it does rather than for a name in it.`,
  ],
  [
    /^(?:const|let|var)\s+(.+?)\s*=\s*require\((.+?)\)(.*?);?$/,
    (m) => `Brings in ${q(m[1])} ${brings(m[2])}.`,
  ],
  [/^module\.exports\s*=\s*(.+?);?$/, (m) => `Lets other files use ${q(m[1])}.`],
  [
    /^(?:const|let|var)\s+\[(\w+)\s*,\s*(\w+)\]\s*=\s*(?:React\.)?useState(?:<.*>)?\((.*)\);?$/,
    (m) =>
      `Gives the component a memory: ${q(m[1])} holds the value (${m[3] ? `it starts as ${q(m[3])}` : "empty at first"}), and calling ${q(m[2])} changes it and draws the component again.`,
  ],
  [
    /^(?:React\.)?useEffect\(.*$/,
    () =>
      "Runs the code inside after the component is on the page, such as fetching data. The list at its end says when to run it again.",
  ],
  [
    /^(\w+)\.(get|post|put|patch|delete)\(\s*(["'`].*?["'`])\s*,?.*$/,
    (m) =>
      /^(axios|http|api|client)$/i.test(m[1] ?? "")
        ? `Sends a ${(m[2] ?? "").toUpperCase()} request to ${q(m[3])}.`
        : `Says what happens on a ${(m[2] ?? "").toUpperCase()} request to ${q(m[3])}: the function gets the request and sends the answer.`,
  ],
  [
    /^(\w+)\.use\((.+?)\);?$/,
    (m) => `Puts ${q(m[2])} in front of the routes: each request passes through it first.`,
  ],
  [
    /^(\w+)\.listen\(\s*([^,)]+).*$/,
    (m) => `Starts the server, which now waits for requests on ${q(m[2])}.`,
  ],
  [
    /^res\.status\((\d+)\)\.(json|send)\((.*)$/,
    (m) => `Answers the request with status ${m[1] ?? ""} and ${q(m[3])}.`,
  ],
  [/^res\.(json|send|render|redirect)\((.*?)\)?;?$/, (m) => `Answers the request with ${q(m[2])}.`],
  [
    /^(?:export\s+)?(?:default\s+)?(async\s+)?function\s*\*?\s*(\w*)\s*\((.*?)\)?\s*(?::.*?)?\{?$/,
    (m) =>
      `Defines a function${m[2] ? ` ${q(m[2])}` : ""}${m[1] ? " that may wait for things (async)" : ""}. ${args(m[3])} Its code runs only when it's called.`,
  ],
  [
    /^(?:export\s+)?(?:const|let|var)\s+(\w+)\s*(?::.+?)?=\s*(async\s*)?\(?(.*?)\)?\s*(?::\s*[\w<>[\]. |]+)?=>\s*(.*)$/,
    (m) =>
      `Defines a function ${q(m[1])}${m[2] ? " that may wait for things (async)" : ""}. ${args(m[3])} Its code runs only when it's called.`,
  ],
  [
    /^(?:export\s+)?(?:const|let|var)\s+\{(.+?)\}\s*=\s*(.+?);?$/,
    (m) => `Takes the parts ${q(m[1])} out of ${q(m[2])}, each into a variable of the same name.`,
  ],
  [
    /^(?:export\s+)?const\s+(\w+)\s*(?::.+?)?=\s*(.+?);?$/,
    (m) => `Makes ${q(m[1])}, which can't be set again, and puts in ${value(m[2] ?? "")}.`,
  ],
  [
    /^(?:export\s+)?(?:let|var)\s+(\w+)\s*(?::.+?)?=\s*(.+?);?$/,
    (m) => `Makes the variable ${q(m[1])} and puts in ${value(m[2] ?? "")}. It may change later.`,
  ],
  [/^(?:let|var)\s+(\w+);?$/, (m) => `Makes the variable ${q(m[1])}, empty for now.`],
  [
    /^console\.(log|error|warn)\((.*)\);?$/,
    (m) => `Prints ${q(m[2])} in the console, to see what's going on.`,
  ],
  [
    /^(.+?)\.addEventListener\(\s*(["'].+?["']).*$/,
    (m) => `Waits for the event ${q(m[2])} on ${q(m[1])} and then runs the function.`,
  ],
  [
    /^(?:export\s+)?(?:default\s+)?class\s+(\w+)(?:\s+extends\s+([\w.]+))?.*\{?$/,
    (m) =>
      `Defines the class ${q(m[1])}, a plan for objects${m[2] ? `. It builds on ${q(m[2])} and gets everything that one can do` : ""}.`,
  ],
  [
    /^constructor\((.*?)\)\s*\{?$/,
    (m) => `Runs once for each new object, to set it up. ${args(m[1])}`,
  ],
  [
    /^(?:export\s+)?(?:interface|type)\s+(\w+).*$/,
    (m) =>
      `Describes the shape of ${q(m[1])}, so mistakes show while typing. It's gone when the program runs.`,
  ],
  [
    /^export\s+default\s+(\w+);?$/,
    (m) => `Makes ${q(m[1])} the main thing other files get from this one.`,
  ],
  [/^await\s+(.+?);?$/, (m) => `Does ${q(m[1])} and waits until it's finished before going on.`],
  [/^\.then\((.*)$/, () => "Says what to do once the result has arrived."],
  [/^\.catch\((.*)$/, () => "Says what to do if it failed."],
  [/^\.(map|filter|reduce|sort|forEach|find)\(.*$/, (m) => LISTS[m[1] ?? ""] ?? ""],
];
const LISTS: Record<string, string> = {
  map: "Makes a new list by changing each item.",
  filter: "Keeps only the items for which the condition is true.",
  reduce: "Folds the whole list into one value.",
  sort: "Puts the list in order.",
  forEach: "Does something for each item.",
  find: "Gives the first item for which the condition is true.",
};

const PY: Rule[] = [
  [/^from\s+(\S+)\s+import\s+(.+)$/, (m) => `Brings in ${q(m[2])} ${brings(m[1])}.`],
  [
    /^import\s+(\S+)\s+as\s+(\w+)$/,
    (m) =>
      `Brings in ${q(m[1])} under the short name ${q(m[2])}${library(m[1]) ? `: ${library(m[1]) ?? ""}` : ""}.`,
  ],
  [
    /^import\s+(.+)$/,
    (m) => `Brings in ${q(m[1])}${library(m[1]) ? `: ${library(m[1]) ?? ""}` : ""}.`,
  ],
  [
    /^if\s+__name__\s*==\s*["']__main__["']\s*:$/,
    () => "Only true when this file is started directly, not when another file imports it.",
  ],
  [
    /^(async\s+)?def\s+__init__\s*\((.*?)\)?.*:?$/,
    (m) => `Runs once for each new object, to set it up. ${args(m[2])}`,
  ],
  [
    /^(async\s+)?def\s+(\w+)\s*\((.*?)\)?\s*(?:->.*)?:?$/,
    (m) => `Defines the function ${q(m[2])}. ${args(m[3])} Its code runs only when it's called.`,
  ],
  [
    /^class\s+(\w+)(?:\((.*?)\))?\s*:$/,
    (m) =>
      `Defines the class ${q(m[1])}, a plan for objects${m[2] ? `. It builds on ${q(m[2])}` : ""}.`,
  ],
  [
    /^@(\w+)\.(route|get|post|put|delete)\(\s*(["'].+?["']).*$/,
    (m) => `The function below answers requests to ${q(m[3])}.`,
  ],
  [/^@(.+)$/, (m) => `Wraps the function below with ${q(m[1])}, which adds something to it.`],
  [
    /^with\s+open\((.+?)\)\s+as\s+(\w+)\s*:$/,
    (m) =>
      `Opens the file ${q(m[1])} as ${q(m[2])}, and closes it by itself at the end of the block.`,
  ],
  [
    /^with\s+(.+?)(?:\s+as\s+(\w+))?\s*:$/,
    (m) => `Uses ${q(m[1])} for the block below and tidies up after it.`,
  ],
  [/^print\((.*)\)$/, (m) => (m[1] ? `Prints ${q(m[1])}.` : "Prints an empty line.")],
  [
    /^self\.(\w+)\s*=\s*(.+)$/,
    (m) => `Keeps ${value(m[2] ?? "")} in the object as ${q(m[1])}, so every method can use it.`,
  ],
  [
    /^(\w+)\s*=\s*(?:int|float)\(input\((.*)\)\)$/,
    (m) =>
      `Asks the user${m[2] ? ` with ${q(m[2])}` : ""}, turns the text into a number and keeps it in ${q(m[1])}.`,
  ],
  [
    /^(\w+)\s*=\s*input\((.*)\)$/,
    (m) => `Asks the user${m[2] ? ` with ${q(m[2])}` : ""} and keeps the text in ${q(m[1])}.`,
  ],
  [
    /^(\w+)\s*=\s*\[(.+)\s+for\s+(.+?)\s+in\s+(.+)\]$/,
    (m) => `Makes a list ${q(m[1])} in one line: ${q(m[2])} for each ${q(m[3])} in ${q(m[4])}.`,
  ],
  [/^(["']{3})(.*)$/, () => "A description for whoever uses this. Python keeps it as help text."],
];

const CLIKE: Rule[] = [
  [/^#include\s*[<"](.+)[>"]$/, (m) => `Makes ${library(m[1]) ?? q(m[1])} available in this file.`],
  [
    /^#define\s+(\w+)\s*(.*)$/,
    (m) => `From here on, ${q(m[1])} is replaced by ${q(m[2])} before compiling.`,
  ],
  [
    /^#(ifndef|ifdef|endif|pragma|if)\b.*$/,
    () => "An instruction for the step before compiling, such as reading a header only once.",
  ],
  [
    /^using\s+namespace\s+std;$/,
    () => "Lets you write cout instead of std::cout. Fine in small programs, avoided in headers.",
  ],
  [/^using\s+(.+);$/, (m) => `Makes ${q(m[1])} available under a short name.`],
  [
    /^(?:import|package)\s+(static\s+)?(.+);$/,
    (m) => `Names or brings in ${q(m[2])}${library(m[2]) ? `: ${library(m[2]) ?? ""}` : ""}.`,
  ],
  [/^(?:public\s+)?static\s+void\s+main\s*\(.*$/i, () => "The program starts here."],
  [
    /^int\s+main\s*\(.*$/,
    () =>
      "The program starts here. The number it returns tells the system whether all went well; 0 means yes.",
  ],
  [/^func\s+main\s*\(\)\s*\{$/, () => "The program starts here."],
  [
    /^(public|private|protected)\s*:$/,
    (m) =>
      m[1] === "public"
        ? "From here on, everybody may use what follows."
        : `From here on, ${m[1] === "private" ? "only this class" : "this class and its children"} may use what follows.`,
  ],
  [
    /^(?:(?:public|private|protected|abstract|final|static|sealed)\s+)*(class|interface|struct|enum|record)\s+(\w+)(.*)$/,
    (m) =>
      `Defines the ${m[1] ?? ""} ${q(m[2])}${
        /extends|:/.test(m[3] ?? "")
          ? `, which builds on another type (${q((m[3] ?? "").replace(/[{]/g, ""))})`
          : m[1] === "interface"
            ? ": a promise of methods, without their code"
            : m[1] === "enum"
              ? ": a fixed list of names"
              : ", a plan for its objects"
      }.`,
  ],
  [
    /^@(\w+)(.*)$/,
    (m) =>
      m[1] === "Override"
        ? "Says that the method below replaces the parent's, so the compiler checks it does."
        : `Marks what follows with ${q(m[1])}, which the framework or compiler reads.`,
  ],
  [/^System\.out\.print(?:ln|f)?\((.*)\);$/, (m) => `Prints ${q(m[1])}.`],
  [/^(?:std::)?cout\s*<<\s*(.+?);$/, (m) => `Prints ${q(m[1])}.`],
  [/^(?:std::)?cin\s*>>\s*(.+?);$/, (m) => `Reads what the user types into ${q(m[1])}.`],
  [/^printf\((.*)\);$/, (m) => `Prints ${q(m[1])}. Each % is filled with the values after it.`],
  [
    /^scanf\((.*)\);$/,
    (m) => `Reads what the user types: ${q(m[1])}. The & gives the address to store it at.`,
  ],
  [/^fmt\.Print\w*\((.*)\)$/, (m) => `Prints ${q(m[1])}.`],
  [/^Scanner\s+(\w+)\s*=.*$/, (m) => `Makes ${q(m[1])}, which reads what the user types.`],
  [/^free\((.+)\);$/, (m) => `Gives the memory of ${q(m[1])} back. It may not be used after this.`],
  [
    /^delete(\[\])?\s+(.+);$/,
    (m) => `Gives the memory of ${q(m[2])} back. It may not be used after this.`,
  ],
  [
    /^(.+?)\s*\*?\s*(\w+)\s*=\s*(?:\(.+?\)\s*)?malloc\((.+)\);$/,
    (m) => `Asks for ${q(m[3])} bytes of memory and keeps their address in ${q(m[2])}.`,
  ],
  [
    /^(?:(?:public|private|protected|static|final|abstract|virtual|override|inline|const|async|synchronized)\s+)*([\w<>[\],.:*&\s]+?)\s+[*&]*(~?\w+)\s*\(([^;]*?)\)\s*(?:const|override|noexcept|throws\s+[\w, ]+)?\s*\{?$/,
    (m) =>
      `Defines the ${m[1] === "new" ? "constructor" : "function"} ${q(m[2])}, which gives back ${m[1] === "void" ? "nothing" : a(m[1])}. ${args(m[3])}`,
  ],
  [
    /^(?:(?:public|private|protected|static|final|const|readonly|volatile)\s+)*([\w<>[\],.:*&]+)\s+[*&]*(\w+)(\[.*?\])?\s*=\s*(.+?);$/,
    (m) => `Makes the variable ${q(m[2])} of type ${q(m[1])} and puts in ${value(m[4] ?? "")}.`,
  ],
  [
    /^(?:(?:public|private|protected|static|final|const|readonly|volatile)\s+)*([\w<>[\],.:*&]+)\s+[*&]*(\w+)(\[.*?\])?;$/,
    (m) =>
      `Makes ${m[3] ? `an array ${q((m[2] ?? "") + (m[3] ?? ""))}` : `the variable ${q(m[2])}`} of type ${q(m[1])}.`,
  ],
  [/^(\w+)\s*:=\s*(.+)$/, (m) => `Makes ${q(m[1])} and puts in ${value(m[2] ?? "")}.`],
];

const HTML: Rule[] = [
  [/^<!doctype/i, () => "Tells the browser that this is a modern HTML page."],
  [/^<\/(\w+)>$/, (m) => `Ends the ${q(m[1])} element.`],
  [/^<script\s+.*src=["'](.+?)["'].*$/i, (m) => `Loads and runs the script ${q(m[1])}.`],
  [
    /^<link\s+.*href=["'](.+?)["'].*$/i,
    (m) => `Connects the page to ${q(m[1])}, such as its style sheet.`,
  ],
  [
    /^<img\s+.*src=["']?(.+?)["'\s>].*$/i,
    (m) => `Shows the image ${q(m[1])}. Its alt text describes it to those who can't see it.`,
  ],
  [/^<a\s+.*href=["']?(.+?)["'\s>].*$/i, (m) => `A link to ${q(m[1])}.`],
  [/^<form\b.*$/i, () => "A form: what's typed inside is sent together."],
  [/^<input\b.*type=["'](\w+)["'].*$/i, (m) => `A field for ${q(m[1])}.`],
  [/^<button\b.*$/i, () => "A button to press."],
  [/^<h([1-6])\b.*$/i, (m) => `A heading of level ${m[1] ?? ""}.`],
  [
    /^<(\w[\w.-]*)\b.*$/,
    (m) =>
      `${/^[A-Z]/.test(m[1] ?? "") ? "Puts the component" : "Opens the element"} ${q(m[1])}${/^[A-Z]/.test(m[1] ?? "") ? " here" : ""}, with what its attributes say.`,
  ],
];

const CSS: Rule[] = [
  [
    /^@media\s*(.+?)\s*\{$/,
    (m) => `The rules inside only count when ${q(m[1])}, such as on a small screen.`,
  ],
  [/^@(\w+)\s*(.*)$/, (m) => `A special rule, ${q(`@${m[1] ?? ""}`)}: ${q(m[2])}.`],
  [/^([\w-]+)\s*:\s*(.+?);?$/, (m) => `Sets ${words(m[1])} to ${q(m[2])}.`],
  [/^(.+?)\s*\{$/, (m) => `The rules below are for ${q(m[1])}.`],
];

const SQL: Rule[] = [
  [
    /^create\s+table\s+(?:if not exists\s+)?(\S+).*$/i,
    (m) => `Makes a new table ${q(m[1])}. Its columns follow.`,
  ],
  [/^select\s+(.+)$/i, (m) => `Asks for ${q(m[1])}.`],
  [/^from\s+(.+)$/i, (m) => `Takes the rows from ${q(m[1])}.`],
  [/^where\s+(.+)$/i, (m) => `Keeps only rows where ${q(m[1])}.`],
  [
    /^(left|right|inner|full)?\s*join\s+(.+)$/i,
    (m) =>
      `Adds the matching rows of ${q(m[2])}${/left/i.test(m[1] ?? "") ? ", and keeps rows without a match" : ""}.`,
  ],
  [/^group\s+by\s+(.+)$/i, (m) => `Makes one group for each ${q(m[1])}.`],
  [/^having\s+(.+)$/i, (m) => `Keeps only groups where ${q(m[1])}.`],
  [/^order\s+by\s+(.+)$/i, (m) => `Sorts by ${q(m[1])}.`],
  [/^insert\s+into\s+(\S+).*$/i, (m) => `Adds a row to ${q(m[1])}.`],
  [
    /^update\s+(\S+).*$/i,
    (m) => `Changes rows of ${q(m[1])}. Without a WHERE it would change all.`,
  ],
  [
    /^delete\s+from\s+(\S+).*$/i,
    (m) => `Removes rows from ${q(m[1])}. Without a WHERE it would remove all.`,
  ],
  [
    /^(\w+)\s+(int|integer|serial|bigint|varchar.*|text|date|timestamp\w*|boolean|numeric.*|decimal.*)\b(.*)$/i,
    (m) =>
      `A column ${q(m[1])} of type ${q(m[2])}${/primary key/i.test(m[3] ?? "") ? ", which names each row" : /references/i.test(m[3] ?? "") ? ", which points to another table" : /not null/i.test(m[3] ?? "") ? ", which may not be empty" : ""}.`,
  ],
];

const SHELL: Rule[] = [
  [/^FROM\s+(.+)$/, (m) => `Starts from the ready-made image ${q(m[1])}.`],
  [
    /^(RUN|CMD|COPY|WORKDIR|EXPOSE|ENV|ENTRYPOINT)\s+(.+)$/,
    (m) =>
      `${m[1] ?? ""}: ${m[1] === "RUN" ? "runs a command while the image is built" : m[1] === "CMD" || m[1] === "ENTRYPOINT" ? "what starts when the container runs" : m[1] === "COPY" ? "copies files into the image" : m[1] === "EXPOSE" ? "the port the program listens on" : m[1] === "ENV" ? "sets a value the program can read" : "the folder to work in"} (${q(m[2])}).`,
  ],
  [
    /^([A-Z_][A-Z0-9_]*)=(.*)$/,
    (m) => `Sets the setting ${q(m[1])}. Secrets like this belong on the server, never in Git.`,
  ],
];
const DATA: Rule[] = [
  [
    /^["']?([\w.@/ -]+)["']?\s*[:=]\s*(.*?),?$/,
    (m) =>
      m[2] && !/^[{[]$/.test(m[2])
        ? `Sets ${q(m[1])} to ${q(m[2])}.`
        : `The part ${q(m[1])}; what belongs to it follows.`,
  ],
  [/^[[{]$/, () => "Opens a list or a group of settings."],
];

const LAST: Rule[] = [
  [
    /^([\w.[\]$'"()]+?)\s*(\+|-|\*|\/|%)=\s*(.+?);?$/,
    (m) =>
      `${m[2] === "+" ? "Adds" : m[2] === "-" ? "Takes away" : m[2] === "*" ? "Multiplies by" : "Divides by"} ${q(m[3])}${m[2] === "+" ? " to" : m[2] === "-" ? " from" : ":"} ${q(m[1])} and keeps the result there.`,
  ],
  [
    /^(\w+)\s*(\+\+|--);?$|^(\+\+|--)(\w+);?$/,
    (m) => `${(m[2] ?? m[3]) === "++" ? "Adds 1 to" : "Takes 1 from"} ${q(m[1] ?? m[4])}.`,
  ],
  [
    /^([\w.$]+)\[(.+?)\]\s*=\s*(.+?);?$/,
    (m) => `Puts ${value(m[3] ?? "")} into ${q(m[1])}, at the place ${q(m[2])}.`,
  ],
  [/^([\w.$]+)\s*=\s*(.+?);?$/, (m) => `Puts ${value(m[2] ?? "")} into ${q(m[1])}.`],
  [
    /^(\w+)\s*,\s*(\w+)\s*=\s*(.+)$/,
    (m) => `Sets ${q(m[1])} and ${q(m[2])} in one step from ${q(m[3])}.`,
  ],
  [
    /^([\w.$]+)\.(append|push|push_back|add)\((.+)\);?$/,
    (m) => `Adds ${q(m[3])} at the end of ${q(m[1])}.`,
  ],
  [/^([\w.$]+)\.(pop|remove|erase)\((.*)\);?$/, (m) => `Takes an item out of ${q(m[1])}.`],
  [/^([\w.$]+)\.sort\((.*)\);?$/, (m) => `Puts ${q(m[1])} in order.`],
  [
    /^([\w.$:>-]+)\((.*)\);?$/s,
    (m) =>
      `Calls ${q(`${m[1] ?? ""}()`)}${m[2] ? ` with ${q(m[2])}` : ""}: its code runs now, then the program comes back here.`,
  ],
];

const RULES: Record<CodeLanguage, Rule[]> = {
  javascript: [...JS, ...COMMON, ...HTML],
  typescript: [...JS, ...COMMON, ...HTML],
  python: [...PY, ...COMMON],
  java: [...COMMON, ...CLIKE],
  c: [...CLIKE.slice(0, 3), ...COMMON, ...CLIKE],
  cpp: [...CLIKE.slice(0, 3), ...COMMON, ...CLIKE],
  csharp: [...COMMON, ...CLIKE],
  go: [...COMMON, ...CLIKE],
  php: [...COMMON, ...CLIKE],
  ruby: COMMON,
  kotlin: [...COMMON, ...CLIKE],
  html: [...COMMON.slice(0, 1), ...HTML],
  css: [...COMMON.slice(0, 2), ...CSS],
  sql: [...COMMON.slice(0, 2), ...SQL],
  json: [...DATA, ...COMMON.slice(1, 2)],
  shell: [...COMMON.slice(0, 1), ...SHELL],
  yaml: [...COMMON.slice(0, 1), ...DATA],
  markdown: [[/^(#+)\s+(.*)$/, (m) => `A heading: ${q(m[2])}.`]],
  text: [],
};

/** What one line does, or null for an empty line. */
export function explainLine(line: string, language: CodeLanguage): string | null {
  const text = line.trim();
  if (!text) return null;
  if (text.length > 400) return "A very long line, probably made by a tool rather than typed.";
  const [condition, rest] = shortIf(text) ?? [];
  if (condition && rest) {
    const then = explainLine(rest, language) ?? "";
    return `If ${q(condition)} is true: ${then.charAt(0).toLowerCase()}${then.slice(1)}`;
  }
  for (const [test, say] of [...RULES[language], ...LAST]) {
    const found = test.exec(text);
    if (found) {
      const said = say(found);
      if (said) return said;
    }
  }
  return language === "html" || language === "markdown" || language === "text"
    ? "Text that's shown as it is."
    : `Goes on with the lines around it: ${q(text, 60)}.`;
}

/** The names a file defines, for a table of contents beside the code. */
export function outlineOf(
  code: string,
  language: CodeLanguage,
): { name: string; line: number; kind: "function" | "class" }[] {
  const out: { name: string; line: number; kind: "function" | "class" }[] = [];
  code.split("\n").forEach((raw, i) => {
    const text = raw.trim();
    const cls =
      /^(?:export\s+)?(?:default\s+)?(?:(?:public|abstract|final)\s+)*(?:class|struct|interface)\s+(\w+)/.exec(
        text,
      );
    const fn =
      language === "python"
        ? /^(?:async\s+)?def\s+(\w+)/.exec(text)
        : language === "javascript" || language === "typescript"
          ? (/^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*(\w+)/.exec(text) ??
            /^(?:export\s+)?const\s+(\w+)\s*(?::.+?)?=\s*(?:async\s*)?(?:\([^)]*\)|\w+)\s*(?::.+?)?=>/.exec(
              text,
            ))
          : ["java", "c", "cpp", "csharp", "go", "php", "kotlin"].includes(language)
            ? (/^func\s+(?:\(.+?\)\s*)?(\w+)\s*\(/.exec(text) ??
              /^(?:(?:public|private|protected|static|final|virtual|inline|async)\s+)*(?!return\b|else\b|new\b|throw\b)[\w<>[\],:*&]+\s+[*&]*(\w+)\s*\([^;]*\)\s*(?:const|override|throws [\w, ]+)?\s*\{?$/.exec(
                text,
              ))
            : null;
    if (cls?.[1]) out.push({ name: cls[1], line: i + 1, kind: "class" });
    else if (fn?.[1] && !/^(if|for|while|switch|catch)$/.test(fn[1]))
      out.push({ name: fn[1], line: i + 1, kind: "function" });
  });
  return out;
}
