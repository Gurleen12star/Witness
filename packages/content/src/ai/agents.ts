import { cell, lesson, list, p, quiz, steps, tip, warn } from "./kit.js";
import { OUTLINES, type Outline } from "./outlines.js";

/** AI engineering and agents, Foundation: LLM apps that survive production, tool calling, and RAG
 * end to end. The "model" in each exercise is a plain function, so everything runs offline and
 * free; swapping in a real API is one line. */

export const agentsLessons = [
  lesson("ai-agt-1-l1", "An LLM call is an unreliable network call", 13, [
    p("**Goal:** treat a model API like any slow, rate-limited, sometimes-failing service."),
    list([
      "**Latency:** seconds, not milliseconds. Stream tokens so the user sees progress.",
      "**Failures:** timeouts and rate limits happen. Retry with exponential backoff, a few times.",
      "**Cost:** priced per million input and output tokens; output usually costs more.",
      "**Budgets:** cap tokens per request and requests per minute, per user.",
    ]),
    cell(
      `
def cost_rupees(prompt_tokens, output_tokens, in_per_million=25.0, out_per_million=100.0):
    return prompt_tokens / 1e6 * in_per_million + output_tokens / 1e6 * out_per_million

print(round(cost_rupees(1200, 300) * 10_000, 2), "rupees for 10,000 requests")
`,
      "Halve the prompt. How much does a month of 300,000 requests save?",
    ),
  ]),
  lesson("ai-agt-1-l2", "Retries, timeouts and rate limits", 13, [
    p("**Goal:** write the wrapper every production LLM app has."),
    steps(
      ["Try", "Call the model with a timeout."],
      ["Back off", "On a retryable error, wait base × 2ⁿ seconds, then try again."],
      ["Give up", "After a few attempts, raise, and show the user a helpful message."],
      ["Limit", "Refuse new requests once a user exceeds their per-minute limit."],
    ),
    warn("Never retry forever, and never retry errors that won't change, like an invalid request."),
  ]),
  lesson("ai-agt-2-l1", "Tool calling", 14, [
    p("**Goal:** let a model use your functions without giving it the keys to everything."),
    p(
      'You describe tools (name, purpose, arguments). The model replies with a request like `{"tool": "weather", "args": {"city": "Pune"}}`. **Your code** decides whether to run it, runs it, and sends the result back. The model never executes anything itself.',
    ),
    cell(
      `
import json

TOOLS = {"add": lambda a, b: a + b}
reply = '{"tool": "add", "args": {"a": 2, "b": 40}}'
call = json.loads(reply)
print(TOOLS[call["tool"]](**call["args"]))
`,
      "Ask for a tool that doesn't exist. What should your code send back to the model?",
    ),
    quiz(
      "ai-agt-2-l1-q1",
      "Who runs the tool?",
      [
        "Your code, after checking the request",
        "The model, directly",
        "The user's browser, always",
      ],
      0,
      "The model only asks. Validation and execution are yours.",
    ),
  ]),
  lesson("ai-agt-2-l2", "The agent loop", 15, [
    p("**Goal:** build the loop behind every agent, and the limits that keep it safe."),
    steps(
      ["Ask", "Send the conversation so far."],
      ["Act", "If the model requests a tool, run it and append the result."],
      ["Answer", "If the model answers, stop."],
      ["Stop anyway", "After a maximum number of steps, stop and say so: loops do happen."],
    ),
    tip("Log every step. When an agent misbehaves, the transcript is the only way to see why."),
  ]),
  lesson("ai-agt-3-l1", "RAG, end to end", 14, [
    p("**Goal:** connect retrieval to generation with citations a user can check."),
    p(
      'Retrieve the best chunks, number them, and tell the model to answer only from them and cite like [1]. Then check: every citation must point to a chunk you sent, and the answer must say "I don\'t know" when nothing relevant was found.',
    ),
    cell(
      `
chunks = ["Witness is free for students.", "Lab manuals are generated per college."]
prompt = "Answer using only these sources and cite them like [1].\\n"
prompt += "\\n".join(f"[{i + 1}] {c}" for i, c in enumerate(chunks))
prompt += "\\nQuestion: Is Witness free?"
print(prompt)
`,
      "Add a rule for questions the sources can't answer.",
    ),
  ]),
  lesson("ai-agt-3-l2", "Checking answers before users see them", 13, [
    p("**Goal:** catch ungrounded answers automatically."),
    list([
      "**Citation check:** every [n] refers to a real source.",
      "**Overlap check:** each sentence shares enough words with some source.",
      "**Evaluation set:** 30–100 real questions with known answers, run on every change.",
    ]),
    warn("A fluent answer is not a correct one. Measure groundedness, don't eyeball it."),
  ]),
];

export const AGENTS_OUTLINE: Outline = {
  foundation: [
    [
      "LLM apps in production",
      "APIs, streaming, cost and latency budgets.",
      ["ai-agt-1-l1", "ai-agt-1-l2"],
    ],
    [
      "Tool use and function calling",
      "Let a model call your code safely.",
      ["ai-agt-2-l1", "ai-agt-2-l2"],
    ],
    [
      "Building a RAG app end to end",
      "From documents to a cited answer in a web app.",
      ["ai-agt-3-l1", "ai-agt-3-l2"],
    ],
  ],
  intermediate: OUTLINES.agents.intermediate,
  advanced: OUTLINES.agents.advanced,
};
