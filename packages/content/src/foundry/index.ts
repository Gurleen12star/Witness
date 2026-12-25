import type { DeskCourseId, Difficulty, Task } from "@witness/shared";
import { CARD_FILES, COUNTS, ROW_FILES, SHEET_FILE, SHEET_SIZES } from "./data/load.js";
import { courseKey, foundryId, packOf, readFoundryId, taskOf, type FoundryCard } from "./public.js";

/** The foundry as the website reads it: a course's list, then a problem, each when it's needed. */
export { courseKey, readFoundryId, type FoundryCard };
export { SHEET_PLANS, sheetPlan, type SheetGroup, type SheetPlan } from "./sheets.js";
export { SHEET_SIZES };
export const FOUNDRY_COUNTS = COUNTS;

/** The problems of a sheet, in order. */
export const loadSheet = async (id: string): Promise<string[]> =>
  (await SHEET_FILE()).default[id] ?? [];

const LEVEL: Record<string, Difficulty> = { e: "easy", m: "medium", h: "hard" };
const lists = new Map<DeskCourseId, Promise<FoundryCard[]>>();

/** Every foundry problem of a course as a list shows it, easy to hard within each module. */
export function loadFoundryCards(course: DeskCourseId): Promise<FoundryCard[]> {
  const ready = lists.get(course);
  if (ready) return ready;
  const file = CARD_FILES[course];
  const list = file
    ? file().then(({ default: text }) => {
        // `=pattern` opens a group; every line after it is one problem of that pattern.
        let pattern = "";
        return text.split("\n").flatMap((line): FoundryCard[] => {
          if (line.startsWith("=")) {
            pattern = line.slice(1);
            return [];
          }
          const [level = "e", slug = "", title = "", tags = ""] = line.split("|");
          return [
            {
              id: foundryId(course, slug),
              title,
              course,
              difficulty: LEVEL[level] ?? "easy",
              tags: tags.split(","),
              pattern,
            },
          ];
        });
      })
    : Promise.resolve([]);
  lists.set(course, list);
  // A failed download is tried again the next time.
  list.catch(() => lists.delete(course));
  return list;
}

/** One problem without its hidden tests. */
export async function loadFoundryTask(id: string): Promise<Task | undefined> {
  const at = readFoundryId(id);
  const files = at && ROW_FILES[at.course];
  const file = files?.[packOf(at?.slug ?? "", files.length)];
  const row = file && (await file()).default.find(({ slug }) => slug === at?.slug);
  return row && taskOf(id, row);
}
