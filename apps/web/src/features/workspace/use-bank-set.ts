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
  const [cards, setCards] = useState<BankCard[] | null>(null);
  const wanted = taskId !== null;
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    import("@witness/content/bank").then(
      ({ BANK_CARDS }) => live && setCards(BANK_CARDS),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [wanted]);
  return useMemo(() => {
    const course = cards?.find((card) => card.id === taskId)?.course;
    if (!cards || !course) return null;
    return {
      courseId: course,
      title: AI_COURSES_INFO[course].title,
      problems: LEVELS.flatMap(([level, section]) =>
        cards
          .filter((card) => card.course === course && card.difficulty === level)
          .map(({ id, title, difficulty }) => ({ id, title, difficulty, section })),
      ),
      status: progress.tasks,
      sections: LEVELS.map(([, section]) => section),
      href: pageHref("ai", { from: "learn", query: "?tab=practice" }),
    };
  }, [cards, taskId, progress.tasks]);
}
