import { formula, h, list, p, tip, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** Seeing pictures, and making them. */
export const imageLabs = [
  labModule("convolution", {
    theory: [
      p(
        "A photo of 1,000 × 1,000 pixels has 3 million numbers. Connecting each one to a layer of 1,000 units would need 3 billion weights. And a cat in the left corner would have to be learned separately from a cat on the right.",
      ),
      p(
        "A **convolution** slides a small window, usually 3 × 3, across the picture. At each spot it multiplies the 9 pixels by 9 weights and adds them up. The **same 9 weights** are used everywhere, so a pattern learned once is found anywhere.",
      ),
      h("What the weights look for"),
      list([
        "[−1 0 1] in every row: bright on the right, dark on the left. A vertical edge.",
        "All 1/9: an average. A blur.",
        "Big in the middle, negative around: sharpen.",
      ]),
      formula("output size = (input − kernel + 2·padding) / stride + 1"),
      p(
        "Early layers find edges. Later ones combine edges into corners, corners into eyes and wheels, and those into faces and cars. Nobody designs these windows: they're learned.",
      ),
    ],
    goal: "Find weights that light up only on horizontal edges.",
    meaning: [
      ["The small moving window", "The 9 pixels being looked at now."],
      ["Bright spots in the output", "Places where the picture matches the window's pattern."],
      [
        "The output is a little smaller",
        "The window can't hang over the edge. Padding with zeros fixes that.",
      ],
    ],
    challenge: "Make a window whose output is exactly the input, unchanged.",
    code: `
import numpy as np

def convolve(image, kernel):
    k = kernel.shape[0]
    out = np.zeros((image.shape[0] - k + 1, image.shape[1] - k + 1))
    for r in range(out.shape[0]):
        for c in range(out.shape[1]):
            out[r, c] = np.sum(image[r:r + k, c:c + k] * kernel)
    return out

image = np.zeros((5, 6)); image[:, 3:] = 1          # dark left, bright right
edge = np.array([[-1, 0, 1]] * 3)
print(convolve(image, edge))
`,
    prompt: "Turn the image on its side (image.T). What does the same window find now?",
    read: {
      ask: "Your classifier works on photos where the leaf is centred and fails when it's in a corner. You use convolutions, so why might this still happen?",
      points: [
        [
          "The layers at the end use position",
          "end",
          "last layer*",
          "fully connected",
          "dense",
          "flatten*",
          "position",
        ],
        [
          "The training photos were always centred",
          "always centred",
          "always centered",
          "training",
          "only saw",
          "never saw",
          "all centred",
          "middle",
        ],
        [
          "Augment with shifts, or use global average pooling",
          "augment*",
          "shift*",
          "crop*",
          "global average",
          "pool*",
          "random",
        ],
      ],
      model:
        "Convolutions find the leaf anywhere, but the final dense layers still see where it was, and every training photo had it in the middle. I'd add random crops and shifts to the training data, and use global average pooling at the end.",
    },
    quiz: [
      [
        "How many weights does one 3×3 window have on a one-channel picture, without a bias?",
        ["3", "9", "The number of pixels", "27"],
        1,
        "And it uses the same 9 everywhere.",
      ],
      [
        "A 32×32 image, a 5×5 window, no padding, stride 1. Output size?",
        ["32×32", "28×28", "27×27", "30×30"],
        1,
        "32 − 5 + 1 = 28.",
      ],
    ],
    explain: {
      ask: "Why is sharing the same weights across the whole picture such a good idea?",
      points: [
        [
          "A pattern is the same wherever it appears",
          "anywhere",
          "wherever",
          "everywhere",
          "same pattern",
          "any position",
          "different place*",
        ],
        [
          "Far fewer weights to learn",
          "fewer",
          "less weights",
          "small number",
          "less data",
          "less to learn",
        ],
      ],
      model:
        "An edge or an eye looks the same wherever it is, so learning it once is enough to find it anywhere. It also means a handful of weights instead of billions, so the network needs less data and overfits less.",
    },
  }),
  labModule("vit-patches", {
    theory: [
      p(
        "Transformers read sequences of tokens. What if we treat a picture as a sentence? Cut it into squares, say 16 × 16 pixels. Each square is a “word”. Turn it into a vector, add a note of where it was, and use an ordinary transformer. That's a **vision transformer** (ViT).",
      ),
      list(
        [
          "Flatten each patch into a list of numbers.",
          "Multiply by a learned table to get its vector.",
          "Add a **position embedding**, or the model sees a shuffled jigsaw.",
          "Run transformer blocks. Every patch can look at every other.",
        ],
        true,
      ),
      h("Against convolutions"),
      p(
        "A convolution knows from the start that neighbours belong together. A ViT has to learn even that, so it needs far more pictures. Given enough, or after pretraining on millions, it often does better, because from the very first layer it can link things at opposite ends of the picture.",
      ),
      warn(
        "Halving the patch size gives four times as many patches and **sixteen** times as many pairs to compare.",
      ),
    ],
    goal: "Pick a patch on the leaf, then one in the background. Who do they look at?",
    meaning: [
      ["The grid", "How the picture was cut. Everything inside a square becomes one vector."],
      ["Brighter orange", "Where the outlined patch puts its attention."],
      ["The row of patches", "The “sentence” the transformer reads, left to right, top to bottom."],
    ],
    challenge:
      "How many patches does a 224 × 224 photo give with 16 × 16 patches? And how many pairs?",
    code: `
import numpy as np
image = np.arange(12 * 12).reshape(12, 12)
P = 4

patches = (image.reshape(12 // P, P, 12 // P, P)
                .transpose(0, 2, 1, 3)
                .reshape(-1, P * P))
print("patches:", patches.shape)
print("the first one:\\n", patches[0].reshape(P, P))
`,
    prompt: "Put the patches back together into the original image. Check that nothing was lost.",
    read: {
      ask: "You train a ViT from scratch on 3,000 X-rays and get 61%. A small ResNet gets 84%. Has the ViT failed as an idea?",
      points: [
        [
          "3,000 pictures are far too few to start from nothing",
          "too few",
          "little data",
          "more data",
          "not enough",
          "small dataset",
          "3,000",
          "3000",
        ],
        ["Start from a pretrained ViT", "pretrain*", "pre-train*", "fine-tun*", "transfer"],
        [
          "The ResNet already assumes neighbours belong together",
          "neighbour*",
          "nearby",
          "built in",
          "built-in",
          "assum*",
          "local",
          "bias",
        ],
      ],
      model:
        "No. A ResNet starts out knowing that nearby pixels belong together, while a ViT must learn it, which 3,000 pictures can't teach. I'd start from a ViT pretrained on millions of images and fine-tune it on the X-rays.",
    },
    quiz: [
      [
        "What happens without position embeddings?",
        [
          "Training is faster",
          "The model can't tell where each patch was",
          "Patches overlap",
          "Nothing",
        ],
        1,
        "Attention ignores order, so the jigsaw is shuffled.",
      ],
      [
        "A 32×32 image with 8×8 patches gives how many tokens?",
        ["4", "8", "16", "64"],
        2,
        "4 across × 4 down.",
      ],
    ],
    explain: {
      ask: "In what way is a picture like a sentence, and in what way isn't it?",
      points: [
        [
          "Both are parts whose meaning depends on the others",
          "parts",
          "pieces",
          "depend*",
          "together",
          "context",
          "each other",
          "words",
        ],
        [
          "A picture has two directions, not one line",
          "two direction*",
          "2d",
          "up and down",
          "both direction*",
          "no order",
          "not a line",
          "above",
          "rows",
          "neighbours",
        ],
      ],
      model:
        "Both are made of pieces whose meaning depends on the others: a brown patch means one thing beside leaves and another beside a wheel. But a sentence runs in one line, while a picture goes in two directions, so its patches need two-dimensional positions.",
    },
  }),
  labModule("autoencoder", {
    theory: [
      p(
        "Describe a friend's face over the phone so well that an artist could draw it. You can't read out every pixel, so you say what matters: round face, glasses, curly hair. An **autoencoder** learns to do that by itself.",
      ),
      list([
        "The **encoder** squeezes the input into a few numbers.",
        "The **bottleneck** is that short description.",
        "The **decoder** redraws the input from it.",
        "The loss is the difference between the drawing and the original.",
      ]),
      p(
        "Nobody labels anything: the input is its own answer. The bottleneck is what makes it learn. If the middle were as wide as the input, it could simply copy.",
      ),
      h("What it's good for"),
      list([
        "**Finding oddities:** trained on normal products, it redraws a cracked one badly. A large error raises the alarm.",
        "**Cleaning:** give it noisy pictures and ask for clean ones.",
        "**Compressing** before something heavier. Many image generators work inside such a small space.",
      ]),
      p(
        "A plain one can't invent new pictures, because most points in its small space mean nothing. A **variational** autoencoder (VAE) spreads each picture over a little cloud, so the gaps get filled in and you can sample from them.",
      ),
    ],
    goal: "Find the narrowest middle in which you'd still call it a leaf.",
    meaning: [
      ["The funnel", "Information being thrown away on purpose."],
      ["Orange dots", "The few patterns that are kept."],
      ["Blurry edges in the copy", "Small details cost a lot to describe, so they go first."],
    ],
    challenge:
      "After which width does the miss hardly improve? What does that say about the picture?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
hidden = rng.normal(size=(500, 2))                       # really only 2 things vary
X = hidden @ rng.normal(size=(2, 20)) + rng.normal(0, 0.05, (500, 20))

U, s, V = np.linalg.svd(X - X.mean(0), full_matrices=False)     # the best linear autoencoder
for width in (1, 2, 3, 10):
    code = (X - X.mean(0)) @ V[:width].T
    back = code @ V[:width] + X.mean(0)
    print(f"width {width:>2}: miss {np.mean((X - back) ** 2):.4f}")
`,
    prompt:
      "Make one strange row (rng.normal(size=20) * 2) and compare its miss at width 2 with a normal row's.",
    read: {
      ask: "An autoencoder trained on normal engine sounds has a typical error of 0.02. Today one machine gives 0.31. What does that tell you, and what doesn't it tell you?",
      points: [
        [
          "This sound is unlike anything it learned",
          "unlike",
          "unusual",
          "different",
          "never",
          "strange",
          "abnormal",
          "not normal",
          "anomal*",
          "new",
        ],
        [
          "It doesn't say what's wrong, or that anything is broken",
          "not say what",
          "moved microphone",
          "even that something is",
          "doesn't say what",
          "not what",
          "doesn't tell",
          "may not be broken",
          "new microphone",
          "could be",
          "check",
          "not necessarily",
          "inspect",
          "why",
        ],
      ],
      model:
        "The sound is very unlike the normal ones it learned, so someone should look at the machine. It doesn't say what's wrong, or even that something is: a moved microphone or a new kind of job could also cause it.",
    },
    quiz: [
      [
        "What are the labels when you train an autoencoder?",
        ["Classes chosen by people", "The input itself", "Random noise", "There's no loss"],
        1,
        "It must redraw what it was given.",
      ],
      [
        "What happens if the middle is wider than the input?",
        [
          "It learns better patterns",
          "It can just copy and learn little",
          "It can't train",
          "The output is blurry",
        ],
        1,
        "Nothing forces it to choose what matters.",
      ],
    ],
    explain: {
      ask: "Why does making the job harder, with a narrow middle, make the model learn something useful?",
      points: [
        [
          "It can't copy, so it must choose what matters",
          "can't copy",
          "cannot copy",
          "choose",
          "what matters",
          "important",
          "decide",
          "most important",
        ],
        [
          "It has to find patterns that repeat across examples",
          "pattern*",
          "common",
          "structure",
          "repeat*",
          "shared",
          "general",
        ],
      ],
      model:
        "With a narrow middle it can't copy, so it has to decide what matters most and find patterns shared by many examples. Those patterns are the useful part. With a wide middle it could copy everything and understand nothing.",
    },
  }),
  labModule("diffusion", {
    theory: [
      p(
        "Drop ink into water and it spreads until nothing is left to see. Suppose you could learn to run that backwards. **Diffusion** models do it with pictures and noise.",
      ),
      list([
        "**Forwards (easy):** add a little noise to a real picture, again and again, until only noise is left. This needs no learning.",
        "**Backwards (learned):** show a network a noisy picture and ask which noise was added. Take some of it away. Repeat.",
      ]),
      formula("noisy = √ᾱ · picture + √(1 − ᾱ) · noise", "One formula jumps straight to any step."),
      p(
        "Training is surprisingly simple: pick a picture, a step and some noise, then compare the network's guess with the real noise.",
      ),
      h("Where the words come in"),
      p(
        "The caption is turned into vectors, and the network looks at them with attention at every step. **Guidance** makes the caption count for more: work out the guess with and without it, then exaggerate the difference. Too much gives harsh, over-coloured pictures.",
      ),
      tip(
        "The shape is decided in the first steps, the details in the last. That's why you can change a picture's style by adding noise halfway and going back.",
      ),
    ],
    goal: "Play it from noise to picture. At which step could you first tell it was a leaf?",
    meaning: [
      ["The curve", "How much of the picture is left after each noise step."],
      ["Early backward steps", "Large shapes appear."],
      ["Late backward steps", "Edges and texture get sharper, but the shape no longer changes."],
    ],
    challenge:
      "Pause halfway. How much of the picture is mathematically left, and how much can you see?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
picture = np.sin(np.linspace(0, 6, 200))
T = 50
keep = np.cos(np.linspace(0, np.pi / 2, T + 1)) ** 2        # goes from 1 down to 0

for t in (0, 10, 25, 40, 50):
    noise = rng.normal(size=200)
    noisy = np.sqrt(keep[t]) * picture + np.sqrt(1 - keep[t]) * noise
    # If a network knew the noise exactly, it could go straight back:
    back = (noisy - np.sqrt(1 - keep[t]) * noise) / max(np.sqrt(keep[t]), 1e-9)
    print(f"step {t:>2}: kept {keep[t]:.2f}, likeness {np.corrcoef(noisy, picture)[0, 1]:.2f}, recovered {np.allclose(back, picture)}")
`,
    prompt: "Why isn't it recovered at step 50, even when the noise is known exactly?",
    read: {
      ask: "You cut the number of backward steps from 50 to 4 to save money. Pictures come 12 times faster but look smeared. Explain why, and name one fix.",
      points: [
        [
          "Each step now has to remove far too much noise at once",
          "too much",
          "large step*",
          "big step*",
          "bigger step*",
          "at once",
          "jump*",
          "rough",
        ],
        [
          "Use a better sampler or a model distilled for few steps",
          "sampler",
          "distill*",
          "distil*",
          "scheduler",
          "more steps",
          "few-step",
          "consistency",
          "turbo",
          "8",
          "20",
        ],
      ],
      model:
        "With 4 steps, each has to remove a huge amount of noise from a rough guess, so errors aren't corrected and details smear. A better sampler helps at 15 to 20 steps, or use a model that was distilled to work in very few.",
    },
    quiz: [
      [
        "What does the network learn to predict?",
        ["The caption", "The noise that was added", "The next pixel", "The file size"],
        1,
        "Knowing the noise, you can take it away.",
      ],
      [
        "Why do two runs with the same caption give different pictures?",
        [
          "The model changes",
          "They start from different noise",
          "The caption is ignored",
          "Rounding",
        ],
        1,
        "Fix the random seed and you get the same picture.",
      ],
    ],
    explain: {
      ask: "Why build a picture in many small steps instead of asking a network for it in one go?",
      points: [
        ["Removing a little noise is an easy job", "easy", "easier", "small", "little", "simple*"],
        [
          "Later steps can correct earlier mistakes",
          "correct*",
          "fix*",
          "mistake*",
          "improve*",
          "adjust*",
        ],
        [
          "One big step gives a blurry average",
          "blur*",
          "average",
          "one step",
          "too hard",
          "at once",
        ],
      ],
      model:
        "Turning noise into a picture at once is very hard, and a network that tries tends to give a blurry average. Removing a little noise is easy, and each step can correct mistakes the earlier ones made.",
    },
  }),
];
