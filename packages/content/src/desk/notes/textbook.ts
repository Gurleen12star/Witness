import {
  isPicture,
  type Block,
  type CodeLanguage,
  type SimSource,
  type TextbookBlock,
} from "@witness/shared";

/**
 * The marks of a textbook chapter, beyond those of `parse.ts`. Each stands between fences:
 *
 *   ```sim Title                a program played line by line. "==> cpp" starts each language's
 *                               code (python, cpp, java, c, javascript); "==> input" what's typed
 *   ```syntax cpp Caption       code, a line "---", then "piece | what it means" for each piece
 *   ```algorithm Title          "in: …", "out: …", steps (two spaces for each indent), then
 *                               "time: …" and "space: …"
 *   ```worked Title             "given: …" (once or more), "find: …", "- step | its sum",
 *                               "answer: …"
 *   ```compare A | B            "Point | in A | in B" lines, and "same: …" for what they share
 *   ```tabs Title               the same program in languages, each after "==> cpp | a note"
 *   ```exam                     "2 | Question" with its marks, and the answer under it in the
 *                               notes' own marks, until the next question; a fence in it is ~~~
 *   ```fields bits Caption      a row a line: "Version:4 | Length:4 | Type:8"
 *   ```gantt Caption            a lane a line: "CPU: P1 0-4, P2 4-7"
 *   ```sequence Caption         "Client -> Server : SYN" and "Server --> Client : SYN + ACK"
 *   ```layers Caption           "Application | what it does", the highest first
 *   ```plot Caption | x | y     a line a line: "O(n): 1,1 2,2 4,4"
 *   ```picture flow Caption     "train | The train | what it stands for" on each line, in pictures;
 *                               `parts` instead of `flow` leaves the arrows out
 *   ```recap                    "- a point" and "$ formula | what it's for"
 *
 * And on a line of its own: `% Title | an example from outside the computer`.
 */
const LANGUAGES: Record<string, CodeLanguage> = {
  python: "python",
  cpp: "cpp",
  java: "java",
  c: "c",
  javascript: "javascript",
  sql: "sql",
  shell: "shell",
  html: "html",
  css: "css",
  jsx: "jsx",
  go: "go",
  csharp: "csharp",
  text: "text",
  pseudocode: "text",
};
const PLAYED = ["python", "cpp", "java", "c", "javascript"];

export const TEXTBOOK_FENCES = [
  "sim",
  "syntax",
  "algorithm",
  "worked",
  "compare",
  "tabs",
  "exam",
  "fields",
  "gantt",
  "sequence",
  "layers",
  "plot",
  "recap",
  "picture",
] as const;
export const isTextbookFence = (name: string): name is (typeof TEXTBOOK_FENCES)[number] =>
  (TEXTBOOK_FENCES as readonly string[]).includes(name);

const split = (text: string) => text.split(" | ").map((part) => part.trim());
const trimmed = (lines: string[]) => {
  const out = [...lines];
  while (out.length && !out[0]?.trim()) out.shift();
  while (out.length && !out.at(-1)?.trim()) out.pop();
  return `${out.join("\n")}\n`;
};

/** Cuts lines into parts that start with `==> name`. */
function cut(lines: string[]): { head: string; body: string[] }[] {
  const out: { head: string; body: string[] }[] = [];
  for (const line of lines) {
    const head = /^==> (.+)$/.exec(line)?.[1];
    if (head) out.push({ head, body: [] });
    else out.at(-1)?.body.push(line);
  }
  return out;
}

