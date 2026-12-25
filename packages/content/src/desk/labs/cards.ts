import type { LabId } from "@witness/shared";

/**
 * The Lab: small modules, each about one idea. A student reads the theory, plays with a moving
 * simulation, reads what it means, tries it with a goal and in code, then checks themselves. The
 * cards are here; each shelf's text is its own file, downloaded when a module on it opens.
 */
export const LAB_SHELVES = [
  {
    id: "maths",
    title: "Maths You Can See",
    lead: "Vectors, slopes and chance, moved with your own hands.",
  },
  {
    id: "learning",
    title: "How Models Learn",
    lead: "Walking downhill, step sizes, and knowing when to stop.",
  },
  {
    id: "classic",
    title: "Classic Machine Learning",
    lead: "Lines, trees, forests and streets between groups.",
  },
  {
    id: "networks",
    title: "Neural Networks",
    lead: "From one neuron to deep stacks that still learn.",
  },
  {
    id: "language",
    title: "Language Models",
    lead: "How text becomes tokens, attention and the next word.",
  },
  {
    id: "training",
    title: "Training Big Models",
    lead: "Tuning, shrinking and shaping models on a budget.",
  },
  {
    id: "images",
    title: "Images and Generation",
    lead: "Filters, patches and pictures out of noise.",
  },
  { id: "rewards", title: "Learning by Reward", lead: "Trying, scoring and trying again." },
  {
    id: "agents",
    title: "RAG and Agents",
    lead: "Finding the right page, using tools, remembering.",
  },
  {
    id: "production",
    title: "Models in Production",
    lead: "Shipping, watching and paying for real systems.",
  },
] as const;
export type LabShelfId = (typeof LAB_SHELVES)[number]["id"];

export type LabCard = {
  /** `lab-` and the simulation's name. */
  id: string;
  shelf: LabShelfId;
  title: string;
  blurb: string;
  minutes: number;
  sim: LabId;
};

const card = (
  shelf: LabShelfId,
  sim: LabId,
  title: string,
  blurb: string,
  minutes = 15,
): LabCard => ({ id: `lab-${sim}`, shelf, sim, title, blurb, minutes });

