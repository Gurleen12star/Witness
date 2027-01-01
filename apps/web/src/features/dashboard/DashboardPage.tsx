import type { Attendance, Catalog, PracticeList, ProfileView, Workspace } from "@witness/content";
import type { CustomRoadmap, Stack } from "@witness/shared";
import { lazy, startTransition, Suspense, useCallback, useEffect, useState } from "react";
import { Logo } from "@/components/layout/Logo";
import { pageHref } from "@/config/site";
import { demoNeedsWebPlan, demoWebOpened } from "@/features/auth/demo";
import { deskHref, storeTrack, trackOfCourse } from "@/features/desk/desk-home";
import { useIntentLoading } from "@/lib/intent";
import { defaultAuthConfig, type AuthConfig } from "@/features/auth/auth";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import {
  LearnError,
  sourceFor,
  type CustomizeRequest,
  type LearnSource,
} from "@/features/workspace/source";
import { Stopped } from "@/features/workspace/Stopped";
import { headingFocus, routeFromSearch, searchFor, testHref, type Route } from "./model";
import { Shell } from "./Shell";
import { HomeTab } from "./HomeTab";

const LearnTab = lazy(() => import("./LearnTab").then((module) => ({ default: module.LearnTab })));
const RoadmapsTab = lazy(() =>
  import("./RoadmapsTab").then((module) => ({ default: module.RoadmapsTab })),
);
const PracticeTab = lazy(() =>
  import("./PracticeTab").then((module) => ({ default: module.PracticeTab })),
);
const SimRoom = lazy(() => import("../sim/SimRoom").then((m) => ({ default: m.SimRoom })));
/** A round's id in the address, as the id of its room. */
const roomIdOf = (round: string) => (/^(?:fs|r)-/.test(round) ? round : `r-${round}`);
const loadRoom = (id: string) => import("@witness/content/rooms").then((m) => m.loadRoom(id));
const PairRoom = lazy(() => import("../pair/PairRoom").then((m) => ({ default: m.PairRoom })));
const RepoTab = lazy(() => import("./RepoTab").then((module) => ({ default: module.RepoTab })));
const CollegeTab = lazy(() =>
  import("../college/CollegeTab").then((module) => ({ default: module.CollegeTab })),
);
const ContestsTab = lazy(() =>
  import("../contests/ContestsTab").then((module) => ({ default: module.ContestsTab })),
);
const HiringTab = lazy(() =>
  import("./FullStackHiring").then((module) => ({ default: module.FullStackHiring })),
);
const ProgressTab = lazy(() =>
  import("./ProgressTab").then((module) => ({ default: module.ProgressTab })),
);
const ProfileTab = lazy(() =>
  import("./ProfileTab").then((module) => ({ default: module.ProfileTab })),
);

/** Each tab's code, loaded when the student points at a link to it. */
const LOADERS = {
  learn: () => import("./LearnTab"),
  roadmaps: () => import("./RoadmapsTab"),
  practice: () => import("./PracticeTab"),
  repo: () => import("./RepoTab"),
  hiring: () => import("./FullStackHiring"),
  college: () => import("../college/CollegeTab"),
  contests: () => import("../contests/ContestsTab"),
  progress: () => import("./ProgressTab"),
  profile: () => import("./ProfileTab"),
};

/** Everything the dashboard shows, loaded together when it opens. */
export type DashboardData = {
  workspace: Workspace;
  catalog: Catalog;
  attendance: Attendance;
  practice: PracticeList;
  profile: ProfileView;
  /** The roadmap the student made from their syllabus or by hand. */
  myRoadmap: CustomRoadmap | null;
};

type State =
  | { name: "loading" }
  | { name: "ready"; source: LearnSource; data: DashboardData }
  | { name: "stopped"; error: LearnError };

/** Full stack's questionnaire, with the track chosen already. */
const questions = pageHref("start", { from: "dashboard", query: "?track=full_stack" });

async function loadAll(source: LearnSource): Promise<DashboardData> {
  const [workspace, catalog, attendance, practice, profile, myRoadmap] = await Promise.all([
    source.workspace(),
    source.dashboard.catalog(),
    source.dashboard.attendance(),
    source.dashboard.practice(),
    source.dashboard.profile(),
    // An older API without custom roadmaps shouldn't stop the dashboard from opening.
    source.dashboard.myRoadmap().catch(() => null),
  ]);
  return { workspace, catalog, attendance, practice, profile, myRoadmap };
}

/**
 * The dashboard, at /dashboard/: where a student lands after signing in. Its tabs (Dashboard,
 * Learn, Practice, Progress, Profile) are named in the address, so each can be linked to and the
 * browser's back button moves between them. Prerendered as a loading screen; the student's data
 * loads in the browser.
 */
