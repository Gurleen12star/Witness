import type { FastifyInstance } from "fastify";
import { authRoutes } from "./modules/auth/routes.js";
import { oauthRoutes } from "./modules/oauth/routes.js";
import { campusRoutes } from "./modules/campus/routes.js";
import { hindiRoutes } from "./modules/hindi/routes.js";
import { coachRoutes } from "./modules/coach/routes.js";
import { githubCallbackRoute, githubRoutes } from "./modules/github/routes.js";
import { learnRoutes } from "./modules/learn/routes.js";
import { onboardingRoutes } from "./modules/onboarding/routes.js";
import { profileRoutes } from "./modules/profile/routes.js";

/** Every route the API serves, besides health checks. */
export async function registerRoutes(app: FastifyInstance): Promise<void> {
  await app.register(
    (instance, _options, done) => {
      authRoutes(instance);
      done();
    },
    { prefix: "/auth" },
  );
  await app.register(
    (instance, _options, done) => {
      oauthRoutes(instance);
      done();
    },
    { prefix: "/auth/oauth" },
  );
  await app.register(
    (instance, _options, done) => {
      onboardingRoutes(instance);
      done();
    },
    { prefix: "/me/onboarding" },
  );
  await app.register(
    (instance, _options, done) => {
      profileRoutes(instance);
      done();
    },
    { prefix: "/me/profile" },
  );
  await app.register(
    (instance, _options, done) => {
      learnRoutes(instance);
      done();
    },
    { prefix: "/learn" },
  );
  await app.register(
    (instance, _options, done) => {
      campusRoutes(instance);
      done();
    },
    { prefix: "/campus" },
  );
  await app.register(
    (instance, _options, done) => {
      hindiRoutes(instance);
      done();
    },
    { prefix: "/hindi" },
  );
  await app.register(
    (instance, _options, done) => {
      coachRoutes(instance);
      done();
    },
    { prefix: "/coach" },
  );
  await app.register(
    (instance, _options, done) => {
      githubRoutes(instance);
      done();
    },
    { prefix: "/github" },
  );
  await app.register((instance, _options, done) => {
    githubCallbackRoute(instance);
    done();
  });
}
