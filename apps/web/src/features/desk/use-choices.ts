import type { CourseQuestion } from "@witness/content/questions";
import type { DeskCourseId } from "@witness/shared";
import { useEffect, useState } from "react";
import { codeFor } from "./problems";

export type Choice = CourseQuestion & { code: string };

/** The questions of a course that a clock can mark: those with options to choose from. */
export function useChoices(id: DeskCourseId): { list: Choice[] | null; failed: boolean } {
  const [state, setState] = useState<{ list: Choice[] | null; failed: boolean }>({
    list: null,
    failed: false,
  });
  useEffect(() => {
    let live = true;
    import("@witness/content/questions")
      .then(({ courseQuestions }) => courseQuestions(id))
      .then(
        (all) =>
          live &&
          setState({
            list: all
              .map((q, at) => ({ ...q, code: codeFor(id, "Q", at + 1) }))
              .filter((q) => q.block.type === "check"),
            failed: false,
          }),
        () => live && setState({ list: null, failed: true }),
      );
    return () => {
      live = false;
    };
  }, [id]);
  return state;
}
