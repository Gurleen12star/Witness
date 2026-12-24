/** Algorithms as flowcharts that run: the boxes, the arrows, and one real run with its numbers. */

export type FlowBox = {
  id: string;
  /** Flowchart shapes: rounded ends, plain steps, a slanted box for data, a diamond for a question. */
  kind: "end" | "step" | "data" | "ask";
  text: string;
  /** Column and row on the grid; column 1 is the main line. */
  col: number;
  row: number;
};
export type FlowArrow = { from: string; to: string; label?: string };
export type FlowStep = {
  at: string;
  say: string;
  values: [name: string, value: string][];
};
export type Algorithm = {
  id: string;
  title: string;
  idea: string;
  boxes: FlowBox[];
  arrows: FlowArrow[];
  run: FlowStep[];
};

const box = (
  id: string,
  kind: FlowBox["kind"],
  text: string,
  col: number,
  row: number,
): FlowBox => ({ id, kind, text, col, row });
const line = (...ids: string[]): FlowArrow[] =>
  ids.slice(1).map((id, i) => ({ from: ids[i] ?? "", to: id }));
const step = (at: string, say: string, values: [string, string][] = []): FlowStep => ({
  at,
  say,
  values,
});
const n = (value: number, digits = 2) => value.toFixed(digits).replace("-", "−");

/** Training by gradient descent: y = w × x on three points, worked out for real. */
function gradientDescent(): Algorithm {
  const xs = [1, 2, 3];
  const ys = [2, 4, 6];
  const run = [
    step("start", "Three points that lie on y = 2x. The computer isn't told the 2."),
    step("guess", "Start with a weight of 0.", [["w", "0.00"]]),
  ];
  let w = 0;
  for (let round = 1; round <= 5; round++) {
    const guesses = xs.map((x) => w * x);
    const loss = xs.reduce((sum, _, i) => sum + ((guesses[i] ?? 0) - (ys[i] ?? 0)) ** 2, 0) / 3;
    const slope = xs.reduce((sum, x, i) => sum + 2 * ((guesses[i] ?? 0) - (ys[i] ?? 0)) * x, 0) / 3;
    const common: [string, string][] = [
      ["Round", String(round)],
      ["w", n(w, 3)],
    ];
    run.push(
      step(
        "predict",
        `With w = ${n(w, 3)}, it answers ${guesses.map((g) => n(g, 1)).join(", ")}.`,
        [
          ...common,
          ["Answers", guesses.map((g) => n(g, 1)).join(", ")],
          ["Should be", ys.join(", ")],
        ],
      ),
      step("loss", "How wrong is that? Square each miss and take the average.", [
        ...common,
        ["Loss", n(loss, 3)],
      ]),
      step("ask", loss < 0.05 ? "Small enough. Stop here." : "Still too wrong, so carry on.", [
        ...common,
        ["Loss", n(loss, 3)],
        ["Stop below", "0.05"],
      ]),
    );
    if (loss < 0.05) break;
    run.push(
      step("slope", "Which way is downhill? A negative slope means: make w larger.", [
        ...common,
        ["Slope", n(slope, 2)],
      ]),
    );
    const next = w - 0.08 * slope;
    run.push(
      step("update", `Take a step: ${n(w, 3)} − 0.08 × ${n(slope, 2)} = ${n(next, 3)}.`, [
        ["Round", String(round)],
        ["Old w", n(w, 3)],
        ["New w", n(next, 3)],
      ]),
    );
    w = next;
  }
  run.push(step("end", `It found w = ${n(w, 3)}. The real answer is 2.`, [["w", n(w, 3)]]));
  return {
    id: "gradient-descent",
    title: "Gradient descent",
    idea: "Guess, measure how wrong you are, step downhill, and repeat.",
    boxes: [
      box("start", "data", "Training points", 1, 0),
      box("guess", "step", "Start with any weight", 1, 1),
      box("predict", "step", "Predict", 1, 2),
      box("loss", "step", "Measure the loss", 1, 3),
      box("ask", "ask", "Small enough?", 1, 4),
      box("end", "end", "Keep the weight", 1, 5),
      box("slope", "step", "Find the slope", 2, 4),
      box("update", "step", "Step downhill", 2, 2),
    ],
    arrows: [
      ...line("start", "guess", "predict", "loss", "ask"),
      { from: "ask", to: "end", label: "yes" },
      { from: "ask", to: "slope", label: "no" },
      ...line("slope", "update", "predict"),
    ],
    run,
  };
}

