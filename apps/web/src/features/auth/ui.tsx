import type { ReactNode } from "react";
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

/** A round badge with a tick or an envelope, at the top of a result card. */
export function Badge({ kind }: { kind: "done" | "mail" | "problem" }) {
  const tone = kind === "problem" ? "bg-signal-soft text-signal" : "bg-success-soft text-success";
  return (
    <span className={`mx-auto flex size-12 items-center justify-center rounded-full ${tone}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none">
        {kind === "done" && (
          <path
            d="m5 12.5 4.5 4.5L19 7.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {kind === "mail" && (
          <>
            <rect
              x="3.5"
              y="5.5"
              width="17"
              height="13"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="m4.5 7 7.5 6 7.5-6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
        {kind === "problem" && (
          <path
            d="M12 7.5v6M12 16.5v.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        )}
      </svg>
    </span>
  );
}

/** After sign-up: the account exists once the link in the email is opened. */
export function CheckEmail({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  return (
    <div role="status" className="py-4 text-center">
      <Badge kind="mail" />
      <div className="mt-5">
        <HoverHeading as="h1" className="text-[1.5rem] leading-tight font-[650] tracking-[-0.02em]">
          Check your email
        </HoverHeading>
      </div>
      <p className="mx-auto mt-2 max-w-sm text-[0.9375rem] text-muted">
        We sent a link to <span className="font-medium break-all text-ink">{email}</span>. Open it
        within 24 hours to finish creating your account.
      </p>
      <div className="mx-auto mt-6 max-w-sm rounded-xl border border-line bg-surface p-4 text-left text-[0.875rem] leading-relaxed text-muted">
        <p className="font-medium text-ink">No email after a few minutes?</p>
        <p className="mt-1">
          Look in spam or promotions. If you already have an account with this email, we sent a note
          about logging in instead.
        </p>
      </div>
      <button
        type="button"
        onClick={onChangeEmail}
        className="mt-6 inline-flex h-11 items-center justify-center rounded-lg border border-line-strong px-5 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-surface"
      >
        Use a different email
      </button>
    </div>
  );
}

/** The white card the account pages are built on, always in the light theme. */
export function WhiteCard({ children }: { children: ReactNode }) {
  return (
    <div className="theme-light rounded-[1.25rem] bg-canvas p-6 text-ink shadow-[0_24px_60px_-30px_rgb(0_0_0/0.28),0_0_0_1px_rgb(0_0_0/0.08)] sm:p-9">
      {children}
    </div>
  );
}

/** The card's heading and the line under it. */
export function CardTitle({ title, lead }: { title: string; lead?: ReactNode }) {
  return (
    <>
      <HoverHeading
        as="h1"
        id="card-title"
        className="text-[1.625rem] leading-tight font-[650] tracking-[-0.02em]"
      >
        {title}
      </HoverHeading>
      {lead && <p className="mt-1.5 text-[0.9375rem] text-muted">{lead}</p>}
    </>
  );
}

/** A finished step (or one that couldn't be done): a badge, a heading, a line and one way on. */
export function ResultCard({
  kind,
  title,
  children,
  action,
}: {
  kind: "done" | "mail" | "problem";
  title: string;
  children: ReactNode;
  action?: { label: string; href: string };
}) {
  return (
    <div role={kind === "problem" ? "alert" : "status"} className="py-2 text-center">
      <Badge kind={kind} />
      <div className="mt-5">
        <HoverHeading as="h1" className="text-[1.5rem] leading-tight font-[650] tracking-[-0.02em]">
          {title}
        </HoverHeading>
      </div>
      <div className="mx-auto mt-2 max-w-sm text-[0.9375rem] text-muted">{children}</div>
      {action && (
        <a href={action.href} className={`mt-6 ${primaryButton}`}>
          {action.label}
        </a>
      )}
    </div>
  );
}

export const primaryButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85 disabled:cursor-progress disabled:bg-ink/70";