export const LAB_CARDS: LabCard[] = [
  card(
    "maths",
    "loop-trace",
    "Follow the Loop",
    "Run Python one line at a time and watch every value.",
    12,
  ),
  card("maths", "vectors", "Adding Vectors", "Arrows, and what it means to add them.", 12),
  card("maths", "dot-product", "The Dot Product", "How much one arrow points along another.", 14),
  card(
    "maths",
    "matrix-transform",
    "A Matrix Moves Space",
    "Rotate, stretch and flatten the whole plane.",
    15,
  ),
  card(
    "maths",
    "derivative",
    "From Secant to Tangent",
    "Zoom in until a curve becomes a slope.",
    14,
  ),
  card(
    "maths",
    "distribution",
    "The Normal Distribution",
    "Centre, spread and the 68-95-99.7 rule.",
    13,
  ),
  card(
    "maths",
    "central-limit",
    "The Central Limit Theorem",
    "Why averages of anything look like a bell.",
    14,
  ),
  card(
    "maths",
    "bayes",
    "Bayes on 1,000 People",
    "A positive test, and what it's really worth.",
    15,
  ),

  card(
    "learning",
    "linear-fit",
    "Fitting a Line",
    "Make the squared mistakes as small as you can.",
    13,
  ),
  card(
    "learning",
    "gradient-descent",
    "Gradient Descent",
    "Walk downhill with only the slope to guide you.",
    15,
  ),
  card(
    "learning",
    "descent-3d",
    "Rolling Down a Hill",
    "Two valleys, one ball, and where it gets stuck.",
    14,
  ),
  card(
    "learning",
    "momentum-race",
    "Three Optimisers Race",
    "Plain descent, momentum and Adam in one valley.",
    15,
  ),
  card(
    "learning",
    "bias-variance",
    "Too Simple, Too Clever",
    "Watch test error fall, then climb again.",
    15,
  ),
  card(
    "learning",
    "regularization",
    "Ridge Regularisation",
    "Hold a wild curve back, a little at a time.",
    13,
  ),

  card(
    "classic",
    "logistic",
    "Logistic Regression",
    "Turn a line into a chance between 0 and 1.",
    14,
  ),
  card(
    "classic",
    "threshold",
    "Precision Against Recall",
    "Move one line and change who gets caught.",
    15,
  ),
  card("classic", "knn", "k-Nearest Neighbours", "Ask the closest points what they think.", 12),
  card("classic", "tree-split", "A Decision Tree Grows", "One yes-or-no question at a time.", 14),
  card(
    "classic",
    "random-forest",
    "A Forest Votes",
    "Forty shaky trees beat one confident one.",
    14,
  ),
  card(
    "classic",
    "boosting",
    "Boosting Fixes Mistakes",
    "Each tree studies what the last one missed.",
    15,
  ),
  card(
    "classic",
    "svm-margin",
    "The Widest Street",
    "The line that keeps both sides furthest away.",
    14,
  ),
  card("classic", "kmeans", "k-Means Clustering", "Centres that chase their own points.", 13),
  card("classic", "pca", "Principal Components", "Find the direction where data varies most.", 14),
  card("classic", "backtest", "Testing a Forecast", "Walk through time and never peek ahead.", 14),
  card(
    "classic",
    "matrix-factorization",
    "Filling the Ratings Table",
    "Guess what someone would think of a film.",
    15,
  ),

  card("networks", "neuron", "One Neuron", "Weights, a bias and a bend.", 12),
  card(
    "networks",
    "forward-pass",
    "Numbers Through a Network",
    "Follow every multiplication, left to right.",
    14,
  ),
  card("networks", "backprop", "Blame Walks Backwards", "The chain rule, one link at a time.", 18),
  card(
    "networks",
    "vanishing-gradient",
    "The Vanishing Gradient",
    "Why early layers of deep networks stop learning.",
    14,
  ),
  card("networks", "dropout", "Dropout", "Switch units off at random, on purpose.", 12),
  card(
    "networks",
    "batch-norm",
    "Batch Normalisation",
    "Pull a layer's numbers back into range.",
    14,
  ),

  card(
    "language",
    "tokenizer",
    "Letters Become Tokens",
    "Type any sentence and watch it split.",
    16,
  ),
  card("language", "embeddings", "A Map of Words", "Meaning as a place you can point to.", 13),
  card(
    "language",
    "attention",
    "Attention for One Word",
    "Which neighbours give a word its meaning.",
    14,
  ),
  card(
    "language",
    "attention-matrix",
    "The Attention Table",
    "Every word asks every other word.",
    16,
  ),
  card(
    "language",
    "transformer-block",
    "Inside a Transformer Block",
    "Seven steps, repeated dozens of times.",
    16,
  ),
  card("language", "softmax", "Softmax and Temperature", "Scores into chances, sharp or flat.", 12),
  card(
    "language",
    "sampling",
    "Choosing the Next Word",
    "Temperature, top-k, top-p and a dice roll.",
    14,
  ),
  card("language", "kv-cache", "The KV Cache", "Stop rereading what never changes.", 14),

  card("training", "lora", "LoRA Fine-Tuning", "Change a giant with two thin tables.", 15),
  card(
    "training",
    "preferences",
    "Learning From Preferences",
    "Teach by choosing, not by explaining.",
    15,
  ),
  card(
    "training",
    "quantization",
    "Quantisation",
    "Fewer bits, smaller model, small mistakes.",
    14,
  ),
  card(
    "training",
    "mixture-of-experts",
    "Mixture of Experts",
    "Send each token to the right specialists.",
    14,
  ),
  card(
    "training",
    "gpu-memory",
    "Will It Fit on the GPU?",
    "Count the gigabytes before you rent.",
    15,
  ),

  card("images", "convolution", "A Convolution Kernel", "A small window that finds edges.", 14),
  card(
    "images",
    "vit-patches",
    "Vision Transformer Patches",
    "Read a picture like a sentence.",
    14,
  ),
  card("images", "autoencoder", "Autoencoder", "Squeeze a picture and see what survives.", 14),
  card("images", "diffusion", "Diffusion", "A picture appears out of pure noise.", 15),

  card("rewards", "bandit", "Which Chai Stall?", "Explore a new one, or go where it's good?", 13),
  card("rewards", "q-learning", "A Robot Learns a Maze", "Value leaks back from the goal.", 16),
  card("rewards", "policy-gradient", "Learning to Aim", "Do more of what scored well.", 15),

  card(
    "agents",
    "chunking",
    "Cutting a Document",
    "One cut in the wrong place loses the answer.",
    13,
  ),
  card(
    "agents",
    "vector-search",
    "Vector Search",
    "Find neighbours without checking everyone.",
    14,
  ),
  card("agents", "rerank", "Reranking", "Fast search first, a careful reader second.", 13),
  card("agents", "agent-loop", "The Agent Loop", "Think, act, look. And how it gets stuck.", 15),
  card(
    "agents",
    "agent-memory",
    "Agent Memory",
    "What slides out of view, and how to keep it.",
    13,
  ),
  card("agents", "mcp", "MCP: Apps Meet Tools", "One way for any app to use any tool.", 13),
  card("agents", "multi-agent", "One Agent or a Team", "When hand-offs pay for themselves.", 13),

  card("production", "data-leakage", "Data Leakage", "A score that's too good to be true.", 14),
  card(
    "production",
    "feature-store",
    "The Feature Store",
    "One question, one answer, everywhere.",
    13,
  ),
  card(
    "production",
    "ci-pipeline",
    "From Push to Release",
    "Seven gates between a laptop and users.",
    13,
  ),
  card(
    "production",
    "canary",
    "A Canary Release",
    "A few users first, with a hand on the brake.",
    13,
  ),
  card("production", "ab-test", "An A/B Test", "Better, or just lucky this week?", 15),
  card("production", "drift", "Data Drift", "The world moves and the model doesn't.", 14),
  card("production", "autoscaling", "Autoscaling", "Copies come and go with the crowd.", 13),
  card("production", "batching", "Continuous Batching", "Never leave a seat on the GPU empty.", 13),
  card(
    "maths",
    "growth",
    "Growth That Multiplies",
    "Multiply a little each step, and watch where it ends.",
    12,
  ),
  card(
    "maths",
    "log-scale",
    "What a Logarithm Counts",
    "How often can you halve it? That's all a log is.",
    12,
  ),
  card(
    "maths",
    "expected-value",
    "Is This Game Worth It?",
    "Chances times rupees: what a bet is worth in the long run.",
    12,
  ),
  card(
    "maths",
    "poisson",
    "Busy Minutes and Quiet Ones",
    "Three a minute on average, and sometimes nine.",
    12,
  ),
  card(
    "maths",
    "correlation",
    "Moving Together",
    "Tighten a cloud into a line, and see what r says.",
    12,
  ),
  card(
    "maths",
    "confidence-interval",
    "Give or Take",
    "How many people must you ask to be sure enough?",
    12,
  ),
  card(
    "maths",
    "p-value",
    "Could It Be Chance?",
    "How often would nothing at all look like this?",
    12,
  ),
  card("maths", "entropy", "How Surprising Is a Coin?", "Surprise, measured in bits.", 12),
  card(
    "learning",
    "cross-entropy",
    "The Price of Being Sure",
    "Sure and wrong costs the most. See how much.",
    12,
  ),
  card(
    "learning",
    "kl-divergence",
    "How Wrong Is a Guess About Chances?",
    "Compare what the model believes with what's true.",
    12,
  ),
  card(
    "learning",
    "learning-curve",
    "More Data or a Larger Model?",
    "Two curves tell you what to spend your money on.",
    12,
  ),
  card(
    "learning",
    "lr-schedule",
    "Warm Up, Then Slow Down",
    "Why step sizes rise first and fall later.",
    12,
  ),
  card(
    "classic",
    "class-imbalance",
    "When Bad Ones Are Rare",
    "98% accurate, and nearly every alarm is false.",
    12,
  ),
  card(
    "classic",
    "calibration",
    "Does 90% Mean 90%?",
    "Compare how sure a model says it is with how often it's right.",
    12,
  ),
  card(
    "classic",
    "expected-cost",
    "Draw the Line by Price",
    "Two mistakes, two prices, one cheapest line.",
    12,
  ),
  card(
    "networks",
    "activations",
    "What a Neuron Lets Through",
    "ReLU, sigmoid and GELU side by side, with their slopes.",
    12,
  ),
  card(
    "networks",
    "weight-init",
    "A Signal Through Fifty Layers",
    "A little too small dies out. A little too large blows up.",
    12,
  ),
  card(
    "networks",
    "gradient-clipping",
    "Shorten the Wild Steps",
    "One huge gradient can ruin a night. Cap it.",
    12,
  ),
  card(
    "images",
    "conv-size",
    "What Size Comes Out?",
    "Kernel, stride and padding, and the size that's left.",
    12,
  ),
  card(
    "language",
    "positional-encoding",
    "Where Is This Word?",
    "Slow and quick waves give each place its own pattern.",
    12,
  ),
  card(
    "language",
    "perplexity",
    "How Many Words Was It Torn Between?",
    "A language model's loss, turned into a number you can picture.",
    12,
  ),
  card(
    "agents",
    "context-cost",
    "Why Long Chats Get Expensive",
    "Every message sends the whole chat again.",
    12,
  ),
  card(
    "training",
    "speculative-decoding",
    "Guess Ahead, Check at Once",
    "A small model guesses, a large one checks. Same text, faster.",
    12,
  ),
  card(
    "training",
    "scaling-law",
    "What Ten Times the Computing Buys",
    "A smooth curve that made companies build huge models.",
    12,
  ),
  card(
    "production",
    "queue-wait",
    "Why 95% Busy Is Too Busy",
    "Fill a server up, and watch the line explode.",
    12,
  ),
  card(
    "production",
    "cache-hit",
    "The Average That Hides People",
    "A cache lowers the average. Not everyone notices.",
    12,
  ),
  card(
    "production",
    "error-budget",
    "How Much May Break?",
    "Three nines are 43 minutes a month. Spend them well.",
    12,
  ),
  card(
    "production",
    "model-routing",
    "Small Model First",
    "Send easy questions to the cheap model, and count again.",
    12,
  ),
];

const byId = new Map(LAB_CARDS.map((entry) => [entry.id, entry]));
export const labCard = (id: string): LabCard | undefined => byId.get(id);
export const isLabModuleId = (id: string): boolean => byId.has(id);

/**
 * Newer ideas: what changed how models are built and run in the last few years, each with the
 * reason people care about it now. Kept by hand, so it's a choice and not a ranking.
 */
export const LAB_NEWER: { id: string; why: string }[] = [
  { id: "lab-kv-cache", why: "Why chatbots answer word by word without getting slower." },
  {
    id: "lab-mixture-of-experts",
    why: "How very large models use only a part of themselves for each word.",
  },
  { id: "lab-preferences", why: "How a model that completes text became one that helps." },
  { id: "lab-lora", why: "Why a student can now tune a large model on one graphics card." },
  { id: "lab-quantization", why: "How a model that needed a server fits on a laptop." },
  { id: "lab-mcp", why: "One plug for all tools, instead of a new connector for each." },
  { id: "lab-multi-agent", why: "When several agents help, and when they only talk." },
  { id: "lab-diffusion", why: "How pictures are made out of noise." },
];
