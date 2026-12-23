import { describe, expect, it } from "vitest";
import { loadConfig } from "../../config.js";
import type { ChatMessage, CoachAi } from "./azure.js";
import { createCoachAi, createOpenAi } from "./openai.js";

const env = {
  DATABASE_URL: "postgres://u:p@localhost:5432/db",
  APP_ORIGIN: "http://localhost:5173",
  API_ORIGIN: "http://localhost:8787",
};
const keyed = loadConfig({
  ...env,
  OPENAI_API_KEY: "sk-secret",
  OPENAI_CHAT_MODEL: "small-model",
  OPENAI_REALTIME_MODEL: "voice-model",
});

type Sent = { url: string; headers: Record<string, string>; body: Record<string, unknown> };
function service(...answers: Response[]) {
  const sent: Sent[] = [];
  const fetchImpl = ((url: string, init: RequestInit) => {
    sent.push({
      url,
      headers: init.headers as Record<string, string>,
      body: JSON.parse(init.body as string) as Record<string, unknown>,
    });
    return Promise.resolve(answers.shift() ?? new Response("{}", { status: 500 }));
  }) as unknown as typeof fetch;
  return { sent, fetchImpl };
}
/** The model as the app uses it; a missing one fails the test. */
const chat = (ai: CoachAi, messages: ChatMessage[] = []) =>
  ai.chat ? ai.chat(messages) : Promise.reject(new Error("no chat model"));
const reply = (content: string | null) => Response.json({ choices: [{ message: { content } }] });
const now = () => Promise.resolve();

describe("OpenAI with the owner's key", () => {
  it("does nothing without a key, and asks for a model with one", () => {
    expect(createCoachAi(loadConfig(env))).toEqual({});
    expect(() => loadConfig({ ...env, OPENAI_API_KEY: "sk" })).toThrow(/OPENAI_CHAT_MODEL/);
  });

  it("asks the chosen model for JSON, with nothing the newer models refuse", async () => {
    const { sent, fetchImpl } = service(reply('{"text":"hi"}'));
    const answer = await chat(createOpenAi(keyed, fetchImpl), [{ role: "user", content: "hello" }]);
    expect(answer).toBe('{"text":"hi"}');
    expect(sent[0]?.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(sent[0]?.headers.Authorization).toBe("Bearer sk-secret");
    expect(sent[0]?.body).toMatchObject({
      model: "small-model",
      response_format: { type: "json_object" },
    });
    expect(sent[0]?.body).not.toHaveProperty("temperature");
    expect(sent[0]?.body).not.toHaveProperty("max_tokens");
  });

  it("tries once more when the service is busy, and only then", async () => {
    const busy = service(new Response("", { status: 429 }), reply("{}"));
    await chat(createOpenAi(keyed, busy.fetchImpl, now));
    expect(busy.sent).toHaveLength(2);

    const wrong = service(new Response("", { status: 401 }));
    await expect(chat(createOpenAi(keyed, wrong.fetchImpl, now))).rejects.toThrow("401");
    expect(wrong.sent).toHaveLength(1);

    const down = service(new Response("", { status: 503 }), new Response("", { status: 503 }));
    await expect(chat(createOpenAi(keyed, down.fetchImpl, now))).rejects.toThrow("503");
  });

  it("never repeats the key or the error's words", async () => {
    const { fetchImpl } = service(new Response("sk-secret my private code", { status: 400 }));
    const error = await chat(createOpenAi(keyed, fetchImpl, now)).catch((reason: unknown) =>
      String(reason),
    );
    expect(error).toContain("400");
    expect(error).not.toMatch(/sk-secret|private/);
  });

  it("refuses an empty answer", async () => {
    await expect(chat(createOpenAi(keyed, service(reply(null)).fetchImpl))).rejects.toThrow();
  });

  it("gives the browser a short-lived voice secret and never the key", async () => {
    const { sent, fetchImpl } = service(
      Response.json({ value: "ek_1", expires_at: 1_800_000_000 }),
    );
    const session = await createOpenAi(keyed, fetchImpl).realtime?.({
      instructions: "Be kind",
      tools: [],
      voice: "marin",
    });
    expect(session).toEqual({
      secret: "ek_1",
      expiresAt: new Date(1_800_000_000_000).toISOString(),
      callsUrl: "https://api.openai.com/v1/realtime/calls",
    });
    expect(sent[0]?.body).toMatchObject({
      expires_after: { seconds: 600 },
      session: { model: "voice-model", instructions: "Be kind" },
    });
  });

  it("prefers Azure where both are set up", async () => {
    const both = loadConfig({
      ...env,
      OPENAI_API_KEY: "sk",
      OPENAI_CHAT_MODEL: "m",
      AZURE_OPENAI_ENDPOINT: "https://mine.openai.azure.com",
      AZURE_OPENAI_API_KEY: "az",
      AZURE_OPENAI_CHAT_DEPLOYMENT: "d",
    });
    const { sent, fetchImpl } = service(reply("{}"));
    await chat(createCoachAi(both, fetchImpl));
    expect(sent[0]?.url).toMatch(/^https:\/\/mine\.openai\.azure\.com/);
  });
});
