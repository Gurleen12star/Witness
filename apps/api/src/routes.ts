import type { FastifyInstance } from "fastify";

/** Every route the API serves, besides health checks. */
export async function registerRoutes(_app: FastifyInstance): Promise<void> {
  // Account routes are registered here as they're built.
}
