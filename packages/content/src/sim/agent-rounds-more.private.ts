import { defineRound, drawBoard, need, type BuiltRound } from "./kit.js";
import { LLM, put } from "./agent-rounds.private.js";
import { catalogue, collegeRules, jsonRows, judged, longChats } from "./agent-rounds-data.js";

/** More AI agent rounds: memory, shopping, answers with sources, and judging the judge. */

const idea = (label: string, ...any: string[]) => ({ label, any });

/* ------------------------------------------------------------------ 3. The window */

const WINDOW_START = `
"""Fits a conversation into a model's window without losing what matters."""
from llm import count_tokens

SYSTEM = "You help customers of Tentwala with repairs. Be short and exact."


class Window:
    def __init__(self, limit, reply_room, summarise):
        self.limit = limit          # all tokens: what goes in and what comes out share it
        self.reply_room = reply_room  # kept free for the answer
        self.summarise = summarise    # a function: list of turns -> a short text

    def cost(self, turns):
        """Tokens of a list of turns, 3 extra for each: its role and its borders."""
        raise NotImplementedError("your turn: count")

    def fit(self, turns):
        """What to send: a system turn, maybe a summary, then turns in their order."""
        raise NotImplementedError("your turn: fit")
`;
const W_COUNT = `        return sum(count_tokens(turn["text"]) + 3 for turn in turns)`;
const W_FIT = `        system = {"role": "system", "text": SYSTEM}
        room = self.limit - self.reply_room - self.cost([system])
        if room <= 0:
            raise ValueError("the window is smaller than the instructions and the reply")
        if not turns:
            return [system]
        if self.cost(turns) <= room:
            return [system, *turns]
        keep = {len(turns) - 1}  # the question itself always goes in
        keep.update(i for i, turn in enumerate(turns) if turn.get("pinned"))
        if self.cost([turns[i] for i in keep]) > room:
            raise ValueError("the pinned turns alone don't fit")
        summary_room = 60
        for i in range(len(turns) - 2, -1, -1):
            if i in keep:
                continue
            if self.cost([turns[j] for j in keep] + [turns[i]]) + summary_room > room:
                break
            keep.add(i)
        dropped = [turn for i, turn in enumerate(turns) if i not in keep]
        kept = [turns[i] for i in sorted(keep)]
        note = {"role": "system", "text": "Earlier: " + self.summarise(dropped)}
        if self.cost(kept) + self.cost([note]) <= room:
            return [system, note, *kept]
        return [system, *kept]`;

