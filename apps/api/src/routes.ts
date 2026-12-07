import type { FastifyInstance } from "fastify";
import { authRoutes } from "./modules/auth/routes.js";
import { oauthRoutes } from "./modules/oauth/routes.js";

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
}
