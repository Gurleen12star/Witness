import type { Workspace as WorkspaceData } from "@witness/content";
import { useEffect, useState } from "react";
import { Logo } from "@/components/layout/Logo";
import { pageHref } from "@/config/site";
import { defaultAuthConfig, type AuthConfig } from "@/features/auth/auth";
import { LearnError, sourceFor, type LearnSource } from "./source";
import { Workspace } from "./Workspace";
import { WittyOrb } from "./coach/WittyOrb";

type State =
  | { name: "loading" }
  | { name: "ready"; source: LearnSource; workspace: WorkspaceData }
  | { name: "stopped"; error: LearnError };

/**
 * The learning workspace, at /learn/. The page is prerendered as a loading screen; the student's
 * workspace loads in the browser, since it's theirs alone.
 */
export function WorkspacePage({ config = defaultAuthConfig }: { config?: AuthConfig }) {
  const [state, setState] = useState<State>({ name: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    sourceFor(config)
      .then(async (source) => ({ source, workspace: await source.workspace() }))
      .then(({ source, workspace }) => {
        if (live) setState({ name: "ready", source, workspace });
      })
      .catch((error: unknown) => {
        if (!live) return;
        setState({
          name: "stopped",
          error:
            error instanceof LearnError
              ? error
              : new LearnError("failed", "The workspace didn't load."),
        });
      });
    return () => {
      live = false;
    };
  }, [config, attempt]);

  if (state.name === "ready") return <Workspace source={state.source} initial={state.workspace} />;
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="flex h-14 items-center border-b border-line px-4">
        <Logo href={pageHref("home", { from: "learn" })} />
      </header>
      <main id="main" className="grid flex-1 place-items-center px-4 py-10">
        {state.name === "loading" ? (
          <div className="flex flex-col items-center gap-4 text-center" aria-live="polite">
            <WittyOrb mood="thinking" size={120} />
            <p className="text-[0.9375rem] text-muted">Opening your workspace…</p>
          </div>
        ) : (
          <Stopped
            error={state.error}
            onRetry={() => {
              setState({ name: "loading" });
              setAttempt((value) => value + 1);
            }}
          />
        )}
      </main>
    </div>
  );
}

function Stopped({ error, onRetry }: { error: LearnError; onRetry: () => void }) {
  const action =
    error.kind === "signed-out"
      ? { href: pageHref("auth", { from: "learn", query: "?mode=login" }), label: "Log in" }
      : error.kind === "needs-plan"
        ? { href: pageHref("start", { from: "learn" }), label: "Set up my plan" }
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
