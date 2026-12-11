// One command for the whole app: database, migrations, API on :8787 and web on :5173.
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import net from "node:net";

const run = (cmd, args, opts = {}) =>
  spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32", ...opts });
const open = (port) =>
  new Promise((done) => {
    const s = net.connect(port, "127.0.0.1", () => {
      s.end();
      done(true);
    });
    s.on("error", () => done(false));
  });

if (!existsSync("apps/api/.env")) copyFileSync("apps/api/.env.example", "apps/api/.env");

if (!(await open(5432))) {
  console.log("No database on port 5432: starting one with Docker…");
  if (run("docker", ["compose", "up", "-d", "--wait", "db"]).status !== 0) {
    console.error(
      "\nCould not start PostgreSQL. Install Docker Desktop, or install PostgreSQL 16 with user/password",
    );
    console.error("witness/witness and a database witness_dev, then run `pnpm dev:all` again.");
    console.error(
      "To try the app with no database: set VITE_DEMO=true and remove VITE_AUTH_ENDPOINT in apps/web/.env.development.",
    );
    process.exit(1);
  }
}
if (run("pnpm", ["--filter", "@witness/api", "migrate"]).status !== 0) process.exit(1);

const kids = [
  spawn("pnpm", ["--filter", "@witness/api", "dev"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  }),
  spawn("pnpm", ["--filter", "@witness/web", "dev"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  }),
];
console.log(
  "\nWitness: http://localhost:5173  (API http://localhost:8787). Sign-up emails print their link here.\n",
);
const stop = () => {
  for (const k of kids) k.kill();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
for (const k of kids)
  k.on("exit", (code) => {
    if (code) stop();
  });
