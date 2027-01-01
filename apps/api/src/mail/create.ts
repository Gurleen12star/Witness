import type { FastifyBaseLogger } from "fastify";
import { createAzureMailer } from "../azure/email.js";
import type { Config } from "../config.js";
import { FolderMailer, LogMailer, type Mailer } from "./mailer.js";

/** The mailer for this environment: Azure Communication Services where it's set up. */
export function createMailer(config: Config, log: FastifyBaseLogger): Mailer {
  const azure = createAzureMailer(config);
  if (azure) return azure;
  if (config.NODE_ENV === "production") {
    throw new Error(
      "No email provider is configured; production can't send account emails. Set AZURE_EMAIL_CONNECTION and AZURE_EMAIL_SENDER.",
    );
  }
  // Outside production, MAIL_DIR keeps emails as files so their links can be opened.
  const folder = process.env.MAIL_DIR;
  return folder ? new FolderMailer(folder) : new LogMailer(log);
}
