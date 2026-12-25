import { DESK_COURSES_INFO, type DeskCourseId, type Difficulty } from "@witness/shared";
import type { Workspace } from "@witness/content";
import { useEffect, useMemo, useState } from "react";
import { deskHref, trackOfCourse } from "@/features/desk/desk-home";
import type { PracticeSet } from "./PracticeNav";
import { currentSheet } from "./sheet-store";

const LEVELS = [
  ["easy", "Easy"],
  ["medium", "Medium"],
  ["hard", "Hard"],
] as const;

type Entry = { id: string; title: string; difficulty: Difficulty };
type Found = { course: DeskCourseId; title: string; query: string; own: Entry[]; sheet: boolean };

/** The list an open problem belongs to: the sheet it was opened from, or its subject's problems. */
async function setOf(taskId: string): Promise<Found | null> {
  const [{ BANK_CARDS }, { DESK_TASK_IDS }, foundry] = await Promise.all([
    import("@witness/content/bank"),
    import("./desk-courses"),
    import("@witness/content/foundry"),
  ]);
  const course =
    foundry.readFoundryId(taskId)?.course ?? BANK_CARDS.find((card) => card.id === taskId)?.course;
  if (!course) return null;
  const plan = foundry.sheetPlan(currentSheet() ?? "");
  if (plan) {
    const ids = await foundry.loadSheet(plan.id);
    if (ids.includes(taskId)) {
      const lists = await Promise.all(
        (Object.keys(plan.weights) as DeskCourseId[]).map(foundry.loadFoundryCards),
      );
      const byId = new Map(lists.flat().map((card) => [card.id, card]));
      return {
        course,
        title: plan.title,
        query: `?tab=practice&set=sheet-${plan.id}`,
        own: ids.flatMap((id) => byId.get(id) ?? []),
        sheet: true,
      };
    }
  }
  // A module's own tasks are one list, the practice problems another, as on their pages.
  const task = DESK_TASK_IDS.has(taskId);
  const cards: Entry[] = [
    ...BANK_CARDS.filter((card) => card.course === course),
    ...(await foundry.loadFoundryCards(course)),
  ];
  return {
    course,
    title: DESK_COURSES_INFO[course].title,
    query: `?tab=${task ? "learn&course" : "practice&set"}=${course}`,
    own: cards.filter((card) => DESK_TASK_IDS.has(card.id) === task),
    sheet: false,
  };
}

/** The set an open problem of the bank belongs to, easy ones first. */
export function useBankSet(
  taskId: string | null,
  progress: Workspace["progress"],
): PracticeSet | null {
  const [found, setFound] = useState<Found | null>(null);
  const known = found?.own.some((entry) => entry.id === taskId) ?? false;
  useEffect(() => {
    if (taskId === null || known) return;
    let live = true;
    setOf(taskId).then(
      (set) => live && setFound(set),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [taskId, known]);
  return useMemo(() => {
    if (!found || !known) return null;
    const entries = found.sheet
      ? found.own.map((entry) => ({ ...entry, section: "The sheet" }))
      : LEVELS.flatMap(([level, section]) =>
          found.own
            .filter((entry) => entry.difficulty === level)
            .map((entry) => ({ ...entry, section })),
        );
    return {
      courseId: found.course,
      title: found.title,
      problems: entries.map(({ id, title, difficulty, section }) => ({
        id,
        title,
        difficulty,
        section,
      })),
      status: progress.tasks,
      sections: found.sheet ? ["The sheet"] : LEVELS.map(([, section]) => section),
      href: deskHref(trackOfCourse(found.course), "learn", found.query),
    };
  }, [found, known, progress.tasks]);
}
