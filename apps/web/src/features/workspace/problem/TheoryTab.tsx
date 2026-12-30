import type { PublicTask } from "@witness/content";
import type { Files, Lesson } from "@witness/shared";
import { useEffect, useMemo, useState } from "react";
import { LessonBlocks } from "../blocks/LessonBlocks";
import type { LearnSource } from "../source";
import { theoryFor } from "./theory";

/** The chapter behind a problem, to read without leaving it. */
export default function TheoryTab({
  task,
  source,
  onTry,
}: {
  task: PublicTask;
  source: LearnSource;
  onTry: (files: Files) => void;
}) {
  const { chapters, first } = useMemo(() => theoryFor(task), [task]);
  const [at, setAt] = useState(first);
  const [lesson, setLesson] = useState<Lesson | null | "failed">(null);
  const [answered, setAnswered] = useState<Set<string>>(new Set());
  const id = chapters[at]?.lesson;
  useEffect(() => {
    if (!id) return;
    let live = true;
    source.lesson(id).then(
      (found) => live && setLesson(found),
      () => live && setLesson("failed"),
    );
    return () => {
      live = false;
    };
  }, [id, source]);
  if (!id)
    return (
      <p className="text-[0.9375rem] text-muted">There&apos;s no chapter for this problem yet.</p>
    );
  return (
    <div className="grid min-w-0 gap-5">
      <label className="grid gap-1.5 text-[0.8125rem] font-medium text-muted">
        Chapter
        <select
          value={at}
          onChange={(event) => {
            setLesson(null);
            setAt(Number(event.currentTarget.value));
          }}
          className="h-10 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] text-ink"
        >
          {chapters.map((chapter, i) => (
            <option key={chapter.lesson} value={i}>
              {chapter.module}
            </option>
          ))}
        </select>
      </label>
      {lesson === "failed" ? (
        <p className="text-[0.9375rem] text-muted">The chapter didn&apos;t load. Try again.</p>
      ) : lesson ? (
        <article className="min-w-0">
          <h2 className="mb-4 text-[1.375rem] leading-tight font-semibold tracking-[-0.01em]">
            {lesson.title}
          </h2>
          <LessonBlocks
            blocks={lesson.blocks}
            answered={answered}
            onAnswered={(check) => setAnswered((set) => new Set(set).add(check))}
            onTry={onTry}
            inlinePython={/^ai-/.test(lesson.id)}
            serverRun={source.local ? undefined : (files) => source.snippet("python", files)}
          />
        </article>
      ) : (
        <div role="status" className="grid gap-3">
          <span className="sr-only">Opening the chapter…</span>
          <div className="h-7 w-2/3 animate-pulse rounded bg-surface" />
          <div className="h-32 animate-pulse rounded-xl bg-surface" />
        </div>
      )}
    </div>
  );
}