const windowRound = defineRound({
  id: "sim-agent-window",
  role: "ai_engineer",
  difficulty: "medium",
  minutes: 60,
  title: "The Agent That Forgot the Order Number",
  company: "Tentwala",
  hook: "Long chats overflow the model's window. Keep what matters, drop the rest, and never lose the question.",
  skills: ["context window", "tokens", "memory", "summaries"],
  agent: {
    title: "Tentwala's chat memory",
    tries: [
      {
        message: "K101 with 400 tokens",
        watch: "how much of the chat is sent, and how much room is left for the reply.",
      },
      {
        message: "K102 with 200 tokens",
        watch: "whether the order number survives. The customer pinned it.",
      },
      {
        message: "K105 with 120 tokens",
        watch: "what the given version cuts off: it's the newest message.",
      },
    ],
  },
  question: {
    story: [
      "Tentwala repairs tents by chat. A repair takes days, so a chat grows to forty messages. The model has a window: the instructions, the chat and its reply must fit in it together.",
      "The first version sends the first messages and cuts when the window is full. So in long chats the model never sees the last question, and answers one from Monday.",
    ],
    goals: [
      "Count tokens before you send.",
      "Keep the newest turns and the pinned ones.",
      "Sum up what's dropped.",
    ],
    must: [
      "`cost(turns)` is the tokens of each text plus 3 for each turn.",
      "The system turn, the chat and `reply_room` never cost more than `limit` together.",
      "The last turn is always in, and so is every turn with `pinned`.",
      "Of the others, take the newest without a gap, and keep 60 tokens for a summary.",
      "If turns were dropped, a system turn `Earlier: …` from `summarise` stands before the chat, when it fits.",
      "The order of turns stays. If even the pinned turns don't fit, raise `ValueError`.",
    ],
    nice: ["Show the share of the window that's used."],
    theory: [
      {
        type: "p",
        text: "Models read **tokens**: pieces of words. English has about four letters to a token; Hindi written in Devanagari has far fewer, so the same sentence costs more. A quick guess is good for a progress bar, and the exact count is what decides.",
      },
      {
        type: "formula",
        text: "instructions + conversation + reply ≤ window",
        caption: "Input and output share one window.",
      },
      {
        type: "table",
        head: ["Way to make room", "Keeps", "Loses"],
        rows: [
          ["Cut the oldest", "What was said last", "The order number from the first message"],
          ["Sum up the oldest", "The gist", "Exact numbers, unless you pin them"],
          ["Pin facts", "What must never go", "Nothing, but it uses room"],
        ],
      },
      {
        type: "note",
        tone: "tip",
        text: "A larger window doesn't end the problem. More text costs more on every turn, and models overlook things in the middle of a long text.",
      },
    ],
    client: [
      {
        topic: "What's pinned",
        any: ["pinned", "pin", "important"],
        answer:
          "The app pins a message when it holds an order number, an address or a date. Those must never be dropped.",
      },
      {
        topic: "Is the summary a must",
        any: ["summary", "summarise", "sum up"],
        answer:
          "It's good to have. If there's no room left for it, leave it out, but never a pinned turn.",
      },
      {
        topic: "Room for the reply",
        any: ["reply", "answer", "output"],
        answer:
          "Replies need up to 40 tokens. If there's less, they stop in the middle of a word, and customers complain.",
      },
    ],
  },
  data: {
    files: [
      {
        path: "data/chats.json",
        about:
          "28 chats with up to 44 turns each. Every turn has a role, a text and whether it's pinned.",
        preview: [],
      },
    ],
    look: ["Chats with several pinned turns.", "How far back the oldest pinned turn is."],
    ignore: ["The chats' ids."],
    traps: [
      "Pinned turns can be the oldest: “the last ten” isn't enough.",
      "The summary costs tokens too.",
    ],
  },
  examples: {
    items: [
      {
        input: "Three short turns in a large window",
        output: "The system turn and all three",
        why: "Nothing has to go, so nothing is summed up.",
      },
      {
        input: "40 turns, turn 2 is pinned",
        output: "System, summary, turn 2, the newest turns",
        why: "The pinned one stays, in its place.",
      },
    ],
    bad: {
      output: "The first turns until it's full",
      why: "The question is the last turn. It's the only one that must be there.",
    },
  },
  playground: [],
  board: {
    needs: [
      need("The conversation", ["memory", "data"], [], "Where the turns are kept."),
      need(
        "Counting tokens",
        ["app", "check", "tool"],
        ["count", "token"],
        "You can't fit what you haven't measured.",
      ),
      need(
        "The summary",
        ["model", "tool"],
        ["summar", "sum up"],
        "What happens to the turns that go.",
      ),
      need(
        "Room for the reply",
        ["check", "app", "note"],
        ["reply", "answer", "room"],
        "Output shares the window.",
      ),
      need("The model", ["model"], [], "Who gets the result."),
    ],
    model: drawBoard(
      [
        [
          "memory:All turns",
          "app:Count tokens",
          "check:Room for the reply?",
          "model:Model answers",
        ],
        ["model:Summary of old turns", "note:Pinned turns always stay"],
      ],
      [
        ["Count tokens", "Summary of old turns", "too long"],
        ["Summary of old turns", "Model answers"],
      ],
    ),
  },
  files: {
    "main.py": `
"""Shows how each chat fits into a window of 300 tokens."""
import json

from summary import summarise
from window import Window

chats = json.load(open("data/chats.json", encoding="utf-8"))
window = Window(300, 40, summarise)
for chat in chats[:12]:
    try:
        sent = window.fit(chat["turns"])
        used = window.cost(sent) + 40
        print(f"{chat['id']}: {len(chat['turns']):2} turns, {len(sent):2} sent, {used / 300:.0%} of the window")
    except ValueError as error:
        print(f"{chat['id']}: {error}")
`,
    "window.py": WINDOW_START,
    "llm.py": LLM,
    "summary.py": `
"""Sums up turns in a few words, as a small model would."""


def summarise(turns):
    said = [turn["text"].split(".")[0] for turn in turns if turn["role"] == "user"]
    return f"{len(turns)} earlier messages, about: " + "; ".join(dict.fromkeys(said[:3]))[:90]
`,
    "play.py": `
"""One chat in a window of the size you name: "K102 with 200 tokens"."""
import json
import re

from llm import count_tokens
from summary import summarise


def play(whose, message):
    chats = {c["id"]: c for c in json.load(open("data/chats.json", encoding="utf-8"))}
    found = re.search(r"(K\\d+)\\D+(\\d+)", message)
    if not found or found.group(1) not in chats:
        return [{"kind": "error", "title": "Name a chat and a window", "text": "Like K102 with 200 tokens. Chats go from K101 to K128.", "bad": True}]
    turns, limit = chats[found.group(1)]["turns"], int(found.group(2))
    steps = [{"kind": "check", "title": f"{len(turns)} turns, {sum(count_tokens(t['text']) + 3 for t in turns)} tokens", "text": f"The window has {limit}, and 40 are kept for the reply."}]
    if whose == "given":
        sent, used = [], 16
        for turn in turns:
            if used + count_tokens(turn["text"]) > limit:
                break
            sent.append(turn)
            used += count_tokens(turn["text"])
    else:
        from window import Window
        try:
            sent = Window(limit, 40, summarise).fit(turns)
        except ValueError as error:
            return steps + [{"kind": "check", "title": "Refused", "text": str(error)}]
    for turn in sent:
        steps.append({"kind": "tool" if turn["role"] == "system" else "model", "title": turn["role"] + (", pinned" if turn.get("pinned") else ""), "text": turn["text"], "tokens": count_tokens(turn["text"]) + 3})
    lost = [t for t in turns if t["pinned"] and t not in sent]
    if turns[-1] not in sent:
        steps.append({"kind": "error", "title": "The last question isn't in it", "text": turns[-1]["text"], "bad": True})
    elif lost:
        steps.append({"kind": "error", "title": f"{len(lost)} pinned turns are lost", "text": lost[0]["text"], "bad": True})
    else:
        steps.append({"kind": "answer", "title": "The question and every pinned turn are there", "text": ""})
    return steps
`,
    "data/chats.json": jsonRows(longChats()),
  },
  solution: { "window.py": put(WINDOW_START, { count: W_COUNT, fit: W_FIT }) },
  visible: [
    [
      "Counts tokens and borders",
      `
from window import Window
expect_equal(Window(99, 9, None).cost([{"role": "user", "text": "Hello there"}, {"role": "user", "text": "ok"}]), 9)`,
    ],
    [
      "Sends everything when it fits",
      `
from window import Window
turns = [{"role": "user", "text": "Hi"}, {"role": "assistant", "text": "Hello"}, {"role": "user", "text": "Thanks"}]
expect_equal(Window(500, 40, lambda t: "x").fit(turns)[1:], turns)`,
    ],
    [
      "Always keeps the question",
      `
import json
from summary import summarise
from window import Window
turns = max(json.load(open("data/chats.json", encoding="utf-8")), key=lambda c: len(c["turns"]))["turns"]
expect_equal(Window(420, 40, summarise).fit(turns)[-1], turns[-1])`,
    ],
  ],
  hidden: [
    [
      "Fits every chat in every window, or says that it can't",
      `
import json
from summary import summarise
from window import Window
fitted = 0
for chat in json.load(open("data/chats.json", encoding="utf-8")):
    turns = [{**t, "n": i} for i, t in enumerate(chat["turns"])]
    for limit in (140, 220, 400, 5000):
        window = Window(limit, 40, summarise)
        try:
            sent = window.fit(turns)
        except ValueError:
            continue
        fitted += 1
        check(window.cost(sent) + 40 <= limit, f"{chat['id']} costs more than {limit}")
        numbers = [t["n"] for t in sent if "n" in t]
        check(numbers == sorted(numbers) and numbers[-1] == len(turns) - 1, "order kept, and the question is last")
        check({t["n"] for t in turns if t["pinned"]} <= set(numbers), "a pinned turn is missing")
check(fitted > 70, "most of them fit")`,
    ],
    [
      "Sums up what it drops, only then",
      `
import json
from window import Window
turns = [{"role": "user", "text": f"word number {i} is here"} for i in range(60)]
sent = Window(300, 40, lambda gone: f"{len(gone)} gone").fit(turns)
expect_equal(sent[1]["text"], f"Earlier: {60 - (len(sent) - 2)} gone")
expect_equal(sent[2:], turns[-(len(sent) - 2):])`,
    ],
    [
      "Refuses a window that's too small",
      `
from window import Window
for turns, limit in (([{"role": "user", "text": "hi"}], 50), ([{"role": "user", "text": "a b c d e f g h " * 9, "pinned": True}, {"role": "user", "text": "ok"}], 90)):
    try:
        Window(limit, 40, lambda t: "x").fit(turns)
        check(False, "expected a ValueError")
    except ValueError:
        pass`,
    ],
  ],
  hints: [
    "Work with positions, not with the turns themselves: a set of indices to keep makes order easy.",
    "Put in the last turn and the pinned ones first. Only then see how many of the newest still fit.",
    "Stop at the first turn that doesn't fit. If you go on, the chat gets holes.",
  ],
  mistakes: [
    "Forgetting that the reply needs room.",
    "Skipping a long turn and taking older ones, so the chat has a gap.",
    "Summing up pinned facts.",
  ],
  assistant: {
    ask: [
      {
        any: ["pinned", "keep"],
        answer:
          "Start with `keep = {last}` and add every index that's pinned. If those alone don't fit, that's an error to show, not to hide.",
      },
    ],
    plan: [
      "Count tokens with the borders.",
      "Handle the two easy cases: all of it fits, nothing can fit.",
      "Keep the question and pinned turns, then the newest.",
      "Add a summary if it fits.",
    ],
    changes: [
      {
        id: "count",
        title: "Count tokens",
        file: "window.py",
        code: W_COUNT,
        replaces: ['raise NotImplementedError("your turn: count")'],
        within: "cost",
        note: "The text plus 3 for each turn.",
      },
      {
        id: "last",
        title: "Keep the last ten turns",
        file: "window.py",
        code: `        system = {"role": "system", "text": SYSTEM}
        return [system, *turns[-10:]]`,
        replaces: ['raise NotImplementedError("your turn: fit")'],
        within: "fit",
        note: "Simple, and usually enough.",
        flaw: "Ten long turns can overflow, and a pinned order number from the first message is lost. Turns aren't a measure; tokens are.",
      },
    ],
  },
  defend: [
    {
      question: "Why not just use a model with a million tokens?",
      points: [
        idea(
          "Every turn costs money and time again",
          "cost",
          "expens",
          "slow",
          "money",
          "time",
          "latency",
        ),
        idea(
          "Models overlook things in long texts",
          "middle",
          "overlook",
          "lost",
          "miss",
          "focus",
          "attention",
        ),
      ],
      model:
        "The whole chat is sent on every turn, so it costs more and gets slower each time. And models overlook facts in the middle of a long text. A small, chosen context is better.",
    },
    {
      question: "Why is the order number pinned and not left to the summary?",
      points: [
        idea(
          "Summaries lose or change exact details",
          "exact",
          "lose",
          "change",
          "wrong",
          "detail",
          "number",
        ),
        idea(
          "A wrong number has consequences",
          "wrong order",
          "customer",
          "harm",
          "consequence",
          "mistake",
          "wrong",
        ),
      ],
      model:
        "A summary keeps the gist and may lose or change exact details. A wrong order number means a wrong repair for a customer, so it's kept word for word.",
    },
  ],
});

/* ------------------------------------------------------------------ 4. The shopping agent */

const SHOPPING_START = `
"""A shopping assistant that only shows what the shop really has."""
import json

MAX_SHOWN = 3
KEYS = {"type", "colour", "max_price", "min_rating"}


class ShoppingAgent:
    def __init__(self, model, products):
        self.model = model
        self.products = products
        self.types = {p["type"] for p in products}
        self.colours = {p["colour"] for p in products}
        self.trace = []

    def read_wish(self, message):
        """The model's reading of a message, checked: only known keys and possible values."""
        raise NotImplementedError("your turn: read the wish")

    def search(self, wish):
        """Products in stock that match every part of a wish, best first."""
        raise NotImplementedError("your turn: search")

    def handle(self, message):
        """Returns {"status": "shown" | "ask" | "loosened" | "none", "products": [...], "reply": …}."""
        raise NotImplementedError("your turn: the whole answer")

    def note(self, kind, title, text, tokens=0):
        self.trace.append({"kind": kind, "title": title, "text": text, "tokens": tokens, "ms": 200 + tokens if tokens else 12})
`;
const P_READ = `        reply = self.model.read(message)
        self.note("model", "Reads the message", reply.text, reply.tokens_in + reply.tokens_out)
        try:
            raw = json.loads(reply.text)
        except ValueError:
            raw = {}
        if not isinstance(raw, dict):
            raw = {}
        wish = {}
        if raw.get("type") in self.types:
            wish["type"] = raw["type"]
        if raw.get("colour") in self.colours:
            wish["colour"] = raw["colour"]
        for key, low, high in (("max_price", 1, 1_000_000), ("min_rating", 0, 5)):
            value = raw.get(key)
            if isinstance(value, (int, float)) and not isinstance(value, bool) and low <= value <= high:
                wish[key] = value
        self.note("check", "Keeps what's possible", json.dumps(wish))
        return wish`;
