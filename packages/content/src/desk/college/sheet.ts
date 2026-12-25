import type { WrittenPoint } from "@witness/shared";
import { EXPERIMENTS } from "./data.js";
import { findTopic, type Found } from "./find.js";
import type { Experiment, LabLanguage } from "./types.js";
import { wordsOf } from "./words.js";

/** A lab as the student works on it: their sheet's own words first, what's missing filled in. */
export type Lab = {
  id: string;
  title: string;
  subject: string;
  language: LabLanguage;
  aim: string;
  objectives: string[];
  software: string[];
  theory: string;
  steps: string[];
  cost: string;
  /** What's typed, and what must come out. Empty when nobody can know. */
  tries: { input: string; output: string }[];
  /** A finished program to watch, never shown before the student has tried. */
  code: string;
  learn: string[];
  viva: Experiment["viva"];
  /** Where each part comes from: the sheet, Witness's own lab, or a guide for the student to fill in. */
  origin: Record<LabPart, "sheet" | "witness" | "guide">;
  /** The textbook's lesson on it. */
  lesson: Found | null;
};
export const LAB_PARTS = ["aim", "objectives", "software", "theory", "steps", "learn"] as const;
export type LabPart = (typeof LAB_PARTS)[number];

type Section =
  | "title"
  | "aim"
  | "objectives"
  | "software"
  | "theory"
  | "steps"
  | "code"
  | "output"
  | "learn"
  | "viva"
  | "other";
const HEADS: [Section, RegExp][] = [
  ["aim", /^(aim|problem statement|problem definition|statement|task|question|to do)\b/i],
  ["title", /^(title|name of (the )?(experiment|practical|program)|topic)\b/i],
  [
    "learn",
    /^(learning outcomes?|course outcomes?|outcomes?|lab outcomes?|what you (will )?learn)\b/i,
  ],
  ["objectives", /^(objectives?|learning objectives?|purpose|goals?)\b/i],
  [
    "software",
    /^((hardware|software|system|s\/w|h\/w)([ /&]*(and|or)?[ /&]*(hardware|software))?\s*(requirements?|required|used|tools?)|requirements?|tools?( required| used)?|apparatus|equipments?|platform|environment)\b/i,
  ],
  [
    "theory",
    /^(theory|theoretical background|background|introduction|description|concepts?|prerequisites?|brief theory|pre-?lab( theory)?)\b/i,
  ],
  [
    "steps",
    /^(algorithms?|procedure|steps?( to follow)?|method(ology)?|pseudo ?code|flow ?chart)\b/i,
  ],
  ["code", /^(source code|program( code)?|code|implementation|coding)\b/i],
  [
    "output",
    /^((sample |expected )?(input|output)s?( and output| ?\/ ?output)?|results?|observations?|test cases?|screenshots?|conclusions?)\b/i,
  ],
  ["viva", /^(viva( voce)?( questions)?|(practice|post-?lab|review|oral) questions|questions?)\b/i],
  ["other", /^(precautions?|references?|assessment|marks|rubrics?|signature|date|faculty)\b/i],
];
const EXPERIMENT =
  /^(?:experiment|expt|exp|practical|program|lab(?:oratory)?(?: (?:exercise|session|assignment|work))?|assignment|exercise|worksheet|week|task|ex)\s*[.:-]?\s*(?:no\.?|number|#)?\s*[.:-]?\s*(\d{1,2}(?:\.\d{1,2})?|[ivx]{1,5})\b\s*[.:)\]–—-]*\s*(.*)$/i;
const NUMBERED =
  /^\(?(\d{1,2})\s*[.)\]:-]\s*(?=(?:\w+\s+){0,3}(?:write|implement|develop|design|create|perform|study|demonstrate|find|simulate|program|to|build|construct|execute|install|using|apply|solve|calculate|check|print|sort|search)\b)(.+)$/i;

