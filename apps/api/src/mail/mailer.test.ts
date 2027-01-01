import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../config.js";
import { createMailer } from "./create.js";
import { FolderMailer } from "./mailer.js";

describe("mailers", () => {
  it("saves each email as a file, in order, for development", async () => {
    const folder = await mkdtemp(join(tmpdir(), "witness-mail-"));
    const mailer = new FolderMailer(folder);
    await mailer.send({ to: "a@b.co", subject: "One", text: "1", html: "<p>1</p>" });
    await mailer.send({ to: "a@b.co", subject: "Two", text: "2", html: "<p>2</p>" });
    const files = (await readdir(folder)).sort();
    expect(files).toHaveLength(2);
    expect(JSON.parse(await readFile(join(folder, files[1] as string), "utf8"))).toMatchObject({
      subject: "Two",
    });
  });

  it("refuses to start production without a real email provider", () => {
    const config = loadConfig({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://u:p@h:5432/d",
      APP_ORIGIN: "https://witness.app",
      API_ORIGIN: "https://api.witness.app",
      RUN_PROGRAMS_HERE: "true",
    });
    expect(() => createMailer(config, {} as never)).toThrow(/production/);
  });
});
