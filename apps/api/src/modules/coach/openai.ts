import type { Config } from "../../config.js";
import { createAzureAi, type CoachAi } from "./azure.js";

/**
 * OpenAI with the owner's own key, for Witty: the same two jobs as Azure OpenAI. The key stays on
 * this server. The browser only ever gets a voice secret that ends after ten minutes.
 */
const BASE = "https://api.openai.com/v1";
/** Models that think first spend part of this on thinking, so it's more than a reply needs. */
const MAX_TOKENS = 2500;
const TIMEOUT_MS = 25_000;
const TRIES = 2;

/** Worth one more try: too many requests, or a fault on their side. */
const passing = (status: number) => status === 429 || status >= 500;

export function createOpenAi(
  config: Config,
  fetchImpl: typeof fetch = globalThis.fetch,
  wait: (ms: number) => Promise<void> = (ms) => new Promise((done) => setTimeout(done, ms)),
): CoachAi {
  const {
    OPENAI_API_KEY: key,
    OPENAI_CHAT_MODEL: chatModel,
    OPENAI_REALTIME_MODEL: voice,
  } = config;
  if (!key) return {};

  const post = async (path: string, body: unknown): Promise<unknown> => {
    for (let attempt = 1; ; attempt += 1) {
      const response = await fetchImpl(`${BASE}${path}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) return response.json();
      // Only the status: the body of an error can repeat what the student wrote.
      if (attempt >= TRIES || !passing(response.status)) {
        throw new Error(`OpenAI ${path} failed (${response.status})`);
      }
      const asked = Number(response.headers.get("retry-after"));
      await wait(Math.min(Number.isFinite(asked) && asked > 0 ? asked * 1000 : 500, 3000));
    }
  };

  const ai: CoachAi = {};
  if (chatModel) {
    ai.chat = async (messages) => {
      // No temperature and no max_tokens: the newer models refuse both.
      const body = (await post("/chat/completions", {
        model: chatModel,
        messages,
        max_completion_tokens: MAX_TOKENS,
        response_format: { type: "json_object" },
      })) as { choices?: { message?: { content?: string | null } }[] };
      const content = body.choices?.[0]?.message?.content;
      if (!content) throw new Error("OpenAI returned nothing");
      return content;
    };
  }
  if (voice) {
    ai.realtime = async ({ instructions, tools, voice: name }) => {
      const body = (await post("/realtime/client_secrets", {
        expires_after: { anchor: "created_at", seconds: 600 },
        session: {
          type: "realtime",
          model: voice,
          instructions,
          tools,
          tool_choice: "auto",
          audio: {
            input: {
              transcription: { model: "whisper-1" },
              turn_detection: { type: "server_vad" },
            },
            output: { voice: name },
          },
        },
      })) as { value?: string; expires_at?: number };
      if (!body.value) throw new Error("OpenAI returned no voice secret");
      return {
        secret: body.value,
        expiresAt: new Date((body.expires_at ?? Date.now() / 1000 + 600) * 1000).toISOString(),
        callsUrl: `${BASE}/realtime/calls`,
      };
    };
  }
  return ai;
}

/** Azure where it's set up, otherwise OpenAI, otherwise neither: Witty's built-in brain answers. */
export function createCoachAi(config: Config, fetchImpl: typeof fetch = globalThis.fetch): CoachAi {
  const azure = createAzureAi(config, fetchImpl);
  return azure.chat || azure.realtime ? azure : createOpenAi(config, fetchImpl);
}
