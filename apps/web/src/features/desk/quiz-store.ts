/** Timed quizzes a student has taken, by set: kept in this browser, the newest last. */
export type QuizNote = { at: string; right: number; of: number; seconds: number };
export type QuizNotes = Record<string, QuizNote[]>;

const KEY = "witness-quizzes";
/** Attempts kept for each set: enough for a line that shows a trend. */
const KEEP = 20;
const isCount = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0;

export function readQuizzes(raw: string | null): QuizNotes {
  try {
    const value: unknown = JSON.parse(raw ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).flatMap(([set, list]) => {
        const notes = (Array.isArray(list) ? list : []).filter(
          (note: Partial<QuizNote> | null): note is QuizNote =>
            Boolean(note) &&
            typeof note?.at === "string" &&
            isCount(note.right) &&
            isCount(note.of) &&
            isCount(note.seconds) &&
            note.of > 0 &&
            note.right <= note.of,
        );
        return notes.length ? [[set, notes]] : [];
      }),
    );
  } catch {
    return {};
  }
}
export function loadQuizzes(): QuizNotes {
  try {
    return readQuizzes(localStorage.getItem(KEY));
  } catch {
    return {};
  }
}
export function noteQuiz(set: string, note: QuizNote): QuizNotes {
  const notes = loadQuizzes();
  const next = { ...notes, [set]: [...(notes[set] ?? []), note].slice(-KEEP) };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Kept for this visit only.
  }
  return next;
}
