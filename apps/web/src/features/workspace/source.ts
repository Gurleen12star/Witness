import type { ContestBoard, ContestHome, ContestTrack } from "@witness/content/contests";
import type {
  DeskState,
  Attendance,
  Catalog,
  PracticeList,
  ProfileChanges,
  ProfileView,
  CoachReply,
  CoachRun,
  RepoAssist,
  Draft,
  ExecResult,
  HintResult,
  TestResult,
  TestSession,
  TestState,
  PublicTask,
  SubmitResult,
  TaskProgress,
  Workspace,
} from "@witness/content";
import type {
  DeskTrackId,
  InterviewKind,
  InterviewReport,
  Turn,
  Verdict,
  WatchReply,
  WatchSignal,
  DeskAnswers,
  DeskDraft,
  BoardEntry,
  ProjectResult,
  ProjectSummary,
  CheckResult,
  Files,
  Flowchart,
  IntegrityKind,
  Lesson,
  OnboardingDraft,
  RunLanguage,
  Stack,
  CustomRoadmap,
  RoadmapPrefs,
  OwnCase,
} from "@witness/shared";
import { openNotebook, type NotebookServer } from "@/lib/notebook";
import { endpoint, readError, type AuthConfig } from "@/features/auth/auth";

/**
 * Where the workspace gets its data. In a real deployment that's the API; in a preview build
 * with no API it's the content bundled into the page, with progress kept in this browser.
 */
export interface LearnSource {
  /** True when nothing is saved to an account (the preview). */
  readonly local: boolean;
  /** Brings this browser's notebook up to date with the account's. Never fails or takes long. */
  notebook(): Promise<void>;
  workspace(): Promise<Workspace>;
  /** "Start me from the beginning": puts a course's placement offer away. */
  declinePlacement(courseId: string): Promise<void>;
  lesson(id: string): Promise<Lesson>;
  task(id: string): Promise<{ task: PublicTask; progress: TaskProgress }>;
  completeLesson(id: string): Promise<void>;
  saveDraft(taskId: string, draft: Draft): Promise<void>;
  /** Keeps the student's own note on a task; an empty one removes it. */
  saveNote(taskId: string, note: string): Promise<void>;
  /** Keeps a run for replay. */
  recordRun(run: RunRecord): Promise<{ id: string; createdAt: string }>;
  runs(refId: string): Promise<RunSummary[]>;
  run(id: string): Promise<SavedRun>;
  takeHint(taskId: string): Promise<HintResult>;
  /** The step-by-step solution: after solving, or after a few honest tries. */
  walkthrough(taskId: string): Promise<Walkthrough>;
  /**
   * Submits a task for grading. The API grades on the server and ignores `browserResults`; the
   * preview, with no server, scores the visible tests the browser just ran.
   */
  submit(taskId: string, draft: Draft, browserResults: CheckResult[]): Promise<SubmitResult>;
  /** Runs a server-side task's visible tests (Python, Java, Go, C#, MySQL): the browser has no such engine. */
  exec(taskId: string, draft: Draft, own?: readonly OwnCase[]): Promise<ExecResult>;
  /** Runs a lesson's snippet in one of those languages. */
  snippet(language: RunLanguage, files: Files): Promise<ExecResult>;
  /** Notes a refused paste, leaving the tab and the like, during a task or test. Never throws. */
  integrity(refId: string, kind: IntegrityKind): Promise<void>;
  contests: {
    home(track: ContestTrack): Promise<ContestHome>;
    board(track: ContestTrack, id: string): Promise<ContestBoard>;
  };
  tests: {
    state(testId: string): Promise<TestState>;
    start(testId: string): Promise<TestSession>;
    save(sessionId: string, taskId: string, draft: Draft): Promise<void>;
    leave(
      sessionId: string,
      kind: "tab_hidden" | "fullscreen_exit",
    ): Promise<{ leaves: number; submitted: boolean; result: TestResult | null }>;
    submit(sessionId: string): Promise<TestResult>;
    result(sessionId: string): Promise<TestResult>;
  };
  github: {
    status(): Promise<GitHubStatus>;
    /** Where the browser goes to connect GitHub (a page on the API that sends it to GitHub). */
    connectUrl(): string;
    chooseRepo(name: string): Promise<{ fullName: string; url: string }>;
    disconnect(): Promise<void>;
    /** Saves a submitted test to the student's repository. */
    push(sessionId: string): Promise<GitHubPush>;
  };
  /** The dashboard's tabs: attendance, the course catalog, practice and the profile. */
  dashboard: {
    attendance(): Promise<Attendance>;
    catalog(): Promise<Catalog>;
    /** Adds courses to the workspace; answers every course the student has added. */
    enrol(courseIds: string[]): Promise<string[]>;
    practice(): Promise<PracticeList>;
    profile(): Promise<ProfileView>;
    saveProfile(changes: ProfileChanges): Promise<ProfileView>;
    /** Switches the plan to this stack; progress on every course is kept. */
    changeStack(stack: Stack): Promise<void>;
    /** The roadmap the student made from their syllabus or by hand, if any. */
    myRoadmap(track?: RoadmapTrack): Promise<CustomRoadmap | null>;
    saveMyRoadmap(roadmap: CustomRoadmap, track?: RoadmapTrack): Promise<CustomRoadmap>;
    /**
     * Witty reads the syllabus, plans it from the student's answers and saves it. `polished` says
     * whether the language model wrote the tips.
     */
    customizeMyRoadmap(
      request: CustomizeRequest,
      track?: RoadmapTrack,
    ): Promise<{ roadmap: CustomRoadmap; polished: boolean }>;
    deleteMyRoadmap(track?: RoadmapTrack): Promise<void>;
  };
  /** Every track but full stack: each its own questionnaire and plan, and one progress. */
  desk: {
    state(track: DeskTrackId): Promise<DeskState>;
    saveAnswers(track: DeskTrackId, draft: DeskDraft): Promise<DeskDraft>;
    complete(answers: DeskAnswers): Promise<DeskState>;
    reset(track: DeskTrackId): Promise<DeskState>;
    projects(): Promise<ProjectSummary[]>;
    projectFile(id: string, part: "train" | "test"): Promise<string>;
    submitProject(id: string, csv: string): Promise<ProjectResult>;
    leaderboard(id: string): Promise<BoardEntry[]>;
  };
  coach: {
    ask(question: CoachQuestion): Promise<CoachReply>;
    history(refId: string): Promise<CoachMessage[]>;
    memory(): Promise<string[]>;
    forget(): Promise<void>;
    /** A voice session with Azure GPT Realtime, where the API has it. */
    voice(refId: string): Promise<VoiceSession>;
    /** Witty looks at the code so far and decides whether to say something. */
    watch(input: WatchRequest): Promise<WatchReply>;
    /** One interview turn: a verdict on the answer and an adaptive follow-up. */
    interviewTurn(input: InterviewTurnRequest): Promise<InterviewTurnReply>;
    /** The report at the end of an interview round. */
    interviewReport(input: InterviewReportRequest): Promise<InterviewReport>;
  };
}

