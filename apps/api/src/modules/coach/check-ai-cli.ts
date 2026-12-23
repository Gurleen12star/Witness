import { loadConfig } from "../../config.js";
import { createCoachAi } from "./openai.js";

/**
 * Tries the model keys once, for a tiny cost: `pnpm --filter @witness/api check:ai`. It prints
 * what works and never prints a key.
 */
const say = (line: string) => process.stdout.write(`${line}\n`);
const config = loadConfig();
const { chat, realtime } = createCoachAi(config);
const from = config.AZURE_OPENAI_API_KEY ? "Azure OpenAI" : "OpenAI";

if (!chat && !realtime) {
  say("No model is set up. Witty answers with its built-in brain.");
  say("Add OPENAI_API_KEY and OPENAI_CHAT_MODEL to apps/api/.env, then run this again.");
  process.exit(0);
}

const tries: [string, (() => Promise<unknown>) | undefined][] = [
  [
    "Typed answers",
    chat &&
      (async () => {
        const reply = await chat([
          { role: "system", content: 'Reply only with the JSON {"ok": true}.' },
          { role: "user", content: "Are you there?" },
        ]);
        JSON.parse(reply);
      }),
  ],
  [
    "Voice",
    realtime && (() => realtime({ instructions: "Say hello.", tools: [], voice: "marin" })),
  ],
];

let failed = false;
for (const [name, run] of tries) {
  if (!run) {
    say(`${name}: not set up`);
    continue;
  }
  const started = Date.now();
  try {
    await run();
    say(`${name}: works (${from}, ${Date.now() - started} ms)`);
  } catch (error) {
    failed = true;
    say(`${name}: ${error instanceof Error ? error.message : "failed"}`);
  }
}
if (failed) {
  say(
    "fetch failed: this machine can't reach the service. 401: the key is wrong. 404: the model name is wrong or not open to your account.",
  );
  say("429: the account has no credit left, or too many requests at once.");
}
process.exit(failed ? 1 : 0);
