import { MIN_AGE as SHARED_MIN_AGE } from "@witness/shared";
import { z } from "zod";

const origin = z
  .url()
  .transform((value) => new URL(value).origin)
  .describe("An origin such as https://witness.app");

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65_535).default(8787),
    HOST: z.string().min(1).default("127.0.0.1"),
    DATABASE_URL: z.url().refine((url) => url.startsWith("postgres"), "must be a postgres:// URL"),
    /** Most connections one API instance opens. Azure's smallest servers allow about 50 in all. */
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
    APP_ORIGIN: origin,
    API_ORIGIN: origin,
    /**
     * A path in front of every route, such as "/api", when the website's own host passes that path
     * on to this server (Azure Static Web Apps does). Callback URLs then have it too.
     */
    API_PATH: z
      .string()
      .regex(/^(?:\/[a-z0-9-]+)?$/)
      .default(""),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    /** Youngest age that may have an account at all. Under 18 also needs a parent's consent. */
    MIN_AGE: z.coerce.number().int().min(SHARED_MIN_AGE).max(17).default(SHARED_MIN_AGE),
    /** Check new passwords against Have I Been Pwned (only a hash prefix is sent). */
    BREACH_CHECK: z
      .enum(["true", "false"])
      .default("true")
      .transform((value) => value === "true"),
    /*
     * Sign-in providers. Each is on only when both its id and secret are set; the callback URL
     * to register with each is {API_ORIGIN}/auth/oauth/{google|microsoft|github}/callback.
     */
    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
    MICROSOFT_CLIENT_ID: z.string().min(1).optional(),
    MICROSOFT_CLIENT_SECRET: z.string().min(1).optional(),
    /** "common" lets personal Microsoft accounts and work or school accounts sign in. */
    MICROSOFT_TENANT: z.string().min(1).default("common"),
    GITHUB_CLIENT_ID: z.string().min(1).optional(),
    GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
    /*
     * Saving test answers to students' own GitHub repositories: on with the GitHub id and secret
     * above and this key (32 random bytes, base64), which seals their tokens. The callback to
     * allow is {API_ORIGIN}/auth/oauth/github/callback/repo (under the sign-in one).
     */
    /*
     * Seeds the hidden test labels of the AI projects (Colab and Kaggle tasks). Set it to a long
     * random string in production; without it a development seed is used.
     */
    PROJECT_SEED: z.string().min(16).optional(),
    GITHUB_TOKEN_KEY: z
      .string()
      .refine((value) => Buffer.from(value, "base64").length === 32, "must be 32 bytes, base64")
      .optional(),
    /*
     * Azure OpenAI, for Witty. Without these, Witty answers with its built-in brain and voice
     * uses the browser's own speech recognition and synthesis.
     */
    AZURE_OPENAI_ENDPOINT: z.url().optional(),
    AZURE_OPENAI_API_KEY: z.string().min(1).optional(),
    /** A chat model deployment (for example gpt-4.1-mini) for typed questions. */
    AZURE_OPENAI_CHAT_DEPLOYMENT: z.string().min(1).optional(),
    /** A GPT Realtime deployment (for example gpt-realtime) for voice, over WebRTC. */
    AZURE_OPENAI_REALTIME_DEPLOYMENT: z.string().min(1).optional(),
    /*
     * Or OpenAI itself, with your own key. Used only when Azure isn't set up. Both models are
     * chosen here and never in code, so changing one needs no release.
     */
    OPENAI_API_KEY: z.string().min(1).optional(),
    OPENAI_CHAT_MODEL: z.string().min(1).optional(),
    OPENAI_REALTIME_MODEL: z.string().min(1).optional(),
    /* Azure AI Content Safety: shields Witty's model from messages written to trick it. */
    AZURE_CONTENT_SAFETY_ENDPOINT: z.url().optional(),
    AZURE_CONTENT_SAFETY_KEY: z.string().min(1).optional(),
    /* Azure AI Translator: whole lessons in Hindi, each translated once and kept. */
    AZURE_TRANSLATOR_KEY: z.string().min(1).optional(),
    AZURE_TRANSLATOR_REGION: z
      .string()
      .regex(/^[a-z0-9]+$/)
      .optional(),
    /* Azure AI Speech: the Hindi notes read aloud, each made once and kept. */
    AZURE_SPEECH_KEY: z.string().min(1).optional(),
    AZURE_SPEECH_REGION: z
      .string()
      .regex(/^[a-z0-9]+$/)
      .optional(),
    AZURE_SPEECH_VOICE: z
      .string()
      .regex(/^[\w-]+$/)
      .default("hi-IN-SwaraNeural"),
    /* Azure Communication Services: account emails. Production can't start without a mailer. */
    AZURE_EMAIL_CONNECTION: z.string().min(1).optional(),
    AZURE_EMAIL_SENDER: z.string().min(3).optional(),
    /** The most model calls one student may cause in a day; then Witty's built-in brain answers. */
    AI_DAILY_CALLS: z.coerce.number().int().min(1).max(10_000).default(150),
    /** The most voice sessions (up to ten minutes each) one student may start in a day. */
    AI_DAILY_VOICE: z.coerce.number().int().min(1).max(100).default(4),
    /*
     * Where students' programs run (Python, Java, C++, Go, C# and MySQL): a container of its own,
     * with its token. Without it they run beside this server, which production refuses unless
     * RUN_PROGRAMS_HERE says that's meant.
     */
    RUNNER_URL: z.url().optional(),
    RUNNER_TOKEN: z.string().min(16).optional(),
    RUN_PROGRAMS_HERE: z.literal("true").optional(),
    /** Worker threads that grade submissions. Unset: the cores less one, between 1 and 4. */
    GRADER_WORKERS: z.coerce.number().int().min(1).max(32).optional(),
    /** A submission that grades for longer than this is stopped. */
    GRADER_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60_000).default(10_000),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
  })
  .superRefine((config, context) => {
    if (config.OPENAI_API_KEY && !config.OPENAI_CHAT_MODEL && !config.OPENAI_REALTIME_MODEL) {
      context.addIssue({
        code: "custom",
        path: ["OPENAI_CHAT_MODEL"],
        message: "name a model, or the key is never used",
      });
    }
    if (config.RUNNER_URL && !config.RUNNER_TOKEN)
      context.addIssue({ code: "custom", path: ["RUNNER_TOKEN"], message: "the runner needs it" });
    if (config.NODE_ENV !== "production") return;
    if (!config.RUNNER_URL && !config.RUN_PROGRAMS_HERE)
      context.addIssue({
        code: "custom",
        path: ["RUNNER_URL"],
        message: "students' programs need a container of their own in production",
      });
    // In production every origin must be https, or cookies marked Secure would never be sent.
    for (const key of ["APP_ORIGIN", "API_ORIGIN"] as const) {
      if (!config[key].startsWith("https://")) {
        context.addIssue({ code: "custom", path: [key], message: "must be https in production" });
      }
    }
  });

export type Config = z.infer<typeof schema>;

/**
 * Reads and checks the configuration once at start-up, so a missing or malformed setting stops
 * the server immediately with a clear message instead of failing on some later request.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `  ${issue.path.join(".") || "(config)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid configuration:\n${problems}`);
  }
  return parsed.data;
}

export const isProduction = (config: Config) => config.NODE_ENV === "production";