/** What Witty needs to customise a roadmap: the syllabus text and the student's answers. */
/** The student may keep one roadmap of their own per track. */
export type RoadmapTrack = "web" | DeskTrackId;

export type CustomizeRequest = { text: string; title?: string; prefs: RoadmapPrefs };

export type WatchRequest = {
  refId: string;
  files: Files;
  activeFile: string;
  cursorLine: number;
  run: CoachRun | null;
  signal: WatchSignal;
  idleSeconds: number;
};

export type InterviewTurnRequest = {
  kind: InterviewKind;
  round: string;
  question: string;
  answer: string;
  code?: string;
  followUp: boolean;
  history: Turn[];
};

export type InterviewTurnReply = {
  verdict: Verdict;
  why: string;
  followUp: string | null;
  coach: string;
};

export type InterviewReportRequest = { kind: InterviewKind; round: string; turns: Turn[] };

export type Walkthrough = {
  steps: string[];
  mistakes: string[];
  /** The reference answer; empty in the preview, where it stays on the server. */
  solution: Files;
  /** Opened before solving, so it counted as taking every hint. */
  early: boolean;
};

/** Failed submissions that open the walkthrough before a task is solved, as on the server. */
export const WALKTHROUGH_AFTER = 2;

export type CoachQuestion = {
  refId: string;
  question: string;
  files: Files;
  activeFile: string;
  cursorLine: number;
  run: CoachRun | null;
  /** Repo rounds: how Witty helps (Ask, Plan or Agent). */
  assist?: RepoAssist;
};

export type GitHubStatus = {
  available: boolean;
  connected: boolean;
  login: string | null;
  repo: { fullName: string; url: string } | null;
};

