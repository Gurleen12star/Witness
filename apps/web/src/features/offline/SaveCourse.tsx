import { useState } from "react";
import { defaultAuthConfig } from "@/features/auth/auth";
import { quietButton } from "@/features/desk/styles";
import { sourceFor } from "@/features/workspace/source";
import { saveCourse, useOfflineReady, useOnline, useSavedCourses } from "@/lib/offline";

/** Saves a course on this device, to read without internet. Nothing shows where that can't be. */
export function SaveCourse({
  id,
  title,
  lessons,
}: {
  id: string;
  title: string;
  lessons: readonly string[];
}) {
  const ready = useOfflineReady();
  const online = useOnline();
  const saved = useSavedCourses()[id];
  const [share, setShare] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  if (!ready || !lessons.length) return null;
  const start = async () => {
    setShare(0);
    setFailed(false);
    try {
      const source = await sourceFor(defaultAuthConfig);
      // The page opens with the workspace, so its answer is kept too.
      await source.workspace().catch(() => null);
      await saveCourse({ id, title, lessons }, (lesson) => source.lesson(lesson), setShare);
    } catch {
      setFailed(true);
    } finally {
      setShare(null);
    }
  };
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <button
        type="button"
        className={quietButton}
        disabled={share !== null || (!online && !saved)}
        onClick={() => void start()}
      >
        {share !== null
          ? `Saving ${String(Math.round(share * 100))}%`
          : saved
            ? "Save again"
            : "Save for offline"}
      </button>
      <span role="status" className="text-[0.8125rem] text-muted empty:hidden">
        {failed
          ? "It wasn't saved. Check your connection."
          : saved && share === null
            ? "On this device. It opens without internet."
            : ""}
      </span>
    </span>
  );
}
