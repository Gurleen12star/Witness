import type { Difficulty } from "@witness/shared";

export const LEVELS = ["easy", "medium", "hard"] as const satisfies readonly Difficulty[];
export const LEVEL_TONE: Record<Difficulty, string> = {
  easy: "text-success",
  medium: "text-[#b45309] dark:text-[#fbbf24]",
  hard: "text-[#dc2626] dark:text-[#f87171]",
};
export const LEVEL_NAME: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

/** "45 s", "12 min", "1 h 5 min". */
export function timeText(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${minutes / 60} h`;
}

export const dayText = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