export type GitHubPush = { sha: string; url: string; repo: string };

export type CoachMessage = { id: string; role: "student" | "witty"; text: string; at: string };

export type VoiceSession =
  | { available: false }
  | { available: true; secret: string; expiresAt: string; callsUrl: string; mayWrite: boolean };

export type RunRecord = {
  refId: string;
  mode: "lesson" | "task";
  files: Files;
  flowchart: Flowchart | null;
  results: CheckResult[];
};

export type RunSummary = {
  id: string;
  kind: "run" | "submit";
  passed: boolean | null;
  points: number | null;
  createdAt: string;
};

export type SavedRun = RunSummary & {
  refId: string;
  mode: "lesson" | "task" | "test";
  files: Files;
  flowchart: Flowchart | null;
  results: CheckResult[];
};

/** Why loading stopped, in a form the page can act on. */
export class LearnError extends Error {
  constructor(
    readonly kind: "signed-out" | "needs-plan" | "not-found" | "offline" | "refused" | "failed",
    message: string,
  ) {
    super(message);
    this.name = "LearnError";
  }
}

const TIMEOUT_MS = 15_000;

/** The API's base: the accounts endpoint is …/auth, so its parent. */
const apiBase = (config: AuthConfig) => (config.authEndpoint ?? "").replace(/\/auth\/?$/, "");