/** The lines on top of a worksheet that are about the student, not the experiment. */
const ABOUT_YOU =
  /^(student'?s? name|name|uid|roll( no| number)?|reg(istration)?( no| number)?|branch|section|semester|sem|subject( name| code)?|course( name| code)|date( of performance)?|university|college|department|batch|group|faculty( name)?|submitted (by|to))\b[^:]{0,20}:/i;

export type RawExperiment = { title: string; parts: Partial<Record<Section, string[]>> };

/** Cuts a lab sheet or manual into its experiments, and each into its parts. */
export function readSheet(text: string): RawExperiment[] {
  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim());
  const out: RawExperiment[] = [];
  let now: RawExperiment | null = null;
  let part: Section = "title";
  let waiting = false;
  const loose: string[] = [];
  const start = (title: string) => {
    now = { title: title.trim(), parts: {} };
    out.push(now);
    part = "title";
    waiting = !title.trim();
  };
  // A manual has headed experiments; a list of problems only has numbers.
  const headed = lines.filter((line) => EXPERIMENT.test(line)).length;
  for (const line of lines) {
    if (!line || ABOUT_YOU.test(line)) continue;
    const head = EXPERIMENT.exec(line);
    // "Experiment 3 ........ 14" belongs to the list of contents.
    if (head && /\.{4,}|\s\d{1,3}$/.test(head[2] ?? "") && /\.{4,}/.test(line)) continue;
    if (head) {
      const again: RawExperiment | undefined = out.find(
        (entry) => entry.title === (head[2] ?? "").trim() && entry.title,
      );
      if (again && Object.keys(again.parts).length === 0) {
        now = again;
        part = "title";
        waiting = false;
        continue;
      }
      start(head[2] ?? "");
      continue;
    }
    if (headed === 0) {
      const numbered = NUMBERED.exec(line);
      if (numbered && (part === "title" || part === "aim" || !now)) {
        start(numbered[2] ?? "");
        continue;
      }
    }
    const named = HEADS.find(([, test]) => {
      const found = test.exec(line);
      if (!found) return false;
      const rest = line.slice(found[0].length);
      return /^\s*(:|-|–|$)/.test(rest);
    });
    if (named) {
      if (!now) start("");
      waiting = false;
      part = named[0];
      const rest = line
        .replace(named[1], "")
        .replace(/^\s*[:–-]+\s*/, "")
        .trim();
      const target = now as RawExperiment | null;
      if (target) {
        target.parts[part] ??= [];
        if (rest) target.parts[part]?.push(rest);
      }
      continue;
    }
    const target = now as RawExperiment | null;
    if (!target) {
      loose.push(line);
      continue;
    }
    if (part === "title") {
      if (waiting) {
        target.title = line;
        waiting = false;
      } else if (target.title.length < 160 && !/[.?!]$/.test(target.title))
        target.title += ` ${line}`;
      else (target.parts.aim ??= []).push(line);
    } else (target.parts[part] ??= []).push(line);
  }
  if (out.length === 0 && loose.length > 0)
    out.push({ title: loose[0] ?? "", parts: { aim: loose.slice(0, 3) } });
  return out
    .map((entry) => ({
      ...entry,
      title: (entry.parts.title?.join(" ") || entry.title || entry.parts.aim?.join(" ") || "")
        .replace(/^[\s:.)-]+/, "")
        .replace(/[.\s]+$/, "")
        .slice(0, 200),
    }))
    .filter((entry) => entry.title.length > 3 && wordsOf(entry.title).length > 0)
    .slice(0, 40);
}

