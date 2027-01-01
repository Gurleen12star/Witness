import {
  freshWork,
  PAIR_MINUTES,
  type PairRound,
  type PairTest,
  type PairWork,
} from "@witness/content/pair";
import { useCallback, useEffect, useRef, useState } from "react";
import { readNote, writeNote } from "@/lib/notebook";

export type PairStage = "read" | "build" | "explain";
export type PairChat =
  | { id: string; from: "you" | "assistant"; text: string }
  | { id: string; from: "offer"; step: number; offer: number; state: "open" | "kept" | "sent" };

export type PairSession = {
  id: string;
  endsAt: number;
  stage: PairStage;
  answers: (number | null)[];
  code: string;
  step: number;
  works: PairWork[];
  own: PairTest[][];
  chat: PairChat[];
  explain: string;
};

export type PairBest = { score: number; at: string; tries: number };

const RESULTS = "witness-pair";
const openKey = (id: string) => `witness-pair-open-${id}`;

export const newSession = (round: PairRound): PairSession => ({
  id: round.id,
  endsAt: Date.now() + PAIR_MINUTES * 60_000,
  stage: "read",
  answers: round.read.map(() => null),
  code: round.code,
  step: 0,
  works: round.steps.map(freshWork),
  own: round.steps.map(() => []),
  chat: [],
  explain: "",
});

/** A round that was left open, as long as its time isn't up by more than a day. */
export function savedSession(round: PairRound): PairSession | null {
  try {
    const value = JSON.parse(
      localStorage.getItem(openKey(round.id)) ?? "null",
    ) as PairSession | null;
    return value &&
      value.id === round.id &&
      value.works?.length === round.steps.length &&
      value.own?.length === round.steps.length &&
      value.answers?.length === round.read.length &&
      typeof value.code === "string" &&
      Array.isArray(value.chat) &&
      Date.now() - value.endsAt < 86_400_000
      ? value
      : null;
  } catch {
    return null;
  }
}
const save = (session: PairSession) => {
  try {
    localStorage.setItem(openKey(session.id), JSON.stringify(session));
  } catch {
    // Storage is off or full: the round goes on, and can't be continued after a reload.
  }
};
export const dropSession = (id: string) => {
  try {
    localStorage.removeItem(openKey(id));
  } catch {
    // Nothing to clear.
  }
};

/** The round as state, kept in this browser so that a reload loses nothing. */
export function usePairSession(initial: PairSession) {
  const [session, setSession] = useState(initial);
  const latest = useRef(session);
  const over = useRef(false);
  useEffect(() => {
    latest.current = session;
    const timer = window.setTimeout(() => {
      if (!over.current) save(session);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [session]);
  useEffect(() => {
    const flush = () => {
      if (!over.current) save(latest.current);
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);
  const update = useCallback(
    (change: (now: PairSession) => Partial<PairSession>) =>
      setSession((now) => ({ ...now, ...change(now) })),
    [],
  );
  /** Nothing is saved any more: the round has been handed in. */
  const finish = useCallback(() => {
    over.current = true;
    dropSession(latest.current.id);
  }, []);
  return { session, update, finish };
}

export function pairResults(): Record<string, PairBest> {
  try {
    const value: unknown = JSON.parse(readNote(RESULTS) ?? "{}");
    if (!value || typeof value !== "object") return {};
    return Object.fromEntries(
      Object.entries(value as Record<string, Partial<PairBest>>).filter(
        (entry): entry is [string, PairBest] =>
          typeof entry[1]?.score === "number" && typeof entry[1].tries === "number",
      ),
    );
  } catch {
    return {};
  }
}
export function keepPair(id: string, score: number) {
  const all = pairResults();
  const before = all[id];
  writeNote(
    RESULTS,
    JSON.stringify({
      ...all,
      [id]: {
        score: Math.max(score, before?.score ?? 0),
        at: new Date().toISOString(),
        tries: (before?.tries ?? 0) + 1,
      },
    }),
  );
}
