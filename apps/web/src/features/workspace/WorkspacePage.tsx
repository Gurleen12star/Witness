import type { Workspace as WorkspaceData } from "@witness/content";
import { useEffect, useState } from "react";
import { Logo } from "@/components/layout/Logo";
import { pageHref } from "@/config/site";
import { defaultAuthConfig, type AuthConfig } from "@/features/auth/auth";
import { taskHref } from "@/features/dashboard/model";
import { withDeskCourses } from "./desk-id";
import { viewFromSearch } from "./progress";
import { LearnError, sourceFor, type LearnSource } from "./source";
import { Stopped } from "./Stopped";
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
    // Repo rounds have moved to a room of their own: an old link leads there.
    const task = new URLSearchParams(window.location.search).get("task");
    if (task && /^(?:fs|r)-/.test(task)) {
      window.location.replace(taskHref(task));
      return;
    }
    let live = true;
    sourceFor(config)
      .then(async (source) => {
        const [workspace] = await Promise.all([source.workspace(), source.notebook()]);
        return {
          source,
          workspace: await withDeskCourses(workspace, viewFromSearch(window.location.search)),
        };
      })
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