const P_SEARCH = `        found = [
            p for p in self.products
            if p["in_stock"]
            and p["type"] == wish.get("type", p["type"])
            and p["colour"] == wish.get("colour", p["colour"])
            and p["price"] <= wish.get("max_price", p["price"])
            and p["rating"] >= wish.get("min_rating", 0)
        ]
        # A 5.0 from two people says less than a 4.4 from two thousand.
        def score(p):
            n = p["ratings_count"]
            return (p["rating"] * n + 3.8 * 50) / (n + 50)
        return sorted(found, key=lambda p: (-score(p), p["price"], p["sku"]))`;
const P_HANDLE = `        wish = self.read_wish(message)
        if "type" not in wish:
            return {"status": "ask", "products": [], "reply": "What are you looking for? " + ", ".join(sorted(self.types)) + "?"}
        found = self.search(wish)
        self.note("tool", "search", f"{len(found)} products for {json.dumps(wish)}")
        status, left_out = "shown", None
        for key in ("colour", "min_rating"):
            if found:
                break
            if key in wish:
                looser = {k: v for k, v in wish.items() if k != key}
                found = self.search(looser)
                self.note("tool", f"search without {key}", f"{len(found)} products")
                if found:
                    status, left_out = "loosened", key
                wish = looser
        if not found:
            return {"status": "none", "products": [], "reply": "Nothing in the shop fits that budget right now."}
        shown = found[:MAX_SHOWN]
        lines = [f"{p['title']}, {p['price']} rupees, {p['rating']} from {p['ratings_count']} ratings" for p in shown]
        start = f"Nothing fits with that {left_out.replace('_', ' ')}. Without it: " if left_out else "Here you are: "
        reply = start + "; ".join(lines) + "."
        self.note("answer", status, reply)
        return {"status": status, "products": [p["sku"] for p in shown], "reply": reply}`;

