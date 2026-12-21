import { WittyOrb } from "./coach/WittyOrb";
import { pageHref } from "@/config/site";
import type { LearnError } from "./source";

/** Why a signed-in page didn't load, and what to do: log in, set up a plan, or try again. */
export function Stopped({
  error,
  onRetry,
  from = "learn",
}: {
  error: LearnError;
  onRetry: () => void;
  from?: "learn" | "dashboard" | "ai";
}) {
  const action =
    error.kind === "signed-out"
      ? { href: pageHref("auth", { from, query: "?mode=login" }), label: "Log in" }
      : error.kind === "needs-plan"
        ? { href: pageHref("start", { from }), label: "Set up my plan" }
        : null;
  return (
    <div
      role="alert"
      className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 text-center"
    >
      <div className="flex justify-center">
        <WittyOrb
          mood={error.kind === "offline" || error.kind === "failed" ? "off" : "idle"}
          size={64}
        />
      </div>
      <h1 className="mt-4 text-[1.25rem] font-semibold">
        {error.kind === "signed-out"
          ? "Log in to keep learning"
          : error.kind === "needs-plan"
            ? "Set up your plan first"
            : "The workspace didn't open"}
      </h1>
      <p className="mt-1 text-[0.9375rem] text-muted">{error.message}</p>
      <div className="mt-5 flex justify-center">
        {action ? (
          <a
            href={action.href}
            className="inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas hover:bg-ink/85"
          >
            {action.label}
          </a>
        ) : (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas hover:bg-ink/85"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