/** Three nearest neighbours, on fruit measured by weight and sweetness. */
function neighbours(): Algorithm {
  const fruit = [
    ["apple", 7, 6],
    ["apple", 8, 5],
    ["lemon", 4, 1],
    ["lemon", 5, 2],
    ["apple", 6, 7],
  ] as const;
  const [x, y] = [6, 5];
  const far = fruit
    .map(([name, a, b]) => ({ name, d: Math.hypot(a - x, b - y) }))
    .sort((p, q) => p.d - q.d);
  const list = far.map((f) => `${f.name} ${n(f.d, 1)}`).join(", ");
  return {
    id: "knn",
    title: "Nearest neighbours",
    idea: "To name something new, ask the most similar things you already know.",
    boxes: [
      box("start", "data", "A fruit nobody named", 1, 0),
      box("distance", "step", "Measure the distance to every known fruit", 1, 1),
      box("sort", "step", "Sort, nearest first", 1, 2),
      box("take", "step", "Keep the nearest three", 1, 3),
      box("ask", "ask", "Do they agree?", 1, 4),
      box("sure", "end", "Answer, and say it's sure", 1, 5),
      box("vote", "end", "Answer by majority", 2, 4),
    ],
    arrows: [
      ...line("start", "distance", "sort", "take", "ask"),
      { from: "ask", to: "sure", label: "yes" },
      { from: "ask", to: "vote", label: "no" },
    ],
    run: [
      step("start", "Weight 6, sweetness 5. Is it an apple or a lemon?", [
        ["Weight", "6"],
        ["Sweetness", "5"],
      ]),
      step(
        "distance",
        "Five fruits are already named. Work out how far each one is.",
        fruit.map(([name, a, b]) => [`${name} (${a}, ${b})`, n(Math.hypot(a - x, b - y), 1)]),
      ),
      step("sort", "Put them in order. Nothing was learned in advance; all the work is now.", [
        ["In order", list],
      ]),
      step("take", "Only the first three get a vote.", [
        [
          "Voting",
          far
            .slice(0, 3)
            .map((f) => f.name)
            .join(", "),
        ],
      ]),
      ...(new Set(far.slice(0, 3).map((f) => f.name)).size === 1
        ? [
            step("ask", "All three say the same."),
            step(
              "sure",
              `It's ${far[0]?.name === "apple" ? "an apple" : "a lemon"}, three votes out of three.`,
              [["Answer", far[0]?.name ?? ""]],
            ),
          ]
        : [
            step("ask", "They don't all agree."),
            step("vote", "The larger group wins.", [["Answer", "apple"]]),
          ]),
    ],
  };
}

const treeFlow: Algorithm = {
  id: "decision-tree",
  title: "Growing a decision tree",
  idea: "Find the one question that separates the answers best, then ask again inside each half.",
  boxes: [
    box("start", "data", "Rows that reach this place", 1, 0),
    box("ask", "ask", "All the same answer?", 1, 1),
    box("leaf", "end", "Make it a leaf", 2, 1),
    box("try", "step", "Try every question on every column", 1, 2),
    box("best", "step", "Keep the one with the lowest Gini", 1, 3),
    box("split", "step", "Split the rows in two", 1, 4),
    box("again", "step", "Do the same for each half", 0, 2),
  ],
  arrows: [
    ...line("start", "ask"),
    { from: "ask", to: "leaf", label: "yes" },
    { from: "ask", to: "try", label: "no" },
    ...line("try", "best", "split", "again", "start"),
  ],
  run: [
    step(
      "start",
      "Six students. Who passed? 1 study hour: no. 2: no. 3: no. 5: yes. 6: yes. 7: yes.",
      [
        ["Rows", "6"],
        ["Passed", "3 of 6"],
      ],
    ),
    step("ask", "Half passed and half didn't, so this place is as mixed as it can be.", [
      ["Gini", "0.50"],
    ]),
    step("try", "Hours below 2? Below 3? Below 4? Each question is tried and scored.", [
      ["hours < 2", "0.40"],
      ["hours < 3", "0.25"],
      ["hours < 4", "0.00"],
      ["hours < 6", "0.25"],
    ]),
    step("best", "“Hours below 4” leaves two halves with no mixture at all.", [
      ["Question", "hours < 4"],
      ["Gini after", "0.00"],
    ]),
    step("split", "Three rows go left and three go right.", [
      ["Left", "3 rows, none passed"],
      ["Right", "3 rows, all passed"],
    ]),
    step("again", "Now treat each half as a new, smaller problem."),
    step("start", "The left half first: three students, none passed.", [["Rows", "3"]]),
    step("ask", "All the same answer.", [["Gini", "0.00"]]),
    step(
      "leaf",
      "This place answers “didn't pass”. The right half ends the same way, with “passed”.",
      [["Leaves", "2"]],
    ),
  ],
};

