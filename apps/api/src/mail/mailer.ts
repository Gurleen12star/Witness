import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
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
    // Make the link easy to find in a busy terminal: with no mail service, it's the only way in.
    const links = email.text.match(/https?:\/\/\S+/g) ?? [];
    for (const link of links)
      process.stdout.write(`\n  ✉  ${email.subject} (${email.to})\n     Open: ${link}\n\n`);
    return Promise.resolve();
  }
}

/**
 * Saves each email as a JSON file in a folder, for local development and full-stack tests that
 * need to open the links. Development only, like LogMailer.
 */
export class FolderMailer implements Mailer {
  private count = 0;
  constructor(private readonly folder: string) {}
  async send(email: Email): Promise<void> {
    await mkdir(this.folder, { recursive: true });
    this.count += 1;
    const name = `${Date.now()}-${String(this.count).padStart(4, "0")}.json`;
    await writeFile(join(this.folder, name), JSON.stringify(email, null, 2));
  }
}
