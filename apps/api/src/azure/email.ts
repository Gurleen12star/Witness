import { createHash, createHmac } from "node:crypto";
import type { Config } from "../config.js";
import type { Email, Mailer } from "../mail/mailer.js";

/**
 * Sends account emails through Azure Communication Services. Its requests are signed with the
 * resource's key: the signature covers the address, the time and the body, so none can be changed
 * on the way or sent again later.
 */
const API_VERSION = "2023-03-31";
const TIMEOUT_MS = 15_000;
const TRIES = 3;

export type Connection = { endpoint: URL; key: Buffer };
/** Reads `endpoint=https://…;accesskey=…`, as Azure's portal and Bicep give it. */
export function readConnection(text: string): Connection | null {
  const parts = new Map(
    text
      .split(";")
      .map((part) => [
        part.slice(0, part.indexOf("=")).trim().toLowerCase(),
        part.slice(part.indexOf("=") + 1).trim(),
      ]),
  );
  const [endpoint, key] = [parts.get("endpoint"), parts.get("accesskey")];
  if (!endpoint?.startsWith("https://") || !key || !URL.canParse(endpoint)) return null;
  return { endpoint: new URL(endpoint), key: Buffer.from(key, "base64") };
}

export class AzureMailer implements Mailer {
  constructor(
    private readonly connection: Connection,
    private readonly sender: string,
    private readonly fetchImpl: typeof fetch = globalThis.fetch,
    private readonly now: () => Date = () => new Date(),
    private readonly wait: (ms: number) => Promise<void> = (ms) =>
      new Promise((done) => setTimeout(done, ms)),
  ) {}

  async send(email: Email): Promise<void> {
    const url = new URL(`/emails:send?api-version=${API_VERSION}`, this.connection.endpoint);
    const body = JSON.stringify({
      senderAddress: this.sender,
      content: { subject: email.subject, plainText: email.text, html: email.html },
      recipients: { to: [{ address: email.to }] },
      // The links in these emails sign people in: nobody else should follow them, a tracker least.
      userEngagementTrackingDisabled: true,
    });
    for (let attempt = 1; ; attempt++) {
      const response = await this.fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...this.sign(url, body) },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.status === 202) return;
      // Only the status: an error's text can repeat the address.
      if (attempt >= TRIES || (response.status !== 429 && response.status < 500))
        throw new Error(`Azure email failed (${String(response.status)})`);
      const asked = Number(response.headers.get("retry-after"));
      await this.wait(Number.isFinite(asked) && asked > 0 ? Math.min(asked * 1000, 5000) : 500);
    }
  }

  private sign(url: URL, body: string): Record<string, string> {
    const date = this.now().toUTCString();
    const hash = createHash("sha256").update(body).digest("base64");
    const text = `POST\n${url.pathname}${url.search}\n${date};${url.host};${hash}`;
    const signature = createHmac("sha256", this.connection.key).update(text).digest("base64");
    return {
      "x-ms-date": date,
      "x-ms-content-sha256": hash,
      Authorization: `HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature=${signature}`,
    };
  }
}

export function createAzureMailer(config: Config): AzureMailer | null {
  const { AZURE_EMAIL_CONNECTION: text, AZURE_EMAIL_SENDER: sender } = config;
  if (!text || !sender) return null;
  const connection = readConnection(text);
  if (!connection)
    throw new Error("AZURE_EMAIL_CONNECTION must look like endpoint=https://…;accesskey=…");
  return new AzureMailer(connection, sender);
}