/** k-means on six numbers in a row, worked out for real. */
function kmeansFlow(): Algorithm {
  const spots = [1, 2, 3, 8, 9, 10];
  let centres = [1, 3];
  const run = [
    step("start", "Six shops, by how far along the road they are.", [["Places", spots.join(", ")]]),
    step("place", "Put two centres down anywhere.", [["Centres", centres.join(" and ")]]),
  ];
  let before = "";
  for (let round = 1; round <= 5; round++) {
    const [a, b] = [centres[0] ?? 0, centres[1] ?? 0];
    const left = spots.filter((s) => Math.abs(s - a) <= Math.abs(s - b));
    const right = spots.filter((s) => !left.includes(s));
    run.push(
      step("join", "Every shop joins the centre it's nearest to.", [
        ["Round", String(round)],
        [`Centre at ${n(a, 1)}`, left.join(", ")],
        [`Centre at ${n(b, 1)}`, right.join(", ")],
      ]),
    );
    const mean = (list: number[]) => list.reduce((sum, v) => sum + v, 0) / Math.max(1, list.length);
    const next = [mean(left), mean(right)];
    run.push(
      step("move", "Each centre moves to the average of its shops.", [
        ["Round", String(round)],
        ["First centre", `${n(a, 1)} to ${n(next[0] ?? 0, 1)}`],
        ["Second centre", `${n(b, 1)} to ${n(next[1] ?? 0, 1)}`],
      ]),
    );
    const now = left.join();
    run.push(
      step(
        "ask",
        now === before ? "Nobody changed group." : "Some shops changed group, so go round again.",
        [["Round", String(round)]],
      ),
    );
    centres = next;
    if (now === before) break;
    before = now;
  }
  run.push(
    step("end", "Two groups, found without anyone naming them.", [
      ["Centres", centres.map((c) => n(c, 1)).join(" and ")],
    ]),
  );
  return {
    id: "k-means",
    title: "k-means",
    idea: "Points choose a centre, centres move to their points, until nothing changes.",
    boxes: [
      box("start", "data", "Points without names", 1, 0),
      box("place", "step", "Put k centres down", 1, 1),
      box("join", "step", "Each point joins its nearest centre", 1, 2),
      box("move", "step", "Each centre moves to the middle", 1, 3),
      box("ask", "ask", "Did anyone change group?", 1, 4),
      box("end", "end", "Those are the groups", 1, 5),
    ],
    arrows: [
      ...line("start", "place", "join", "move", "ask"),
      { from: "ask", to: "end", label: "no" },
      { from: "ask", to: "join", label: "yes" },
    ],
    run,
  };
}