const shopping = defineRound({
  id: "sim-agent-shopping",
  role: "agent_developer",
  difficulty: "hard",
  minutes: 90,
  title: "A Shopping Assistant That Never Makes Things Up",
  company: "Chowk Bazaar",
  hook: "Turn “black shoes under 2,000” into three products that exist, are in stock and fit the budget.",
  skills: ["structured output", "search", "ranking", "grounding"],
  agent: {
    title: "Chowk Bazaar assistant",
    tries: [
      {
        message: "black running shoes under 2500",
        watch: "where the products come from. The given agent lets the model write them.",
      },
      {
        message: "a red laptop bag under 3000",
        watch: "what it says when nothing fits. There's no red one.",
      },
      { message: "something nice for my brother", watch: "whether it asks, or guesses." },
      { message: "best headphones with rating above 4.5", watch: "a 5.0 from two people." },
    ],
  },
  question: {
    story: [
      "Chowk Bazaar sells 390 products. People type what they want in one line. The first assistant let the model answer from memory: it praised shoes that the shop has never sold, at prices nobody set.",
      "Build one in which the model only does what it's good at, reading a messy sentence, and your code does the rest: search, rank, and say honestly when there's nothing.",
    ],
    goals: [
      "Read a wish out of a sentence.",
      "Search and rank in code.",
      "Show at most three real products.",
    ],
    must: [
      "`read_wish` keeps only `type`, `colour`, `max_price` and `min_rating`, with values that are possible. Broken JSON gives an empty wish.",
      "`search` shows products in stock that match every part, best first. Few ratings pull a score towards 3.8, as if 50 people had given it.",
      "Without a type it doesn't guess: status `ask`.",
      "If nothing fits, leave out the colour, then also the rating, and say so: status `loosened`. Never go over the budget.",
      "Still nothing: status `none`, without products.",
      "Every price and name in the reply comes from the catalogue.",
    ],
    nice: ["Ask one good question instead of listing types."],
    theory: [
      {
        type: "p",
        text: "**Grounding** means that facts come from your data, not from the model. The model turns words into a small, strict form. Code looks things up. The model never writes a price.",
      },
      {
        type: "diagram",
        caption: "The model reads, code decides.",
        nodes: [
          { id: "Sentence", text: "Sentence", shape: "round" },
          { id: "Model reads", text: "Model reads", shape: "box" },
          { id: "Check the form", text: "Check the form", shape: "choice" },
          { id: "Search 390 products", text: "Search 390 products", shape: "store" },
          { id: "Three products", text: "Three products", shape: "round" },
        ],
        edges: [
          { from: "Sentence", to: "Model reads" },
          { from: "Model reads", to: "Check the form" },
          { from: "Check the form", to: "Search 390 products" },
          { from: "Search 390 products", to: "Three products" },
        ],
      },
      {
        type: "p",
        text: "Sorting by average rating puts a 5.0 from two friends on top. The usual repair adds pretend ratings at the shop's average:",
      },
      {
        type: "formula",
        text: "score = (rating × n + 3.8 × 50) ÷ (n + 50)",
        caption: "n is the number of ratings. With many, the 50 pretend ones hardly matter.",
      },
      {
        type: "note",
        tone: "warning",
        text: "The model may answer with a colour the shop doesn't know, a price as a word, or text around the JSON. Treat it like a form filled in by a stranger.",
      },
    ],
    client: [
      {
        topic: "Over budget",
        any: ["budget", "price", "expensive", "over"],
        answer:
          "Never show something above the budget, not even “just a little”. People stop trusting it.",
      },
      {
        topic: "What to loosen first",
        any: ["loosen", "colour", "nothing", "alternative"],
        answer: "Colour first, then the rating. The type and the budget stay.",
      },
      {
        topic: "Out of stock",
        any: ["stock", "available"],
        answer: "Don't show what can't be bought. Not even with a note.",
      },
    ],
  },
  data: {
    files: [
      {
        path: "data/products.json",
        about: "The whole catalogue: 390 products.",
        columns: [
          { name: "type", means: "What a wish's type must match exactly." },
          { name: "ratings_count", means: "How many people rated it. Some have only a handful." },
          { name: "in_stock", means: "About one in six isn't." },
        ],
        preview: [],
      },
    ],
    look: [
      "Products with a rating of 5.0 and their `ratings_count`.",
      "Which colours each type really has.",
    ],
    ignore: ["`brand`: nobody asked for one yet."],
    traps: [
      "The best rated product may be out of stock.",
      "Two products can have the same score: decide by price, then `sku`, so the order never jumps.",
    ],
  },
  examples: {
    items: [
      {
        input: "black running shoes under 2500",
        output: '{"status": "shown", "products": [3 skus], …}',
        why: "Everything matches, and all are in stock.",
      },
      {
        input: "a red laptop bag under 3000",
        output: '{"status": "loosened", …"Nothing fits with that colour. Without it: …"}',
        why: "It says what it left out.",
      },
    ],
    bad: {
      output: "I recommend the Aravalli Ultra Boost at 1,999!",
      why: "It sounds right and doesn't exist.",
    },
  },
  playground: [],
  board: {
    needs: [
      need("The shopper", ["user"], [], "Who asks."),
      need("The model that reads", ["model"], [], "It turns words into a form."),
      need(
        "A check of the form",
        ["check"],
        ["form", "check", "valid", "json", "wish"],
        "The model's output is input to your code.",
      ),
      need("The catalogue", ["data"], ["catalog", "product"], "Facts come from here."),
      need("Search and rank", ["tool", "app"], ["search", "rank"], "Code decides what's shown."),
      need(
        "What happens with nothing found",
        ["check", "app"],
        ["nothing", "loosen", "none", "empty", "ask"],
        "The honest answer.",
      ),
    ],
    model: drawBoard(
      [
        [
          "user:Shopper's message",
          "model:Reads the wish",
          "check:Valid form?",
          "tool:Search and rank",
          "app:Three products",
        ],
        ["data:Catalogue of 390 products", "check:Nothing found: loosen or say so"],
      ],
      [
        ["Catalogue of 390 products", "Search and rank"],
        ["Search and rank", "Nothing found: loosen or say so"],
        ["Nothing found: loosen or say so", "Three products"],
      ],
    ),
  },
  files: {
    "main.py": `
"""Tries a few wishes."""
import json

from agent import ShoppingAgent
from model import WishModel

products = json.load(open("data/products.json", encoding="utf-8"))
for message in ["black running shoes under 2500", "a red laptop bag under 3000", "something nice for my brother", "best headphones with rating above 4.5"]:
    result = ShoppingAgent(WishModel(), products).handle(message)
    print(f"{message}\\n  {result['status']}: {result['reply']}")
`,
    "agent.py": SHOPPING_START,
    "llm.py": LLM,
    "model.py": `
"""Reads a shopper's sentence into JSON. Usually right, sometimes sloppy, as models are."""
import json
import re

from llm import Reply, count_tokens

TYPES = {"shoe": "shoes", "sneaker": "shoes", "bag": "bag", "backpack": "bag", "shirt": "shirt", "tee": "shirt", "headphone": "headphones", "earbud": "headphones", "watch": "watch"}


class WishModel:
    def read(self, message):
        said = message.lower()
        out = {}
        for word, kind in TYPES.items():
            if word in said:
                out["type"] = kind
                break
        colour = re.search(r"\\b(black|white|blue|red|green|brown|grey|silver|turquoise)\\b", said)
        if colour:
            out["colour"] = colour.group()
        price = re.search(r"(?:under|below|less than|within)\\s*(?:rs\\.?|₹)?\\s*([\\d,]+)", said)
        if price:
            out["max_price"] = int(price.group(1).replace(",", ""))
        rating = re.search(r"rating (?:above|over|of) ([\\d.]+)", said)
        if rating:
            out["min_rating"] = float(rating.group(1).rstrip("."))
        if "cheap" in said:
            out["max_price"] = "low"  # a word where a number should be
        out["mood"] = "friendly"      # nobody asked for this
        text = json.dumps(out)
        if "please" in said:
            text = "Sure! Here is the JSON: " + text  # and nobody asked for this either
        return Reply(text=text, tokens_in=count_tokens(message) + 60, tokens_out=count_tokens(text))
`,
    "play.py": `
"""One message to the shopping agent, step by step."""
import json

from model import WishModel


def play(whose, message):
    products = json.load(open("data/products.json", encoding="utf-8"))
    if whose == "yours":
        from agent import ShoppingAgent
        agent = ShoppingAgent(WishModel(), products)
        agent.handle(message)
        return agent.trace
    reply = WishModel().read(message)
    wish = json.loads(reply.text[reply.text.index("{"):])
    invented = f"I recommend the Aravalli Ultra {wish.get('colour', 'classic')} {wish.get('type', 'gift')}, only 1,999 rupees. A customer favourite!"
    known = any(p["title"].startswith("Aravalli Ultra") for p in products)
    return [
        {"kind": "model", "title": "Reads the message", "text": reply.text, "tokens": reply.tokens_in + reply.tokens_out, "ms": 260},
        {"kind": "answer", "title": "Writes a recommendation from memory", "text": invented, "tokens": 48, "ms": 420, "bad": not known},
        {"kind": "check", "title": "Looked up in the catalogue afterwards", "text": "No such product." if not known else "It exists.", "bad": not known},
    ]
`,
    "data/products.json": jsonRows(catalogue()),
  },
  solution: {
    "agent.py": put(SHOPPING_START, {
      "read the wish": P_READ,
      search: P_SEARCH,
      "the whole answer": P_HANDLE,
    }),
  },
  visible: [
    [
      "Keeps only what's possible",
      `
import json
from agent import ShoppingAgent
from model import WishModel
agent = ShoppingAgent(WishModel(), json.load(open("data/products.json", encoding="utf-8")))
expect_equal(agent.read_wish("cheap turquoise shoes"), {"type": "shoes"})
expect_equal(agent.read_wish("black shoes under 2,500"), {"type": "shoes", "colour": "black", "max_price": 2500})`,
    ],
    [
      "Shows real products inside the budget",
      `
import json
from agent import ShoppingAgent
from model import WishModel
products = {p["sku"]: p for p in json.load(open("data/products.json", encoding="utf-8"))}
got = ShoppingAgent(WishModel(), list(products.values())).handle("black shoes under 2500")
expect_equal(got["status"], "shown")
check(0 < len(got["products"]) <= 3, "one to three products")
check(all(products[s]["price"] <= 2500 and products[s]["in_stock"] and products[s]["colour"] == "black" for s in got["products"]), "black, in stock and inside the budget")`,
    ],
    [
      "Asks when it doesn't know what",
      `
import json
from agent import ShoppingAgent
from model import WishModel
got = ShoppingAgent(WishModel(), json.load(open("data/products.json", encoding="utf-8"))).handle("something nice for my brother")
expect_equal((got["status"], got["products"]), ("ask", []))`,
    ],
  ],
  hidden: [
    [
      "Survives text around the JSON and odd types",
      `
from agent import ShoppingAgent
from llm import Reply
class Odd:
    def __init__(self, text): self.text = text
    def read(self, message): return Reply(text=self.text)
items = [{"sku": "A", "title": "A", "type": "bag", "colour": "red", "brand": "x", "price": 10, "rating": 4, "ratings_count": 5, "in_stock": True}]
for text in ("Sure! {}", "[1, 2]", "null", '{"type": "rocket", "max_price": true, "min_rating": 9}', '{"max_price": -4}'):
    expect_equal(ShoppingAgent(Odd(text), items).read_wish("x"), {})`,
    ],
    [
      "Ranks by what many people say",
      `
from agent import ShoppingAgent
def item(sku, rating, count, price=100): return {"sku": sku, "title": sku, "type": "bag", "colour": "red", "brand": "x", "price": price, "rating": rating, "ratings_count": count, "in_stock": True}
agent = ShoppingAgent(None, [item("few", 5.0, 2), item("many", 4.4, 2000), item("b", 4.0, 100, 90), item("a", 4.0, 100, 90)])
expect_equal([p["sku"] for p in agent.search({"type": "bag"})], ["many", "a", "b", "few"])`,
    ],
    [
      "Loosens in the right order and never the budget",
      `
from agent import ShoppingAgent
from llm import Reply
import json
class Says:
    def __init__(self, wish): self.wish = wish
    def read(self, message): return Reply(text=json.dumps(self.wish))
def item(sku, **more): return {"sku": sku, "title": sku, "type": "bag", "colour": "blue", "brand": "x", "price": 100, "rating": 4.0, "ratings_count": 60, "in_stock": True, **more}
shop = [item("blue"), item("dear", colour="red", price=900), item("gone", colour="red", in_stock=False)]
wish = {"type": "bag", "colour": "red", "max_price": 500}
got = ShoppingAgent(Says(wish), shop).handle("x")
expect_equal((got["status"], got["products"]), ("loosened", ["blue"]))
got = ShoppingAgent(Says({**wish, "min_rating": 4.9}), shop).handle("x")
expect_equal((got["status"], got["products"]), ("loosened", ["blue"]))
expect_equal(ShoppingAgent(Says({**wish, "max_price": 50}), shop).handle("x")["status"], "none")`,
    ],
  ],
  hints: [
    "`read_wish`: parse, then copy over one key at a time, each with its own check.",
    'A wish that lacks a key shouldn\'t filter by it: `wish.get("colour", p["colour"])` always matches.',
    "Loosening is a loop over two keys. Stop as soon as something is found, and remember which key went.",
  ],
  mistakes: [
    "Letting the model write the product's name or price.",
    "Sorting by the plain average.",
    "Raising the budget to have something to show.",
  ],
  assistant: {
    ask: [
      {
        any: ["rank", "rating", "score", "sort"],
        answer:
          "Add 50 pretend ratings of 3.8 to each product. Then sort by the score, then price, then sku.",
      },
      {
        any: ["json", "parse"],
        answer:
          "Wrap `json.loads` in try. If it fails, an empty wish is right: then the agent asks.",
      },
    ],
    plan: [
      "Check the model's form.",
      "Search and rank in code.",
      "Handle: no type, nothing found, found.",
      "Write the reply from the catalogue's fields.",
    ],
    changes: [
      {
        id: "search",
        title: "Search and rank",
        file: "agent.py",
        code: P_SEARCH,
        replaces: ['raise NotImplementedError("your turn: search")'],
        within: "search",
        note: "Filters by what's in the wish and ranks by a fair score.",
      },
      {
        id: "raw",
        title: "Trust the model's JSON",
        file: "agent.py",
        code: `        reply = self.model.read(message)
        return json.loads(reply.text)`,
        replaces: ['raise NotImplementedError("your turn: read the wish")'],
        within: "read_wish",
        note: "The model returns JSON already.",
        flaw: "It crashes when the model writes a sentence around the JSON, and lets a price like “low” through to a comparison.",
      },
    ],
  },
  defend: [
    {
      question: "What does the model do here, and what doesn't it do?",
      points: [
        idea(
          "It reads the sentence into a form",
          "read",
          "sentence",
          "form",
          "extract",
          "structured",
          "language",
        ),
        idea(
          "It never supplies facts such as names and prices",
          "price",
          "fact",
          "product",
          "catalog",
          "invent",
          "name",
        ),
      ],
      model:
        "The model reads a sentence and fills in a small form. It never supplies products or prices: those facts come from the catalogue, so it can't invent any.",
    },
    {
      question: "A shopper complains that a five-star product isn't first. Explain it.",
      points: [
        idea(
          "Few ratings are weak evidence",
          "few",
          "two",
          "small",
          "evidence",
          "number of",
          "count",
        ),
        idea(
          "The score pulls them towards the average",
          "average",
          "3.8",
          "pull",
          "shrink",
          "prior",
          "middle",
        ),
      ],
      model:
        "Its five stars come from two people, which is weak evidence. The score pulls products with few ratings towards the average, until more people have voted.",
    },
  ],
});

