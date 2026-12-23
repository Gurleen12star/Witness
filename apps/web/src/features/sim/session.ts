import {
  EMPTY_BOARD,
  type AssistantChange,
  type Board,
  type CheckResult,
  type Files,
  type SimMode,
  type SimScore,
  type SimScreenId,
} from "@witness/shared";
import { useCallback, useEffect, useRef, useState } from "react";

/** Everything the student has done in one room, kept in this browser so a refresh loses nothing. */

export type SimEvent = {
  /** Seconds since the round began. */
  at: number;
  kind: "screen" | "client" | "prompt" | "keep" | "reject" | "run" | "board" | "defend" | "finish";
  text: string;
  /** The student's files at that moment, for the replay. */
  files?: Files;
};

export type ChatEntry =
  | { id: string; from: "you" | "ai"; text: string }
  | { id: string; from: "plan"; steps: string[] }
  | {
      id: string;
      from: "change";
      change: AssistantChange;
      state: "open" | "kept" | "rejected" | "stale";
    };

export type OwnCase = { id: string; label: string; code: string };

export type Finished = { score: SimScore; results: CheckResult[]; at: string; late: boolean };

export type Session = {
  v: 1;
  id: string;
  mode: SimMode;
  startedAt: number;
  /** Timed rounds end here, wherever the student is. */
  endsAt: number | null;
  screen: SimScreenId | "report";
  visited: string[];
  files: Files;
  board: Board;
  client: { from: "you" | "client"; text: string }[];
  facts: string[];
  tried: string[];
  chat: ChatEntry[];
  prompts: string[];
  plannedFirst: boolean;
  decisions: { id: string; kept: boolean; flawed: boolean }[];
  /** A change was kept and nothing has been run since. */
  untested: boolean;
  testedAfterKeeping: boolean;
  cases: OwnCase[];
  results: CheckResult[] | null;
  defence: Record<string, string>;
  proposal: Record<string, string>;
  events: SimEvent[];
  leaves: number;
  finished: Finished | null;
};

const keyFor = (id: string, mode: SimMode) => `witness-sim-${mode}-${id}`;
const EVENTS_KEPT = 160;

export function newSession(id: string, mode: SimMode, files: Files, minutes: number): Session {
  const now = Date.now();
  return {
    v: 1,
    id,
    mode,
    startedAt: now,
    endsAt: mode === "timed" ? now + minutes * 60_000 : null,
    screen: "question",
    visited: ["question"],
    files,
    board: EMPTY_BOARD,
    client: [],
    facts: [],
    tried: [],
    chat: [],
    prompts: [],
    plannedFirst: false,
    decisions: [],
    untested: false,
    testedAfterKeeping: false,
    cases: [],
    results: null,
    defence: {},
    proposal: {},
    events: [{ at: 0, kind: "screen", text: "Opened the question" }],
    leaves: 0,
    finished: null,
  };
}

export function savedSession(id: string, mode: SimMode): Session | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(keyFor(id, mode)) ?? "null");
    if (!value || typeof value !== "object") return null;
    const found = value as Partial<Session>;
    if (found.v !== 1 || found.id !== id || !found.files || !found.startedAt) return null;
    return { ...newSession(id, mode, found.files, 0), ...found } as Session;
  } catch {
    return null;
  }
}

export function saveSession(session: Session) {
  try {
    localStorage.setItem(keyFor(session.id, session.mode), JSON.stringify(session));
  } catch {
    // Storage is full or off: the round lasts for this visit.
  }
}

export function dropSession(id: string, mode: SimMode) {
  try {
    localStorage.removeItem(keyFor(id, mode));
  } catch {
    // Nothing to clear.
  }
}

/** The session as state, saved half a second after each change and when the page goes away. */
export function useSession(initial: Session) {
  const [session, setSession] = useState(initial);
  const latest = useRef(session);
  useEffect(() => {
    latest.current = session;
    const timer = window.setTimeout(() => saveSession(session), 500);
    return () => window.clearTimeout(timer);
  }, [session]);
  useEffect(() => {
    const flush = () => saveSession(latest.current);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  const update = useCallback(
    (change: (session: Session) => Partial<Session>, event?: Omit<SimEvent, "at">) =>
      setSession((current) => {
        const next = { ...current, ...change(current) };
        if (!event) return next;
        const at = Math.max(0, Math.round((Date.now() - current.startedAt) / 1000));
        return { ...next, events: [...current.events, { at, ...event }].slice(-EVENTS_KEPT) };
      }),
    [],
  );
  return [session, update] as const;
}
export type Update = ReturnType<typeof useSession>[1];

export const clock = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = String(whole % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

/** A short id that never repeats within a session. */
let counter = 0;
export const freshId = () => `${Date.now().toString(36)}${(counter++).toString(36)}`;