export function readTextbook(
  fence: (typeof TEXTBOOK_FENCES)[number],
  note: string,
  lines: string[],
  id: string,
  /** Reads an answer written in the notes' own marks. */
  inner: (text: string) => Block[],
  fail: (why: string) => never,
): TextbookBlock {
  const said = lines.filter((line) => line.trim());
  switch (fence) {
    case "sim": {
      const parts = cut(lines);
      const typed = parts.find((part) => part.head === "input");
      const codes = parts
        .filter((part) => part !== typed)
        .map((part): SimSource => {
          if (!PLAYED.includes(part.head)) fail(`a simulation in “${part.head}”`);
          return {
            language: part.head as SimSource["language"],
            code: trimmed(part.body),
            ...(typed ? { typed: trimmed(typed.body) } : {}),
          };
        });
      if (!note || codes.length === 0) fail("a simulation needs a title and “==> language” parts");
      return { type: "sim", title: note, codes };
    }
    case "syntax": {
      const [, language = "", caption = ""] = /^(\w+)\s+(.+)$/.exec(note) ?? [];
      const at = lines.indexOf("---");
      if (!LANGUAGES[language] || at < 1)
        fail("a syntax card is “```syntax cpp Caption”, code, ---, parts");
      const code = trimmed(lines.slice(0, at));
      const parts = lines
        .slice(at + 1)
        .filter((line) => line.trim())
        .map((line) => {
          const [text = "", ...means] = line.split(" | ");
          return { text: text.trim(), means: means.join(" | ").trim() };
        });
      for (const part of parts)
        if (!part.means || !code.includes(part.text))
          fail(`“${part.text}” isn't in the code above`);
      return { type: "syntax", language: LANGUAGES[language] ?? "text", code, parts, caption };
    }
    case "algorithm": {
      const field = (name: string) =>
        said.find((line) => line.startsWith(`${name}: `))?.slice(name.length + 2);
      const steps = said
        .filter((line) => !/^(in|out|time|space): /.test(line))
        .map((line) => ({
          indent: Math.floor((/^ */.exec(line)?.[0].length ?? 0) / 2),
          text: line.trim(),
        }));
      const [input, output, time, space] = ["in", "out", "time", "space"].map(field);
      if (!note || steps.length < 2) fail("an algorithm needs a title and steps");
      return {
        type: "algorithm",
        title: note,
        ...(input ? { input } : {}),
        ...(output ? { output } : {}),
        steps,
        ...(time ? { time } : {}),
        ...(space ? { space } : {}),
      };
    }
    case "worked": {
      const given = said.filter((l) => l.startsWith("given: ")).map((l) => l.slice(7));
      const find = said.find((l) => l.startsWith("find: "))?.slice(6) ?? "";
      const answer = said.find((l) => l.startsWith("answer: "))?.slice(8) ?? "";
      const steps = said
        .filter((l) => l.startsWith("- "))
        .map((l) => {
          const [text = "", sum] = split(l.slice(2));
          return { text, ...(sum ? { sum } : {}) };
        });
      if (!note || !given.length || !find || !answer || !steps.length)
        fail("a worked problem needs a title, given, find, steps and answer");
      return { type: "worked", title: note, given, find, steps, answer };
    }
    case "compare": {
      const names = split(note);
      const same = said.filter((l) => l.startsWith("same: ")).map((l) => l.slice(6));
      const rows = said
        .filter((l) => !l.startsWith("same: "))
        .map((l) => {
          const [point = "", ...cells] = split(l);
          if (cells.length !== names.length) fail(`“${point}” needs ${names.length} cells`);
          return { point, cells };
        });
      if (names.length < 2 || rows.length < 2) fail("a comparison needs two names and rows");
      return { type: "compare", names, rows, same };
    }
    case "tabs": {
      const codes = cut(lines).map(({ head, body }) => {
        const [language = "", why] = split(head);
        if (!LANGUAGES[language]) fail(`code in “${language}”`);
        return {
          language: LANGUAGES[language] ?? "text",
          code: trimmed(body),
          ...(why ? { note: why } : {}),
        };
      });
      if (!note || codes.length === 0) fail("code in tabs needs a title and “==> language” parts");
      return { type: "tabs", title: note, codes };
    }
    case "exam": {
      const items: { id: string; marks: number; question: string; answer: string[] }[] = [];
      for (const line of lines) {
        const start = /^(\d+) \| (.+)$/.exec(line);
        if (start)
          items.push({
            id: `${id}-e${items.length + 1}`,
            marks: Number(start[1]),
            question: start[2] ?? "",
            answer: [],
          });
        else items.at(-1)?.answer.push(line);
      }
      if (items.length === 0) fail("exam questions are “2 | Question” and an answer under each");
      return {
        type: "exam",
        items: items.map((item) => {
          // A fence inside a fence is written with ~~~.
          const answer = inner(item.answer.join("\n").replace(/^~~~/gm, "```"));
          if (answer.length === 0) fail(`“${item.question}” has no answer`);
          return { ...item, answer };
        }),
      };
    }
    case "fields": {
      const [, unit = "", caption = ""] = /^(\w+)\s+(.+)$/.exec(note) ?? [];
      const rows = said.map((line) =>
        split(line).map((part) => {
          const [, name = "", size = ""] = /^(.+):(\d+)$/.exec(part) ?? [];
          if (!size) fail(`a field is “Name:4”, not “${part}”`);
          return { name, size: Number(size) };
        }),
      );
      if (!caption || rows.length === 0) fail("fields are “```fields bits Caption” and rows");
      return { type: "fields", caption, rows, unit };
    }
    case "gantt": {
      const lanes = said.map((line) => {
        const [, name = "", rest = ""] = /^([^:]+): (.+)$/.exec(line) ?? [];
        const bars = rest.split(", ").map((part) => {
          const [, label = "", from = "", to = ""] = /^(.+) (\d+)-(\d+)$/.exec(part.trim()) ?? [];
          if (!label || Number(to) <= Number(from)) fail(`a stretch is “P1 0-4”, not “${part}”`);
          return { label, from: Number(from), to: Number(to) };
        });
        return { name, bars };
      });
      if (!note || lanes.length === 0) fail("a chart needs a caption and lanes");
      return { type: "gantt", caption: note, lanes };
    }
    case "sequence": {
      const actors: string[] = [];
      const messages = said.map((line) => {
        const [, from = "", arrow = "", to = "", text = ""] =
          /^(.+?) (-->|->) (.+?) : (.+)$/.exec(line) ?? [];
        if (!text) fail(`a message is “A -> B : text”, not “${line}”`);
        for (const actor of [from, to]) if (!actors.includes(actor)) actors.push(actor);
        return { from, to, text, ...(arrow === "-->" ? { back: true } : {}) };
      });
      if (!note || messages.length === 0) fail("a sequence needs a caption and messages");
      return { type: "sequence", caption: note, actors, messages };
    }
    case "layers": {
      const items = said.map((line) => {
        const [name = "", text = ""] = split(line);
        return { name, text };
      });
      if (!note || items.length < 2) fail("layers need a caption and two or more");
      return { type: "layers", caption: note, items };
    }
    case "plot": {
      const [caption = "", x = "", y = ""] = split(note);
      const plotted = said.map((line) => {
        const [, name = "", rest = ""] = /^(.+?): (.+)$/.exec(line) ?? [];
        const points = rest.split(/\s+/).map((pair): [number, number] => {
          const [a, b] = pair.split(",").map(Number);
          if (a === undefined || b === undefined || Number.isNaN(a + b))
            fail(`the point “${pair}”`);
          return [a ?? 0, b ?? 0];
        });
        return { name, points };
      });
      if (!y || plotted.length === 0) fail("a plot is “```plot Caption | x | y” and lines");
      return { type: "plot", caption, x, y, lines: plotted };
    }
    case "picture": {
      const [, kind = "", caption = ""] = /^(flow|parts)\s+(.+)$/.exec(note) ?? [];
      const items = said.map((line) => {
        const [icon = "", name = "", text = ""] = split(line);
        if (!isPicture(icon)) return fail(`there's no picture “${icon}”: see shared/pictures.ts`);
        if (!text) fail(`a picture is “train | Name | what it stands for”, not “${line}”`);
        return { icon, name, text };
      });
      if (!caption || items.length < 2 || items.length > 6)
        fail("pictures are “```picture flow Caption” and two to six lines");
      return { type: "picture", kind: kind === "flow" ? "flow" : "parts", caption, items };
    }
    case "recap": {
      const points = said.filter((l) => l.startsWith("- ")).map((l) => l.slice(2));
      const formulas = said
        .filter((l) => l.startsWith("$ "))
        .map((l) => {
          const [text = "", means = ""] = split(l.slice(2));
          return { text, means };
        });
      if (points.length + formulas.length !== said.length || said.length < 3)
        fail("a recap is “- point” and “$ formula | meaning” lines, three or more");
      return { type: "recap", points, formulas };
    }
  }
}