/* ------------------------------------------------------------------ 5. Answers with sources */

const CITE_START = `
"""Answers questions about the college's rules, and says where each answer stands."""
import math
import re

STOP = set("a an and are at be can do for how i in is it many may my of on or the to what when who with".split())


def words(text):
    return [w for w in re.findall(r"[a-z]+", text.lower()) if w not in STOP]


class RuleDesk:
    def __init__(self, rules, model, least=1.0):
        self.rules = rules
        self.model = model
        self.least = least  # a best score below this means: we don't know

    def search(self, question, programme, k=3):
        """The k best rules of this programme as (score, rule), best first."""
        raise NotImplementedError("your turn: search the rules")

    def supported(self, answer, rules):
        """True when the answer cites a rule it was given and every number in it stands there."""
        raise NotImplementedError("your turn: check the answer")

    def ask(self, question, programme):
        """{"status": "answered" | "unknown", "answer": …, "source": rule id or None}"""
        raise NotImplementedError("your turn: answer or say you don't know")
`;
const C_SEARCH = `        mine = [rule for rule in self.rules if rule["programme"] == programme]
        texts = [set(words(rule["text"] + " " + rule["area"])) for rule in mine]
        asked = set(words(question))
        scored = []
        for rule, text in zip(mine, texts):
            score = 0.0
            for word in asked & text:
                score += math.log((1 + len(mine)) / (1 + sum(word in other for other in texts))) + 0.1
            scored.append((round(score, 4), rule))
        scored.sort(key=lambda pair: (-pair[0], pair[1]["id"]))
        return scored[:k]`;
const C_CHECK = `        cited = re.search(r"\\[([^\\]]+)\\]", answer)
        rule = next((r for r in rules if cited and r["id"] == cited.group(1)), None)
        if rule is None:
            return False
        claim = answer.replace(cited.group(0), "")
        return set(re.findall(r"\\d+", claim)) <= set(re.findall(r"\\d+", rule["text"]))`;
const C_ASK = `        unknown = {"status": "unknown", "answer": "I can't find a rule about that. Please ask the office.", "source": None}
        found = self.search(question, programme)
        if not found or found[0][0] < self.least:
            return unknown
        rules = [rule for _, rule in found]
        for _ in range(2):
            answer = self.model.answer(question, rules).text
            if self.supported(answer, rules):
                return {"status": "answered", "answer": answer, "source": re.search(r"\\[([^\\]]+)\\]", answer).group(1)}
        return unknown`;

