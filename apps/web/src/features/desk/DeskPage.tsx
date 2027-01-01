import {
  attendanceFrom,
  dayOf,
  type DeskState,
  type Attendance,
  type ProfileView,
} from "@witness/content";
import {
  readDeskAnswers,
  type DeskDraft,
  type DeskTrackId,
  type CustomRoadmap,
} from "@witness/shared";
import {
  lazy,
  startTransition,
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
import { useIntentLoading } from "@/lib/intent";
import { defaultAuthConfig, type AuthConfig } from "@/features/auth/auth";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import { LearnError, sourceFor, type LearnSource } from "@/features/workspace/source";
import { Stopped } from "@/features/workspace/Stopped";
import { studioById, studiosFor } from "../labs/studio/registry";
import { DeskShell } from "./DeskShell";
import { DESK_PAGE, deskHref, deskName, trackOfCourse } from "./desk-home";
import { HomeTab } from "./HomeTab";
import {
  nextUp,
  onTrack,
  opensInEditor,
  placeForStep,
  routeFromSearch,
  searchFor,
  storeTrack,
  taskHref,
  testPage,
  type DeskRoute,
} from "./model";

// Seen once, on the first visit: most visits never need them.
const Onboarding = lazy(() => import("./Onboarding").then((m) => ({ default: m.Onboarding })));
const RoadmapReveal = lazy(() =>
  import("./RoadmapReveal").then((m) => ({ default: m.RoadmapReveal })),
);
const LearnTab = lazy(() => import("./LearnTab").then((m) => ({ default: m.LearnTab })));
const LessonView = lazy(() => import("./LessonView").then((m) => ({ default: m.LessonView })));
const LabTab = lazy(() => import("./LabTab").then((m) => ({ default: m.LabTab })));
const LabModuleView = lazy(() =>
  import("./LabModuleView").then((m) => ({ default: m.LabModuleView })),
);
const StudioView = lazy(() => import("./StudioView").then((m) => ({ default: m.StudioView })));
const SimulationTab = lazy(() =>
  import("../sim/SimulationTab").then((m) => ({ default: m.SimulationTab })),
);
const SimRoom = lazy(() => import("../sim/SimRoom").then((m) => ({ default: m.SimRoom })));
const PairRoom = lazy(() => import("../pair/PairRoom").then((m) => ({ default: m.PairRoom })));
const PracticeTab = lazy(() => import("./PracticeTab").then((m) => ({ default: m.PracticeTab })));
const RoadmapsTab = lazy(() => import("./RoadmapsTab").then((m) => ({ default: m.RoadmapsTab })));
const ProjectView = lazy(() => import("./ProjectView").then((m) => ({ default: m.ProjectView })));
const ProgressTab = lazy(() => import("./ProgressTab").then((m) => ({ default: m.ProgressTab })));
const ProfileTab = lazy(() => import("./ProfileTab").then((m) => ({ default: m.ProfileTab })));
const CollegeTab = lazy(() =>
  import("../college/CollegeTab").then((m) => ({ default: m.CollegeTab })),
);
const ContestsTab = lazy(() =>
  import("../contests/ContestsTab").then((m) => ({ default: m.ContestsTab })),
);
const HiringTab = lazy(() => import("./HiringTab").then((m) => ({ default: m.HiringTab })));

const OPENING = (
  <div role="status" className="mx-auto h-96 w-full max-w-3xl animate-pulse rounded-2xl bg-surface">
    <span className="sr-only">Opening…</span>
  </div>
);

/** Each tab's code, loaded when the student points at a link to it. */
const LOADERS = {
  learn: () => Promise.all([import("./LearnTab"), import("./CourseView"), import("./LessonView")]),
  lab: () => import("./LabTab"),
  simulation: () => import("../sim/SimulationTab"),
  practice: () => import("./PracticeTab"),
  roadmaps: () => import("./RoadmapsTab"),
  hiring: () => import("./HiringTab"),
  college: () => import("../college/CollegeTab"),
  contests: () => import("../contests/ContestsTab"),
  progress: () => import("./ProgressTab"),
  profile: () => import("./ProfileTab"),
};

type State =
  | { name: "loading" }
  | {
      name: "ready";
      source: LearnSource;
      ai: DeskState;
      attendance: Attendance;
      /** Null when it didn't load; every other view works without it. */
      profile: ProfileView | null;
      student: string;
      /** The roadmap the student made from a syllabus or by hand. */
      mine: CustomRoadmap | null;
    }
  | { name: "stopped"; error: LearnError };

/**
 * One track's desk, at /ai/, /data/, /fundamentals/, /dsa/ or /hft/: the questionnaire on the first visit, then the
 * track's home, courses, roadmaps, practice and interview prep. Every view is in the address.
 */
export function DeskPage({
  track,
  config = defaultAuthConfig,
}: {
  track: DeskTrackId;
  config?: AuthConfig;
}) {
  const [state, setState] = useState<State>({ name: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [route, setRoute] = useState<DeskRoute>(() =>
    typeof window === "undefined" ? { tab: "home" } : routeFromSearch(window.location.search),
  );
  /** Answers handed to the questionnaire by "Use this roadmap". */
  const [preset, setPreset] = useState<DeskDraft | null>(null);
  /** The roadmap just made, shown once before the dashboard. */
  const [revealing, setRevealing] = useState(false);

  useEffect(() => {
    let live = true;
    sourceFor(config)
      .then(async (source) => {
        // The streak and the name are extras: without them the page still opens.
        const [ai, attendance, profile, mine] = await Promise.all([
          source.desk.state(track),
          source.dashboard.attendance().catch(() => attendanceFrom([], dayOf(new Date()))),
          source.dashboard.profile().catch(() => null),
          source.dashboard.myRoadmap(track).catch(() => null),
          source.notebook(),
        ]);
        return { source, ai, attendance, profile, mine, student: profile?.name ?? "" };
      })
      .then((loaded) => live && setState({ name: "ready", ...loaded }))
      .catch((error: unknown) => {
        if (!live) return;
        setState({
          name: "stopped",
          error:
            error instanceof LearnError
              ? error
              : new LearnError("failed", "This track didn't load."),
        });
      });
    return () => {
      live = false;
    };
  }, [config, attempt, track]);

  const ready = state.name === "ready";
  // The editor and the next log-in come back to the track the student was on, once it's set up.
  const planned = state.name === "ready" && state.ai.plan !== null;
  useEffect(() => {
    if (planned) storeTrack(track);
  }, [planned, track]);
  useIntentLoading(LOADERS, ready);

  useEffect(() => {
    const onPop = () => setRoute(routeFromSearch(window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((next: DeskRoute, instead = false) => {
    // The old view stays on the screen until the new one's code is there: no flash of nothing.
    startTransition(() => setRoute(next));
    try {
      if (instead) window.history.replaceState(null, "", searchFor(next));
      else window.history.pushState(null, "", searchFor(next));
    } catch {
      // Some embedded views refuse history changes; the view still changes.
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // A new view's heading takes focus, so screen readers announce where they are.
  const key = `${route.tab}-${route.course ?? ""}-${route.lesson ?? ""}-${route.task ?? ""}-${route.company ?? ""}-${route.topic ?? ""}-${route.roadmap ?? ""}-${route.project ?? ""}-${route.role ?? ""}-${route.round ?? ""}-${route.mode ?? ""}-${route.lab ?? ""}-${route.set ?? ""}-${route.tool ?? ""}-${route.view ?? ""}-${route.drill ?? ""}-${route.paper ?? ""}-${route.setup ? 1 : 0}`;
  // An old link to a problem opens it where problems live now.
  const oldTask = ready && route.task ? route.task : null;
  useEffect(() => {
    if (oldTask) window.location.replace(taskHref(oldTask));
  }, [oldTask]);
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
    const [ai, attendance] = await Promise.all([
      state.source.desk.state(track),
      state.source.dashboard.attendance().catch(() => null),
    ]);
    setState((current) =>
      current.name === "ready"
        ? { ...current, ai, attendance: attendance ?? current.attendance }
        : current,
    );
  }, [state, track]);

  const setMine = useCallback(
    (next: CustomRoadmap | null) =>
      setState((current) => (current.name === "ready" ? { ...current, mine: next } : current)),
    [],
  );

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
              <p className="text-[0.9375rem] text-muted">Opening your desk…</p>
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

  const { source, ai: all, attendance, profile, student, mine } = state;
  const ai = onTrack(all, track);
  const setDesk = (next: DeskState) => setState({ ...state, ai: next });

  if (revealing && ai.plan) {
    const read = readDeskAnswers(ai.answers);
    if (read.ok)
      return (
        <div className="flex min-h-dvh flex-col bg-canvas text-ink">
          <header className="flex h-14 items-center gap-3 border-b border-line px-4 sm:px-6">
            <Logo href={pageHref("home", { from: "ai" })} />
          </header>
          <main id="ai-main" className="flex-1 px-4 py-8 sm:px-6 sm:py-12">
            <Suspense fallback={OPENING}>
              <RoadmapReveal
                plan={ai.plan}
                answers={read.answers}
                onContinue={() => {
                  setRevealing(false);
                  navigate({ tab: "home" }, true);
                }}
              />
            </Suspense>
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
          <span className="text-[0.8125rem] text-muted">{deskName(track)}</span>
        </header>
        <main id="ai-main" className="flex-1 px-4 py-8 sm:px-6 sm:py-12">
          <Suspense fallback={OPENING}>
            <Onboarding
              key={preset ? JSON.stringify(preset) : "answers"}
              initial={initial}
              track={track}
              onSave={(draft) => source.desk.saveAnswers(track, draft)}
              onCancel={
                ai.plan
                  ? () => {
                      setPreset(null);
                      navigate({ tab: "home" });
                    }
                  : undefined
              }
              onDone={async (draft) => {
                const read = readDeskAnswers(draft);
                if (!read.ok) throw new Error(read.message);
                const next = await source.desk.complete(read.answers);
                setDesk(next);
                setPreset(null);
                setRevealing(true);
                // In place of the questions, so Back never asks them again.
                navigate({ tab: "home" }, true);
              }}
            />
          </Suspense>
        </main>
      </div>
    );
  }

  // A simulation is a room of its own: the whole screen, with nothing around it.
  if (route.round && route.tab !== "hiring")
    return (
      <Suspense
        fallback={
          <main id="ai-main" className="grid min-h-dvh place-items-center bg-canvas text-ink">
            <div className="flex flex-col items-center gap-4" aria-live="polite">
              <WittyOrb mood="thinking" size={112} />
              <p className="text-[0.9375rem] text-muted">Preparing the room…</p>
            </div>
          </main>
        }
      >
        <SimRoom
          key={`${route.round}-${route.mode ?? ""}`}
          id={route.round}
          mode={route.mode}
          source={source}
          student={student}
          onLeave={() => navigate({ tab: "simulation" })}
          onFinished={() => void refresh()}
        />
      </Suspense>
    );

  if (route.tab === "hiring" && route.view?.startsWith("pair-"))
    return (
      <Suspense
        fallback={
          <main id="ai-main" className="grid min-h-dvh place-items-center bg-canvas text-muted">
            Preparing the room…
          </main>
        }
      >
        <PairRoom
          key={route.view}
          id={route.view}
          onLeave={() => navigate({ tab: "hiring", view: "pair" })}
        />
      </Suspense>
    );

  const wanted = route.lab?.startsWith("studio-") ? studioById(route.lab.slice(7)) : undefined;
  const studio = wanted && studiosFor(track).includes(wanted) ? wanted : undefined;
  const upNext = nextUp(ai);
  const writeNext =
    upNext && (upNext.kind === "task" || opensInEditor(upNext.id))
      ? placeForStep(upNext).href
      : pageHref("learn", { from: "ai" });

  return (
    <DeskShell
      state={ai}
      name={student}
      codeHref={writeNext}
      route={route}
      track={track}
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
          ) : route.tab === "home" ? (
            <HomeTab
              state={ai}
              track={track}
              name={student}
              attendance={attendance}
              onNavigate={navigate}
              onPlan={async (answers) => setDesk(await source.desk.complete(answers))}
            />
          ) : route.tab === "learn" ? (
            <LearnTab state={ai} track={track} route={route} onNavigate={navigate} />
          ) : route.tab === "practice" ? (
            <PracticeTab
              state={ai}
              track={track}
              source={source}
              route={route}
              onNavigate={navigate}
            />
          ) : route.tab === "progress" ? (
            <ProgressTab
              state={ai}
              track={track}
              source={source}
              attendance={attendance}
              onNavigate={navigate}
            />
          ) : route.tab === "profile" ? (
            profile ? (
              <ProfileTab
                state={ai}
                track={track}
                source={source}
                profile={profile}
                attendance={attendance}
                onProfile={(next) => setState({ ...state, profile: next, student: next.name })}
                onNavigate={navigate}
                onReset={setDesk}
              />
            ) : (
              <p role="alert" className="rounded-2xl border border-line p-6 text-[0.9375rem]">
                Your profile didn't load.{" "}
                <button
                  type="button"
                  className="font-medium text-signal underline-offset-4 hover:underline"
                  onClick={() => setAttempt((n) => n + 1)}
                >
                  Try again
                </button>
              </p>
            )
          ) : route.tab === "roadmaps" ? (
            <RoadmapsTab
              state={ai}
              track={track}
              roadmap={route.roadmap}
              mine={mine}
              source={source}
              onMine={setMine}
              onNavigate={navigate}
              onUse={(draft) => {
                setPreset(draft);
                navigate({ tab: "home", setup: true });
              }}
            />
          ) : route.tab === "simulation" ? (
            <SimulationTab
              state={ai}
              role={route.role}
              agents={route.view === "agents"}
              onNavigate={navigate}
            />
          ) : route.tab === "lab" ? (
            studio ? (
              <StudioView
                key={studio.id}
                studio={studio}
                track={track}
                source={source}
                onNavigate={navigate}
              />
            ) : route.lab ? (
              <LabModuleView
                key={route.lab}
                id={route.lab}
                source={source}
                done={ai.progress.labs}
                onDone={async (id) => {
                  await source.completeLesson(id);
                  await refresh();
                }}
                onNavigate={navigate}
              />
            ) : (
              <LabTab track={track} state={ai} onNavigate={navigate} />
            )
          ) : route.tab === "contests" ? (
            <ContestsTab
              desk={{
                source,
                track,
                name: deskName(track),
                view: route.view,
                href: (view) => searchFor({ tab: "contests", view }),
                onOpen: (view) => navigate({ tab: "contests", view }),
                testHref: testPage,
              }}
            />
          ) : route.tab === "college" ? (
            <CollegeTab
              desk={{
                source,
                view: route.view,
                href: (view) => searchFor({ tab: "college", view }),
                onOpen: (view) => navigate({ tab: "college", view }),
                campusHref: (query) => pageHref("campus", { from: "ai", query }),
                lessonHref: (course, lesson) =>
                  deskHref(
                    trackOfCourse(course),
                    DESK_PAGE[track],
                    `?tab=learn&course=${course}&lesson=${lesson}`,
                  ),
              }}
            />
          ) : (
            <HiringTab
              state={ai}
              track={track}
              source={source}
              route={route}
              onNavigate={navigate}
            />
          )}
        </Suspense>
      </div>
    </DeskShell>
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