const networkFlow: Algorithm = {
  id: "network-training",
  title: "Training a neural network",
  idea: "Numbers go forward to make an answer; blame comes back to fix every weight.",
  boxes: [
    box("start", "data", "A batch of examples", 1, 0),
    box("forward", "step", "Forward pass: layer by layer", 1, 1),
    box("loss", "step", "Compare with the right answers", 1, 2),
    box("back", "step", "Backward pass: blame each weight", 1, 3),
    box("update", "step", "Move every weight a little", 1, 4),
    box("more", "ask", "More batches?", 1, 5),
    box("check", "step", "Test on data it never saw", 1, 6),
    box("better", "ask", "Better than before?", 1, 7),
    box("stop", "end", "Stop, and keep the best one", 1, 8),
    box("save", "step", "Save this version", 2, 7),
  ],
  arrows: [
    ...line("start", "forward", "loss", "back", "update", "more"),
    { from: "more", to: "start", label: "yes" },
    { from: "more", to: "check", label: "no" },
    ...line("check", "better"),
    { from: "better", to: "save", label: "yes" },
    { from: "better", to: "stop", label: "no" },
    { from: "save", to: "start", label: "next epoch" },
  ],
  run: [
    step("start", "32 photos of leaves, some healthy and some not.", [
      ["Batch", "1 of 40"],
      ["Photos", "32"],
    ]),
    step("forward", "Each photo goes through the layers and comes out as one chance.", [
      ["First photo", "0.52 ill"],
    ]),
    step("loss", "The first leaf really was ill, so 0.52 is a weak answer.", [["Loss", "0.69"]]),
    step("back", "The chain rule works out how much each weight added to that loss.", [
      ["Weights blamed", "1,24,000"],
    ]),
    step("update", "Every weight moves a tiny step against its blame.", [
      ["Learning rate", "0.001"],
    ]),
    step("more", "39 batches are left in this epoch.", [["Batches left", "39"]]),
    step("start", "The next 32 photos. This goes round 40 times.", [["Batch", "40 of 40"]]),
    step("forward", "By the last batch the answers are firmer.", [["First photo", "0.81 ill"]]),
    step("loss", "The loss has come down.", [["Loss", "0.34"]]),
    step("back", "Blame again, now smaller."),
    step("update", "And smaller steps with it."),
    step("more", "That was the last batch: one epoch is done.", [["Epoch", "1"]]),
    step("check", "200 photos it has never trained on.", [["Validation loss", "0.38"]]),
    step("better", "Yes, it's the best so far.", [["Best before", "none"]]),
    step("save", "Keep a copy, then start the next epoch.", [["Saved", "epoch 1"]]),
    step("start", "Many epochs later. The training loss is still falling.", [
      ["Epoch", "14"],
      ["Training loss", "0.04"],
    ]),
    step("more", "All its batches are done.", [["Batches left", "0"]]),
    step("check", "But on new photos it's getting worse: it has started to memorise.", [
      ["Validation loss", "0.31"],
      ["Best", "0.22"],
    ]),
    step("better", "No. It hasn't improved for five epochs."),
    step("stop", "Stop here, and use the copy from epoch 9.", [["Kept", "epoch 9"]]),
  ],
};

const llmFlow: Algorithm = {
  id: "llm-answer",
  title: "How an LLM writes",
  idea: "It chooses one token, adds it to the text, and starts again with the longer text.",
  boxes: [
    box("start", "data", "Your message", 1, 0),
    box("tokens", "step", "Cut into tokens", 1, 1),
    box("vectors", "step", "Tokens become vectors", 1, 2),
    box("attend", "step", "Attention: words look at words", 1, 3),
    box("think", "step", "Feed-forward layers", 1, 4),
    box("scores", "step", "A chance for every next token", 1, 5),
    box("pick", "step", "Pick one", 1, 6),
    box("ask", "ask", "Is it the stop token?", 1, 7),
    box("add", "step", "Add it to the text", 2, 5),
    box("end", "end", "Show the answer", 1, 8),
  ],
  arrows: [
    ...line("start", "tokens", "vectors", "attend", "think", "scores", "pick", "ask"),
    { from: "ask", to: "end", label: "yes" },
    { from: "ask", to: "add", label: "no" },
    { from: "add", to: "vectors" },
  ],
  run: [
    step("start", "“The capital of Kerala is”"),
    step("tokens", "Six pieces. A long word can be more than one.", [
      ["Tokens", "The, capital, of, Ker, ala, is"],
    ]),
    step("vectors", "Each piece becomes a list of numbers that carries its meaning and place.", [
      ["Each one", "4,096 numbers"],
    ]),
    step("attend", "“is” looks back, and gives most of its attention to “capital” and “Kerala”.", [
      ["capital", "0.41"],
      ["Ker, ala", "0.38"],
    ]),
    step("think", "Attention and feed-forward layers repeat, one block after another.", [
      ["Blocks", "32"],
    ]),
    step("scores", "The last position becomes a chance for every token it knows.", [
      ["Th", "0.93"],
      ["Koch", "0.03"],
      ["the", "0.01"],
    ]),
    step("pick", "Take the likeliest, or roll the dice when the temperature is up.", [
      ["Picked", "Th"],
    ]),
    step("ask", "No, that's an ordinary token."),
    step("add", "“The capital of Kerala is Th”", [["Tokens now", "7"]]),
    step("vectors", "Round again with one more token. The earlier work is kept in a cache."),
    step("scores", "Now it's nearly certain how the word goes on.", [["iru", "0.98"]]),
    step("pick", "“iru”, then “vananthapuram” on the next round.", [["Picked", "iru"]]),
    step("ask", "After the whole name comes the stop token.", [["Next", "stop"]]),
    step("end", "“Thiruvananthapuram.” It never looked anything up: it continued the text."),
  ],
};