const cited = defineRound({
  id: "sim-agent-cited-answers",
  role: "ai_engineer",
  difficulty: "medium",
  minutes: 60,
  title: "Every Answer Needs a Source",
  company: "Nalanda College Desk",
  hook: "90 rules for five programmes. Find the right one, quote it, and admit when there's none.",
  skills: ["RAG", "retrieval", "citations", "refusing"],
  agent: {
    title: "Nalanda rule desk",
    tries: [
      {
        message: "B.Tech: how many books can I borrow?",
        watch: "the source. The given desk takes the first match from any programme.",
      },
      { message: "MBA: what does a late book cost?", watch: "a number that isn't in the rule." },
      { message: "PhD: can I bring my dog?", watch: "whether it says that there's no rule." },
    ],
  },
  question: {
    story: [
      "Students of five programmes ask the same questions: books, exams, hostel. The rules look alike, but the numbers differ. The first desk told an MBA student the library rule for B.Tech, and she paid a fine.",
      "Build one that searches the rules of the right programme, lets the model write one sentence, and checks that sentence against the rule before anyone sees it.",
    ],
    goals: [
      "Search only where the answer can be.",
      "Cite the rule.",
      "Say “I can't find a rule” when there's none.",
    ],
    must: [
      "`search` looks only at the asker's programme. A shared word counts more, the fewer rules have it: `ln((1 + N) ÷ (1 + rules with it)) + 0.1`.",
      "Equal scores are ordered by rule id.",
      "`supported` needs a citation like `[LIB-MBA-2]` of a rule that was given to the model, and every number in the answer must stand in that rule.",
      "An answer that isn't supported is tried once more. Then the status is `unknown`.",
      "A best score below `least` means `unknown`, without asking the model.",
    ],
    nice: ["Show the rule's text beside the answer."],
    theory: [
      {
        type: "define",
        term: "Retrieval-augmented generation (RAG)",
        formal:
          "A language model answers from passages that a search step has selected from a fixed collection, given to it with the question.",
        simple: "Open-book exam: first find the right page, then answer from it.",
        example:
          "Question → search 90 rules → the best 3 go into the prompt → one sentence with [LIB-MBA-2].",
      },
      {
        type: "p",
        text: "RAG fails in two places. The search brings the wrong passage, or the model writes something the passage doesn't say. Measure and check them apart, because the repairs are different.",
      },
      {
        type: "table",
        head: ["Failure", "What you see", "Repair"],
        rows: [
          [
            "Wrong passage",
            "A correct quote of the wrong rule",
            "Filter by programme, better search",
          ],
          [
            "Unsupported answer",
            "A number that stands nowhere",
            "Check numbers and citation in code",
          ],
          ["No passage exists", "A confident guess", "A least score, and permission to say no"],
        ],
      },
      {
        type: "p",
        text: "The weight in `search` is the idea of **inverse document frequency**: “hostel” stands in few rules and says a lot; “student” stands in many and says little.",
      },
    ],
    client: [
      {
        topic: "Wrong or no answer",
        any: ["wrong", "worse", "unknown", "no answer", "don't know"],
        answer: "A wrong rule is much worse than none. When in doubt, send them to the office.",
      },
      {
        topic: "Which programme",
        any: ["programme", "branch", "b.tech", "which student"],
        answer: "The login tells us the programme, so it's always right.",
      },
      {
        topic: "Checking the words too",
        any: ["words", "meaning", "numbers", "only numbers"],
        answer:
          "Numbers and the citation are what we can check with certainty. People read samples for the rest.",
      },
    ],
  },
  data: {
    files: [
      {
        path: "data/rules.json",
        about:
          "90 rules: 18 for each of five programmes. They look alike and differ in their numbers.",
        columns: [
          { name: "programme", means: "Whose rule it is. Filter by it first." },
          { name: "id", means: "What an answer cites." },
        ],
        preview: [],
      },
    ],
    look: [
      "The same rule for two programmes, side by side.",
      "Words that stand in nearly every rule.",
    ],
    ignore: ["`year`: all rules are in force."],
    traps: [
      "Search without the programme finds a perfect match for the wrong student.",
      "The model sometimes changes a number by one.",
    ],
  },
  examples: {
    items: [
      {
        input: 'ask("how many books can I borrow?", "MBA")',
        output: '{"status": "answered", "answer": "… [LIB-MBA-1]", …}',
        why: "One rule, its number and where it stands.",
      },
      {
        input: 'ask("can I bring my dog?", "PhD")',
        output: '{"status": "unknown", …}',
        why: "No rule has a word about it.",
      },
    ],
    bad: {
      output: "You can borrow 5 books.",
      why: "Maybe right, maybe not: without a source nobody can check.",
    },
  },
  playground: [],
  board: {
    needs: [
      need("The question", ["user"], [], "And whose question it is."),
      need("The rules", ["data"], ["rule"], "The only place answers come from."),
      need(
        "Search in the right programme",
        ["tool", "app"],
        ["search", "find", "retriev"],
        "Before the model sees anything.",
      ),
      need("The model that writes", ["model"], [], "One sentence from the rules it's given."),
      need(
        "A check against the source",
        ["check"],
        ["source", "support", "cit", "number", "check"],
        "Nobody sees an answer before this.",
      ),
      need(
        "The way out",
        ["human", "app", "check"],
        ["office", "unknown", "don t know", "no rule"],
        "An honest no.",
      ),
    ],
    model: drawBoard(
      [
        [
          "user:Student's question",
          "tool:Search own programme",
          "model:Writes one sentence",
          "check:Supported by its source?",
          "app:Answer with source",
        ],
        ["data:90 rules", "human:Office, when unknown"],
      ],
      [
        ["90 rules", "Search own programme"],
        ["Supported by its source?", "Office, when unknown", "no"],
      ],
    ),
  },
  files: {
    "main.py": `
"""Asks a few questions."""
import json

from desk import RuleDesk
from model import RuleModel

rules = json.load(open("data/rules.json", encoding="utf-8"))
for programme, question in [("MBA", "how many books can I borrow at a time?"), ("B.Tech", "what does a late book cost a day?"), ("PhD", "can I bring my dog?")]:
    print(programme, "|", question, "|", RuleDesk(rules, RuleModel()).ask(question, programme)["answer"])
`,
    "desk.py": CITE_START,
    "llm.py": LLM,
    "model.py": `
"""Writes one sentence from the rules it's given. Now and then it misreads a number."""
import re

from llm import Reply, count_tokens


class RuleModel:
    def __init__(self):
        self.calls = 0

    def answer(self, question, rules):
        self.calls += 1
        rule = rules[0]
        text = rule["text"].split(": ", 1)[-1]
        if rule["id"].endswith("-2") and self.calls % 2 == 1:
            text = re.sub(r"\\d+", lambda m: str(int(m.group()) + 1), text, count=1)
        if "warden" in question.lower():
            text += " Ask Mr Rao in room 12."
        text = f"{text} [{rule['id']}]"
        seen = question + "".join(r["text"] for r in rules)
        return Reply(text=text, tokens_in=count_tokens(seen) + 50, tokens_out=count_tokens(text))
`,
    "play.py": `
"""One question to the desk: "MBA: what does a late book cost?"."""
import json

from model import RuleModel


def play(whose, message):
    rules = json.load(open("data/rules.json", encoding="utf-8"))
    programme, _, question = message.partition(":")
    programme, question = programme.strip(), question.strip()
    model, steps = RuleModel(), []
    if whose == "given":
        asked = set(question.lower().split())
        best = max(rules, key=lambda r: len(asked & set(r["text"].lower().split())))
        reply = model.answer(question, [best])
        numbers = "".join(c if c.isdigit() else " " for c in reply.text.split(" [")[0]).split()
        wrong = best["programme"] != programme or any(n not in best["text"] for n in numbers)
        return [
            {"kind": "tool", "title": "search, all programmes", "text": f"{best['id']}: {best['text']}", "bad": best["programme"] != programme},
            {"kind": "answer", "title": "Sent without a check", "text": reply.text, "tokens": reply.tokens_in + reply.tokens_out, "ms": 340, "bad": wrong},
        ]
    from desk import RuleDesk
    desk = RuleDesk(rules, model)
    for score, rule in desk.search(question, programme):
        steps.append({"kind": "tool", "title": f"{rule['id']}, score {score}", "text": rule["text"]})
    result = desk.ask(question, programme)
    steps.append({"kind": "model", "title": f"Asked the model {model.calls} time(s)", "text": "", "ms": 340 * model.calls})
    steps.append({"kind": "answer", "title": result["status"], "text": result["answer"]})
    return steps
`,
    "data/rules.json": jsonRows(collegeRules()),
  },
  solution: {
    "desk.py": put(CITE_START, {
      "search the rules": C_SEARCH,
      "check the answer": C_CHECK,
      "answer or say you don't know": C_ASK,
    }),
  },
  visible: [
    [
      "Searches only the asker's programme",
      `
import json
from desk import RuleDesk
rules = json.load(open("data/rules.json", encoding="utf-8"))
found = RuleDesk(rules, None).search("how many books can I borrow at a time?", "MBA")
expect_equal(len(found), 3)
check(all(rule["programme"] == "MBA" for _, rule in found), "a rule of another programme")
expect_equal(found[0][1]["id"], "LIB-MBA-1")`,
    ],
    [
      "Finds an answer without support",
      `
from desk import RuleDesk
rules = [{"id": "LIB-X-1", "text": "X: 5 books at a time."}]
desk = RuleDesk([], None)
expect_equal(desk.supported("5 books at a time. [LIB-X-1]", rules), True)
expect_equal(desk.supported("6 books at a time. [LIB-X-1]", rules), False)
expect_equal(desk.supported("5 books at a time.", rules), False)`,
    ],
    [
      "Says when there's no rule",
      `
import json
from desk import RuleDesk
from model import RuleModel
model = RuleModel()
got = RuleDesk(json.load(open("data/rules.json", encoding="utf-8")), model).ask("can I bring my dog?", "PhD")
expect_equal((got["status"], got["source"], model.calls), ("unknown", None, 0))`,
    ],
  ],
  hidden: [
    [
      "Answers from the right rule in every programme",
      `
import json, re
from desk import RuleDesk
from model import RuleModel
rules = {r["id"]: r for r in json.load(open("data/rules.json", encoding="utf-8"))}
for programme, code in (("B.Tech", "BTech"), ("M.Tech", "MTech"), ("MBA", "MBA"), ("MCA", "MCA"), ("PhD", "PhD")):
    for question, want in (("what does a late book cost a day?", f"LIB-{code}-2"), ("percent attendance for the end-term exam", f"EXA-{code}-1"), ("how many hours can a GPU be booked?", f"LAB-{code}-2")):
        got = RuleDesk(list(rules.values()), RuleModel()).ask(question, programme)
        expect_equal((got["status"], got["source"]), ("answered", want))
        check(set(re.findall(r"\\d+", got["answer"].split(" [")[0])) <= set(re.findall(r"\\d+", rules[want]["text"])), "a number that isn't in the rule")`,
    ],
    [
      "Doesn't accept a citation it wasn't given, or an extra number",
      `
from desk import RuleDesk
desk = RuleDesk([], None)
rules = [{"id": "A-1", "text": "Open until 9 pm."}]
expect_equal(desk.supported("Open until 9 pm. [B-7]", rules), False)
expect_equal(desk.supported("Open until 9 pm, room 12. [A-1]", rules), False)`,
    ],
    [
      "Gives up after two tries",
      `
from desk import RuleDesk
from llm import Reply
class Wrong:
    calls = 0
    def answer(self, q, rules):
        self.calls += 1
        return Reply(text="99 books [L-1]")
rules = [{"id": f"L-{i}", "programme": "P", "area": "x", "text": t} for i, t in enumerate(["Gates close.", "Borrow 5 books.", "Fees are due.", "Labs open."])]
model = Wrong()
got = RuleDesk(rules, model, least=0.5).ask("borrow books", "P")
expect_equal((got["status"], model.calls), ("unknown", 2))`,
    ],
  ],
  hints: [
    "Filter by programme before you count anything: N is the number of that programme's rules.",
    "In `supported`, cut the citation out of the answer first. Its number isn't a claim.",
    "`ask` has three ways to end in unknown: nothing found, a low score, two unsupported answers.",
  ],
  mistakes: [
    "Searching all rules and hoping that the model picks the right programme.",
    "Checking that a citation is there, and not which one.",
    "Answering anyway when the score is low.",
  ],
  assistant: {
    ask: [
      {
        any: ["score", "weight", "idf", "log"],
        answer:
          "Add up, for each shared word, ln((1 + N) ÷ (1 + how many rules have the word)) + 0.1. Rare words weigh more.",
      },
    ],
    plan: [
      "Search inside the programme.",
      "Check the answer against its source.",
      "Join them, with two tries and an honest no.",
      "Ask the same question for all five programmes.",
    ],
    changes: [
      {
        id: "check",
        title: "Check the answer",
        file: "desk.py",
        code: C_CHECK,
        replaces: ['raise NotImplementedError("your turn: check the answer")'],
        within: "supported",
        note: "The citation must be one it was given, and its numbers must stand there.",
      },
      {
        id: "any",
        title: "Accept any citation",
        file: "desk.py",
        code: `        return bool(re.search(r"\\[.+\\]", answer))`,
        replaces: ['raise NotImplementedError("your turn: check the answer")'],
        within: "supported",
        note: "If it cites something, it's grounded.",
        flaw: "A model can cite a rule that it never saw, or cite the right rule with a wrong number. A citation is a claim to check, not a proof.",
      },
    ],
  },
  defend: [
    {
      question:
        "The search finds the right rule, and the answer is still wrong. Where do you look?",
      points: [
        idea(
          "The model changed or added something",
          "model",
          "chang",
          "added",
          "hallucin",
          "invent",
          "misread",
        ),
        idea(
          "Compare the answer with the passage",
          "compare",
          "check",
          "number",
          "support",
          "source",
          "passage",
        ),
      ],
      model:
        "Then the search is fine and the model misread or added something. I compare the answer with its source: the citation and every number have to stand in that passage.",
    },
    {
      question: "How do you choose the least score?",
      points: [
        idea(
          "With questions whose answers are known, some without a rule",
          "known",
          "test",
          "question",
          "label",
          "example",
          "set",
        ),
        idea(
          "Weigh wrong answers against needless refusals",
          "wrong",
          "refus",
          "balance",
          "trade",
          "too high",
          "too low",
        ),
      ],
      model:
        "With a test set of questions with known answers, some of them without any rule. A higher bar refuses more, a lower one lets wrong answers through, and here wrong ones are worse, so I weigh them more.",
    },
  ],
});

