import { PLACES } from "./covers.generated";

const SHEETS = import.meta.glob<string>("../../assets/covers/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const sheet = (name: string, theme: "light" | "dark") =>
  SHEETS[`../../assets/covers/${name}-${theme}.webp`] ?? "";

/**
 * The picture on a Visualization card: a real plot of the thing inside, drawn ahead of time by
 * scripts/covers. Many pictures share one sheet, and each theme has its own, so only one loads.
 */
export function Cover({ name, className = "" }: { name: string; className?: string }) {
  const place = PLACES[name];
  if (!place)
    return <span aria-hidden="true" className={`block aspect-video bg-surface ${className}`} />;
  const [from, column, row, columns, rows] = place;
  const spot = (index: number, count: number) => (count > 1 ? (index / (count - 1)) * 100 : 0);
  return (
    <span aria-hidden="true" className={`block aspect-video w-full overflow-hidden ${className}`}>
      {(["light", "dark"] as const).map((theme) => (
        <span
          key={theme}
          className={`cover-zoom size-full bg-no-repeat ${theme === "light" ? "block dark:hidden" : "hidden dark:block"}`}
          style={{
            backgroundImage: `url("${sheet(from, theme)}")`,
            backgroundSize: `${columns * 100}% ${rows * 100}%`,
            backgroundPosition: `${spot(column, columns)}% ${spot(row, rows)}%`,
          }}
        />
      ))}
    </span>
  );
}
