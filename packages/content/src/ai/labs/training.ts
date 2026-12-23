import { formula, h, list, p, tip, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** Training big models without a big budget. */
export const trainingLabs = [
  labModule("lora", {
    theory: [
      p(
        "You have a model with 7 billion weights and want it to answer like your company's support team. Training all of them needs very expensive GPUs, and leaves you with a second copy of the whole model.",
      ),
      p(
        "**LoRA** leaves the model alone. Beside each big table W it adds two thin tables, A and B, and trains only those. Multiplied together they make a change the same shape as W.",
      ),
      formula("W′ = W + B·A        W: d × d,   B: d × r,   A: r × d"),
      p(
        "With d = 4,096 and rank r = 8, W has 16.8 million numbers and A and B together have 65,536. That's **0.4%**.",
      ),
      h("Why can so few be enough?"),
      p(
        "Teaching a new tone or format doesn't need a new brain. The needed change turns out to be simple: it can be built from a few patterns.",
      ),
      list([
        "The result is a small file, a few dozen MB. Keep one per customer and swap them.",
        "B starts at 0, so training begins exactly at the original model.",
        "**QLoRA** also stores the frozen model in 4 bits, so a 7B model can be tuned on one free or cheap GPU.",
      ]),
      warn(
        "LoRA is good for style and format, and poor at teaching thousands of new facts. For facts that change, use retrieval.",
      ),
    ],
    goal: "Raise the rank until the thin tables train 5% of the layer. Is that still thin?",
    meaning: [
      [
        "The lock",
        "Those numbers will never change, so they need no gradients and no optimiser memory.",
      ],
      ["Thickness of A and B", "The rank: how many patterns the change may use."],
      ["Share of the layer", "Falls as the layer gets wider. LoRA pays off most on big models."],
    ],
    challenge: "At which layer width does rank 16 train less than 1%?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
d, r = 512, 8
W = rng.normal(size=(d, d))
A, B = rng.normal(0, 0.01, (r, d)), np.zeros((d, r))

x = rng.normal(size=d)
print("same as the original at the start:", np.allclose((W + B @ A) @ x, W @ x))
print("trained:", A.size + B.size, "of", W.size, f"= {(A.size + B.size) / W.size:.1%}")
print("rank of any change it can make:", np.linalg.matrix_rank(rng.normal(size=(d, r)) @ A))
`,
    prompt:
      "Which is cheaper to run: W @ x + B @ (A @ x), or (W + B @ A) @ x with the sum worked out beforehand? When would you choose each?",
    read: {
      ask: "After LoRA tuning on 300 chats, the bot has your tone but invents prices. The team wants to raise the rank from 8 to 64. Will that fix it?",
      points: [
        ["No: LoRA teaches style, not reliable facts", "no", "style", "tone", "not facts", "won't"],
        [
          "Look prices up with retrieval or a tool",
          "retriev*",
          "rag",
          "look up",
          "lookup",
          "tool",
          "database",
          "api",
          "catalogue",
        ],
      ],
      model:
        "No. The tuning taught it how to talk, not what things cost, and a higher rank would only make it better at memorising 300 chats. Prices change and must be exact, so look them up with a tool or retrieval and give them to the model.",
    },
    quiz: [
      [
        "Why is B set to 0 at the start?",
        [
          "To save memory",
          "So the tuned model begins identical to the original",
          "Because A is random",
          "It isn't",
        ],
        1,
        "B·A is then 0, so nothing has changed yet.",
      ],
      [
        "d = 1,000 and r = 10. How many numbers are trained instead of 1,000,000?",
        ["10,000", "20,000", "100,000", "1,010"],
        1,
        "1,000 × 10 for B and 10 × 1,000 for A.",
      ],
    ],
    explain: {
      ask: "Your company serves 200 clients, each wanting its own style. Why is LoRA attractive here?",
      points: [
        [
          "One big model is shared",
          "one model",
          "shared",
          "same model",
          "one big",
          "single",
          "base model",
        ],
        [
          "Each client needs only a small file",
          "small file",
          "small",
          "mb",
          "tiny",
          "adapter*",
          "swap*",
          "each client",
        ],
        ["Cheap to train", "cheap*", "less memory", "faster", "one gpu", "cost*"],
      ],
      model:
        "All 200 clients share one big model in memory. Each has only a small adapter file of a few dozen MB, which can be swapped in for their requests. Training each one is also cheap enough to do on a single GPU.",
    },
  }),
  labModule("preferences", {
    theory: [
      p(
        "A model fresh from reading the internet can continue any text, including rude and wrong text. How do you teach it to be helpful? Writing down rules for every case is impossible. But people are very good at one thing: looking at two answers and saying which is better.",
      ),
      list([
        "**1. Supervised tuning (SFT):** show it good example answers.",
        "**2. Collect choices:** two answers to the same prompt, and which one a person prefers.",
        "**3. Learn from the choices.**",
      ]),
      h("Two ways to do step 3"),
      list([
        "**RLHF:** train a second model to predict what people prefer, then use it as a judge while the first one practises.",
        "**DPO:** skip the judge. Directly raise the chance of the chosen answer and lower the rejected one.",
      ]),
      formula(
        "loss = −log σ( β · (margin of chosen over rejected) )",
        "Small when the model already prefers the chosen one.",
      ),
      warn(
        "The model learns to please the people who chose, not to be right. If they liked long, confident answers, you get long, confident answers. This is called **reward hacking**.",
      ),
    ],
    goal: "Pick the medicine example. Which answer did the untrained model prefer, and why is that dangerous?",
    meaning: [
      ["The two bars", "Which answer the model would rather write. They always add to 100%."],
      ["The loss falling", "The model's preference is moving towards what people chose."],
      [
        "Pushes getting smaller",
        "Once the model agrees, there's little left to learn from this pair.",
      ],
    ],
    challenge: "Compare β = 0.2 and β = 2 after five rounds. What does pushing harder risk?",
    code: `
import numpy as np
sig = lambda z: 1 / (1 + np.exp(-z))

margin = -0.9                 # the model prefers the rejected answer
for step in range(6):
    loss = -np.log(sig(margin))
    print(f"step {step}: prefers chosen {sig(margin):.0%}, loss {loss:.3f}")
    margin += 0.8 * (1 - sig(margin))      # the push fades as it agrees
`,
    prompt:
      "What if 20% of the people click the wrong answer by mistake? Average the pushes and see where it settles.",
    read: {
      ask: "After preference training, answers became 60% longer and users rate them higher, but fact-checkers find more mistakes. What happened?",
      points: [
        [
          "People preferred long, confident answers, so it learned that",
          "long*",
          "confident",
          "prefer*",
          "liked",
          "learned to please",
          "please",
        ],
        [
          "It optimised the rating, not the truth",
          "not truth",
          "not correct*",
          "reward hack*",
          "rating",
          "gam*",
          "proxy",
          "not accura*",
        ],
        [
          "Check facts separately or tell raters to check them",
          "check facts",
          "fact*",
          "guideline*",
          "separate*",
          "expert*",
          "penal*",
          "length",
          "instruct*",
        ],
      ],
      model:
        "People tended to choose longer, more confident answers, so the model learned to be long and confident. It improved the rating, not the truth: reward hacking. I'd give raters facts to check, control for length, and measure accuracy separately.",
    },
    quiz: [
      [
        "What does one training example for DPO contain?",
        [
          "One prompt and its answer",
          "A prompt, a chosen answer and a rejected one",
          "A score from 1 to 10",
          "A list of rules",
        ],
        1,
        "It learns from the comparison.",
      ],
      [
        "The model already gives the chosen answer 98%. The next push will be…",
        ["large", "tiny", "negative", "random"],
        1,
        "The push is proportional to 1 minus its present preference.",
      ],
    ],
    explain: {
      ask: "Why ask people to compare two answers instead of giving each a mark out of ten?",
      points: [
        [
          "Comparing is easier and more consistent",
          "easier",
          "consistent",
          "simple*",
          "quick*",
          "agree",
          "same way",
        ],
        [
          "One person's 7 is another's 5",
          "different people",
          "7",
          "strict*",
          "scale",
          "own idea",
          "one person",
          "generous",
          "varies",
        ],
      ],
      model:
        "Marks out of ten mean different things to different people: one person's 7 is another's 5, and it changes with mood. Saying which of two answers is better is quicker, and people agree with each other far more often.",
    },
  }),
  labModule("quantization", {
    theory: [
      p(
        "A weight is normally stored in 32 or 16 bits. Do we need that much detail? If a recipe says 247.3 grams of flour, 250 works just as well. **Quantisation** rounds weights to a few levels, so each needs fewer bits.",
      ),
      formula("stored = round(w / step)        w ≈ stored × step"),
      list([
        "16 bits: 7 billion weights take 14 GB.",
        "8 bits: 7 GB, almost no loss.",
        "4 bits: 3.5 GB, usually a small loss.",
        "2 bits: only 4 levels. Quality falls apart.",
      ]),
      h("The outlier problem"),
      p(
        "The step has to stretch to reach the largest weight. One huge weight makes the step large, and all the ordinary ones get rounded badly. So good methods use a separate step for each row or small group.",
      ),
      tip(
        "Smaller also means faster: most of the time goes on moving weights from memory, and there's now less to move.",
      ),
      warn(
        "Test on your own task. A model can lose nothing on a general test and still get worse at maths, code or Hindi.",
      ),
    ],
    goal: "Lower the bits until the average miss is ten times larger than at 8 bits.",
    meaning: [
      ["Orange lines", "The only values a weight may have now."],
      ["Dots jumping to the lines", "Rounding. Each jump is a small mistake."],
      ["One huge weight added", "The lines spread out to reach it, and the ordinary dots suffer."],
    ],
    challenge: "With the huge weight added, how many bits do you need to match 4 bits without it?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
w = rng.normal(0, 0.5, 4096)

def quantise(w, bits):
    top = 2 ** (bits - 1) - 1
    step = np.abs(w).max() / top
    return np.round(w / step) * step

for bits in (8, 4, 3, 2):
    miss = np.sqrt(np.mean((w - quantise(w, bits)) ** 2))
    print(f"{bits} bits: average miss {miss:.4f}, a 7B model needs {7 * bits / 8:.2f} GB")

w[0] = 12                                   # one outlier
print("4 bits with an outlier:", round(np.sqrt(np.mean((w - quantise(w, 4)) ** 2)), 4))
`,
    prompt:
      "Quantise in groups of 64 weights, each with its own step. How much does the outlier hurt now?",
    read: {
      ask: "A 13B model in 16 bits doesn't fit on your 16 GB GPU. In 4 bits it fits, and your general test drops from 71 to 70. Do you ship it?",
      points: [
        ["It now needs about 6.5 GB, so it fits", "6.5", "fits", "fit*"],
        [
          "First test on your own task and languages",
          "own task",
          "our task",
          "own data",
          "own test*",
          "real question*",
          "hindi",
          "language",
          "users",
          "specific",
        ],
      ],
      model:
        "Probably. It drops from 26 GB to about 6.5 GB, leaving room for the KV cache, and one point is small. But first I'd test on our own questions, including the languages and any maths our users need, because losses can hide in one area.",
    },
    quiz: [
      [
        "How much memory do 13 billion weights need at 8 bits?",
        ["104 GB", "26 GB", "13 GB", "1.6 GB"],
        2,
        "8 bits is 1 byte, so 13 billion bytes.",
      ],
      [
        "Why use a separate step for each small group of weights?",
        [
          "It's simpler",
          "One large weight then harms only its own group",
          "It uses fewer bits",
          "To avoid training",
        ],
        1,
        "The other groups keep a fine step.",
      ],
    ],
    explain: {
      ask: "Why does rounding billions of weights hurt a model so little?",
      points: [
        ["Each error is small", "small", "tiny", "little"],
        [
          "Errors go both ways and cancel in the sums",
          "cancel*",
          "both ways",
          "up and down",
          "some up",
          "average out",
          "balance*",
        ],
        [
          "The model has more detail than it needs",
          "more than it needs",
          "more detail",
          "extra",
          "redundan*",
          "robust",
          "not needed",
        ],
      ],
      model:
        "Each weight moves only a little, some up and some down, so when thousands are added together the errors mostly cancel. Networks also hold more detail than they need, because they were trained with noise and learned to live with it.",
    },
  }),
  labModule("mixture-of-experts", {
    theory: [
      p(
        "A hospital has a heart doctor, an eye doctor and a dentist. You don't see all of them for a toothache. A **mixture of experts** (MoE) works like that: many specialist sub-networks, and a **router** that sends each token to one or two of them.",
      ),
      p(
        "So the model can **know** a great deal (all the experts' weights) while **doing** little work for each token (only the chosen ones).",
      ),
      formula("output = Σ (router's share) × expert(x),  for the top k experts"),
      h("What can go wrong"),
      list([
        "**Everyone goes to the same doctor.** The router finds a favourite and the others never learn. Training adds a penalty for uneven loads.",
        "**All doctors must be in the building.** Every expert's weights sit in GPU memory, even if they're used rarely.",
        "Nobody assigns subjects. Experts specialise by themselves, and usually not in ways a person would name.",
      ]),
    ],
    goal: "Use one expert per token and run through all eight. Are the loads balanced?",
    meaning: [
      ["Percentages", "The router's opinion of how suitable each expert is."],
      ["Thick orange paths", "The chosen experts. Only these do any work."],
      ["Blue dots", "How busy each expert has been so far."],
    ],
    challenge: "Which value of k makes MoE pointless, and why?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
experts, d, k = 8, 16, 2
E = rng.normal(size=(experts, d, d))
router = rng.normal(size=(d, experts))

def moe(x):
    score = x @ router
    top = np.argsort(-score)[:k]
    share = np.exp(score[top] - score[top].max()); share /= share.sum()
    return sum(s * (E[e] @ x) for s, e in zip(share, top)), top

load = np.zeros(experts, dtype=int)
for _ in range(1000):
    _, top = moe(rng.normal(size=d)); load[top] += 1
print("tokens per expert:", load)
print(f"weights held {E.size}, used per token {k * d * d}")
`,
    prompt:
      "Make the router favour expert 0 by adding 5 to its score. What happens to the load, and why is that bad for training?",
    read: {
      ask: "A model card says “46 billion parameters, 12 billion active”. A friend says it will run on a GPU meant for 12B models. Is that right?",
      points: [
        [
          "No: all 46 billion must be in memory",
          "46",
          "all",
          "memory",
          "no",
          "doesn't fit",
          "won't fit",
          "whole",
        ],
        [
          "Only the speed is like a 12B model",
          "speed",
          "fast*",
          "compute",
          "work",
          "12b model",
          "quick*",
        ],
      ],
      model:
        "No. Any expert might be needed for the next token, so all 46 billion weights have to be in memory. Only 12 billion are used per token, so it's about as fast as a 12B model, but needs the memory of a 46B one.",
    },
    quiz: [
      [
        "8 experts, 2 used per token. The expert layers do how much of the full work?",
        ["All", "Half", "A quarter", "An eighth"],
        2,
        "2 of 8.",
      ],
      [
        "What does the balance penalty prevent?",
        [
          "Overfitting",
          "The router always choosing the same experts",
          "Large weights",
          "Slow tokens",
        ],
        1,
        "Unused experts would never learn.",
      ],
    ],
    explain: {
      ask: "Why might a company prefer an MoE model to a normal one with the same number of parameters?",
      points: [
        [
          "It's cheaper or faster for each token",
          "cheaper",
          "faster",
          "less work",
          "less compute",
          "speed",
          "cost*",
        ],
        [
          "It still holds as much knowledge",
          "knowledge",
          "knows",
          "as much",
          "same parameters",
          "capacity",
          "quality",
        ],
      ],
      model:
        "It holds as much knowledge, but each token uses only a small part of the network. So answers come faster and cost less to produce, as long as you have enough memory to hold all of it.",
    },
  }),
  labModule("gpu-memory", {
    theory: [
      p(
        "“CUDA out of memory” is the most common error in deep learning, and you can predict it with a sum on paper. Four things live in the GPU's memory.",
      ),
      list([
        "**Weights:** parameters × bytes each. 7 billion at 2 bytes = 14 GB.",
        "**Gradients:** one per weight you train. The same again.",
        "**Optimiser:** Adam keeps two extra numbers per weight, usually in 4 bytes each: 56 GB for 7 billion.",
        "**Activations:** each layer's results, kept for the backward pass. They grow with the batch size and the length of the text.",
      ]),
      p("So fully training a 7B model takes well over 80 GB, although the model “is only 14 GB”."),
      h("When it doesn't fit"),
      list([
        "Smaller batches, with **gradient accumulation** to make up for it.",
        "**Gradient checkpointing:** throw activations away and work them out again. Slower, much smaller.",
        "**LoRA**, with the frozen model in 4 bits.",
        "Several GPUs.",
      ]),
      tip("Running a model needs none of the training parts: only the weights and the KV cache."),
    ],
    goal: "Find the largest model you could fully train on a free Colab GPU (16 GB). Now try LoRA with 4 bits.",
    meaning: [
      ["The growing bar", "Memory in use, in gigabytes."],
      ["Dashed lines", "Three common cards. A bar past the line means it won't fit."],
      [
        "The optimiser's share",
        "Often the largest part of full training, and the one people forget.",
      ],
    ],
    challenge: "Make a 70B model run (not train) on a single data-centre card.",
    code: `
def training_gb(billions, bits=16, trained=1.0, activations=4):
    weights   = billions * bits / 8
    gradients = billions * trained * bits / 8
    adam      = billions * trained * 8            # two 4-byte numbers each
    return weights + gradients + adam + activations

for name, kw in {"full, 16-bit": {}, "LoRA, 16-bit": {"trained": 0.004},
                 "LoRA, 4-bit": {"trained": 0.004, "bits": 4}}.items():
    print(f"7B {name:<13}: {training_gb(7, **kw):6.1f} GB")
`,
    prompt: "What's the largest full training that fits in 24 GB?",
    read: {
      ask: "Training works with a batch of 4 and runs out of memory with 8, on the backward pass. Which part grew, and what are two ways to still train as if the batch were 32?",
      points: [
        ["The activations", "activation*"],
        [
          "Gradient accumulation",
          "accumulat*",
          "add up gradients",
          "several small batches",
          "before updating",
        ],
        [
          "Gradient checkpointing, lower precision or more GPUs",
          "checkpoint*",
          "precision",
          "more gpu*",
          "another gpu",
          "multiple gpu*",
          "bf16",
          "fp16",
        ],
      ],
      model:
        "The activations: they grow with the batch, while weights, gradients and Adam stay the same. I'd use batches of 4 and accumulate gradients over 8 steps before updating. Gradient checkpointing or lower precision would also make room.",
    },
    quiz: [
      [
        "How much memory do 3 billion weights take in 16 bits?",
        ["3 GB", "6 GB", "48 GB", "24 GB"],
        1,
        "2 bytes each.",
      ],
      [
        "Which part is not needed just to run a model?",
        ["Weights", "KV cache", "Optimiser state", "The input"],
        2,
        "Nothing is being updated.",
      ],
    ],
    explain: {
      ask: "Why does training a model need five or more times the memory of running it?",
      points: [
        ["Every weight also needs a gradient", "gradient*"],
        [
          "The optimiser remembers extra numbers per weight",
          "optimi*",
          "adam",
          "extra numbers",
          "two more",
          "momentum",
        ],
        [
          "Activations are kept for the backward pass",
          "activation*",
          "backward",
          "kept",
          "each layer",
        ],
      ],
      model:
        "Running needs only the weights. Training also needs a gradient for every weight, two more numbers per weight for Adam, and every layer's activations, kept until the backward pass has used them.",
    },
  }),
];