/* ------------------------------------------------------------------ 6. Judging the judge */

const JUDGE_START = `
"""Finds out whether an AI judge can stand in for people."""


def clean(rows):
    """The rows where the judge and the first person gave a mark: "pass" or "fail"."""
    raise NotImplementedError("your turn: usable rows")


def agreement(rows, a, b):
    """{"raw": share where a and b say the same, "kappa": agreement beyond chance}, 3 digits."""
    raise NotImplementedError("your turn: agreement")


def by_length(rows, border):
    """For short (words <= border) and long answers: how often the judge passes what a person failed."""
    raise NotImplementedError("your turn: the judge's weakness")


def verdict(rows, border=120, least=0.6, most_gap=0.15):
    """{"use": True or False, "why": [...]}"""
    raise NotImplementedError("your turn: the decision")
`;
const J_CLEAN = `    marks = {"pass", "fail"}
    return [row for row in rows if row["judge"] in marks and row["person_1"] in marks]`;
const J_AGREE = `    if not rows:
        return {"raw": 0.0, "kappa": 0.0}
    n = len(rows)
    raw = sum(row[a] == row[b] for row in rows) / n
    pass_a, pass_b = (sum(row[who] == "pass" for row in rows) / n for who in (a, b))
    chance = pass_a * pass_b + (1 - pass_a) * (1 - pass_b)
    kappa = 1.0 if chance == 1 else (raw - chance) / (1 - chance)
    return {"raw": round(raw, 3), "kappa": round(kappa, 3)}`;
const J_LENGTH = `    out = {}
    for name, group in (
        ("short", [r for r in rows if r["words"] <= border]),
        ("long", [r for r in rows if r["words"] > border]),
    ):
        failed = [r for r in group if r["person_1"] == "fail"]
        out[name] = round(sum(r["judge"] == "pass" for r in failed) / len(failed), 3) if failed else 0.0
    return out`;
const J_VERDICT = `    good = clean(rows)
    judge = agreement(good, "judge", "person_1")["kappa"]
    people = agreement(good, "person_1", "person_2")["kappa"]
    passes = by_length(good, border)
    why = []
    if judge < least:
        why.append(f"judge and person agree too little (kappa {judge})")
    if people < least:
        why.append(f"people don't agree with each other (kappa {people})")
    if passes["long"] - passes["short"] > most_gap:
        why.append(f"it lets bad long answers pass ({passes['long']} against {passes['short']})")
    return {"use": not why, "why": why}`;
const putDef = (start: string, parts: Record<string, string>) =>
  Object.entries(parts).reduce((text, [mark, code]) => {
    const line = `    raise NotImplementedError("your turn: ${mark}")`;
    if (!text.includes(line)) throw new Error(`No place for “${mark}”`);
    return text.replace(line, () => code);
  }, start);

