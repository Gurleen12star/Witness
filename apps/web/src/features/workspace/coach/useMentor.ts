import type { CoachRun } from "@witness/content";
import type { Files, WatchSignal } from "@witness/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LearnSource } from "../source";

/** How long without a keystroke before Witty looks, and how often it may look at most. */
export const IDLE_SECONDS = 45;
const MIN_GAP_MS = 60_000;

type Nudge = { id: string; text: string };

/**
 * Witty as a mentor beside the student: it notices when they've stopped typing for a while, or a
 * run has failed, and asks the API (a language model, or the built-in checker) whether to say
 * something about the code so far. It looks at most once a minute, never twice at the same code,
 * and never during a test. `check` asks straight away: "is my code right so far?".
 */
export function useMentor({
  source,
  refId,
  enabled,
  files,
  activeFile,
  cursorLine,
  run,
}: {
  source: LearnSource;
  refId: string | null;
  enabled: boolean;
  files: Files;
  activeFile: string;
  cursorLine: number;
  run: CoachRun | null;
}) {
  const [nudge, setNudge] = useState<Nudge | null>(null);
  const lastEdit = useRef(0);
  const lastLook = useRef(0);
  const lookedAt = useRef<string>("");
  const busy = useRef(false);
  const latest = useRef({ files, activeFile, cursorLine, run, refId });
  const signature = JSON.stringify(files);

  useEffect(() => {
    latest.current = { files, activeFile, cursorLine, run, refId };
  });

  // Every change of the code restarts the quiet time.
  useEffect(() => {
    lastEdit.current = Date.now();
  }, [signature]);

  // A new task or lesson starts fresh.
  useEffect(() => {
    lookedAt.current = "";
    lastLook.current = 0;
  }, [refId]);

  const look = useCallback(
    async (signal: WatchSignal, always: boolean) => {
      const now = latest.current;
      if (!now.refId || busy.current) return;
      const code = JSON.stringify(now.files);
      busy.current = true;
      lastLook.current = Date.now();
      lookedAt.current = code;
      try {
        const reply = await source.coach.watch({
          refId: now.refId,
          files: now.files,
          activeFile: now.activeFile,
          cursorLine: now.cursorLine,
          run: now.run,
          signal,
          idleSeconds: Math.round((Date.now() - lastEdit.current) / 1000),
        });
        if ((reply.speak || always) && reply.text)
          setNudge({ id: `${Date.now()}`, text: reply.text });
      } catch {
        // Watching is a nicety: a failed look says nothing.
      } finally {
        busy.current = false;
      }
    },
    [source],
  );

  // Quiet for a while, on code it hasn't seen: take a look.
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      const idle = (Date.now() - lastEdit.current) / 1000;
      const code = JSON.stringify(latest.current.files);
      if (
        idle >= IDLE_SECONDS &&
        code !== lookedAt.current &&
        Date.now() - lastLook.current >= MIN_GAP_MS &&
        !document.hidden
      )
        void look("idle", false);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [enabled, look]);

  // A run that didn't pass: Witty says what it sees, once per run.
  const seenRun = useRef<CoachRun | null>(null);
  useEffect(() => {
    if (!enabled || !run || run === seenRun.current) return;
    seenRun.current = run;
    if (run.passed < run.total || run.errors.length > 0) void look("run", false);
  }, [enabled, run, look]);

  const check = useCallback(() => void look("check", true), [look]);
  return { nudge, check };
}