const ragFlow: Algorithm = {
  id: "rag",
  title: "Answering from documents (RAG)",
  idea: "Find the right pages first, then let the model answer from those pages only.",
  boxes: [
    box("start", "data", "A question", 1, 0),
    box("embed", "step", "Turn it into a vector", 1, 1),
    box("search", "step", "Search by meaning and by words", 1, 2),
    box("rank", "step", "Rerank the best twenty", 1, 3),
    box("ask", "ask", "Is anything close enough?", 1, 4),
    box("sorry", "end", "Say it isn't in the documents", 2, 4),
    box("prompt", "step", "Prompt: pages, rule, question", 1, 5),
    box("model", "step", "The model writes an answer", 1, 6),
    box("check", "ask", "Does every claim quote a page?", 1, 7),
    box("end", "end", "Show it with its sources", 1, 8),
  ],
  arrows: [
    ...line("start", "embed", "search", "rank", "ask"),
    { from: "ask", to: "sorry", label: "no" },
    { from: "ask", to: "prompt", label: "yes" },
    ...line("prompt", "model", "check"),
    { from: "check", to: "end", label: "yes" },
    { from: "check", to: "prompt", label: "no" },
  ],
  run: [
    step("start", "“Can I leave the hostel after ten at night?”"),
    step("embed", "The question becomes a list of numbers, near other text that means the same."),
    step("search", "Meaning finds “late entry”. Words find “hostel”. Both lists are joined.", [
      ["Found", "20 pages"],
    ]),
    step("rank", "A slower, more careful model reads each one beside the question.", [
      ["hostel-4", "0.91"],
      ["hostel-1", "0.74"],
      ["mess-2", "0.12"],
    ]),
    step("ask", "Two pages are well above the line.", [["Line", "0.50"]]),
    step(
      "prompt",
      "Only those two pages go in, with the rule: quote the page, or say you don't know.",
      [["Pages", "2"]],
    ),
    step("model", "“Yes, with the warden's permission [hostel-4]. The gate opens at 6 am.”"),
    step("check", "The second sentence quotes nothing. Send it back.", [["Without a source", "1"]]),
    step("prompt", "The same pages, with the unsupported sentence pointed out."),
    step("model", "“Yes, with the warden's written permission [hostel-4].”"),
    step("check", "Every claim has its page.", [["Without a source", "0"]]),
    step("end", "The student gets an answer and a link to the page it came from."),
  ],
};