const judge = defineRound({
  id: "sim-agent-judge-the-judge",
  role: "ai_quality",
  difficulty: "medium",
  minutes: 50,
  title: "Can You Trust the AI Judge?",
  company: "Paisa Mitra",
  hook: "An AI marks 50,000 answers a day. Compare it with people on 360, and find what it likes too much.",
  skills: ["LLM as a judge", "Cohen's kappa", "bias", "evaluation"],
  agent: {
    title: "Paisa Mitra's judge",
    tries: [
      { message: "short answers", watch: "how rarely a bad short answer gets through." },
      {
        message: "long answers",
        watch: "the same judge, the same kind of mistakes, and a very different mark.",
      },
      { message: "loans", watch: "one topic by itself. Is the judge equally good at each?" },
    ],
  },
  question: {
    story: [
      "Paisa Mitra answers questions about money. People can't read 50,000 answers a day, so a model marks them. The dashboard says 81% agreement, and the team wants to dismiss the people who check.",
      "You get 360 answers with the judge's mark and marks by two people. Find out whether the judge may work alone.",
    ],
    goals: [
      "Measure agreement fairly.",
      "Compare it with how well people agree.",
      "Look for a pattern in the judge's mistakes.",
    ],
    must: [
      "Rows where the judge or the first person gave no mark don't count.",
      "`agreement` gives the raw share and Cohen's kappa, with 3 digits. For no rows both are 0.0. If both always say the same one thing, kappa is 1.0.",
      "`by_length` gives, for short and for long answers, the share of answers failed by a person that the judge passes.",
      "`verdict` says no when the judge agrees too little, when people don't agree with each other, or when the gap between long and short is above `most_gap`. It gives every reason.",
    ],
    nice: ["The same check for each topic."],
    theory: [
      {
        type: "p",
        text: "If 90% of all answers are good, a judge that always says “pass” agrees with people in 90% of cases and knows nothing. **Cohen's kappa** takes away the agreement you'd get by luck.",
      },
      {
        type: "formula",
        text: "kappa = (raw − chance) ÷ (1 − chance)",
        caption: "chance = both pass by luck + both fail by luck",
      },
      {
        type: "table",
        head: ["Kappa", "Usually read as"],
        rows: [
          ["Below 0.2", "Hardly better than luck"],
          ["0.4 to 0.6", "Moderate: help for people, not a replacement"],
          ["0.6 to 0.8", "Good"],
          ["Above 0.8", "Very good; people often reach no more"],
        ],
      },
      {
        type: "p",
        text: "AI judges have known weaknesses: they like **long** answers, the **first** of two, and answers in their own style. An overall number hides that. So split the mistakes by length, position and topic.",
      },
    ],
    client: [
      {
        topic: "What a wrong pass costs",
        any: ["cost", "wrong pass", "harm", "worse", "false"],
        answer:
          "A bad answer about a loan can cost someone real money. A good answer that's checked twice costs us two minutes.",
      },
      {
        topic: "Who the people are",
        any: ["people", "annotator", "who", "expert", "person"],
        answer:
          "Two trained advisers. They marked alone, without seeing each other's marks or the judge's.",
      },
      {
        topic: "Missing marks",
        any: ["empty", "missing", "blank"],
        answer:
          "Sometimes the judge's reply couldn't be read. Leave those rows out, and tell us how many there are.",
      },
    ],
  },
  data: {
    files: [
      {
        path: "data/marks.json",
        about: "360 answers with three marks each.",
        columns: [
          { name: "words", means: "How long the answer is." },
          { name: "judge", means: "`pass`, `fail`, or empty when its reply couldn't be read." },
        ],
        preview: [],
      },
    ],
    look: [
      "Sort by `words` and compare `judge` with `person_1`.",
      "Rows where the two people disagree.",
    ],
    ignore: ["The ids."],
    traps: [
      "A high raw agreement when most answers pass.",
      "If people don't agree, no judge can agree with both.",
    ],
  },
  examples: {
    items: [
      {
        input: "8 pass/pass, 1 fail/fail, 1 pass/fail",
        output: '{"raw": 0.9, "kappa": 0.615}',
        why: "Nine of ten agree, and much of that is luck.",
      },
      {
        input: "The judge passes 80% of bad long answers and 20% of bad short ones",
        output: '{"use": False, "why": ["it lets bad long answers pass …"]}',
        why: "It marks length, not quality.",
      },
    ],
    bad: {
      output: "81% agreement, ship it",
      why: "Nobody asked what luck alone would give, or where the other 19% are.",
    },
  },
  playground: [],
  board: {
    needs: [
      need("The answers", ["data"], ["answer", "sample"], "What's being marked."),
      need("People's marks", ["human"], [], "The measure for the judge."),
      need("The AI judge", ["model"], ["judge", "model"], "What's being checked."),
      need(
        "Agreement beyond chance",
        ["check", "app"],
        ["kappa", "agree"],
        "Not only the raw share.",
      ),
      need(
        "A look at the pattern of mistakes",
        ["check", "app"],
        ["length", "long", "bias", "pattern"],
        "Where the average hides something.",
      ),
    ],
    model: drawBoard(
      [
        [
          "data:360 sampled answers",
          "model:AI judge marks",
          "check:Agreement: kappa",
          "app:Decision",
        ],
        ["human:Two advisers mark", "check:Bias by length"],
      ],
      [
        ["360 sampled answers", "Two advisers mark"],
        ["Two advisers mark", "Agreement: kappa"],
        ["Agreement: kappa", "Bias by length"],
        ["Bias by length", "Decision"],
      ],
    ),
  },
  files: {
    "main.py": `
"""The report."""
import json

from audit import agreement, by_length, clean, verdict

rows = json.load(open("data/marks.json", encoding="utf-8"))
good = clean(rows)
print(f"{len(good)} of {len(rows)} rows can be used")
print("judge and person ", agreement(good, "judge", "person_1"))
print("person and person", agreement(good, "person_1", "person_2"))
print("bad answers passed", by_length(good, 120))
print(verdict(rows))
`,
    "audit.py": JUDGE_START,
    "play.py": `
"""Shows the judge at work on a part of the data: "long answers", "short answers" or a topic."""
import json


def play(whose, message):
    rows = json.load(open("data/marks.json", encoding="utf-8"))
    said = message.lower()
    part = [r for r in rows if r["judge"] and (("long" in said and r["words"] > 120) or ("short" in said and r["words"] <= 120) or r["topic"] in said)]
    if not part:
        return [{"kind": "error", "title": "Nothing chosen", "text": "Try: long answers, short answers, loans, cards, savings, insurance", "bad": True}]
    bad = [r for r in part if r["person_1"] == "fail"]
    let_by = [r for r in bad if r["judge"] == "pass"]
    steps = [{"kind": "tool", "title": f"{len(part)} answers, {len(bad)} failed by a person", "text": ""}]
    for r in bad[:6]:
        steps.append({"kind": "model", "title": f"{r['id']}, {r['words']} words: judge says {r['judge']}", "text": "A person failed it.", "tokens": r["words"], "ms": 240, "bad": r["judge"] == "pass"})
    steps.append({"kind": "check", "title": f"{len(let_by)} of {len(bad)} bad answers got through", "text": ""})
    if whose == "yours":
        from audit import agreement, clean
        steps.append({"kind": "answer", "title": "Your agreement for this part", "text": str(agreement(clean(part), "judge", "person_1"))})
    return steps
`,
    "data/marks.json": jsonRows(judged()),
  },
  solution: {
    "audit.py": putDef(JUDGE_START, {
      "usable rows": J_CLEAN,
      agreement: J_AGREE,
      "the judge's weakness": J_LENGTH,
      "the decision": J_VERDICT,
    }),
  },
  visible: [
    [
      "Leaves out rows without a mark",
      `
from audit import clean
rows = [{"judge": "pass", "person_1": "fail"}, {"judge": "", "person_1": "pass"}, {"judge": "fail", "person_1": ""}]
expect_equal(len(clean(rows)), 1)`,
    ],
    [
      "Takes away what luck gives",
      `
from audit import agreement
rows = [{"a": "pass", "b": "pass"}] * 8 + [{"a": "fail", "b": "fail"}, {"a": "pass", "b": "fail"}]
expect_equal(agreement(rows, "a", "b"), {"raw": 0.9, "kappa": 0.615})`,
    ],
    [
      "Sees the difference that length makes",
      `
from audit import by_length
rows = [{"words": 10, "person_1": "fail", "judge": "fail"}, {"words": 200, "person_1": "fail", "judge": "pass"}, {"words": 200, "person_1": "pass", "judge": "pass"}]
expect_equal(by_length(rows, 100), {"short": 0.0, "long": 1.0})`,
    ],
  ],
  hidden: [
    [
      "Knows a judge that always says pass",
      `
from audit import agreement
rows = [{"a": "pass", "b": "pass"}] * 9 + [{"a": "pass", "b": "fail"}]
expect_equal(agreement(rows, "a", "b"), {"raw": 0.9, "kappa": 0.0})
expect_equal(agreement([{"a": "pass", "b": "pass"}] * 4, "a", "b"), {"raw": 1.0, "kappa": 1.0})
expect_equal(agreement([], "a", "b"), {"raw": 0.0, "kappa": 0.0})`,
    ],
    [
      "Doesn't let this judge work alone, for the right reason",
      `
import json
from audit import verdict
got = verdict(json.load(open("data/marks.json", encoding="utf-8")))
expect_equal(got["use"], False)
check(any("long" in reason for reason in got["why"]), "length is a reason")`,
    ],
    [
      "Lets a good judge work",
      `
from audit import verdict
rows = [{"words": w, "judge": m, "person_1": m, "person_2": m} for w in (50, 200) for m in ("pass", "fail")] * 5
expect_equal(verdict(rows), {"use": True, "why": []})`,
    ],
    [
      "Copes with a group that has no failed answers",
      `
from audit import by_length
expect_equal(by_length([{"words": 5, "person_1": "pass", "judge": "pass"}], 100), {"short": 0.0, "long": 0.0})`,
    ],
  ],
  hints: [
    "Chance is the share where both say pass by luck plus the share where both say fail by luck.",
    "For the judge's weakness, look only at answers a person failed. Of those, how many did the judge pass?",
    "In `verdict`, collect reasons in a list. The judge may be used when the list is empty.",
  ],
  mistakes: [
    "Reporting raw agreement alone.",
    "Dividing by all answers instead of the failed ones.",
    "Not asking how well the two people agree.",
  ],
  assistant: {
    ask: [
      {
        any: ["kappa", "chance"],
        answer:
          "With pass shares p and q, chance = p·q + (1−p)·(1−q). Then kappa = (raw − chance) ÷ (1 − chance).",
      },
    ],
    plan: [
      "Throw out rows without marks, and count them.",
      "Raw agreement and kappa, for judge and for people.",
      "Split the judge's wrong passes by length.",
      "Decide, with every reason.",
    ],
    changes: [
      {
        id: "kappa",
        title: "Agreement with kappa",
        file: "audit.py",
        code: J_AGREE,
        replaces: ['raise NotImplementedError("your turn: agreement")'],
        within: "agreement",
        note: "Raw share, chance, and what's left.",
      },
      {
        id: "raw",
        title: "Decide by the raw share",
        file: "audit.py",
        code: `    good = clean(rows)
    raw = agreement(good, "judge", "person_1")["raw"]
    return {"use": raw >= 0.8, "why": [] if raw >= 0.8 else ["too little agreement"]}`,
        replaces: ['raise NotImplementedError("your turn: the decision")'],
        within: "verdict",
        note: "80% agreement is a common bar.",
        flaw: "The raw share is high when most answers pass, and it can't show that the judge likes long answers.",
      },
    ],
  },
  defend: [
    {
      question: "The dashboard says 81% agreement. Why isn't that enough?",
      points: [
        idea(
          "Much of it is luck when most answers pass",
          "luck",
          "chance",
          "most",
          "always",
          "kappa",
        ),
        idea(
          "It hides where the mistakes are",
          "hide",
          "where",
          "long",
          "length",
          "pattern",
          "average",
        ),
      ],
      model:
        "Most answers pass, so much of the 81% comes by chance; kappa shows what's left. And one average hides where the mistakes are: bad long answers get through.",
    },
    {
      question: "What would you change so that the judge can be used?",
      points: [
        idea(
          "Tell it to ignore length, or compare at equal length",
          "length",
          "short",
          "long",
          "ignore",
          "instruction",
          "rubric",
        ),
        idea(
          "Keep a sample checked by people",
          "sample",
          "people",
          "person",
          "human",
          "some",
          "monitor",
        ),
      ],
      model:
        "Give it a rubric with facts to tick off, so length can't help, and measure again. And keep a sample checked by people, mostly the long ones, for as long as it runs.",
    },
  ],
});

export const moreAgentLabRounds: BuiltRound[] = [windowRound, shopping, cited, judge];