const spoken = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim()} `;
/** The classic lab a title or an aim is about, when it's one of ours. */
export function experimentFor(text: string): Experiment | undefined {
  const said = spoken(text);
  let best: { experiment: Experiment; length: number } | undefined;
  for (const experiment of EXPERIMENTS)
    for (const key of experiment.keys) {
      const plain = key
        .toLowerCase()
        .replace(/[^a-z0-9+#* ]+/g, " ")
        .trim();
      if (!plain) continue;
      const pattern = plain
        .replace(/[+]/g, "\\$&")
        .replace(/\*/g, "[a-z0-9]*")
        .replace(/\s+/g, "\\s+");
      if (new RegExp(`\\s${pattern}s?\\s`).test(said) && plain.length > (best?.length ?? 0))
        best = { experiment, length: plain.length };
    }
  return best?.experiment;
}

const LANGUAGE: [RegExp, LabLanguage][] = [
  [/\b(c\+\+|cpp)/i, "cpp"],
  [/\b(python|jupyter|colab|pandas|numpy|sklearn|scikit)\b/i, "python"],
  [/\b(java)\b(?!\s*script)/i, "java"],
  [/\b(javascript|node\.?js|html|browser)\b/i, "javascript"],
  [/\b(sql|mysql|oracle|dbms|postgres\w*|query|queries|tables?)\b/i, "sql"],
  [/\b(turbo c|gcc|ansi c|c program\w*|in c|using c|c language|dev-?c)\b/i, "c"],
];
const SOFTWARE: Record<LabLanguage, string[]> = {
  c: [
    "A computer with Windows or Linux",
    "A C compiler such as GCC",
    "Any editor; here, Witness's own",
  ],
  cpp: [
    "A computer with Windows or Linux",
    "A C++ compiler such as G++",
    "Any editor; here, Witness's own",
  ],
  java: [
    "A computer with Windows or Linux",
    "The Java Development Kit (JDK 17 or later)",
    "Any editor; here, Witness's own",
  ],
  python: [
    "A computer with Windows or Linux",
    "Python 3.10 or later",
    "Jupyter or any editor; here, Witness's own",
  ],
  javascript: [
    "A computer with a browser",
    "Node.js 20 or later for programs without a page",
    "Any editor; here, Witness's own",
  ],
  sql: ["A database such as MySQL or PostgreSQL", "A client to type queries; here, Witness's own"],
};

const clean = (lines: string[] | undefined) =>
  (lines ?? [])
    .map((line) => line.replace(/^\s*([•*▪◦-]|\(?\d{1,2}[.)]|step\s*\d+\s*[:.-]?)\s*/i, "").trim())
    .filter(Boolean);
const joined = (lines: string[] | undefined) => clean(lines).join(" ").trim();
/** Lines of one list: a line that begins small goes on with the one before. */
const listed = (lines: string[] | undefined): string[] => {
  const out: string[] = [];
  for (const raw of lines ?? []) {
    const marked = /^\s*([•*▪◦-]|\(?\d{1,2}[.)]|step\s*\d+)/i.test(raw);
    const text = clean([raw])[0];
    if (!text) continue;
    if (!marked && out.length > 0 && /^[a-z(]/.test(text)) out[out.length - 1] += ` ${text}`;
    else out.push(text);
  }
  return out.slice(0, 20);
};

/** The aim as a practical file writes it. */
export function aimOf(title: string, language: LabLanguage): string {
  const text = title.replace(/[.\s]+$/, "").replace(
    /^(the )?(study|implementation|demonstration|design|simulation|introduction) (of|to) /i,
    (_, _the, word: string) =>
      ({
        implementation: "Implement ",
        demonstration: "Demonstrate ",
        design: "Design ",
        simulation: "Simulate ",
      })[word.toLowerCase()] ?? "Study ",
  );
  if (/^to\s/i.test(text)) return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
  const verb =
    /^(write|implement|develop|design|create|perform|study|demonstrate|find|simulate|build|construct|execute|apply|solve|calculate|check|print|sort|search)\b/i.exec(
      text,
    );
  if (verb) return `To ${text.charAt(0).toLowerCase()}${text.slice(1)}.`;
  const names: Record<LabLanguage, string> = {
    c: "C",
    cpp: "C++",
    java: "Java",
    python: "Python",
    javascript: "JavaScript",
    sql: "SQL",
  };
  return `To study and implement ${/^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text} in ${names[language]}.`;
}

/** Completes one experiment of a sheet, from our own lab on it where there is one. */
export function completeLab(raw: RawExperiment, whole = "", ours?: Experiment): Lab {
  const aim = joined(raw.parts.aim);
  const known = ours ?? experimentFor(raw.title) ?? experimentFor(aim);
  const text = `${raw.title} ${aim} ${joined(raw.parts.software)}`;
  const language =
    LANGUAGE.find(([test]) => test.test(text))?.[1] ??
    known?.language ??
    LANGUAGE.find(([test]) => test.test(whole.slice(0, 3000)))?.[1] ??
    "python";
  const given = {
    objectives: listed(raw.parts.objectives),
    software: listed(raw.parts.software),
    theory: joined(raw.parts.theory),
    steps: listed(raw.parts.steps),
    learn: listed(raw.parts.learn),
  };
  const topic = raw.title.replace(
    /\b(write|implement|develop|program|programs|c|java|python|using|to|a|an|the)\b/gi,
    " ",
  );
  const lesson = findTopic(known ? known.title : topic, 1)[0] ?? null;
  const pick = <T>(
    part: LabPart,
    sheet: T,
    enough: boolean,
    ours: T | undefined,
    guide: T,
  ): [T, LabPart, Lab["origin"][LabPart]] =>
    enough ? [sheet, part, "sheet"] : ours ? [ours, part, "witness"] : [guide, part, "guide"];
  const parts = {
    aim: pick("aim", aimOf(aim, language), aim.length > 15, known?.aim, aimOf(raw.title, language)),
    objectives: pick("objectives", given.objectives, given.objectives.length > 0, known?.learn, [
      `Say in your own words what ${raw.title.charAt(0).toLowerCase()}${raw.title.slice(1)} means`,
      "Turn the idea into steps before writing code",
      "Write the program and test it with your own inputs",
    ]),
    software: pick(
      "software",
      given.software,
      given.software.length > 0,
      undefined,
      SOFTWARE[language],
    ),
    theory: pick(
      "theory",
      given.theory,
      given.theory.split(" ").length > 25,
      known?.theory,
      "Write three to five sentences: what is it, where is it used, and which rule or formula does the program follow?",
    ),
    steps: pick("steps", given.steps, given.steps.length > 2, known?.steps, [
      "Start",
      "Read what the program needs: list the values and their types",
      "Set the starting values",
      "Do the main step: write what happens to one value, then repeat it for all",
      "Print the result with a clear label",
      "Stop",
    ]),
    learn: pick("learn", given.learn, given.learn.length > 0, known?.learn, [
      "I can explain the aim without looking",
      "I can say what each line of my program does",
      "I tested a normal, an empty and a wrong input",
    ]),
  };
  const origin = Object.fromEntries(
    Object.values(parts).map(([, part, from]) => [part, from]),
  ) as Lab["origin"];
  // The software list is general knowledge, not something for the student to fill in.
  if (origin.software === "guide") origin.software = "witness";
  const sameLanguage =
    known?.language === language || (known?.language === "c" && language === "cpp");
  return {
    id: `${known?.id ?? "own"}-${wordsOf(raw.title).slice(0, 5).join("-")}`,
    title: raw.title,
    subject: known?.subject ?? lesson?.courseTitle ?? "Lab work",
    language,
    aim: parts.aim[0],
    objectives: parts.objectives[0],
    software: parts.software[0],
    theory: parts.theory[0],
    steps: parts.steps[0],
    learn: parts.learn[0],
    cost: known?.cost ?? "",
    tries: known?.tries ?? [],
    code: known && sameLanguage ? known.code : "",
    viva: known?.viva ?? [],
    origin,
    lesson,
  };
}

/** A lab from our own shelf, with nothing uploaded. */
export const labOf = (experiment: Experiment): Lab => ({
  ...completeLab({ title: experiment.title, parts: {} }, "", experiment),
  id: experiment.id,
  language: experiment.language,
  software: SOFTWARE[experiment.language],
  code: experiment.code,
});
export const allExperiments = (): readonly Experiment[] => EXPERIMENTS;

export type LabViva = {
  text: string;
  points: WrittenPoint[];
  model: string;
  part: string;
  code?: { file: string; line: number; text: string };
};
/** Words that carry a text, to hear them in a student's answer. */
const carry = (text: string, most = 6): string[] =>
  [...new Set(text.toLowerCase().match(/[a-z]{5,}/g) ?? [])]
    .filter(
      (word) =>
        wordsOf(word).length > 0 &&
        !/^(program|reads?|prints?|write|whether|between|their|there|which|these|those|other)$/.test(
          word,
        ),
    )
    .slice(0, most)
    .map((word) => `${word.slice(0, Math.max(5, word.length - 2))}*`);

/** The questions a lab examiner asks: aim, theory, procedure, the student's own lines, the result. */
export function labViva(
  lab: Lab,
  codeQuestions: readonly LabViva[],
  { real = false, turn = 0 }: { real?: boolean; turn?: number } = {},
): LabViva[] {
  const steps = lab.steps.filter((step) => !/^(start|stop)$/i.test(step));
  const out: LabViva[] = [
    {
      part: "Aim",
      text: `What is the aim of this experiment, in one sentence? The title is: ${lab.title}.`,
      points: [
        { label: "what the program does", any: carry(lab.aim) },
        {
          label: "what goes in or comes out",
          any: ["read*", "take*", "input", "print*", "show*", "give*", "find*", "output", "result"],
        },
      ],
      model: `${lab.aim} It reads the values and prints the result.`,
    },
  ];
  if (lab.origin.theory !== "guide")
    out.push({
      part: "Theory",
      text: "Explain the theory behind it, as if to somebody from another branch.",
      points: [
        {
          label: "the main idea",
          any: carry(
            lab.theory
              .split(/(?<=[.!?])\s/)
              .slice(0, 2)
              .join(" "),
          ),
        },
        {
          label: "why it works or where it's used",
          any: [
            "because",
            "so",
            "since",
            "used",
            "therefore",
            "that's why",
            ...carry(
              lab.theory
                .split(/(?<=[.!?])\s/)
                .slice(2)
                .join(" "),
              4,
            ),
          ],
        },
      ],
      model: lab.theory,
    });
  if (lab.origin.steps !== "guide" && steps.length > 1)
    out.push({
      part: "Procedure",
      text: "Take me through your algorithm step by step. What comes first, and what is repeated?",
      points: [
        {
          label: "how it begins",
          any: ["first", "start*", "read*", "input", ...carry(steps[0] ?? "", 3)],
        },
        { label: "the main step", any: carry(steps.slice(1, -1).join(" "), 8) },
        {
          label: "how it ends",
          any: [
            "finally",
            "at the end",
            "print*",
            "stop*",
            "output",
            "last",
            ...carry(steps[steps.length - 1] ?? "", 3),
          ],
        },
      ],
      model: steps.join(". "),
    });
  out.push(...codeQuestions.slice(0, real ? 3 : 2));
  out.push(
    ...lab.viva.map(({ question, points, model }) => ({
      part: "Understanding",
      text: question,
      points,
      model,
    })),
  );
  const example = lab.tries[turn % Math.max(1, lab.tries.length)];
  if (example)
    out.push({
      part: "Result",
      text: `Somebody types: ${example.input.trim().replace(/\n/g, ", then ")}. What does your program print, and why?`,
      points: [
        {
          label: "the right output",
          any: (example.output.match(/[A-Za-z0-9.-]{1,20}/g) ?? [])
            .filter((word) => !example.input.split(/\s+/).includes(word))
            .slice(-6),
        },
        {
          label: "a reason",
          any: ["because", "because it", "since", "so", "as", "first", "then", "after"],
        },
      ].filter((point) => point.any.length > 0),
      model: `It prints: ${example.output.trim().replace(/\n/g, "; ")}. That's because it follows the steps with these values: ${steps.slice(1, 3).join(", then ")}.`,
    });
  if (lab.cost)
    out.push({
      part: "Result",
      text: "How does the work grow when the input gets larger, and how much memory does it need?",
      points: [
        {
          label: "how the time grows",
          any: [
            "o(",
            "n",
            "constant",
            "linear",
            "quadratic",
            "log*",
            "double*",
            "fixed",
            "same",
            "each",
            "once",
            ...(lab.cost.match(/[a-z]{4,}/gi) ?? []).slice(0, 4),
          ],
        },
        { label: "the memory", any: ["memory", "extra", "variable*", "array", "space", "stack"] },
      ],
      model:
        `The work it does: ${lab.cost}${/memory|variable|array|space|stack/i.test(lab.cost) ? "" : " It needs no memory beyond its variables, however large the numbers are."} ${/each|n\b|O\(/.test(lab.cost) ? "" : "It takes the same time for every input."}`.trim(),
    });
  out.push({
    part: "Conclusion",
    text: "What did you learn from this experiment, and what would you try next with it?",
    points: [
      {
        label: "something you learnt",
        any: [
          "learn*",
          "understood",
          "saw",
          "now i",
          "know",
          "realise*",
          "realize*",
          ...carry(lab.learn.join(" "), 5),
        ],
      },
      {
        label: "a next step",
        any: ["next", "would", "try", "add", "change", "larger", "another", "improve*", "instead"],
      },
    ],
    model: `${lab.learn.join(". ")}. Next I'd test it with larger inputs and change one step to see what happens.`,
  });
  const kept = out.map((entry) => ({
    ...entry,
    points: entry.points.filter((point) => point.any.length > 0),
  }));
  return real ? kept : kept.slice(0, 8);
}
