import { addDays, dayOf } from "@witness/content";
import { pageMeta, type PageId } from "@/config/site";
import { readNote, writeNote } from "@/lib/notebook";

/**
 * Revision: what a student got wrong comes back after 1, 3, 7 and 21 days. Four right answers in a
 * row and it's learned; a wrong one starts again. The question is kept with the card, so a session
 * opens at once and works offline.
 */
export const GAPS = [1, 3, 7, 21] as const;
/** Questions in one sitting: about ten minutes. */
export const SITTING = 10;
const KEY = "witness-revision";
const MOST = 250;

type Base = {
  /** How many right answers in a row, each after a longer pause. */
  step: number;
  /** The day it comes back. */
  due: string;
  misses: number;
  /** When it was last answered. */
  at: string;
  done?: boolean;
  /** Where it was learned. */
  page: PageId;
  query: string;
};
export type QuestionCard = Base & {
  kind: "question";
  q: string;
  o: string[];
  a: number;
  w: string;
};
export type TaskCard = Base & { kind: "task"; title: string };
export type Card = QuestionCard | TaskCard;
export type Revision = {
  cards: Record<string, Card>;
  /** Cards answered on each day. */
  days: Record<string, number>;
};

const isCard = (value: unknown): value is Card => {
  if (!value || typeof value !== "object") return false;
  const card = value as Partial<Omit<QuestionCard, "kind">> & { kind?: string; title?: unknown };
  const sound =
    typeof card.due === "string" &&
    typeof card.step === "number" &&
    typeof card.misses === "number" &&
    typeof card.page === "string" &&
    card.page in pageMeta &&
    typeof card.query === "string";
  if (!sound) return false;
  if (card.kind === "task") return typeof card.title === "string";
  return (
    card.kind === "question" &&
    typeof card.q === "string" &&
    Array.isArray(card.o) &&
    typeof card.a === "number" &&
    typeof card.w === "string" &&
    card.a < card.o.length
  );
};

export function readRevision(raw: string | null): Revision {
  try {
    const value = JSON.parse(raw ?? "{}") as Partial<Revision> | null;
    const cards = Object.entries(value?.cards ?? {}).filter((entry): entry is [string, Card] =>
      isCard(entry[1]),
    );
    const days = Object.entries(value?.days ?? {}).filter(
      (entry): entry is [string, number] => typeof entry[1] === "number",
    );
    return { cards: Object.fromEntries(cards), days: Object.fromEntries(days) };
  } catch {
    return { cards: {}, days: {} };
  }
}
export const loadRevision = (): Revision => readRevision(readNote(KEY));

const today = () => dayOf(new Date());
function save(revision: Revision): Revision {
  const entries = Object.entries(revision.cards);
  // The notebook has a size: what's learned goes first, then what's known best.
  const kept =
    entries.length <= MOST
      ? entries
      : entries
          .sort(
            ([, a], [, b]) => Number(a.done ?? false) - Number(b.done ?? false) || a.step - b.step,
          )
          .slice(0, MOST);
  const since = addDays(today(), -60);
  const next: Revision = {
    cards: Object.fromEntries(kept),
    days: Object.fromEntries(Object.entries(revision.days).filter(([day]) => day >= since)),
  };
  writeNote(KEY, JSON.stringify(next));
  return next;
}

/** This page and what's open on it, as a place to come back to. */
export function placeNow(): { page: PageId; query: string } {
  const parts = window.location.pathname
    .replace(/index\.html$/, "")
    .split("/")
    .filter(Boolean);
  const last = parts.at(-1) ?? "";
  const page = (last in pageMeta ? last : "dashboard") as PageId;
  return { page, query: window.location.search.slice(0, 300) };
}

export type Missed = {
  id: string;
  question: string;
  options: string[];
  answer: number;
  why: string;
};

/** A question was answered wrongly: it comes back tomorrow. */
export function rememberQuestion({ id, question, options, answer, why }: Missed) {
  const revision = loadRevision();
  const before = revision.cards[id];
  // One sitting with three wrong tries is one miss.
  const same = before && !before.done && before.step === 0 && before.at.slice(0, 10) === today();
  save({
    ...revision,
    cards: {
      ...revision.cards,
      [id]: {
        kind: "question",
        q: question,
        o: options,
        a: answer,
        w: why,
        step: 0,
        due: addDays(today(), GAPS[0]),
        misses: (before?.misses ?? 0) + (same ? 0 : 1),
        at: `${today()}T00:00`,
        ...placeNow(),
      },
    },
  });
}

/** A task that needed several tries comes back as well, to be solved once more from nothing. */
export function rememberTask(id: string, title: string, passed: boolean) {
  const revision = loadRevision();
  const before = revision.cards[id];
  if (passed) {
    if (before && !before.done && before.due <= addDays(today(), 1)) answerCard(id, true);
    return;
  }
  if (before && before.at.slice(0, 10) === today()) return;
  save({
    ...revision,
    cards: {
      ...revision.cards,
      [id]: {
        kind: "task",
        title,
        step: 0,
        due: addDays(today(), GAPS[0]),
        misses: (before?.misses ?? 0) + 1,
        at: `${today()}T00:00`,
        ...placeNow(),
      },
    },
  });
}

/** Notes an answer in a revision sitting, and plans the next time. */
export function answerCard(id: string, right: boolean): Revision {
  const revision = loadRevision();
  const card = revision.cards[id];
  if (!card) return revision;
  const step = right ? card.step + 1 : 0;
  const done = step >= GAPS.length;
  const next: Card = {
    ...card,
    step,
    done,
    misses: card.misses + (right ? 0 : 1),
    at: `${today()}T00:00`,
    due: addDays(today(), GAPS[Math.min(step, GAPS.length - 1)] ?? 1),
  };
  return save({
    cards: { ...revision.cards, [id]: next },
    days: { ...revision.days, [today()]: (revision.days[today()] ?? 0) + 1 },
  });
}
export function dropCard(id: string): Revision {
  const revision = loadRevision();
  const card = revision.cards[id];
  // Kept as learned, or another device would bring it back.
  return card
    ? save({ ...revision, cards: { ...revision.cards, [id]: { ...card, done: true } } })
    : revision;
}

export type Due = { id: string; card: Card };
const open = (revision: Revision): Due[] =>
  Object.entries(revision.cards).flatMap(([id, card]) => (card.done ? [] : [{ id, card }]));

/** What's due, the oldest first and then what was missed most. */
export const dueNow = (revision: Revision, day = today()): Due[] =>
  open(revision)
    .filter(({ card }) => card.due <= day)
    .sort((a, b) => a.card.due.localeCompare(b.card.due) || b.card.misses - a.card.misses);

/** How many come back on each of the next days, today's with everything that's late. */
export function comingDays(
  revision: Revision,
  days = 7,
  day = today(),
): { day: string; count: number }[] {
  const cards = open(revision);
  return Array.from({ length: days }, (_, i) => {
    const on = addDays(day, i);
    return {
      day: on,
      count: cards.filter(({ card }) => (i === 0 ? card.due <= on : card.due === on)).length,
    };
  });
}

export const learnedCount = (revision: Revision) =>
  Object.values(revision.cards).filter((card) => card.done).length;
