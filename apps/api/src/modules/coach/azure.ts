import type { Config } from "../../config.js";

/**
 * Azure OpenAI, for Witty: a chat model for typed questions, and GPT Realtime for voice. The
 * browser never sees the API key: for voice it gets a short-lived client secret, made here with
 * the session's instructions and tools already fixed, so the browser can't change Witty's rules.
 */
export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type RealtimeSession = {
  instructions: string;
  /** Tools the voice model may call; writing code is only offered where Witty may write. */
  tools: {
    type: "function";
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  }[];
  voice: string;
};

export interface CoachAi {
  /** A JSON reply from the chat model. */
  chat?: (messages: ChatMessage[]) => Promise<string>;
  /** A client secret for one realtime voice session, and where the browser connects with it. */
  realtime?: (
    session: RealtimeSession,
  ) => Promise<{ secret: string; expiresAt: string; callsUrl: string }>;
}

const TIMEOUT_MS = 20_000;

export function createAzureAi(config: Config, fetchImpl: typeof fetch = globalThis.fetch): CoachAi {
  const endpoint = config.AZURE_OPENAI_ENDPOINT?.replace(/\/+$/, "");
  const key = config.AZURE_OPENAI_API_KEY;
  if (!endpoint || !key) return {};
  const base = `${endpoint}/openai/v1`;
  const headers = { "api-key": key, "Content-Type": "application/json" };
  const ai: CoachAi = {};

  const chatModel = config.AZURE_OPENAI_CHAT_DEPLOYMENT;
  if (chatModel) {
    ai.chat = async (messages) => {
      const response = await fetchImpl(`${base}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: chatModel,
          messages,
          temperature: 0.7,
          max_tokens: 900,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`Azure OpenAI chat failed (${response.status})`);
      const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      const content = body.choices?.[0]?.message?.content;
      if (!content) throw new Error("Azure OpenAI chat returned nothing");
      return content;
    };
  }

  const realtimeModel = config.AZURE_OPENAI_REALTIME_DEPLOYMENT;
  if (realtimeModel) {
    ai.realtime = async ({ instructions, tools, voice }) => {
      const response = await fetchImpl(`${base}/realtime/client_secrets`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          expires_after: { anchor: "created_at", seconds: 600 },
          session: {
            type: "realtime",
            model: realtimeModel,
            instructions,
            tools,
            tool_choice: "auto",
            audio: {
              input: {
                transcription: { model: "whisper-1" },
                turn_detection: { type: "server_vad" },
              },
              output: { voice },
            },
          },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`Azure OpenAI realtime failed (${response.status})`);
      const body = (await response.json()) as { value?: string; expires_at?: number };
      if (!body.value) throw new Error("Azure OpenAI realtime returned no secret");
      return {
        secret: body.value,
        expiresAt: new Date((body.expires_at ?? Date.now() / 1000 + 600) * 1000).toISOString(),
        callsUrl: `${base}/realtime/calls?webrtcfilter=on`,
      };
    };
  }
  return ai;
}
