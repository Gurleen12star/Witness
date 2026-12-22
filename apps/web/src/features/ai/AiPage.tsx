import type { AiTrackState } from "@witness/content";
import { isAiTrack, readAiAnswers, type AiDraft, type AiTrackId } from "@witness/shared";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Logo } from "@/components/layout/Logo";
import { pageHref } from "@/config/site";
import { defaultAuthConfig, type AuthConfig } from "@/features/auth/auth";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import { LearnError, sourceFor, type LearnSource } from "@/features/workspace/source";
import { Stopped } from "@/features/workspace/Stopped";
import { AiShell } from "./AiShell";
import { HomeTab } from "./HomeTab";
import { routeFromSearch, searchFor, storeTrack, storedTrack, type AiRoute } from "./model";
import { Onboarding } from "./Onboarding";
import { RoadmapReveal } from "./RoadmapReveal";

const LearnTab = lazy(() => import("./LearnTab").then((m) => ({ default: m.LearnTab })));
const LessonView = lazy(() => import("./LessonView").then((m) => ({ default: m.LessonView })));
const ProblemRoom = lazy(() => import("./ProblemRoom").then((m) => ({ default: m.ProblemRoom })));
const PracticeTab = lazy(() => import("./PracticeTab").then((m) => ({ default: m.PracticeTab })));
const RoadmapsTab = lazy(() => import("./RoadmapsTab").then((m) => ({ default: m.RoadmapsTab })));
const ProjectView = lazy(() => import("./ProjectView").then((m) => ({ default: m.ProjectView })));
const ProgressTab = lazy(() => import("./ProgressTab").then((m) => ({ default: m.ProgressTab })));
const ProfileTab = lazy(() => import("./ProfileTab").then((m) => ({ default: m.ProfileTab })));
const InterviewTab = lazy(() =>
  import("./InterviewTab").then((m) => ({ default: m.InterviewTab })),
);

/** Fetches every view's code once the page is idle, so switching never waits on the network. */
function preload() {
  const load = () => {
    void import("./LearnTab");
    void import("./LessonView");
    void import("./ProblemRoom");
    void import("./PracticeTab");
    void import("./RoadmapsTab");
    void import("./InterviewTab");
    void import("./ProjectView");
    void import("../labs/Lab");
  };
  if (typeof window.requestIdleCallback === "function")
    window.requestIdleCallback(load, { timeout: 3000 });
  else setTimeout(load, 1500);
}

type State =
  | { name: "loading" }
  | { name: "ready"; source: LearnSource; ai: AiTrackState }
  | { name: "stopped"; error: LearnError };

/**
 * Witness for data science and AI/ML, at /ai/: the questionnaire on the first visit, then the
 * track's home, courses, roadmaps, practice and interview prep. Every view is in the address.
 */
