/** Class names the AI views share. */
export const DIFFICULTY_TONE = {
  easy: "text-success",
  medium: "text-signal",
  hard: "text-[var(--code-keyword)]",
} as const;
export const primaryButton =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-[0.875rem] font-semibold whitespace-nowrap text-canvas transition-[transform,background-color] hover:bg-ink/85 active:scale-[0.98] disabled:opacity-60";
export const quietButton =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line-strong bg-canvas px-4 text-[0.875rem] font-medium whitespace-nowrap text-ink transition-colors hover:border-ink disabled:opacity-60";
export const card =
  "ai-lift min-w-0 rounded-2xl border border-line bg-canvas p-4 hover:border-line-strong sm:p-5";
