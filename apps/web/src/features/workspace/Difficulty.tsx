const DIFFICULTY_STYLE = {
  easy: "text-success",
  medium: "text-code-number",
  hard: "text-signal",
} as const;

/** Easy, medium or hard, in words and colour. */
export function Difficulty({ level }: { level: "easy" | "medium" | "hard" }) {
  return (
    <span className={`shrink-0 text-[0.6875rem] font-medium capitalize ${DIFFICULTY_STYLE[level]}`}>
      {level}
    </span>
  );
}
