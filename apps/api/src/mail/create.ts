import type { FastifyBaseLogger } from "fastify";
import type { Config } from "../config.js";
import { FolderMailer, LogMailer, type Mailer } from "./mailer.js";

/** The mailer for this environment. Production sending is added with the email provider. */
export function createMailer(config: Config, log: FastifyBaseLogger): Mailer {
  if (config.NODE_ENV === "production") {
    throw new Error("No email provider is configured; production can't send account emails.");
  }
  // Outside production, MAIL_DIR keeps emails as files so their links can be opened.
  const folder = process.env.MAIL_DIR;
  return folder ? new FolderMailer(folder) : new LogMailer(log);
}