export function DashboardPage({ config = defaultAuthConfig }: { config?: AuthConfig }) {
  const [state, setState] = useState<State>({ name: "loading" });
  const [attempt, setAttempt] = useState(0);
  const ready = state.name === "ready";
  useIntentLoading(LOADERS, ready);
  const [route, setRoute] = useState<Route>(() =>
    typeof window === "undefined"
      ? { tab: "home", course: null, practiceCourse: null }
      : routeFromSearch(window.location.search),
  );

  useEffect(() => {
    let live = true;
    sourceFor(config)
      .then(async (source) => {
        if (source.local && demoNeedsWebPlan())
          throw new LearnError("needs-plan", "Answer a few questions to set up full stack.");
        const [data] = await Promise.all([loadAll(source), source.notebook()]);
        return { source, data };
      })
      .then(({ source, data }) => {
        if (live) setState({ name: "ready", source, data });
      })
      .catch((error: unknown) => {
        if (!live) return;
        // Full stack is new to this student: its questions come first, as on every other track.
        if (error instanceof LearnError && error.kind === "needs-plan") {
          window.location.replace(questions);
          return;
        }
        setState({
          name: "stopped",
          error:
            error instanceof LearnError
              ? error
              : new LearnError("failed", "Your dashboard didn't load."),
        });
      });
    return () => {
      live = false;
    };
  }, [config, attempt]);

  // The editor and the next log-in come back to the track that was open last.
  useEffect(() => {
    if (!ready) return;
    storeTrack("full_stack");
    if (state.source.local) demoWebOpened();
  }, [ready, state]);

  // Back and forward move between tabs.
  useEffect(() => {
    const onPop = () => setRoute(routeFromSearch(window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((next: Route) => {
    // The new tab's heading takes focus once drawn, so screen readers announce where they are.
    headingFocus.pending = true;
    // The old tab stays on the screen until the new one's code is there: no flash of nothing.
    startTransition(() => setRoute(next));
    try {
      window.history.pushState(null, "", searchFor(next));
    } catch {
      // Some embedded views refuse history changes; the tab still changes.
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  /** Reads one part again after the student changed something. */
  const refresh = useCallback(
    async <K extends keyof DashboardData>(key: K) => {
      if (state.name !== "ready") return;
      const { source } = state;
      const loaders: { [P in keyof DashboardData]: () => Promise<DashboardData[P]> } = {
        workspace: () => source.workspace(),
        catalog: () => source.dashboard.catalog(),
        attendance: () => source.dashboard.attendance(),
        practice: () => source.dashboard.practice(),
        profile: () => source.dashboard.profile(),
        myRoadmap: () => source.dashboard.myRoadmap(),
      };
      const value = await loaders[key]();
      setState((current) =>
        current.name === "ready"
          ? { ...current, data: { ...current.data, [key]: value } }
          : current,
      );
    },
    [state],
  );

  if (state.name !== "ready") {
    return (
      <div className="flex min-h-dvh flex-col bg-canvas text-ink">
        <header className="flex h-14 items-center border-b border-line px-4 sm:px-6">
          <Logo href={pageHref("home", { from: "dashboard" })} />
        </header>
        <main id="main" className="grid flex-1 place-items-center px-4 py-10">
          {state.name === "loading" ? (
            <div className="flex flex-col items-center gap-4 text-center" aria-live="polite">
              <WittyOrb mood="thinking" size={120} />
              <p className="text-[0.9375rem] text-muted">Opening your dashboard…</p>
            </div>
          ) : (
            <Stopped
              from="dashboard"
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

  const { source, data } = state;
  const enrol = async (courseIds: string[]) => {
    await source.dashboard.enrol(courseIds);
    await Promise.all([refresh("catalog"), refresh("workspace")]);
  };
  const saveMine = async (roadmap: CustomRoadmap) => {
    await source.dashboard.saveMyRoadmap(roadmap);
    await refresh("myRoadmap");
  };
  const customizeMine = async (request: CustomizeRequest) => {
    const result = await source.dashboard.customizeMyRoadmap(request);
    await refresh("myRoadmap");
    return result;
  };
  const deleteMine = async () => {
    await source.dashboard.deleteMyRoadmap();
    await refresh("myRoadmap");
  };
  const changeStack = async (stack: Stack) => {
    await source.dashboard.changeStack(stack);
    await Promise.all([refresh("catalog"), refresh("workspace"), refresh("profile")]);
  };

  // A repo round takes the whole page, as the real one would.
  const roundId = route.tab === "repo" && route.round ? roomIdOf(route.round) : null;
  if (roundId)
    return (
      <Suspense
        fallback={
          <main id="main" className="grid min-h-dvh place-items-center bg-canvas text-muted">
            Preparing the room…
          </main>
        }
      >
        <SimRoom
          key={roundId}
          id={roundId}
          mode={undefined}
          source={source}
          student={data.profile.name}
          load={loadRoom}
          allLabel="All repo rounds"
          onLeave={() => navigate({ tab: "repo", course: null, practiceCourse: null })}
          onFinished={() => void refresh("workspace")}
        />
      </Suspense>
    );

  // So does a round with the AI assistant.
  if (route.tab === "hiring" && route.view?.startsWith("pair-"))
    return (
      <Suspense
        fallback={
          <main id="main" className="grid min-h-dvh place-items-center bg-canvas text-muted">
            Preparing the room…
          </main>
        }
      >
        <PairRoom
          key={route.view}
          id={route.view}
          onLeave={() =>
            navigate({ tab: "hiring", course: null, practiceCourse: null, view: "pair" })
          }
        />
      </Suspense>
    );

  return (
    <Shell
      route={route}
      onNavigate={navigate}
      name={data.profile.name}
      preview={source.local}
      data={data}
    >
      <div
        key={`${route.tab}-${route.course ?? ""}-${route.roadmap ?? ""}-${route.practiceCourse ?? ""}-${route.interview ?? ""}-${route.round ?? ""}-${route.view ?? ""}`}
      >
        <Suspense fallback={<TabLoading />}>
          {route.tab === "home" && <HomeTab data={data} onNavigate={navigate} />}
          {route.tab === "roadmaps" && (
            <RoadmapsTab
              data={data}
              roadmap={route.roadmap ?? null}
              interview={route.interview ?? null}
              onNavigate={navigate}
              onEnrol={enrol}
              onSaveMine={saveMine}
              onCustomizeMine={customizeMine}
              onDeleteMine={deleteMine}
            />
          )}
          {route.tab === "learn" && (
            <LearnTab
              data={data}
              course={route.course}
              interview={route.interview ?? null}
              onNavigate={navigate}
              onEnrol={enrol}
            />
          )}
          {route.tab === "hiring" && (
            <HiringTab
              data={data}
              source={source}
              journey={route.round ?? null}
              view={route.view ?? null}
              onNavigate={navigate}
            />
          )}
          {route.tab === "contests" && (
            <ContestsTab
              desk={{
                source,
                track: "full_stack",
                name: "Full Stack",
                view: route.view ?? undefined,
                href: (view) =>
                  searchFor({
                    tab: "contests",
                    course: null,
                    practiceCourse: null,
                    view: view ?? null,
                  }),
                onOpen: (view) =>
                  navigate({
                    tab: "contests",
                    course: null,
                    practiceCourse: null,
                    view: view ?? null,
                  }),
                testHref,
              }}
            />
          )}
          {route.tab === "college" && (
            <CollegeTab
              desk={{
                source,
                view: route.view ?? undefined,
                href: (view) =>
                  searchFor({
                    tab: "college",
                    course: null,
                    practiceCourse: null,
                    view: view ?? null,
                  }),
                onOpen: (view) =>
                  navigate({
                    tab: "college",
                    course: null,
                    practiceCourse: null,
                    view: view ?? null,
                  }),
                campusHref: (query) => pageHref("campus", { from: "dashboard", query }),
                lessonHref: (course, lesson) =>
                  deskHref(
                    trackOfCourse(course),
                    "dashboard",
                    `?tab=learn&course=${course}&lesson=${lesson}`,
                  ),
              }}
            />
          )}
          {route.tab === "repo" && <RepoTab data={data} onNavigate={navigate} />}
          {route.tab === "practice" && (
            <PracticeTab
              data={data}
              source={source}
              topic={route.practiceCourse}
              onNavigate={navigate}
            />
          )}
          {route.tab === "progress" && <ProgressTab data={data} onNavigate={navigate} />}
          {route.tab === "profile" && (
            <ProfileTab
              data={data}
              onSave={async (changes) => {
                const profile = await source.dashboard.saveProfile(changes);
                setState((current) =>
                  current.name === "ready"
                    ? { ...current, data: { ...current.data, profile } }
                    : current,
                );
              }}
              onChangeStack={changeStack}
              onNavigate={navigate}
            />
          )}
        </Suspense>
      </div>
    </Shell>
  );
}

function TabLoading() {
  return (
    <div className="grid min-h-[40vh] place-items-center" aria-live="polite">
      <p className="text-[0.9375rem] text-muted">Loading…</p>
    </div>
  );
}
