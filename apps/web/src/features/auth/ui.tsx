import { HoverHeading } from "@/components/effects/HoverHeading";
import { links } from "@/config/site";
import type { Notice } from "./modes";

/** Underlined text link inside the white account card. */
export const cardLink =
  "font-medium text-ink underline decoration-line-strong underline-offset-2 transition-colors hover:decoration-ink";

export function NoticeBox({ notice }: { notice: Notice }) {
  return (
    <div
      role={notice.tone === "error" ? "alert" : "status"}
      className={`rounded-lg border px-3.5 py-3 text-[0.875rem] leading-relaxed ${
        notice.tone === "error"
          ? "border-signal/40 bg-signal-soft text-ink"
          : "border-line bg-surface text-ink"
      }`}
    >
      {notice.message}
      {notice.demo && (
        <>
          {" "}
          <a
            href={links.homeFromAccount("#tracks")}
            className="font-medium underline decoration-line-strong underline-offset-2 hover:decoration-ink"
          >
            Try the demo meanwhile
          </a>
          .
        </>
      )}
    </div>
  );
}

export function Waitlisted({ name, email }: { name: string; email: string }) {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return (
    <div role="status" className="py-4 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none">
          <path
            d="m5 12.5 4.5 4.5L19 7.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <div className="mt-5">
        <HoverHeading as="h1" className="text-[1.5rem] leading-tight font-[650] tracking-[-0.02em]">
          {`You're on the list${first ? `, ${first}` : ""}.`}
        </HoverHeading>
      </div>
      <p className="mx-auto mt-2 max-w-xs text-[0.9375rem] text-muted">
        Witness accounts open in batches. We'll email {email.trim()} when yours is ready.
      </p>
      <a
        href={links.homeFromAccount("#tracks")}
        className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
      >
        Try the demo meanwhile
      </a>
    </div>
  );
}

export function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 animate-spin" fill="none">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
