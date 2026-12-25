import { cell, formula, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import { OUTLINES, type Outline } from "./outlines.js";

/**
 * Generative AI, Foundation: how a language model picks the next token, how to prompt for output a
 * program can trust, and semantic search with embeddings. No API keys: every idea runs on NumPy.
 */

export const genaiLessons = [
  lesson("ai-gen-1-l1", "Next-token probabilities", 14, [
    p("**Goal:** see a language model as a machine that scores every possible next token."),
    p(
      'Given the text so far, a language model outputs one score (a **logit**) for every token in its vocabulary, often 50,000 or more. **Softmax** turns those scores into probabilities that add to 1. Then one token is picked, appended, and the whole thing runs again. That loop is all "generation" is.',
    ),
    formula("P(token i) = exp(zᵢ / T) / Σⱼ exp(zⱼ / T)", "z are the logits; T is the temperature."),
    lab(
      "softmax",
      "Set the temperature near 0.1, then near 5. Which one would write a boring email, and which a wild poem?",
      "Low temperature sharpens towards the top token; high temperature flattens towards a coin toss.",
    ),
    py(`
import numpy as np

logits = np.array([3.0, 2.0, 0.5])          # "chai", "coffee", "juice"
for T in (0.5, 1.0, 2.0):
    z = logits / T
    probs = np.exp(z - z.max()) / np.exp(z - z.max()).sum()
    print(T, probs.round(3))
`),
    tip(
      "Subtracting the largest logit before exp() changes nothing mathematically and stops overflow.",
    ),
    quiz(
      "ai-gen-1-l1-q1",
      "What does temperature 0 (in the limit) do?",
      [
        "Always picks the highest-scoring token",
        "Picks tokens uniformly at random",
        "Stops generation",
      ],
      0,
      "As T shrinks, the top logit's share goes to 1: greedy decoding.",
    ),
  ]),
  lesson("ai-gen-1-l2", "Greedy, top-k and top-p sampling", 15, [
    p('**Goal:** know the decoding strategies behind every "creativity" setting in an AI product.'),
    steps(
      [
        "Greedy",
        "Always take the most likely token. Repeatable, but loops and dull phrasing creep in.",
      ],
      [
        "Top-k",
        "Keep only the k most likely tokens, renormalise, then sample. Cuts off nonsense tails.",
      ],
      [
        "Top-p (nucleus)",
        "Keep the smallest set whose probabilities add to at least p. Adapts: few tokens when the model is sure, more when it isn't.",
      ],
    ),
    cell(
      `
import numpy as np

probs = np.array([0.50, 0.25, 0.15, 0.06, 0.04])
order = np.argsort(-probs)
cumulative = np.cumsum(probs[order])
keep = order[: np.searchsorted(cumulative, 0.9) + 1]
print("top-p 0.9 keeps tokens", sorted(keep.tolist()))
`,
      "Change p to 0.5, then 0.99. How many tokens survive each time?",
    ),
    warn(
      "Sampling makes output different on every run. For anything a program parses or a test checks, use temperature 0 or a fixed seed.",
    ),
  ]),
  lesson("ai-gen-2-l1", "Instructions, context and examples", 14, [
    p("**Goal:** write prompts that work the first time and keep working."),
    p(
      "A prompt is a specification. Vague specs get vague output. Strong prompts have the same parts as a good ticket for a new teammate:",
    ),
    list([
      "**Role and task:** who the model is acting as and exactly what to do.",
      "**Context:** the facts it needs, pasted in. It cannot see your database.",
      "**Examples:** two or three input-output pairs showing the format and edge cases (few-shot).",
      "**Output format:** say precisely what shape the answer takes.",
    ]),
    py(`
prompt = """You label restaurant reviews.
Answer with exactly one word: positive, negative or mixed.

Review: Biryani was great but delivery took an hour.
Label: mixed

Review: Cold food, rude rider.
Label: negative

Review: {review}
Label:"""
print(prompt.format(review="Best dosa in Bengaluru!"))
`),
    tip('Examples beat adjectives. "Be concise" is vague; one concise example is not.'),
  ]),
  lesson("ai-gen-2-l2", "Output a program can trust", 15, [
    p("**Goal:** get structured output and check it before your code uses it."),
    p(
      "Ask for JSON with named fields. Then assume the reply might be wrapped in prose or a code fence, might miss a field, or might put text where a number belongs. **Parse, then validate**, every time. A model's output is untrusted input, exactly like a web form.",
    ),
    steps(
      ["Find", "Pull the first {...} block out of the reply, fenced or not."],
      ["Parse", "json.loads it; on failure, treat the reply as unusable."],
      ["Validate", "Every required field present, each of the right type."],
      ["Recover", "Retry once with the error message, or fall back to a safe default."],
    ),
    cell(
      `
import json, re

reply = 'Sure! Here you go:\\n\`\`\`json\\n{"label": "mixed", "score": 0.6}\\n\`\`\`'
match = re.search(r"\\{.*\\}", reply, re.S)
data = json.loads(match.group(0)) if match else None
print(data)
`,
      'Change the reply so score is "high". What should your code do now?',
    ),
    warn("Never eval() model output, and never pass it to a shell or a database query unchecked."),
  ]),
  lesson("ai-gen-3-l1", "Chunking documents for search", 13, [
    p("**Goal:** split long documents into pieces that a search can find and a model can read."),
    p(
      "Retrieval works on **chunks**, not whole files: a 40-page PDF is too long to embed as one vector and too long to paste into a prompt. Split it into windows of a few hundred words. **Overlap** neighbouring windows a little, so a sentence cut at a boundary still appears whole in one of them.",
    ),
    py(`
words = ("Witness teaches students to code by writing it themselves " * 6).split()
size, overlap = 20, 5
step = size - overlap
chunks = [" ".join(words[i:i + size]) for i in range(0, max(1, len(words) - overlap), step)]
print(len(chunks), "chunks;", "first:", chunks[0][:60], "...")
`),
    quiz(
      "ai-gen-3-l1-q1",
      "Why overlap chunks?",
      [
        "So text cut at a boundary still appears whole somewhere",
        "To make the index bigger",
        "Because embeddings need even numbers of words",
      ],
      0,
      "Without overlap, an answer split across two chunks may be found in neither.",
    ),
  ]),
  lesson("ai-gen-3-l2", "Retrieve, then generate", 16, [
    p("**Goal:** understand retrieval-augmented generation (RAG) end to end."),
    steps(
      ["Index", "Chunk your documents and store an embedding vector for each chunk."],
      ["Retrieve", "Embed the question and take the chunks with the highest cosine similarity."],
      ["Diversify", "Drop near-duplicate chunks so the context isn't the same fact five times."],
      [
        "Generate",
        "Paste the chunks into the prompt and ask the model to answer only from them, citing each.",
      ],
    ),
    lab(
      "attention",
      "Retrieval is attention over your documents: turn the query and watch which tokens get the weight.",
      "A query vector scores every key by dot product, softmax picks the mix. RAG does that over chunks.",
    ),
    p(
      "When a RAG app gives a confident wrong answer, check retrieval first: print the chunks it found. Most failures are the right answer never reaching the prompt, not the model inventing things.",
    ),
    tip(
      "Free tools are enough to build this: sentence-transformers for embeddings, NumPy for search, and a small open model on Hugging Face.",
    ),
  ]),
];

export const GENAI_OUTLINE: Outline = {
  foundation: [
    [
      "How LLMs generate text",
      "Tokens, probabilities, temperature and sampling.",
      ["ai-gen-1-l1", "ai-gen-1-l2"],
    ],
    [
      "Prompting that works",
      "Instructions, examples and structured output.",
      ["ai-gen-2-l1", "ai-gen-2-l2"],
    ],
    [
      "Embeddings and semantic search",
      "Find meaning, not keywords.",
      ["ai-gen-3-l1", "ai-gen-3-l2"],
    ],
  ],
  intermediate: OUTLINES.genai.intermediate,
  advanced: OUTLINES.genai.advanced,
};
