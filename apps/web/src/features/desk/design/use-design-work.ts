import type { DesignSection } from "@witness/content/designs";
import { EMPTY_BOARD, type Board } from "@witness/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadBoard, storeBoard } from "@/features/workspace/blocks/board-store";
import { loadDesigns, NO_WORK, storeDesign, type DesignTry, type DesignWork } from "./design-store";

export const DESIGN_MINUTES = 45;
const TOTAL = DESIGN_MINUTES * 60;

/** When a timed round ends, kept for this tab: reloading the page doesn't give more time. */
const endKey = (id: string) => `witness-design-ends-${id}`;
function endOf(id: string): number {
  try {
    const kept = Number(sessionStorage.getItem(endKey(id)));
    if (kept > Date.now()) return kept;
    const ends = Date.now() + TOTAL * 1000;
    sessionStorage.setItem(endKey(id), String(ends));
    // A new round begins with an empty sheet.
    storeBoard(boardKey(id, true), EMPTY_BOARD);
    storeDesign(workKey(id, true), NO_WORK);
    return ends;
  } catch {
    return Date.now() + TOTAL * 1000;
  }
}
const boardKey = (id: string, timed: boolean) => `design-${id}${timed ? "-timed" : ""}`;
const workKey = (id: string, timed: boolean) => `${id}${timed ? "-timed" : ""}`;

/** The drawing, the sheet and the clock of one design problem, kept in this browser as you work. */
export function useDesignWork(id: string, timed: boolean) {
  const [ends] = useState(() => (timed ? endOf(id) : 0));
  const [board, setBoardState] = useState<Board>(() => loadBoard(boardKey(id, timed)));
  const [work, setWork] = useState<DesignWork>(() => loadDesigns()[workKey(id, timed)] ?? NO_WORK);
  const [tries, setTries] = useState<DesignTry[]>(() => loadDesigns()[id]?.tries ?? []);
  const [seconds, setSeconds] = useState(() =>
    timed ? Math.max(0, TOTAL - Math.ceil((ends - Date.now()) / 1000)) : 0,
  );
  const [running, setRunning] = useState(true);
  const started = useRef(0);
  useEffect(() => {
    if (!running) return;
    // From the time of day, not by counting: a sleeping tab doesn't stop the clock.
    started.current = Date.now() - seconds * 1000;
    const timer = window.setInterval(
      () => setSeconds(Math.floor((Date.now() - started.current) / 1000)),
      1000,
    );
    return () => window.clearInterval(timer);
    // The seconds so far are only read when the clock starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const setBoard = useCallback(
    (next: Board) => {
      setBoardState(next);
      storeBoard(boardKey(id, timed), next);
    },
    [id, timed],
  );
  const save = (next: DesignWork) => {
    setWork(next);
    storeDesign(workKey(id, timed), timed ? next : { ...next, tries });
  };
  return {
    board,
    setBoard,
    work,
    seconds,
    left: timed ? Math.max(0, TOTAL - seconds) : null,
    tries,
    write: (section: DesignSection, text: string) =>
      save({ ...work, sheet: { ...work.sheet, [section]: text } }),
    answer: (at: number, text: string) => {
      const whys = Array.from({ length: Math.max(at + 1, work.whys.length) }, (_, i) =>
        i === at ? text : (work.whys[i] ?? ""),
      );
      save({ ...work, whys });
    },
    /** Stops the clock and notes the result. */
    finish: (share: number) => {
      const used = timed ? Math.min(TOTAL, seconds) : seconds;
      const list = [...tries, { at: new Date().toISOString(), share, seconds: used, timed }];
      setTries(list);
      setRunning(false);
      storeDesign(id, { ...(timed ? (loadDesigns()[id] ?? NO_WORK) : work), tries: list });
      try {
        sessionStorage.removeItem(endKey(id));
      } catch {
        // Nothing was kept.
      }
    },
    goOn: () => setRunning(true),
    clear: () => {
      setBoard(EMPTY_BOARD);
      save(NO_WORK);
      setSeconds(0);
    },
  };
}
export type DesignDesk = ReturnType<typeof useDesignWork>;
