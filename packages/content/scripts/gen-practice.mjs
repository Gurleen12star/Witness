// Writes src/practice/fw.data.ts and fw.data.private.ts: the Vue and Angular versions of the React practice files.
import { writeFileSync } from "node:fs";
import { PRACTICE_TASKS } from "../dist/practice/index.js";
import { PRACTICE_PRIVATE } from "../dist/practice/private.js";
import { convert } from "./convert.mjs";

const re = PRACTICE_TASKS.filter((t) => t.id.startsWith("p-re-"));
const SKIP = new Set(JSON.parse(process.env.SKIP ?? "[]"));

const dirty =
  /\bconst\b|=>|\bmap\b|\.filter\(|\.length\b|use[A-Z]\w*|JSX|\bset[A-Z]\w*|className|\bon[A-Z][a-z]+\b|\bkey\b|React|\bjsx\b|\{|\}|\bprops?\b/i;
const first = (tags, names) => tags.find((t) => names.includes(t));

const POOL = {
  vue: {
    state: [
      "Anything that changes on screen is state: make a `ref(...)` for it.",
      "The template shows it with `{{ }}` and follows every change. Assign to `.value` in the script, or directly in the template.",
    ],
    events: [
      'Listen to an event with `@click="..."` on the element.',
      "The handler can be an expression or the name of a function in the script.",
    ],
    lists: [
      'Draw a list with `v-for="item in items"` on the element that repeats.',
      "Give each item a `:key` that is unique and stable, such as an id.",
    ],
    cond: [
      '`v-if="condition"` puts the element in only while the condition is true.',
      "Add `v-else` on the next element for the other case.",
    ],
    forms: [
      '`v-model="text"` keeps a `ref` and an input in sync both ways.',
      'In a form, `@submit.prevent="send"` stops the page from reloading.',
    ],
    derived: [
      "Do not store what you can work out. Use an expression in the template or a `computed(() => ...)`.",
      "A computed follows the refs it reads and is remembered until they change.",
    ],
    other: [
      "Break the problem into the value that changes and what the page shows for it.",
      "Keep one `ref` for each thing that changes, and work the rest out from them.",
    ],
  },
  ng: {
    state: [
      "Anything that changes on screen is state: make a field of the component class for it.",
      "The template shows it with `{{ }}` and follows every change. Assign to it in the template, or with `this.` in a method.",
    ],
    events: [
      'Listen to an event with `(click)="..."` on the element.',
      "The handler can be an expression or a call to a method of the class, such as `add()`.",
    ],
    lists: [
      "Draw a list with `@for (item of items; track item.id) { ... }`.",
      "`track` must be a unique, stable value, such as an id.",
    ],
    cond: [
      "`@if (condition) { ... }` puts the block in only while the condition is true.",
      "Add `@else { ... }` after it for the other case.",
    ],
    forms: [
      'Keep a field and an input in sync with `[value]` and `(input)="text = $any($event.target).value"`.',
      "In a form, call `$event.preventDefault()` in the `(submit)` handler so the page does not reload.",
    ],
    derived: [
      "Do not store what you can work out. Use an expression in the template or a getter: `get total() { ... }`.",
      "A getter is worked out again each time the page is checked, so it is always up to date.",
    ],
    other: [
      "Break the problem into the value that changes and what the page shows for it.",
      "Keep one field for each thing that changes, and work the rest out from them.",
    ],
  },
};

const category = (tags) => {
  if (first(tags, ["lists", "keys"])) return "lists";
  if (first(tags, ["conditional rendering"])) return "cond";
  if (first(tags, ["forms", "controlled inputs", "validation"])) return "forms";
  if (first(tags, ["derived values"])) return "derived";
  if (first(tags, ["events"])) return "events";
  if (first(tags, ["state"])) return "state";
  return "other";
};

const snippet = (solution, fw) => {
  const code = Object.values(solution)[0];
  const lines = code.split("\n").map((l) => l.trim());
  const pick = (re) => lines.find((l) => re.test(l) && l.length < 90);
  const l =
    fw === "vue"
      ? (pick(/v-for|v-if|v-model|@click|@submit|:class/) ?? pick(/computed\(|ref\(/))
      : (pick(/@for|@if|\(click\)|\(input\)|\[class\]|\(submit\)/) ?? pick(/get \w+\(|^\w+ = /));
  return l ? `Part of the answer: \`${l.replace(/`/g, "")}\`` : null;
};

const MISTAKE = {
  vue: "Forgetting `.value` when reading or changing a ref inside the script",
  ng: "Forgetting `this.` in front of a field inside a method of the class",
};

const adaptStatement = (text, fw) => {
  let t = text;
  if (fw === "vue") t = t.replace(/Give each item a key\./, "Give each item a `:key`.");
  else t = t.replace(/Give each item a key\./, "Track each item by a unique value.");
  t = t.replace(/\bReact\b/g, fw === "vue" ? "Vue" : "Angular");
  return t;
};

const files = {
  vue: { starters: {}, text: {}, solutions: {}, mistakes: {} },
  ng: { starters: {}, text: {}, solutions: {}, mistakes: {} },
};
const report = { ok: { vue: 0, ng: 0 }, failed: { vue: [], ng: [] } };

for (const t of re) {
  const slug = t.id.slice("p-re-".length);
  const sec = PRACTICE_PRIVATE[t.id];
  for (const fw of ["vue", "ng"]) {
    if (SKIP.has(`${fw}:${slug}`)) continue;
    try {
      const starter = convert(t.starter["App.jsx"], fw);
      const solution = convert(Object.values(sec.solution)[0], fw);
      const cat = category(t.tags);
      const pool = POOL[fw][cat];
      const hints = t.hints.map((h, i) => {
        if (!dirty.test(h)) return h;
        if (i === 2) return snippet(solution, fw) ?? pool[1];
        return pool[i] ?? pool[0];
      });
      if (new Set(hints).size < 3) hints[1] = POOL[fw].other[1];
      const statement = t.statement.map((b) => adaptStatement(b.text, fw));
      const mistakes = (sec.commonMistakes ?? []).filter((m) => !dirty.test(m));
      if (mistakes.length === 0) mistakes.push(MISTAKE[fw]);
      files[fw].starters[slug] = starter;
      files[fw].text[slug] = { statement, hints };
      files[fw].solutions[slug] = solution;
      files[fw].mistakes[slug] = mistakes;
      report.ok[fw]++;
    } catch (e) {
      report.failed[fw].push(`${slug}: ${e.message.slice(0, 50)}`);
    }
  }
}

const out = (name, value) => `export const ${name} = ${JSON.stringify(value, null, 2)} as const;\n`;
writeFileSync(
  new URL("../src/practice/fw.data.ts", import.meta.url),
  `// Generated by scripts/gen-practice.mjs from the React practice files. Edit the generator, not this file.\n\n${out("VUE_STARTERS", files.vue.starters)}\n${out("VUE_TEXT", files.vue.text)}\n${out("ANGULAR_STARTERS", files.ng.starters)}\n${out("ANGULAR_TEXT", files.ng.text)}`,
);
writeFileSync(
  new URL("../src/practice/fw.data.private.ts", import.meta.url),
  `// Generated by scripts/gen-practice.mjs. Server only.\n\n${out("VUE_SOLUTIONS", files.vue.solutions)}\n${out("VUE_MISTAKES", files.vue.mistakes)}\n${out("ANGULAR_SOLUTIONS", files.ng.solutions)}\n${out("ANGULAR_MISTAKES", files.ng.mistakes)}`,
);
console.log(JSON.stringify(report.ok), report.failed);
