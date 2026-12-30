import { aiFor } from "../coach/budget.js";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { DESK_TRACK_IDS } from "@witness/shared";
import { AppError, forbidden } from "../../lib/errors.js";
import { pushTest } from "../github/service.js";
import { limit } from "../../lib/rate-limit.js";
import { requireSession, signedIn } from "../auth/guard.js";
import {
  completeLesson,
  lessonWithText,
  listRuns,
  readRun,
  readTask,
  readWorkspace,
  recordRun,
  saveTaskDraft,
  saveTaskNote,
} from "./service.js";
import { declinePlacement } from "./placement.js";
import { enrol, readAttendance, readCatalog, readPractice } from "./dashboard.js";
import { customizeMyRoadmap, deleteMyRoadmap, readMyRoadmap, saveMyRoadmap } from "./my-roadmap.js";
import {
  NOTE_BODY_LIMIT,
  noteBody,
  noteParams,
  notesSince,
  saveNote,
  sinceQuery,
} from "./notebook.js";
import { readContest, readContests } from "./contests.js";
import { completeDesk, readDesk, resetDesk, saveDeskDraft } from "./desk.js";
import { leaderboard, listProjects, projectFile, submitProject } from "./projects.js";
import {
  execTask,
  openWalkthrough,
  recordIntegrity,
  runSnippet,
  submitTask,
  takeHint,
} from "./tasks.js";
import { leftTest, readTest, resultOf, saveAnswer, startTest, submitTest } from "./tests.js";

/** Content ids are short lowercase slugs; anything else is rejected before it reaches a query. */
export const contentId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/, "Unknown id.");
const params = z.object({ id: contentId });
const roadmapTrack = z.object({ track: z.enum(["web", ...DESK_TRACK_IDS]).default("web") });
const deskParams = z.object({ track: z.enum(DESK_TRACK_IDS) });

/** Code and a flowchart fit comfortably: three files of 64 KB at most, and the boxes. */
export const WORK_BODY_LIMIT = 256 * 1024;

/** Submissions are graded on the server: generous for honest work, a wall for floods. */
export const SUBMIT_LIMIT = { max: 40, windowSeconds: 15 * 60 };

/** Customising reads a whole syllabus and may call the model: a handful an hour is plenty. */
export const CUSTOMIZE_LIMIT = { max: 12, windowSeconds: 60 * 60 };
/** A syllabus of 60,000 characters, as JSON with its escapes, and the answers. */
export const CUSTOMIZE_BODY_LIMIT = 160 * 1024;

/** Writes are frequent while learning (runs, autosave), but bounded per student. */
/** Runs of server-side languages cost a compiler each: fewer than saves, more than submits. */
export const EXEC_LIMIT = { max: 120, windowSeconds: 15 * 60 };
export const WRITE_LIMIT = { max: 600, windowSeconds: 15 * 60 };

