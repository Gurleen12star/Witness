import { RichText } from "@/features/workspace/blocks/RichText";

/** One idea or part: there, or not yet. The reason shows only for what's missing. */
export function Found({ found, label, why }: { found: boolean; label: string; why?: string }) {
  return (
    <li className="flex min-w-0 gap-2.5 text-[0.875rem] leading-snug">
      <span
        aria-hidden="true"
        className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full text-[0.625rem] font-bold ${found ? "bg-success text-on-success" : "border-[1.5px] border-line-strong"}`}
      >
        {found ? "✓" : ""}
      </span>
      <span className="min-w-0 break-words">
        <span className="sr-only">{found ? "There: " : "Missing: "}</span>
        <RichText text={label} />
        {!found && why && <span className="block text-[0.8125rem] text-muted">{why}</span>}
      </span>
    </li>
  );
}