export function AiPage({ config = defaultAuthConfig }: { config?: AuthConfig }) {
  const [state, setState] = useState<State>({ name: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [route, setRoute] = useState<AiRoute>(() =>
    typeof window === "undefined" ? { tab: "home" } : routeFromSearch(window.location.search),
  );
  const [view, setView] = useState<AiTrackId | null>(() => {
    if (typeof window === "undefined") return null;
    const asked = new URLSearchParams(window.location.search).get("track");
    return isAiTrack(asked) ? asked : storedTrack();
  });
  /** Answers handed to the questionnaire by "Use this roadmap". */
  const [preset, setPreset] = useState<AiDraft | null>(null);
  /** The roadmap just made, shown once before the dashboard. */
  const [revealing, setRevealing] = useState(false);

  useEffect(() => {
    let live = true;
    sourceFor(config)
      .then(async (source) => ({ source, ai: await source.ai.state() }))
      .then(({ source, ai }) => live && setState({ name: "ready", source, ai }))
      .catch((error: unknown) => {
        if (!live) return;
        setState({
          name: "stopped",
          error:
            error instanceof LearnError
              ? error
              : new LearnError("failed", "The AI track didn't load."),
        });
      });
    return () => {
      live = false;
    };
  }, [config, attempt]);

  const ready = state.name === "ready";
  useEffect(() => {
    if (ready) preload();
  }, [ready]);

  useEffect(() => {
    const onPop = () => setRoute(routeFromSearch(window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((next: AiRoute) => {
    setRoute(next);
    try {
      window.history.pushState(null, "", searchFor(next));
    } catch {
      // Some embedded views refuse history changes; the view still changes.
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // A new view's heading takes focus, so screen readers announce where they are.
  const key = `${route.tab}-${route.course ?? ""}-${route.lesson ?? ""}-${route.task ?? ""}-${route.company ?? ""}-${route.topic ?? ""}-${route.roadmap ?? ""}-${route.project ?? ""}-${route.setup ? 1 : 0}`;
  const firstView = useRef(true);
  useLayoutEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    const focus = () =>
      document.querySelector<HTMLElement>("[data-view-heading]")?.focus({ preventScroll: true });
    const timer = window.setTimeout(focus, 60);
    return () => window.clearTimeout(timer);
  }, [key]);

  const refresh = useCallback(async () => {
    if (state.name !== "ready") return;
    const ai = await state.source.ai.state();
    setState((current) => (current.name === "ready" ? { ...current, ai } : current));
  }, [state]);

  const pickTrack = useCallback((track: AiTrackId) => {
    setView(track);
    storeTrack(track);
  }, []);

  const doneLessons = useMemo(
    () => new Set(state.name === "ready" ? state.ai.progress.lessons : []),
    [state],
  );
  const solvedTasks = useMemo(
    () =>
      new Set(
        state.name === "ready"
          ? Object.entries(state.ai.progress.tasks)
              .filter(([, t]) => t.solved)
              .map(([id]) => id)
          : [],
      ),
    [state],
  );

  if (state.name !== "ready") {
    return (
      <div className="flex min-h-dvh flex-col bg-canvas text-ink">
        <header className="flex h-14 items-center border-b border-line px-4 sm:px-6">
          <Logo href={pageHref("home", { from: "ai" })} />
        </header>
        <main id="main" className="grid flex-1 place-items-center px-4 py-10">
          {state.name === "loading" ? (
            <div className="flex flex-col items-center gap-4 text-center" aria-live="polite">
              <WittyOrb mood="thinking" size={120} />
              <p className="text-[0.9375rem] text-muted">Opening Witness AI…</p>
            </div>
          ) : (
            <Stopped
              from="ai"
              error={state.error}
              onRetry={() => {
                setState({ name: "loading" });
                setAttempt((n) => n + 1);
              }}
            />
          )}
        </main>
      </div>
    );
  }

  const { source, ai } = state;
  const track: AiTrackId = view ?? ai.plan?.track ?? ai.answers.track ?? "ai_ml";

  if (revealing && ai.plan) {
    const read = readAiAnswers(ai.answers);
    if (read.ok)
      return (
        <div className="flex min-h-dvh flex-col bg-canvas text-ink">
          <header className="flex h-14 items-center gap-3 border-b border-line px-4 sm:px-6">
            <Logo href={pageHref("home", { from: "ai" })} />
          </header>
          <main id="ai-main" className="flex-1 px-4 py-8 sm:px-6 sm:py-12">
            <RoadmapReveal
              plan={ai.plan}
              answers={read.answers}
              onContinue={() => {
                setRevealing(false);
                navigate({ tab: "home" });
              }}
            />
          </main>
        </div>
      );
  }

  if (!ai.plan || route.setup) {
    const initial = preset ?? ai.answers;
    return (
      <div className="flex min-h-dvh flex-col bg-canvas text-ink">
        <header className="flex h-14 items-center gap-3 border-b border-line px-4 sm:px-6">
          <Logo href={pageHref("home", { from: "ai" })} />
          <span className="text-[0.8125rem] text-muted">Data science and AI/ML</span>
        </header>
        <main id="ai-main" className="flex-1 px-4 py-8 sm:px-6 sm:py-12">
          <Onboarding
            key={preset ? JSON.stringify(preset) : "answers"}
            initial={initial}
            presetTrack={ai.plan ? undefined : (view ?? undefined)}
            onSave={(draft) => source.ai.saveAnswers(draft)}
            onCancel={
              ai.plan
                ? () => {
                    setPreset(null);
                    navigate({ tab: "home" });
                  }
                : undefined
            }
            onDone={async (draft) => {
              const read = readAiAnswers(draft);
              if (!read.ok) throw new Error(read.message);
              const next = await source.ai.complete(read.answers);
              setState({ name: "ready", source, ai: next });
              pickTrack(read.answers.track);
              setPreset(null);
              setRevealing(true);
              navigate({ tab: "home" });
            }}
          />
        </main>
      </div>
    );
  }

  return (
    <AiShell
      route={route}
      track={track}
      onTrack={pickTrack}
      onNavigate={navigate}
      preview={source.local}
    >
      <div key={key} className="min-w-0">
        <Suspense fallback={<ViewLoading />}>
          {route.lesson ? (
            <LessonView
              id={route.lesson}
              source={source}
              doneLessons={doneLessons}
              solvedTasks={solvedTasks}
              onDone={async (id) => {
                await source.completeLesson(id);
                await refresh();
              }}
              onNavigate={navigate}
            />
          ) : route.project ? (
            <ProjectView id={route.project} source={source} onNavigate={navigate} />
          ) : route.task ? (
            <ProblemRoom
              id={route.task}
              source={source}
              onSolved={() => void refresh()}
              onNavigate={navigate}
            />
          ) : route.tab === "home" ? (
            <HomeTab state={ai} track={track} onNavigate={navigate} />
          ) : route.tab === "learn" ? (
            <LearnTab state={ai} track={track} course={route.course} onNavigate={navigate} />
          ) : route.tab === "practice" ? (
            <PracticeTab state={ai} track={track} source={source} onNavigate={navigate} />
          ) : route.tab === "progress" ? (
            <ProgressTab state={ai} source={source} onNavigate={navigate} />
          ) : route.tab === "profile" ? (
            <ProfileTab
              state={ai}
              source={source}
              onNavigate={navigate}
              onReset={(next) => setState({ name: "ready", source, ai: next })}
            />
          ) : route.tab === "roadmaps" ? (
            <RoadmapsTab
              state={ai}
              roadmap={route.roadmap}
              onNavigate={navigate}
              onUse={(draft) => {
                setPreset(draft);
                navigate({ tab: "home", setup: true });
              }}
            />
          ) : (
            <InterviewTab
              company={route.company}
              topic={route.topic}
              mine={ai.answers.companies ?? []}
              onNavigate={navigate}
            />
          )}
        </Suspense>
      </div>
    </AiShell>
  );
}

function ViewLoading() {
  return (
    <div aria-live="polite" className="grid gap-3">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-1/2 animate-pulse rounded-lg bg-surface" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="h-32 animate-pulse rounded-2xl bg-surface" />
        <div className="h-32 animate-pulse rounded-2xl bg-surface" />
        <div className="h-32 animate-pulse rounded-2xl bg-surface" />
      </div>
    </div>
  );
}