/** The workspace: where a student is, lessons and tasks. */
export function learnRoutes(app: FastifyInstance) {
  const { deps } = app;
  const authenticate = requireSession(deps);

  app.addHook("onSend", async (_request, reply) => {
    void reply.header("Cache-Control", "no-store");
  });

  app.get("/workspace", { preHandler: authenticate }, async (request) => ({
    workspace: await readWorkspace(deps.db, signedIn(request).user.id, deps.clock.now()),
  }));

  app.get("/lessons/:id", { preHandler: authenticate }, async (request) => ({
    lesson: await lessonWithText(params.parse(request.params).id),
  }));

  app.post("/lessons/:id/complete", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    const completedAt = await completeLesson(
      deps.db,
      user.id,
      params.parse(request.params).id,
      deps.clock.now(),
    );
    return { completedAt: completedAt.toISOString() };
  });

  app.get("/tasks/:id", { preHandler: authenticate }, async (request) =>
    readTask(deps.db, signedIn(request).user.id, params.parse(request.params).id),
  );

  app.put(
    "/tasks/:id/draft",
    { preHandler: authenticate, bodyLimit: WORK_BODY_LIMIT },
    async (request, reply) => {
      const { user } = signedIn(request);
      await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
      await saveTaskDraft(deps.db, user.id, params.parse(request.params).id, request.body);
      return reply.status(204).send();
    },
  );

  app.put("/tasks/:id/note", { preHandler: authenticate }, async (request, reply) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    await saveTaskNote(deps.db, user.id, params.parse(request.params).id, request.body);
    return reply.status(204).send();
  });

  /** Runs a server-side task's visible tests for the Run button. Nothing is scored or saved. */
  app.post(
    "/tasks/:id/exec",
    { preHandler: authenticate, bodyLimit: WORK_BODY_LIMIT },
    async (request) => {
      const { user } = signedIn(request);
      await limit(deps.db, `exec:user:${user.id}`, EXEC_LIMIT, deps.clock.now());
      return {
        exec: await execTask(
          deps.db,
          deps.grader,
          user.id,
          params.parse(request.params).id,
          request.body,
        ),
      };
    },
  );

  /** Runs a lesson's snippet (Python, Java, Go, C#, MySQL) for the Run button. */
  app.post(
    "/snippets/run",
    { preHandler: authenticate, bodyLimit: WORK_BODY_LIMIT },
    async (request) => {
      const { user } = signedIn(request);
      await limit(deps.db, `exec:user:${user.id}`, EXEC_LIMIT, deps.clock.now());
      return { exec: await runSnippet(request.body) };
    },
  );

  app.post("/runs", { preHandler: authenticate, bodyLimit: WORK_BODY_LIMIT }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    return { run: await recordRun(deps.db, user.id, request.body, deps.clock.now()) };
  });

  app.get("/runs", { preHandler: authenticate }, async (request) => {
    const { ref } = z.object({ ref: contentId }).parse(request.query);
    return { runs: await listRuns(deps.db, signedIn(request).user.id, ref) };
  });

  app.get("/runs/:id", { preHandler: authenticate }, async (request) => {
    const { id } = z.object({ id: z.string().max(64) }).parse(request.params);
    return { run: await readRun(deps.db, signedIn(request).user.id, id) };
  });

  app.post("/tasks/:id/walkthrough", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    return openWalkthrough(deps.db, user.id, params.parse(request.params).id);
  });

  app.post("/tasks/:id/hints", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    return { hint: await takeHint(deps.db, user.id, params.parse(request.params).id) };
  });

  app.post(
    "/tasks/:id/submit",
    { preHandler: authenticate, bodyLimit: WORK_BODY_LIMIT },
    async (request) => {
      const { user } = signedIn(request);
      await limit(deps.db, `submit:user:${user.id}`, SUBMIT_LIMIT, deps.clock.now());
      const taskId = params.parse(request.params).id;
      return {
        submission: await submitTask(
          deps.db,
          deps.grader,
          user.id,
          taskId,
          request.body,
          deps.clock.now(),
        ),
      };
    },
  );

  app.post("/integrity", { preHandler: authenticate }, async (request, reply) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    await recordIntegrity(deps.db, user.id, request.body, deps.clock.now());
    return reply.status(204).send();
  });

  /* --------------------------------------------------------------------- Dashboard */

  app.get("/attendance", { preHandler: authenticate }, async (request) => ({
    attendance: await readAttendance(deps.db, signedIn(request).user.id, deps.clock.now()),
  }));

  app.get("/catalog", { preHandler: authenticate }, async (request) => ({
    catalog: await readCatalog(deps.db, signedIn(request).user.id),
  }));

  /** Adds courses to the workspace: one course's "Start", or a whole path's. */
  app.post("/enrolments", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    const { courses } = z
      .object({
        courses: z
          .array(z.string().regex(/^[a-z][a-z_]{1,31}$/, "Unknown course."))
          .min(1)
          .max(20),
      })
      .parse(request.body);
    return enrol(deps.db, user.id, courses, deps.clock.now());
  });

  /** The roadmap the student made from their syllabus or by hand; `?track=dsa` for another track. */
  const trackOf = (request: { query: unknown }) => roadmapTrack.parse(request.query).track;
  app.get("/my-roadmap", { preHandler: authenticate }, async (request) => ({
    roadmap: await readMyRoadmap(deps.db, signedIn(request).user.id, trackOf(request)),
  }));

  app.put("/my-roadmap", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    return { roadmap: await saveMyRoadmap(deps.db, user.id, request.body, trackOf(request)) };
  });

  /** Witty customises the roadmap from the syllabus and the student's answers, then saves it. */
  app.post(
    "/my-roadmap/customize",
    { preHandler: authenticate, bodyLimit: CUSTOMIZE_BODY_LIMIT },
    async (request) => {
      const { user } = signedIn(request);
      await limit(deps.db, `roadmap:user:${user.id}`, CUSTOMIZE_LIMIT, deps.clock.now());
      return customizeMyRoadmap(
        deps.db,
        aiFor(deps, user.id, request.log),
        user.id,
        request.body,
        deps.clock.now(),
        trackOf(request),
      );
    },
  );

  app.delete("/my-roadmap", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    await deleteMyRoadmap(deps.db, user.id, trackOf(request));
    return { roadmap: null };
  });

  /** A track's contests and this month's table; or one contest with its leaderboard. */
  app.get("/contests/:track", { preHandler: authenticate }, async (request) => {
    const { track } = z.object({ track: z.string().max(32) }).parse(request.params);
    return readContests(deps.db, signedIn(request).user.id, track, deps.clock.now());
  });

  app.get("/contests/:track/:id", { preHandler: authenticate }, async (request) =>
    readContest(
      deps.db,
      signedIn(request).user.id,
      params.parse(request.params).id,
      deps.clock.now(),
    ),
  );

  /** Questions answered, timed tests, designs and drawings: what follows a student's account. */
  app.get("/notebook", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    const { since } = sinceQuery.parse(request.query);
    return { owner: user.id, notes: await notesSince(deps.db, user.id, since) };
  });

  app.put(
    "/notebook/:key",
    { preHandler: authenticate, bodyLimit: NOTE_BODY_LIMIT },
    async (request) => {
      const { user } = signedIn(request);
      const { key } = noteParams.parse(request.params);
      await limit(deps.db, `notebook:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
      return saveNote(deps.db, user.id, key, noteBody.parse(request.body));
    },
  );

  /* ------------------------------------------------------ The desk: every other track */

  /** One track's questionnaire, plan and progress. */
  const deskOf = (request: { params: unknown }) => deskParams.parse(request.params).track;
  app.get("/desk/:track", { preHandler: authenticate }, async (request) =>
    readDesk(deps.db, signedIn(request).user.id, deskOf(request)),
  );

  app.put("/desk/:track/answers", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    return { answers: await saveDeskDraft(deps.db, user.id, deskOf(request), request.body) };
  });

  app.post("/desk/:track/complete", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    const track = deskOf(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    await completeDesk(deps.db, user.id, track, request.body, deps.clock.now());
    return readDesk(deps.db, user.id, track);
  });

  app.delete("/desk/:track", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    const track = deskOf(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    await resetDesk(deps.db, user.id, track);
    return readDesk(deps.db, user.id, track);
  });

  /** Projects: download data, train anywhere, upload predictions, climb the leaderboard. */
  const projectParams = z.object({ id: z.string().regex(/^[a-z0-9-]{1,40}$/) });
  app.get("/projects", { preHandler: authenticate }, async (request) => ({
    projects: await listProjects(deps.db, signedIn(request).user.id),
  }));

  app.get("/projects/:id/:part", { preHandler: authenticate }, async (request, reply) => {
    const { id } = projectParams.parse(request.params);
    const part = z.object({ part: z.enum(["train.csv", "test.csv"]) }).parse(request.params).part;
    const text = projectFile(id, part.replace(".csv", ""), deps.config.PROJECT_SEED);
    return reply
      .header("content-type", "text/csv; charset=utf-8")
      .header("content-disposition", `attachment; filename="${id}-${part}"`)
      .send(text);
  });

  app.post(
    "/projects/:id/submit",
    { preHandler: authenticate, bodyLimit: 300 * 1024 },
    async (request) => {
      const { user } = signedIn(request);
      await limit(deps.db, `project:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
      const { id } = projectParams.parse(request.params);
      return {
        result: await submitProject(deps.db, user.id, id, request.body, deps.config.PROJECT_SEED),
      };
    },
  );

  app.get("/projects/:id/leaderboard", { preHandler: authenticate }, async (request) => ({
    leaderboard: await leaderboard(
      deps.db,
      signedIn(request).user.id,
      projectParams.parse(request.params).id,
    ),
  }));

  app.get("/practice", { preHandler: authenticate }, async (request) =>
    readPractice(deps.db, signedIn(request).user.id),
  );

  /* --------------------------------------------------------------------- Placement */

  /** "Start me from the beginning": the placement offer for a course is put away. */
  app.post("/placements/:course/decline", { preHandler: authenticate }, async (request, reply) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    const { course } = z
      .object({ course: z.string().regex(/^[a-z][a-z_]{0,31}$/, "Unknown course.") })
      .parse(request.params);
    await declinePlacement(deps.db, user.id, course);
    return reply.status(204).send();
  });

  /* ------------------------------------------------------------------------- Tests */

  app.get("/tests/:id", { preHandler: authenticate }, async (request) => ({
    test: await readTest(
      deps.db,
      deps.grader,
      signedIn(request).user.id,
      params.parse(request.params).id,
      deps.clock.now(),
    ),
  }));

  app.post("/tests/:id/start", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    return {
      session: await startTest(
        deps.db,
        deps.grader,
        user.id,
        params.parse(request.params).id,
        deps.clock.now(),
      ),
    };
  });

  const sessionParams = z.object({ id: z.string().max(64) });

  app.put(
    "/test-sessions/:id/answers",
    { preHandler: authenticate, bodyLimit: WORK_BODY_LIMIT },
    async (request, reply) => {
      const { user } = signedIn(request);
      await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
      await saveAnswer(
        deps.db,
        user.id,
        sessionParams.parse(request.params).id,
        request.body,
        deps.clock.now(),
      );
      return reply.status(204).send();
    },
  );

  app.post("/test-sessions/:id/leave", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    return {
      leave: await leftTest(
        deps.db,
        deps.grader,
        user.id,
        sessionParams.parse(request.params).id,
        request.body,
        deps.clock.now(),
      ),
    };
  });

  app.post("/test-sessions/:id/submit", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `submit:user:${user.id}`, SUBMIT_LIMIT, deps.clock.now());
    const result = await submitTest(
      deps.db,
      deps.grader,
      user.id,
      sessionParams.parse(request.params).id,
      deps.clock.now(),
    );
    // A student with a GitHub repository gets each test saved to it. The result never waits on
    // GitHub failing: they can save it again from the result.
    if (deps.github && !result.github) {
      try {
        result.github = await pushTest(deps.db, deps.github, user.id, result.sessionId);
      } catch (error) {
        if (!(error instanceof AppError) || error.status >= 500)
          request.log.warn({ err: error }, "saving a test to GitHub failed");
      }
    }
    return { result };
  });

  app.get("/test-sessions/:id/result", { preHandler: authenticate }, async (request) => {
    const result = await resultOf(
      deps.db,
      signedIn(request).user.id,
      sessionParams.parse(request.params).id,
    );
    if (!result) throw forbidden("test_running", "Results show once the test is submitted.");
    return { result };
  });
}
