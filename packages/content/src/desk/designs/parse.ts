import { markWritten, type WrittenPoint } from "@witness/shared";
import { parseBoard } from "../boards.js";
import {
  DESIGN_SECTIONS,
  DESIGN_SECTION_IDS,
  type Design,
  type DesignAnswer,
  type DesignLevel,
  type DesignSection,
} from "./types.js";

/**
 * Design problems, written as text in `designs/*.txt`:
 *
 *   # link-shortener | easy | A Link Shortener | ids, caching
 *   What has to be built, in a sentence or two.
 *   - A number or a rule to design for
 *   need : cache, redis | A cache | Why the design needs it        the drawing, see ../boards.ts
 *   Visitor [user] -> Link service [app]
 *   @ must                                                           a section of the sheet
 *   + An idea the answer should hold | words, that show it
 *   = A good answer.
 *   ? Why not …?                                                     asked after the sheet
 *   + … | …
 *   = …
 *
 * A word of four letters or more also stands for its longer forms: “cache” finds “caches”.
 */

const isSection = (value: string): value is DesignSection => value in DESIGN_SECTIONS;

function point(line: string): WrittenPoint {
  const [label = "", words = ""] = line.split(" | ");
  if (!words) throw new Error(`“+ ${line}” needs “ | ” and words that show it`);
  const any = words.split(/,\s+/).map((word) => (/[a-z]{4}$/i.test(word) ? `${word}*` : word));
  return { label: label.trim(), any };
}

/** Throws when an answer is missing, or when a model answer wouldn't get full marks itself. */
function answer(lines: readonly string[]): DesignAnswer {
  const points = lines.filter((line) => line.startsWith("+ ")).map((line) => point(line.slice(2)));
  const model = lines.find((line) => line.startsWith("= "))?.slice(2) ?? "";
  if (points.length < 2 || !model) throw new Error("two points and a model answer are needed");
  const missing = markWritten(model, points).points.filter((entry) => !entry.found);
  if (missing.length)
    throw new Error(`the model answer misses “${missing.map((p) => p.label).join("”, “")}”`);
  return { points, model };
}

export function parseDesign(text: string): Design {
  const [head = "", about = "", ...rest] = text.split("\n").filter((line) => line.trim());
  const [id = "", level = "", title = "", tags = ""] = head.split(" | ").map((part) => part.trim());
  try {
    if (!/^[a-z0-9-]+$/.test(id) || !["easy", "medium", "hard"].includes(level) || !title)
      throw new Error("the first line is “# id | level | Title | tags”");
    const opens = rest.flatMap((line, i) => (/^[@?] /.test(line) ? [i] : []));
    const parts = opens.map((from, i) => rest.slice(from, opens[i + 1]));
    const before = rest.slice(0, opens[0]);
    const sheet = Object.fromEntries(
      parts.flatMap(([open = "", ...lines]) => {
        const name = open.slice(2).trim();
        return open.startsWith("@ ") && isSection(name) ? [[name, answer(lines)]] : [];
      }),
    ) as Record<DesignSection, DesignAnswer>;
    const lost = DESIGN_SECTION_IDS.filter((section) => !sheet[section]);
    if (lost.length) throw new Error(`“@ ${lost.join("”, “@ ")}” is missing`);
    const whys = parts
      .filter(([open = ""]) => open.startsWith("? "))
      .map(([open = "", ...lines]) => ({ question: open.slice(2).trim(), ...answer(lines) }));
    if (whys.length < 2) throw new Error("two questions at the end are needed");
    return {
      id,
      level: level as DesignLevel,
      title,
      tags: tags.split(",").map((tag) => tag.trim()),
      text: about,
      facts: before.filter((line) => line.startsWith("- ")).map((line) => line.slice(2)),
      ...parseBoard(before.filter((line) => !line.startsWith("- "))),
      sheet,
      whys,
    };
  } catch (error) {
    throw new Error(`design “${id}”: ${error instanceof Error ? error.message : error}`, {
      cause: error,
    });
  }
}

export const parseDesigns = (text: string): Design[] =>
  text
    .split(/^# /m)
    .slice(1)
    .map((part) => parseDesign(part));