async function call<T>(config: AuthConfig, path: string, init: RequestInit = {}): Promise<T> {
  const response = await send(config, path, init);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function send(config: AuthConfig, path: string, init: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(endpoint(apiBase(config), path), {
      credentials: "include",
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new LearnError("offline", "Witness can't be reached. Check your connection.");
  }
  if (response.ok) return response;
  const error = await readError(response);
  if (response.status === 401) throw new LearnError("signed-out", "Log in to continue.");
  if (error?.code === "onboarding_required") throw new LearnError("needs-plan", error.message);
  if (response.status === 403 || response.status === 409 || response.status === 429) {
    throw new LearnError("refused", error?.message ?? "That can't be done now.");
  }
  if (response.status === 404) throw new LearnError("not-found", error?.message ?? "Not found.");
  throw new LearnError("failed", error?.message ?? `Something went wrong (${response.status}).`);
}

const post = (body: unknown = {}): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

/** The browser's limit for requests that outlive their page, with room for other ones. */
const KEEPALIVE_LIMIT = 50_000;
/** A page opens with the browser's own copy when the account's is this slow. */
const NOTEBOOK_WAIT_MS = 4000;

export function remoteSource(config: AuthConfig): LearnSource {
  return {
    local: false,
    notebook: () => {
      const server: NotebookServer = {
        read: (since) => call(config, `learn/notebook?since=${since}`),
        write: (key, value, base, leaving) => {
          const body = JSON.stringify({ value, base });
          // A page that's closing may only finish small requests.
          const keepalive = leaving && body.length < KEEPALIVE_LIMIT;
          return call(config, `learn/notebook/${key}`, { method: "PUT", body, keepalive });
        },
      };
      return Promise.race([
        openNotebook(server),
        new Promise<void>((resolve) => window.setTimeout(resolve, NOTEBOOK_WAIT_MS)),
      ]);
    },
    dashboard: {
      attendance: async () =>
        (await call<{ attendance: Attendance }>(config, "learn/attendance")).attendance,
      catalog: async () => (await call<{ catalog: Catalog }>(config, "learn/catalog")).catalog,
      enrol: async (courses) =>
        (await call<{ enrolled: string[] }>(config, "learn/enrolments", post({ courses })))
          .enrolled,
      practice: () => call<PracticeList>(config, "learn/practice"),
      profile: async () => (await call<{ profile: ProfileView }>(config, "me/profile")).profile,
      saveProfile: async (changes) =>
        (
          await call<{ profile: ProfileView }>(config, "me/profile", {
            method: "PATCH",
            body: JSON.stringify(changes),
          })
        ).profile,
      changeStack: async (stack) => {
        // The plan comes from the questionnaire, so a new stack is the same answers, finished again.
        const { onboarding } = await call<{ onboarding: { answers: OnboardingDraft } }>(
          config,
          "me/onboarding",
        );
        await call(
          config,
          "me/onboarding/complete",
          post({ answers: { ...onboarding.answers, stackMode: "choose", stack } }),
        );
      },
      myRoadmap: async (track = "web") =>
        (await call<{ roadmap: CustomRoadmap | null }>(config, `learn/my-roadmap?track=${track}`))
          .roadmap,
      saveMyRoadmap: async (roadmap, track = "web") =>
        (
          await call<{ roadmap: CustomRoadmap }>(config, `learn/my-roadmap?track=${track}`, {
            method: "PUT",
            body: JSON.stringify(roadmap),
          })
        ).roadmap,
      customizeMyRoadmap: (request, track = "web") =>
        call<{ roadmap: CustomRoadmap; polished: boolean }>(
          config,
          `learn/my-roadmap/customize?track=${track}`,
          post(request),
        ),
      deleteMyRoadmap: async (track = "web") => {
        await call(config, `learn/my-roadmap?track=${track}`, { method: "DELETE" });
      },
    },
    desk: {
      state: (track) => call<DeskState>(config, `learn/desk/${track}`),
      saveAnswers: async (track, draft) =>
        (
          await call<{ answers: DeskDraft }>(config, `learn/desk/${track}/answers`, {
            method: "PUT",
            body: JSON.stringify(draft),
          })
        ).answers,
      complete: (answers) =>
        call<DeskState>(config, `learn/desk/${answers.track}/complete`, post(answers)),
      reset: (track) => call<DeskState>(config, `learn/desk/${track}`, { method: "DELETE" }),
      projects: async () =>
        (await call<{ projects: ProjectSummary[] }>(config, "learn/projects")).projects,
      projectFile: async (id, part) =>
        (await send(config, `learn/projects/${id}/${part}.csv`, {})).text(),
      submitProject: async (id, csv) =>
        (
          await call<{ result: ProjectResult }>(
            config,
            `learn/projects/${id}/submit`,
            post({ csv }),
          )
        ).result,
      leaderboard: async (id) =>
        (await call<{ leaderboard: BoardEntry[] }>(config, `learn/projects/${id}/leaderboard`))
          .leaderboard,
    },
    workspace: async () =>
      (await call<{ workspace: Workspace }>(config, "learn/workspace")).workspace,
    lesson: async (id) =>
      (await call<{ lesson: Lesson }>(config, `learn/lessons/${encodeURIComponent(id)}`)).lesson,
    task: (id) => call(config, `learn/tasks/${encodeURIComponent(id)}`),
    completeLesson: async (id) => {
      await call(config, `learn/lessons/${encodeURIComponent(id)}/complete`, post());
    },
    saveDraft: async (taskId, draft) => {
      await call(config, `learn/tasks/${encodeURIComponent(taskId)}/draft`, {
        method: "PUT",
        body: JSON.stringify(draft),
      });
    },
    saveNote: async (taskId, note) => {
      await call(config, `learn/tasks/${encodeURIComponent(taskId)}/note`, {
        method: "PUT",
        body: JSON.stringify({ note }),
      });
    },
    recordRun: async (run) =>
      (await call<{ run: { id: string; createdAt: string } }>(config, "learn/runs", post(run))).run,
    runs: async (refId) =>
      (await call<{ runs: RunSummary[] }>(config, `learn/runs?ref=${encodeURIComponent(refId)}`))
        .runs,
    run: async (id) =>
      (await call<{ run: SavedRun }>(config, `learn/runs/${encodeURIComponent(id)}`)).run,
    walkthrough: (taskId) =>
      call<Walkthrough>(config, `learn/tasks/${encodeURIComponent(taskId)}/walkthrough`, post()),
    takeHint: async (taskId) =>
      (
        await call<{ hint: HintResult }>(
          config,
          `learn/tasks/${encodeURIComponent(taskId)}/hints`,
          post(),
        )
      ).hint,
    submit: async (taskId, draft) =>
      (
        await call<{ submission: SubmitResult }>(
          config,
          `learn/tasks/${encodeURIComponent(taskId)}/submit`,
          post(draft),
        )
      ).submission,
    exec: async (taskId, draft, own = []) =>
      (
        await call<{ exec: ExecResult }>(
          config,
          `learn/tasks/${encodeURIComponent(taskId)}/exec`,
          post({ ...draft, own: own.map(({ args }) => args) }),
        )
      ).exec,
    snippet: async (language, files) =>
      (await call<{ exec: ExecResult }>(config, "learn/snippets/run", post({ language, files })))
        .exec,
    integrity: async (refId, kind) => {
      await call(config, "learn/integrity", post({ refId, kind })).catch(() => undefined);
    },
    declinePlacement: async (courseId) => {
      await call(config, `learn/placements/${encodeURIComponent(courseId)}/decline`, post());
    },
    contests: {
      home: (track) => call<ContestHome>(config, `learn/contests/${track}`),
      board: (track, id) =>
        call<ContestBoard>(config, `learn/contests/${track}/${encodeURIComponent(id)}`),
    },
    tests: {
      state: async (testId) =>
        (await call<{ test: TestState }>(config, `learn/tests/${encodeURIComponent(testId)}`)).test,
      start: async (testId) =>
        (
          await call<{ session: TestSession }>(
            config,
            `learn/tests/${encodeURIComponent(testId)}/start`,
            post(),
          )
        ).session,
      save: async (sessionId, taskId, draft) => {
        await call(config, `learn/test-sessions/${encodeURIComponent(sessionId)}/answers`, {
          method: "PUT",
          body: JSON.stringify({ taskId, ...draft }),
        });
      },
      leave: async (sessionId, kind) =>
        (
          await call<{ leave: { leaves: number; submitted: boolean; result: TestResult | null } }>(
            config,
            `learn/test-sessions/${encodeURIComponent(sessionId)}/leave`,
            post({ kind }),
          )
        ).leave,
      submit: async (sessionId) =>
        (
          await call<{ result: TestResult }>(
            config,
            `learn/test-sessions/${encodeURIComponent(sessionId)}/submit`,
            post(),
          )
        ).result,
      result: async (sessionId) =>
        (
          await call<{ result: TestResult }>(
            config,
            `learn/test-sessions/${encodeURIComponent(sessionId)}/result`,
          )
        ).result,
    },
    github: {
      status: async () => (await call<{ github: GitHubStatus }>(config, "github/status")).github,
      connectUrl: () => endpoint(apiBase(config), "github/connect"),
      chooseRepo: async (name) =>
        (
          await call<{ repo: { fullName: string; url: string } }>(
            config,
            "github/repo",
            post({ name }),
          )
        ).repo,
      disconnect: async () => {
        await call(config, "github", { method: "DELETE" });
      },
      push: async (sessionId) =>
        (await call<{ push: GitHubPush }>(config, "github/pushes", post({ sessionId }))).push,
    },
    coach: {
      ask: async (question) =>
        (await call<{ reply: CoachReply }>(config, "coach/messages", post(question))).reply,
      history: async (refId) =>
        (
          await call<{ messages: CoachMessage[] }>(
            config,
            `coach/messages?ref=${encodeURIComponent(refId)}`,
          )
        ).messages,
      memory: async () => (await call<{ notes: string[] }>(config, "coach/memory")).notes,
      forget: async () => {
        await call(config, "coach/memory", { method: "DELETE" });
      },
      voice: async (refId) =>
        (await call<{ voice: VoiceSession }>(config, "coach/voice", post({ refId }))).voice,
      watch: async (input) =>
        (await call<{ watch: WatchReply }>(config, "coach/watch", post(input))).watch,
      interviewTurn: async (input) =>
        (
          await call<{ turn: InterviewTurnReply }>(
            config,
            "coach/interview/turn",
            post({ ...input, history: input.history.map(wireTurn) }),
          )
        ).turn,
      interviewReport: async (input) =>
        (
          await call<{ report: InterviewReport }>(
            config,
            "coach/interview/report",
            post({ ...input, turns: input.turns.map(wireTurn) }),
          )
        ).report,
    },
  };
}

/** A turn as the API takes it: no reasons, which are the interviewer's own. */
const wireTurn = ({ question, answer, code, followUp, verdict }: Turn) => ({
  question,
  answer,
  ...(code ? { code } : {}),
  ...(followUp ? { followUp } : {}),
  ...(verdict !== undefined ? { verdict } : {}),
});

/**
 * The source for this build. The preview's source (and the content it bundles, hints included)
 * is only built into builds with no API: a build with VITE_AUTH_ENDPOINT drops the branch at
 * build time, so a real deployment never ships hints or grading to the browser.
 */
export async function sourceFor(config: AuthConfig): Promise<LearnSource> {
  if (config.authEndpoint) return remoteSource(config);
  if (!import.meta.env.VITE_AUTH_ENDPOINT) {
    const { localSource } = await import("./local-source");
    return localSource();
  }
  throw new LearnError("signed-out", "Log in to continue.");
}
