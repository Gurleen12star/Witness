/**
 * The container where students' programs run (see deploy/runner.Dockerfile). It knows no database
 * and no keys but its own token, and its network lets nothing out.
 */
import { stopMysql } from "./modules/grading/native/mysql.js";
import { buildRunner } from "./runner-app.js";

// Programs run here and nowhere further, whatever the environment says.
delete process.env["RUNNER_URL"];
const token = process.env["RUNNER_TOKEN"] ?? "";
// Nothing started from here inherits it.
delete process.env["RUNNER_TOKEN"];

const app = buildRunner(token, { logger: true });
await app.listen({ host: "0.0.0.0", port: Number(process.env["PORT"] ?? 8788) });

const stop = () => {
  void Promise.all([app.close(), stopMysql()]).finally(() => process.exit(0));
};
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
