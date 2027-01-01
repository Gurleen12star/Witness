import type { ReactNode } from "react";
import { pageHref } from "@/config/site";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { LearnError } from "@/features/workspace/call";
import { problemText } from "./shared";

const logIn = pageHref("auth", { from: "campus", query: "?mode=login" });
export function Loading() {
  return (
    <div role="status" className="h-80 animate-pulse rounded-2xl bg-surface">
      <span className="sr-only">Opening…</span>
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-signal/40 bg-signal-soft px-4 py-3">
      {children}
    </p>
  );
}

/** What a failed answer leads to: logging in, or trying again. */
export function Failure({ error, onAgain }: { error: unknown; onAgain: () => void }) {
  if (error instanceof LearnError && error.kind === "signed-out")
    return (
      <div className="max-w-[40rem] rounded-2xl border border-line bg-canvas p-5 sm:p-6">
        <h1 className="text-[1.25rem] font-semibold">Log In First</h1>
        <p className="mt-2 text-[0.9375rem] text-muted">
          Log in or make a free account, then open this page again. A student joins with the same
          link or code.
        </p>
        <a href={logIn} className={`${primaryButton} mt-4`}>
          Log in
        </a>
      </div>
    );
  return (
    <div className="grid max-w-[40rem] justify-items-start gap-3">
      <Notice>{problemText(error)}</Notice>
      <button type="button" className={quietButton} onClick={onAgain}>
        Try again
      </button>
    </div>
  );
}
