import { clamp, fmt } from "../math";

/** The loss after each step, with the part already walked in orange. */
export function LossLine({ values, step }: { values: number[]; step: number }) {
  const top = Math.max(...values.filter(Number.isFinite), 1e-6);
  const place = (value: number, i: number) =>
    `${(i / Math.max(1, values.length - 1)) * 200},${58 - (clamp(value, 0, top) / top) * 52}`;
  return (
    <figure>
      <svg
        role="img"
        aria-label={`Loss after each step, now ${fmt(values[step] ?? 0, 3)}`}
        viewBox="-2 0 204 62"
        className="block w-full"
      >
        <path d="M0 58H200" stroke="var(--line-strong)" />
        <polyline
          points={values.map(place).join(" ")}
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="1.5"
        />
        <polyline
          points={values
            .slice(0, step + 1)
            .map(place)
            .join(" ")}
          fill="none"
          stroke="var(--signal)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
      <figcaption className="text-[0.75rem] text-muted">Loss after each step</figcaption>
    </figure>
  );
}