const agentFlow: Algorithm = {
  id: "agent",
  title: "An agent with tools",
  idea: "Think, use a tool, look at what came back, and stop when the job is done.",
  boxes: [
    box("start", "data", "A goal", 1, 0),
    box("think", "step", "Decide the next move", 1, 1),
    box("done", "ask", "Is the job done?", 1, 2),
    box("end", "end", "Answer", 2, 2),
    box("risk", "ask", "Could it do harm?", 1, 3),
    box("human", "step", "Ask a person first", 2, 3),
    box("tool", "step", "Call the tool", 1, 4),
    box("look", "step", "Read the result into memory", 0, 3),
    box("limit", "ask", "Too many steps?", 0, 1),
    box("stop", "end", "Stop and explain", 0, 0),
  ],
  arrows: [
    ...line("start", "think", "done"),
    { from: "done", to: "end", label: "yes" },
    { from: "done", to: "risk", label: "no" },
    { from: "risk", to: "human", label: "yes" },
    { from: "risk", to: "tool", label: "no" },
    ...line("human", "tool", "look", "limit"),
    { from: "limit", to: "think", label: "no" },
    { from: "limit", to: "stop", label: "yes" },
  ],
  run: [
    step("start", "“Cancel my Tuesday train and tell me the refund.”"),
    step("think", "It needs the booking before it can do anything.", [
      ["Next move", "find_booking"],
    ]),
    step("done", "Not yet."),
    step("risk", "Looking something up changes nothing, so no."),
    step("tool", "find_booking(day = “Tuesday”)", [["Step", "1 of 8"]]),
    step("look", "One booking came back.", [
      ["PNR", "ends 4471"],
      ["Fare", "₹1,240"],
    ]),
    step("limit", "One step used out of eight."),
    step("think", "Now it can cancel.", [["Next move", "cancel_ticket"]]),
    step("done", "Not yet."),
    step("risk", "Yes: a cancelled ticket can't be brought back."),
    step("human", "“Cancel PNR ending 4471? You'd get ₹1,060 back.” The person says yes.", [
      ["Approved", "yes"],
    ]),
    step("tool", "cancel_ticket(pnr = “…4471”)", [["Step", "2 of 8"]]),
    step("look", "The railway confirms it.", [
      ["Refund", "₹1,060"],
      ["Arrives", "in 5 days"],
    ]),
    step("limit", "Two steps used."),
    step("think", "Nothing is left to do.", [["Next move", "answer"]]),
    step("done", "Yes."),
    step("end", "“Done. ₹1,060 will reach your account within 5 days.”"),
  ],
};

const projectFlow: Algorithm = {
  id: "ml-project",
  title: "A machine learning project",
  idea: "Most of the work is before and after the model, and it never quite ends.",
  boxes: [
    box("start", "data", "A business problem", 1, 0),
    box("need", "ask", "Does it need ML?", 1, 1),
    box("rules", "end", "Write a simple rule", 2, 1),
    box("data", "step", "Collect and clean data", 1, 2),
    box("split", "step", "Lock away a test set", 1, 3),
    box("train", "step", "Baseline first, then models", 1, 4),
    box("good", "ask", "Beats the baseline?", 1, 5),
    box("ship", "step", "Release to a few users", 1, 6),
    box("watch", "step", "Watch it every day", 1, 7),
    box("drift", "ask", "Has the world changed?", 0, 7),
  ],
  arrows: [
    ...line("start", "need"),
    { from: "need", to: "rules", label: "no" },
    { from: "need", to: "data", label: "yes" },
    ...line("data", "split", "train", "good"),
    { from: "good", to: "data", label: "no" },
    { from: "good", to: "ship", label: "yes" },
    ...line("ship", "watch", "drift"),
    { from: "drift", to: "data", label: "yes" },
    { from: "drift", to: "watch", label: "no" },
  ],
  run: [
    step("start", "“Too many of our fruit deliveries arrive spoiled.”", [["Spoiled", "9%"]]),
    step("need", "Heat, distance and packing mix in ways nobody can write as one rule. Yes."),
    step("data", "A year of deliveries. A tenth of the temperatures are missing.", [
      ["Rows", "84,000"],
      ["Missing", "10%"],
    ]),
    step("split", "The last two months are locked away until the end.", [["Test rows", "13,000"]]),
    step("train", "Baseline: “hot day means spoiled”. Then a gradient boosting model.", [
      ["Baseline F1", "0.41"],
      ["Model F1", "0.44"],
    ]),
    step("good", "Barely, and not enough to pay for itself."),
    step("data", "Drivers know something the table doesn't: how long the van stood in the sun.", [
      ["New column", "minutes parked"],
    ]),
    step("split", "The same two months stay locked."),
    step("train", "The same model with one better column.", [["Model F1", "0.67"]]),
    step("good", "Clearly."),
    step("ship", "One city in five gets the warnings first.", [["Users", "20%"]]),
    step("watch", "Spoiled deliveries there are down.", [["Spoiled", "5%"]]),
    step("drift", "Not yet."),
    step("watch", "In June the company buys cooled vans."),
    step("drift", "Yes: heat no longer means what it did."),
    step("data", "Collect again and train again. That's the job.", [["Version", "2"]]),
  ],
};

export const ALGORITHMS: Algorithm[] = [
  gradientDescent(),
  neighbours(),
  treeFlow,
  kmeansFlow(),
  networkFlow,
  llmFlow,
  ragFlow,
  agentFlow,
  projectFlow,
];
