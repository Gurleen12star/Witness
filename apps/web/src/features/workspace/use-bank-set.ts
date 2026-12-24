import { AI_COURSES_INFO } from "@witness/shared";
import type { BankCard } from "@witness/content/bank";
import type { Workspace } from "@witness/content";
import { useEffect, useMemo, useState } from "react";
import { pageHref } from "@/config/site";
import type { PracticeSet } from "./PracticeNav";

const LEVELS = [
  ["easy", "Easy"],
  ["medium", "Medium"],
  ["hard", "Hard"],
] as const;

/** The problem-bank set an open problem belongs to: its subject's problems, easy ones first. */
export function useBankSet(
  taskId: string | null,
  progress: Workspace["progress"],
): PracticeSet | null {
  const [cards, setCards] = useState<{ bank: BankCard[]; placed: Set<string> } | null>(null);
  const wanted = taskId !== null;
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    Promise.all([import("@witness/content/bank"), import("./ai-courses")]).then(
      ([{ BANK_CARDS }, { AI_TASK_IDS }]) =>
        live && setCards({ bank: BANK_CARDS, placed: AI_TASK_IDS }),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [wanted]);
  return useMemo(() => {
    const course = cards?.bank.find((card) => card.id === taskId)?.course;
    if (!cards || !course) return null;
    // A module's own tasks are one list, the practice problems another, as on their pages.
    const task = cards.placed.has(taskId ?? "");
    const own = cards.bank.filter(
      (card) => card.course === course && cards.placed.has(card.id) === task,
    );
    return {
      courseId: course,
      title: AI_COURSES_INFO[course].title,
      problems: LEVELS.flatMap(([level, section]) =>
        own
          .filter((card) => card.difficulty === level)
          .map(({ id, title, difficulty }) => ({ id, title, difficulty, section })),
      ),
      status: progress.tasks,
      sections: LEVELS.map(([, section]) => section),
      href: pageHref("ai", {
        from: "learn",
        query: `?tab=${task ? "learn&course" : "practice&set"}=${course}`,
      }),
    };
  }, [cards, taskId, progress.tasks]);
}
