import type { FastifyBaseLogger } from "fastify";

export type Email = {
  to: string;
  subject: string;
  /** Plain text is always sent; some students read mail in clients that drop HTML. */
  text: string;
  html: string;
};

export interface Mailer {
  send(email: Email): Promise<void>;
}

/** Keeps sent emails in memory, for tests. */
export class MemoryMailer implements Mailer {
  readonly sent: Email[] = [];
  send(email: Email): Promise<void> {
    this.sent.push(email);
    return Promise.resolve();
  }
  /** The most recent email to an address. */
  lastTo(address: string): Email | undefined {
    return this.sent.findLast((email) => email.to === address);
  }
}

/**
 * Writes emails to the log instead of sending them, for local development only: links in them
 * are live, so this must never run in production (the server refuses to start that way).
 */
export class LogMailer implements Mailer {
  constructor(private readonly log: FastifyBaseLogger) {}
  send(email: Email): Promise<void> {
    this.log.info({ to: email.to, subject: email.subject, text: email.text }, "email (not sent)");
    return Promise.resolve();
  }
}
