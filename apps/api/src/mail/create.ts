import type { FastifyBaseLogger } from "fastify";
import type { Config } from "../config.js";
import { LogMailer, type Mailer } from "./mailer.js";

/** The mailer for this environment. Production sending is added with the email provider. */
export function createMailer(config: Config, log: FastifyBaseLogger): Mailer {
  if (config.NODE_ENV === "production") {
    throw new Error("No email provider is configured; production can't send account emails.");
  }
  return new LogMailer(log);
}
