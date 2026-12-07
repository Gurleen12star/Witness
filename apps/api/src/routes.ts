import type { FastifyInstance } from "fastify";
import { authRoutes } from "./modules/auth/routes.js";

/** Every route the API serves, besides health checks. */
export async function registerRoutes(app: FastifyInstance): Promise<void> {
  await app.register(
    (instance, _options, done) => {
      authRoutes(instance);
      done();
    },
    { prefix: "/auth" },
  );
}
