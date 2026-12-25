import { h, list, p, py, warn } from "../../desk/kit.js";
import { a, cap, family } from "./kit.js";

/** AI Engineer and Agent Developer families. */
export const buildFamilies = [
  /* ------------------------------------------------------------------ cutting documents */
  ...family(
    {
      id: "cut",
      role: "ai_engineer",
      difficulty: "easy",
      minutes: 55,
      skills: ["chunking", "overlap", "sources", "RAG"],
      firms: "sabzi arogya kheti pathshala surya hostel bharosa",
    },
    (f) => ({
      title: `Cut the ${cap(f.item)} Handbook Without Losing the Answer`,
      hook: `The bot at ${f.co} finds half a rule and answers with it. Cut the handbook so that a rule stays whole.`,
      story: [
        `**${f.co}** ${f.does}. Its ${f.whos} ask a bot, and the bot looks up a handbook about ${f.items}.`,
        `The handbook was cut every 200 letters. One piece says “You get the money back”, and the next says “if you ask within ${f.n} days”. The bot only found the first.`,
        "You write `cut.py`: pieces that end where sentences end, share a little text with the next piece, and know which page they came from.",
      ],
      goals: ["No rule is torn in two.", "Every answer can name its page."],
      must: [
        "`sentences(text)` splits after `.`, `!` or `?` when a space or the end follows. It trims each and drops empty ones.",
        "`cut(text, most=40, overlap=1)` packs whole sentences into pieces of at most `most` **words**. A sentence longer than that becomes a piece of its own.",
        "Each new piece begins with the last `overlap` sentences of the one before, unless they alone would leave no room for the next sentence.",
        '`cut_pages(pages, most=40, overlap=1)` takes `[(number, text)]` and returns `[{"id": "p2-0", "page": 2, "text": ...}]`. A piece never crosses a page.',
      ],
      theory: [
        h("Why cut at all?"),
        p(
          "A search compares your question with pieces of text. A whole handbook as one piece matches everything a little. A piece of three words matches nothing well. One or two short paragraphs work best.",
        ),
        h("Cut where people pause"),
        p(
          "Cutting every 200 letters is easy and tears sentences, sometimes words. If you cut between sentences, each piece says something complete.",
        ),
        h("Overlap"),
        p(
          `“You get the money back. Only within ${f.n} days.” If the cut falls between them, neither piece tells the truth. If the next piece repeats the last sentence, one of them always holds both.`,
        ),
        warn(
          "Overlap costs money: with one sentence of three repeated, you store and read a third more.",
        ),
      ],
      client: [
        [
          "How long are the pages",
          "long, pages, size, how many",
          "Forty pages, some with three lines, some full.",
        ],
        [
          "What goes wrong today",
          "wrong, today, complain, example",
          `The bot promised money back to ${a(f.who)} who asked after two months.`,
        ],
        [
          "Naming the page",
          "page, source, show, link",
          "Yes, please. Our people want to click on it and check.",
        ],
      ],
      data: [
        [
          "data/handbook.txt",
          `Rules about ${f.items}, one page after another.`,
          { page: "Begins with a line such as `== 2 ==`" },
          "== 1 ==\nYou can cancel for free. Do it before noon.\n== 2 ==\nMoney comes back in 5 days.",
        ],
      ],
      look: [
        "Numbers such as `2.5` have a dot and don't end a sentence.",
        "Rules come in pairs: the promise, then the condition.",
      ],
      ignore: ["Headings. They've been taken out already."],
      traps: ["A sentence longer than the limit.", "The overlap must not make a piece too long."],
      examples: [
        [
          'sentences("It costs 2.5 rupees. Really? Yes!")',
          '["It costs 2.5 rupees.", "Really?", "Yes!"]',
          "The dot in 2.5 has no space after it.",
        ],
        [
          "cut(four sentences of 15 words, most=40)",
          "[s1 s2] [s2 s3] [s3 s4]",
          "Two fit in 40 words. Each piece starts with the last sentence of the one before.",
        ],
      ],
      bad: [
        '["You get the money back if", "you ask in time."]',
        "Cut in the middle. Both halves sound like a rule, and neither is.",
      ],
      play: [
        [
          "Every 200 letters",
          "Can I get my money back?",
          [
            ["Search", "“You get the money back”", 40, 30],
            ["Answer", "Yes, you do!", 60, 400, true],
          ],
          "The condition was in the next piece, and nobody looked there.",
        ],
        [
          "Whole sentences, one repeated",
          "Can I get my money back?",
          [
            ["Search", `“You get the money back. Only within ${f.n} days.”`, 70, 30],
            ["Answer", `Yes, if you ask within ${f.n} days. (page 2)`, 90, 420],
          ],
          "The rule and its condition travel together.",
        ],
      ],
      needs: [
        ["The handbook", ["data"], "", "Everything comes from here."],
        [
          "Cutting between sentences",
          ["app", "tool"],
          "sentence, cut, piece, chunk",
          "A piece must be whole.",
        ],
        [
          "A limit and an overlap",
          ["check"],
          "words, overlap, limit, most",
          "Not too long, and joined to its neighbour.",
        ],
        [
          "The page of each piece",
          ["data", "note", "app"],
          "page, source, id",
          "So an answer can be checked.",
        ],
      ],
      board: [
        [
          "data:Handbook pages",
          "app:Cut into sentences",
          "check:At most 40 words, overlap 1",
          "data:Pieces with their page",
        ],
      ],
      files: {
        "main.py": `
"""Cuts the handbook and shows the pieces. Press Run."""
from cut import cut_pages


def read_pages(path="data/handbook.txt"):
    pages, number, lines = [], None, []
    for line in open(path, encoding="utf-8"):
        if line.startswith("== "):
            if number is not None:
                pages.append((number, " ".join(lines)))
            number, lines = int(line.split()[1]), []
        else:
            lines.append(line.strip())
    pages.append((number, " ".join(lines)))
    return pages


if __name__ == "__main__":
    for piece in cut_pages(read_pages(), most=16):
        print(piece["id"], "|", piece["text"])
`,
        "cut.py": `
"""Cuts a handbook into pieces that say something whole."""


def sentences(text):
    # Your turn: split after . ! ? when a space or the end follows.
    return [text]


def cut(text, most=40, overlap=1):
    return [text]


def cut_pages(pages, most=40, overlap=1):
    return []
`,
        "data/handbook.txt": `
== 1 ==
${cap(a(f.item))} can be cancelled for free. Do it before noon on the day itself. After noon we keep half of the price.
== 2 ==
You get the money back. Only if you ask within ${f.n} days. It takes 2.5 days to arrive.
== 3 ==
Call us at any hour! A person answers from 9 to 18.
`,
      },
      solution: {
        "cut.py": `
"""Cuts a handbook into pieces that say something whole."""
import re


def sentences(text):
    parts = re.split(r"(?<=[.!?])\\s+", text)
    return [part.strip() for part in parts if part.strip()]


def words(items):
    return sum(len(item.split()) for item in items)


def cut(text, most=40, overlap=1):
    pieces, now, fresh = [], [], False
    for sentence in sentences(text):
        if now and words([*now, sentence]) > most:
            if fresh:
                pieces.append(" ".join(now))
            kept = now[-overlap:] if overlap else []
            now = kept if words([*kept, sentence]) <= most else []
        now = [*now, sentence]
        fresh = True
    if now:
        pieces.append(" ".join(now))
    return pieces


def cut_pages(pages, most=40, overlap=1):
    return [
        {"id": f"p{number}-{i}", "page": number, "text": piece}
        for number, text in pages
        for i, piece in enumerate(cut(text, most, overlap))
    ]
`,
      },
      visible: [
        [
          "A dot in a number isn't the end",
          `
from cut import sentences
expect_equal(sentences("It costs 2.5 rupees. Really?  Yes! "), ["It costs 2.5 rupees.", "Really?", "Yes!"])
`,
        ],
        [
          "Whole sentences, up to the limit",
          `
from cut import cut
expect_equal(cut("One two three. Four five. Six seven eight.", most=5, overlap=0), ["One two three. Four five.", "Six seven eight."])
`,
        ],
        [
          "The next piece repeats the last sentence",
          `
from cut import cut
expect_equal(cut("A b. C d. E f.", most=4, overlap=1), ["A b. C d.", "C d. E f."])
`,
        ],
      ],
      hidden: [
        [
          "A sentence that's too long stands alone",
          `
from cut import cut
expect_equal(cut("A b. One two three four five six. C d.", most=4, overlap=1), ["A b.", "One two three four five six.", "C d."])
`,
        ],
        [
          "The overlap never breaks the limit",
          `
from cut import cut
pieces = cut("One two three. Four five six. Seven eight nine.", most=5, overlap=1)
expect_equal(pieces, ["One two three.", "Four five six.", "Seven eight nine."])
`,
        ],
        [
          "Pages never mix, and pieces know theirs",
          `
from cut import cut_pages
got = cut_pages([(1, "A b. C d."), (7, "E f.")], most=2, overlap=0)
expect_equal(got, [{"id": "p1-0", "page": 1, "text": "A b."}, {"id": "p1-1", "page": 1, "text": "C d."}, {"id": "p7-0", "page": 7, "text": "E f."}])
`,
        ],
        [
          "Empty text gives nothing",
          `
from cut import cut, sentences
expect_equal(sentences("   "), [])
expect_equal(cut("", most=5), [])
`,
        ],
        [
          "Two sentences of overlap",
          `
from cut import cut
expect_equal(cut("A b. C d. E f. G h.", most=6, overlap=2), ["A b. C d. E f.", "C d. E f. G h."])
`,
        ],
      ],
      hints: [
        "Work in three layers: text to sentences, sentences to pieces, pages to pieces with an id.",
        "Go through the sentences and keep the current piece as a list. If the next one doesn't fit, close the piece first.",
        "After closing, start with the last `overlap` sentences, but only if they and the new sentence fit together. Otherwise start empty.",
      ],
      mistakes: [
        "Splitting at every dot, also inside 2.5.",
        "Letting the overlap push a piece over the limit.",
        "Losing the last piece.",
      ],
      ask: [
        [
          "overlap, repeat",
          "Keep the last sentences of the closed piece, if they still leave room for the next one.",
        ],
        [
          "split, dot, sentence",
          "Split at the space that follows a full stop, not at the full stop itself.",
        ],
        [
          "long, limit",
          "A sentence that's longer than the limit can't be helped. Give it a piece of its own.",
        ],
      ],
      plan: [
        "Split into sentences.",
        "Pack them up to the limit.",
        "Add the overlap.",
        "Keep the page with each piece.",
      ],
      changes: [
        {
          title: "Split into sentences",
          within: "sentences",
          replaces: [
            "# Your turn: split after . ! ? when a space or the end follows.",
            "return [text]",
          ],
          code: `
    return [part.strip() + "." for part in text.split(".") if part.strip()]
`,
          note: "Splits at each full stop and puts it back.",
          flaw: "It tears `2.5` apart, and never splits at `!` or `?`. Split at the space after the mark instead.",
        },
        {
          title: "Give each piece its page",
          within: "cut_pages",
          replaces: ["return []"],
          code: `
    out = []
    for number, text in pages:
        for i, piece in enumerate(cut(text, most, overlap)):
            out.append({"id": f"p{number}-{i}", "page": number, "text": piece})
    return out
`,
          note: "Cuts page by page, so no piece crosses one, and numbers the pieces.",
        },
      ],
      defend: [
        [
          "Why not simply make the pieces very long?",
          [
            ["The search gets worse", "search", "match*", "vague", "find", "everything"],
            [
              "It costs more, or the answer drowns",
              "cost*",
              "money",
              "slow*",
              "drown*",
              "tokens",
              "noise",
            ],
          ],
          "A long piece talks about ten things, so it matches every question a little and the search gets vague. And the model has to read all of it, which costs tokens and lets the right sentence drown.",
        ],
        [
          "How would you find out whether 40 words is a good limit?",
          [
            [
              "Real questions with known pages",
              "questions",
              "known",
              "test set",
              "examples",
              "labelled",
            ],
            [
              "Try several limits and compare",
              "several",
              "compare",
              "try",
              "different",
              "20",
              "80",
            ],
            [
              "Measure how often the right page is found",
              "how often",
              "recall",
              "right page",
              "found",
              "measure",
            ],
          ],
          "I'd collect fifty real questions and note the right page for each. Then I'd try limits of 20, 40, 80 and 160 words, and measure how often the right page is among the first three found. The numbers decide.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ answer cache */
  ...family(
    {
      id: "cache",
      role: "ai_engineer",
      difficulty: "medium",
      minutes: 60,
      skills: ["caching", "cost", "freshness", "privacy"],
      firms: "track chitra pedal kaam jal kitab atithi",
    },
    (f) => ({
      title: `The Same ${cap(f.item)} Question, Paid For 900 Times`,
      hook: `Half of all questions at ${f.co} are the same ten. Answer them once, and never give one ${f.who}'s answer to another.`,
      story: [
        `**${f.co}** ${f.does}. Its bot costs ₹${f.n},000 a day, and half of that goes to ten questions that come again and again.`,
        `Someone added a cache last year. It gave ${a(f.who)} the ${f.item} of a stranger, and was switched off within the hour.`,
        "You write `cache.py`: one that saves money, forgets old answers and never mixes people up.",
      ],
      goals: [
        "Pay once for the same question.",
        "Never show anyone else's data.",
        "Never answer with yesterday's rules.",
      ],
      must: [
        "`key(question)` ignores capitals, punctuation and repeated spaces.",
        "`Cache(ttl, now)` keeps an answer for `ttl` seconds. `now` is a function that gives the time. `get(question, user=None)` returns the answer or `None`.",
        "`put(question, answer, user=None)`: with a `user`, only that user ever gets it. Without one, everybody may.",
        '`answer(question, user, model, cache)` returns `(text, "cache" or "model")`. `model(question, user)` returns `{"text", "personal", "ok"}`. Personal answers are kept for that user only, and answers with `ok` False are never kept.',
        "`saved()` returns the share of `get` calls that found something, 0.0 before the first.",
      ],
      theory: [
        h("What a cache is"),
        p(
          "A notebook beside the phone. Someone asks, you look in the notebook first. Only if it isn't there do you call the expert, and then you write the answer down.",
        ),
        h("The two hard questions"),
        list([
          "**When is it too old?** Give each answer a time to live. Opening hours may live a day, a delivery time a minute.",
          `**Whose is it?** “Where is my ${f.item}?” has a different answer for each person, though the words are the same.`,
        ]),
        py("store[(user, key)] = (answer, now() + ttl)", "The person is part of the key"),
        warn(
          "Never keep a failure. If the model was down for a second, the cache would repeat “Sorry, try later” for an hour.",
        ),
      ],
      client: [
        [
          "Which questions repeat",
          "which, repeat, same, common, ten",
          `Opening hours, prices, how to cancel. And “Where is my ${f.item}?”, all day long.`,
        ],
        [
          "How often the rules change",
          "change, rules, often, old, fresh",
          "Prices change on Monday mornings. An hour late is all right.",
        ],
        [
          "What happened last time",
          "last time, happened, mistake, stranger",
          `It kept “Your ${f.item} is at the door” and told it to everyone who asked.`,
        ],
      ],
      data: [
        [
          "data/questions.csv",
          "A morning of questions.",
          { user: "Who asked.", question: "As it was typed." },
          [
            ["user", "question"],
            ["u1", "What are your hours?"],
            ["u2", "what are your hours"],
            ["u1", `Where is my ${f.item}?`],
          ],
        ],
      ],
      look: [
        "How many are the same once capitals and marks are gone.",
        "Which ones have `my` in them.",
      ],
      ignore: ["Spelling mistakes. They miss the cache, and that's fine."],
      traps: [
        "Two people, the same words, two answers.",
        "An answer that expires at exactly this second.",
      ],
      examples: [
        [
          'key("  What ARE your hours?? ")',
          '"what are your hours"',
          "The same question, however it's typed.",
        ],
        [
          `u1 and u2 ask “Where is my ${f.item}?”`,
          "Two calls to the model",
          "The answer is personal, so u2 must not get u1's.",
        ],
      ],
      bad: [
        `u2 is told: “Your ${f.item} is with Ravi, 14 Lake Road.”`,
        "That was u1's answer, with u1's address.",
      ],
      play: [
        [
          "No cache",
          "What are your hours?",
          [
            ["Model", "9 to 18", 420, 900],
            ["Again, 899 times", "9 to 18", 377000, 900, true],
          ],
          "You paid 900 times for one fact.",
        ],
        [
          "A cache without people",
          `Where is my ${f.item}?`,
          [
            ["u1", "With Ravi, 14 Lake Road", 420, 900],
            ["u2, from the cache", "With Ravi, 14 Lake Road", 0, 1, true],
          ],
          "Fast, cheap, and somebody else's address.",
        ],
        [
          "The person is part of the key",
          `Where is my ${f.item}?`,
          [
            ["u1", "With Ravi", 420, 900],
            ["u2", "Not sent yet", 410, 880],
            ["u1 again", "With Ravi", 0, 1],
          ],
          "Each one gets their own, and only once.",
        ],
      ],
      needs: [
        ["The person asking", ["user"], "", "Two people can ask the same."],
        [
          "A clean key",
          ["app", "tool"],
          "key, clean, lower, normal",
          "So the same question looks the same.",
        ],
        ["The notebook", ["memory", "data"], "", "With a time for each answer."],
        [
          "Whose is it, how old, did it work?",
          ["check"],
          "personal, whose, old, ttl, expire, failed",
          "Three reasons not to use or keep it.",
        ],
        ["The model", ["model"], "", "Only when nothing else helps."],
      ],
      board: [
        [
          "user:Person asks",
          "app:Clean key",
          "memory:Answers with an end time",
          "check:Whose is it, and is it too old?",
          "model:Model, only if needed",
        ],
      ],
      files: {
        "main.py": `
"""A morning of questions, with your cache. Press Run."""
import csv

from cache import Cache, answer

CLOCK = [0]
CALLS = [0]


def model(question, user):
    CALLS[0] += 1
    mine = " my " in f" {question.lower()} "
    return {"text": f"{'Yours, ' + user if mine else 'For all'}: ...", "personal": mine, "ok": True}


if __name__ == "__main__":
    cache = Cache(ttl=3600, now=lambda: CLOCK[0])
    for row in csv.DictReader(open("data/questions.csv", encoding="utf-8")):
        CLOCK[0] += 60
        print(row["user"], row["question"], "->", answer(row["question"], row["user"], model, cache))
    print("model calls:", CALLS[0], "saved:", cache.saved())
`,
        "cache.py": `
"""Answers that needn't be paid for twice."""


def key(question):
    return question


class Cache:
    def __init__(self, ttl, now):
        self.ttl = ttl
        self.now = now
        self.store = {}

    def get(self, question, user=None):
        # Your turn: this person's answer first, then everybody's, and nothing that's too old.
        return None

    def put(self, question, answer, user=None):
        pass

    def saved(self):
        return 0.0


def answer(question, user, model, cache):
    return model(question, user)["text"], "model"
`,
        "data/questions.csv": `
user,question
u1,What are your hours?
u2,what are your hours
u1,Where is my ${f.item}?
u2,Where is my ${f.item}?
u3,WHAT ARE YOUR HOURS?!
u1,where is my ${f.item}
`,
      },
      solution: {
        "cache.py": `
"""Answers that needn't be paid for twice."""
import re


def key(question):
    return " ".join(re.sub(r"[^\\w\\s]", " ", question.lower()).split())


class Cache:
    def __init__(self, ttl, now):
        self.ttl = ttl
        self.now = now
        self.store = {}
        self.asked = 0
        self.found = 0

    def get(self, question, user=None):
        self.asked += 1
        for owner in dict.fromkeys((user, None)):
            kept = self.store.get((owner, key(question)))
            if kept and self.now() < kept[1]:
                self.found += 1
                return kept[0]
        return None

    def put(self, question, answer, user=None):
        self.store[(user, key(question))] = (answer, self.now() + self.ttl)

    def saved(self):
        return self.found / self.asked if self.asked else 0.0


def answer(question, user, model, cache):
    kept = cache.get(question, user)
    if kept is not None:
        return kept, "cache"
    reply = model(question, user)
    if reply["ok"]:
        cache.put(question, reply["text"], user if reply["personal"] else None)
    return reply["text"], "model"
`,
      },
      visible: [
        [
          "The same question looks the same",
          `
from cache import key
expect_equal(key("  What ARE your   hours?? "), "what are your hours")
`,
        ],
        [
          "Answers are found, and forgotten in time",
          `
from cache import Cache
t = [0]
c = Cache(10, lambda: t[0])
c.put("Hours?", "9 to 18")
expect_equal(c.get("hours", "u1"), "9 to 18")
t[0] = 11
expect_equal(c.get("hours", "u1"), None)
`,
        ],
        [
          "A personal answer stays with its person",
          `
from cache import Cache, answer
c = Cache(10, lambda: 0)
model = lambda q, u: {"text": "for " + u, "personal": True, "ok": True}
expect_equal([answer("Where is mine?", u, model, c) for u in ("u1", "u2", "u1")], [("for u1", "model"), ("for u2", "model"), ("for u1", "cache")])
`,
        ],
      ],
      hidden: [
        [
          "Everybody shares a common answer",
          `
from cache import Cache, answer
calls = []
def model(q, u):
    calls.append(u)
    return {"text": "9 to 18", "personal": False, "ok": True}
c = Cache(10, lambda: 0)
expect_equal([answer("Hours?", u, model, c)[1] for u in ("u1", "u2", "u3")], ["model", "cache", "cache"])
expect_equal(calls, ["u1"])
`,
        ],
        [
          "A failure is never kept",
          `
from cache import Cache, answer
c = Cache(10, lambda: 0)
replies = [{"text": "Sorry", "personal": False, "ok": False}, {"text": "9 to 18", "personal": False, "ok": True}]
model = lambda q, u: replies.pop(0)
expect_equal([answer("Hours?", "u1", model, c) for _ in range(3)], [("Sorry", "model"), ("9 to 18", "model"), ("9 to 18", "cache")])
`,
        ],
        [
          "At exactly the end, it's too old",
          `
from cache import Cache
t = [0]
c = Cache(10, lambda: t[0])
c.put("a", "b")
t[0] = 10
expect_equal(c.get("a"), None)
`,
        ],
        [
          "The share that was saved",
          `
from cache import Cache
c = Cache(10, lambda: 0)
expect_equal(c.saved(), 0.0)
c.get("a"); c.put("a", "b"); c.get("a", "u1"); c.get("A!"); c.get("z")
expect_close(c.saved(), 0.5)
`,
        ],
        [
          "An empty answer still counts as found",
          `
from cache import Cache, answer
c = Cache(10, lambda: 0)
c.put("a", "")
expect_equal(answer("a", "u1", None, c), ("", "cache"))
`,
        ],
        [
          "The person's own answer comes before the common one",
          `
from cache import Cache
c = Cache(10, lambda: 0)
c.put("a", "all"); c.put("a", "mine", "u1")
expect_equal((c.get("a", "u1"), c.get("a", "u2")), ("mine", "all"))
`,
        ],
      ],
      hints: [
        "Write the key first. Then think about what else belongs to it, besides the words.",
        "Store under `(user, key)`, with None for everybody, and keep the end time beside the answer.",
        "In `get`, look under the user first, then under None. Compare with `now() < end`. In `answer`, test with `is not None`, since an empty text is an answer too.",
      ],
      mistakes: [
        "Leaving the person out of the key.",
        "Keeping an error message for an hour.",
        "Testing `if kept` and calling the model again for an empty answer.",
      ],
      ask: [
        [
          "key, person, user",
          "The words alone aren't enough. Use the pair of person and words, with None for answers that suit everybody.",
        ],
        [
          "ttl, old, expire",
          "Store the time when it ends: `now() + ttl`. It's good as long as `now()` is smaller.",
        ],
        ["fail, error, ok", "Only keep replies with `ok` True."],
      ],
      plan: [
        "Make a key that ignores how it was typed.",
        "Keep answers with an owner and an end.",
        "Look up the person's own, then the common one.",
        "Keep only what worked, and count what was saved.",
      ],
      changes: [
        {
          title: "Answer from the cache",
          within: "answer",
          replaces: ['return model(question, user)["text"], "model"'],
          code: `
    kept = cache.get(question)
    if kept:
        return kept, "cache"
    text = model(question, user)["text"]
    cache.put(question, text)
    return text, "model"
`,
          note: "Looks first, and writes down what the model said.",
          flaw: "It leaves out the user everywhere, so the first person's private answer goes to all. It also keeps failures. That's just what went wrong last year.",
        },
        {
          title: "Clean the question",
          within: "key",
          replaces: ["return question"],
          code: `
    letters = "".join(c if c.isalnum() or c.isspace() else " " for c in question.lower())
    return " ".join(letters.split())
`,
          note: "Small letters, no marks, single spaces.",
        },
      ],
      defend: [
        [
          "How can you be sure that nobody gets a stranger's answer?",
          [
            ["The person is part of the key", "part of the key", "user", "person", "owner"],
            ["A test with two people", "test", "two people", "two users", "same question"],
            [
              "When in doubt, treat it as personal",
              "doubt",
              "unsure",
              "default",
              "personal",
              "safe",
            ],
          ],
          "The person is part of the key, so a personal answer can't be found by anybody else. A test asks the same question as two people and expects two different answers. And when it's unclear whether an answer is personal, I treat it as personal.",
        ],
        [
          "Prices change on Monday at 8. How do you handle it?",
          [
            ["A short time to live", "ttl", "time to live", "hour", "expire*", "short"],
            [
              "Or empty it when prices change",
              "empty",
              "clear",
              "delete",
              "when prices change",
              "version",
              "invalidate",
            ],
          ],
          "With a time to live of one hour, an answer is at most an hour old, and the client said that's fine. Better still, the job that changes the prices clears the cache, or a price version becomes part of the key.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ agent: approval */
  ...family(
    {
      id: "ask-first",
      role: "agent_developer",
      difficulty: "medium",
      minutes: 60,
      skills: ["tool use", "human approval", "limits", "audit log"],
      firms: "dak dhaaga surtaal nutbolt dum dawai gullak",
    },
    (f) => ({
      title: `An Agent That Asks Before It Cancels ${cap(a(f.item))}`,
      hook: `At ${f.co}, the agent cancelled ${f.n * 11} ${f.items} in one night. Let it look freely, and ask before it changes anything.`,
      story: [
        `**${f.co}** ${f.does}. Its agent can look up ${f.items}, change them and cancel them.`,
        `One night a ${f.who} wrote “cancel everything”, and the agent did: ${f.n * 11} ${f.items} of other people included.`,
        "You write `guard.py`, which stands between the model and the tools: it checks each wish, lets harmless ones through and stops for a person when it matters.",
      ],
      goals: [
        "Looking is quick.",
        "Nothing is changed for the wrong person.",
        "Every step can be read afterwards.",
      ],
      must: [
        'A tool is `{"run": function, "args": {name: type}, "risk": "read" | "write"}`. `check(tools, name, args)` returns `None`, or a text: `Unknown tool: x`, `Missing: a, b`, `Not allowed: c` or `a must be int`. In this order, with names sorted.',
        "`bool` isn't an `int` here.",
        '`Guard(tools, ask, limit=5)` has `use(name, args, user)`. It returns `{"ok", "result"}`. A failed check gives `ok` False with the text as result and runs nothing.',
        '`"read"` tools run at once. For `"write"`, `ask(name, args, user)` must return True, or the result is `Not approved`.',
        "At most `limit` writes for each user, counted when they ran. After that: `Limit reached`, without asking.",
        '`log` is a list with one `{"user", "tool", "args", "outcome"}` for each use. Outcomes: `ran`, `refused`, `not approved`, `limit`, `failed`. If a tool raises, the result is its message and nothing else breaks.',
      ],
      theory: [
        h("The model wishes, your code decides"),
        p(
          "A model doesn't press buttons. It writes down a wish: this tool, with these values. Your code reads the wish, and may say no. That's the best place for every rule, because text can't talk it out of them.",
        ),
        h("Two kinds of tools"),
        list([
          "**Read**: looking something up. If it's wrong, ask again.",
          "**Write**: sending, paying, cancelling. If it's wrong, someone suffers.",
        ]),
        p(
          "Let the first kind run. For the second, show a person exactly what will happen and wait for their yes.",
        ),
        warn(
          "“Please never cancel other people's things” in the prompt is a request, not a rule. An if-statement is a rule.",
        ),
      ],
      client: [
        [
          "Who approves",
          "who, approve, person, yes",
          "The shift lead, on a phone. One tap, so show them the essentials.",
        ],
        [
          "How many a night",
          "how many, night, normal, limit",
          `${f.n} changes for one ${f.who} is already a lot.`,
        ],
        [
          "When something goes wrong",
          "wrong, log, afterwards, investigate",
          "Then I want to read what was asked, what ran and who said yes.",
        ],
      ],
      data: [
        [
          "data/wishes.json",
          "What the model asked for on a bad night.",
          {
            tool: "The tool's name.",
            args: "The values the model chose.",
            user: "Who was chatting.",
          },
          [
            ["user", "tool", "args"],
            ["u1", "find", '{"id": 7}'],
            ["u1", "cancel", '{"id": 7}'],
            ["u9", "cancel", '{"id": "all"}'],
          ],
        ],
      ],
      look: [
        "The types: the model likes to write numbers as texts.",
        "Which tools change something.",
      ],
      ignore: ["How the model words its answers."],
      traps: [
        "`isinstance(True, int)` is True in Python.",
        "A tool that breaks must not take the agent down with it.",
      ],
      examples: [
        [
          'check(tools, "cancel", {"id": "all"})',
          '"id must be int"',
          "The bad night ends here, before anyone is asked.",
        ],
        [
          'use("find", {"id": 7}, "u1")',
          '{"ok": True, "result": ...}',
          "Looking needs no approval.",
        ],
      ],
      bad: [
        `The agent cancels, then says: “Done! I cancelled all ${f.n * 11} ${f.items}.”`,
        "It's polite, honest, and far too late.",
      ],
      play: [
        [
          "Rules in the prompt",
          "cancel everything",
          [
            ["Model", 'cancel(id="all")', 210, 700],
            ["Tool", `${f.n * 11} ${f.items} cancelled`, 0, 90, true],
          ],
          "The prompt said not to. Nothing stopped it.",
        ],
        [
          "Rules in the code",
          "cancel everything",
          [
            ["Model", 'cancel(id="all")', 210, 700],
            ["Guard", "id must be int", 0, 1],
            ["Model", "Which one do you mean?", 90, 500],
          ],
          "The guard's answer helps the model to ask a better question.",
        ],
      ],
      needs: [
        ["The model's wish", ["model"], "", "It proposes."],
        ["The guard", ["check"], "guard, check, rule, valid", "It decides."],
        ["A person who approves", ["human"], "", "Before anything changes."],
        ["The tools", ["tool"], "", "Only after a yes."],
        ["The log", ["data", "memory"], "log, record, history", "So it can be read later."],
      ],
      board: [
        [
          "model:The model's wish",
          "check:Guard with its rules",
          "human:Shift lead says yes",
          "tool:Find, change, cancel",
          "data:Log of every use",
        ],
      ],
      files: {
        "main.py": `
"""The bad night again, with your guard. Press Run."""
import json

from guard import Guard

THINGS = {7: "u1", 8: "u2"}
TOOLS = {
    "find": {"run": lambda id: THINGS.get(id, "nothing"), "args": {"id": int}, "risk": "read"},
    "cancel": {"run": lambda id: THINGS.pop(id), "args": {"id": int}, "risk": "write"},
}

if __name__ == "__main__":
    guard = Guard(TOOLS, ask=lambda name, args, user: THINGS.get(args["id"]) == user)
    for wish in json.load(open("data/wishes.json", encoding="utf-8")):
        print(wish, "->", guard.use(wish["tool"], wish["args"], wish["user"]))
    print("left:", THINGS)
`,
        "guard.py": `
"""Stands between the model and the tools."""


def check(tools, name, args):
    # Your turn: say what's wrong with the wish, or None.
    return None


class Guard:
    def __init__(self, tools, ask, limit=5):
        self.tools = tools
        self.ask = ask
        self.limit = limit
        self.log = []

    def use(self, name, args, user):
        return {"ok": True, "result": self.tools[name]["run"](**args)}
`,
        "data/wishes.json": `
[
  {"user": "u1", "tool": "find", "args": {"id": 7}},
  {"user": "u1", "tool": "cancel", "args": {"id": 7}},
  {"user": "u1", "tool": "cancel", "args": {"id": 8}},
  {"user": "u9", "tool": "cancel", "args": {"id": "all"}}
]
`,
      },
      solution: {
        "guard.py": `
"""Stands between the model and the tools."""


def check(tools, name, args):
    if name not in tools:
        return f"Unknown tool: {name}"
    wanted = tools[name]["args"]
    missing = sorted(set(wanted) - set(args))
    if missing:
        return "Missing: " + ", ".join(missing)
    extra = sorted(set(args) - set(wanted))
    if extra:
        return "Not allowed: " + ", ".join(extra)
    for arg in sorted(wanted):
        kind, value = wanted[arg], args[arg]
        if not isinstance(value, kind) or (kind is int and isinstance(value, bool)):
            return f"{arg} must be {kind.__name__}"
    return None


class Guard:
    def __init__(self, tools, ask, limit=5):
        self.tools = tools
        self.ask = ask
        self.limit = limit
        self.log = []
        self.writes = {}

    def use(self, name, args, user):
        def done(outcome, ok, result):
            self.log.append({"user": user, "tool": name, "args": args, "outcome": outcome})
            return {"ok": ok, "result": result}

        problem = check(self.tools, name, args)
        if problem:
            return done("refused", False, problem)
        tool = self.tools[name]
        changes = tool["risk"] != "read"
        if changes:
            if self.writes.get(user, 0) >= self.limit:
                return done("limit", False, "Limit reached")
            if self.ask(name, args, user) is not True:
                return done("not approved", False, "Not approved")
        try:
            result = tool["run"](**args)
        except Exception as error:
            return done("failed", False, str(error))
        if changes:
            self.writes[user] = self.writes.get(user, 0) + 1
        return done("ran", True, result)
`,
      },
      visible: [
        [
          "A wish is checked before anything runs",
          `
from guard import check
tools = {"cancel": {"run": None, "args": {"id": int, "why": str}, "risk": "write"}}
expect_equal(check(tools, "burn", {}), "Unknown tool: burn")
expect_equal(check(tools, "cancel", {}), "Missing: id, why")
expect_equal(check(tools, "cancel", {"id": "all", "why": "x"}), "id must be int")
expect_equal(check(tools, "cancel", {"id": 1, "why": "x"}), None)
`,
        ],
        [
          "Reading runs, changing asks",
          `
from guard import Guard
asked = []
tools = {"find": {"run": lambda id: id * 2, "args": {"id": int}, "risk": "read"}, "cancel": {"run": lambda id: "gone", "args": {"id": int}, "risk": "write"}}
g = Guard(tools, ask=lambda n, a, u: asked.append(n) or False)
expect_equal(g.use("find", {"id": 4}, "u1"), {"ok": True, "result": 8})
expect_equal(g.use("cancel", {"id": 4}, "u1"), {"ok": False, "result": "Not approved"})
expect_equal(asked, ["cancel"])
`,
        ],
        [
          "Everything is logged",
          `
from guard import Guard
g = Guard({"find": {"run": lambda id: 1, "args": {"id": int}, "risk": "read"}}, ask=None)
g.use("find", {"id": 1}, "u1"); g.use("burn", {}, "u2")
expect_equal([(e["user"], e["tool"], e["outcome"]) for e in g.log], [("u1", "find", "ran"), ("u2", "burn", "refused")])
`,
        ],
      ],
      hidden: [
        [
          "Extra values and True for a number are refused",
          `
from guard import check
tools = {"t": {"run": None, "args": {"id": int}, "risk": "read"}}
expect_equal(check(tools, "t", {"id": 1, "zz": 1, "aa": 1}), "Not allowed: aa, zz")
expect_equal(check(tools, "t", {"id": True}), "id must be int")
`,
        ],
        [
          "The limit counts for each user, and only what ran",
          `
from guard import Guard
yes = [True, False, True, True]
g = Guard({"w": {"run": lambda: 1, "args": {}, "risk": "write"}}, ask=lambda n, a, u: yes.pop(0), limit=2)
expect_equal([g.use("w", {}, "u1")["ok"] for _ in range(4)], [True, False, True, False])
expect_equal(g.log[-1]["outcome"], "limit")
expect_equal(yes, [True], "nobody is asked once the limit is reached")
expect_equal(g.use("w", {}, "u2")["ok"], True)
`,
        ],
        [
          "Only a real yes counts",
          `
from guard import Guard
g = Guard({"w": {"run": lambda: 1, "args": {}, "risk": "write"}}, ask=lambda n, a, u: "maybe")
expect_equal(g.use("w", {}, "u1")["result"], "Not approved")
`,
        ],
        [
          "A tool that breaks doesn't break the agent",
          `
from guard import Guard
def bad(): raise ValueError("no such ${f.item}")
g = Guard({"w": {"run": bad, "args": {}, "risk": "write"}}, ask=lambda *_: True, limit=1)
expect_equal(g.use("w", {}, "u1"), {"ok": False, "result": "no such ${f.item}"})
expect_equal(g.log[0]["outcome"], "failed")
expect_equal(g.use("w", {}, "u1")["result"], "no such ${f.item}", "a failure doesn't use up the limit")
`,
        ],
      ],
      hints: [
        "First write `check`, with one question after the other, in the order of the brief.",
        "In `use`, every way out writes one line to the log. A small inner function saves you from forgetting one.",
        "The order for a write: check, limit, ask, run, count. Wrap only the run in try.",
      ],
      mistakes: [
        "Asking the person before checking the values.",
        "Counting refused writes against the limit.",
        "Accepting any truthy answer as a yes.",
      ],
      ask: [
        ["bool, true, int", "In Python, True is an int. Test for bool separately."],
        ["limit, count", "Count a write only after it ran, for each user in a dictionary."],
        ["order, first", "Check, limit, approval, run. The cheap questions come first."],
      ],
      plan: [
        "Check the wish against the tool's description.",
        "Let reads run.",
        "Stop writes at the limit and for a yes.",
        "Log every ending.",
      ],
      changes: [
        {
          title: "Check the values",
          within: "check",
          replaces: ["# Your turn: say what's wrong with the wish, or None.", "return None"],
          code: `
    if name not in tools:
        return f"Unknown tool: {name}"
    wanted = tools[name]["args"]
    missing = sorted(set(wanted) - set(args))
    if missing:
        return "Missing: " + ", ".join(missing)
    for arg in sorted(wanted):
        if not isinstance(args[arg], wanted[arg]):
            return f"{arg} must be {wanted[arg].__name__}"
    return None
`,
          note: "Finds unknown tools, missing values and wrong types.",
          flaw: "It lets extra values through, and takes `True` for a number, so `cancel(id=True)` cancels number 1.",
        },
        {
          title: "Ask before a change",
          within: "use",
          replaces: ['return {"ok": True, "result": self.tools[name]["run"](**args)}'],
          code: `
        problem = check(self.tools, name, args)
        if problem:
            self.log.append({"user": user, "tool": name, "args": args, "outcome": "refused"})
            return {"ok": False, "result": problem}
        tool = self.tools[name]
        if tool["risk"] != "read" and self.ask(name, args, user) is not True:
            self.log.append({"user": user, "tool": name, "args": args, "outcome": "not approved"})
            return {"ok": False, "result": "Not approved"}
        result = tool["run"](**args)
        self.log.append({"user": user, "tool": name, "args": args, "outcome": "ran"})
        return {"ok": True, "result": result}
`,
          note: "Checks, asks for writes and logs. The limit and broken tools are still missing.",
        },
      ],
      defend: [
        [
          "Why isn't a sentence in the prompt enough?",
          [
            [
              "A model can be talked round, or simply err",
              "talk*",
              "persuade*",
              "trick*",
              "injection",
              "ignore",
              "mistake",
              "wrong",
              "err",
            ],
            ["Code always applies the rule", "code", "always", "every time", "if", "cannot"],
          ],
          "A model follows a prompt most of the time. It can make a mistake, or a user can talk it round. The guard is code: it applies the rule every time, whatever the text says.",
        ],
        [
          "The shift lead starts tapping yes without reading. What do you do?",
          [
            [
              "Ask less often, only when it matters",
              "less often",
              "only",
              "matters",
              "fewer",
              "risk*",
            ],
            [
              "Show clearly what will happen",
              "show",
              "clear*",
              "what will happen",
              "how many",
              "whose",
            ],
            ["Look at the numbers", "measure", "how quickly", "seconds", "log", "sample", "review"],
          ],
          "People who are asked too often stop reading. So I'd ask only when it matters, let small changes run with a limit, and show in one line what will happen and to whom. The log shows how quickly each yes came: under a second means nobody read it.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ agent: history */
  ...family(
    {
      id: "remember",
      role: "agent_developer",
      difficulty: "hard",
      minutes: 70,
      skills: ["context window", "memory", "token budget", "tool pairs"],
      firms: "khabar yatri tiffin patang saathi bijli fasal",
    },
    (f) => ({
      title: `What the ${cap(f.item)} Agent Should Remember`,
      hook: `After 40 messages, the agent of ${f.co} crashes or forgets the name. Fit a long chat into a small window.`,
      story: [
        `**${f.co}** ${f.does}. A chat about ${a(f.item)} can take an hour, and the model only reads so much at a time.`,
        "Today the oldest messages are cut off when it gets too long. So the agent forgets its rules first, and then what the person came for. Sometimes it cuts between a tool's call and its result, and the model's server answers with an error.",
        "You write `memory.py`: keep what must stay, shorten what can be shortened, and never send something broken.",
      ],
      goals: [
        "The agent never forgets its rules or the person's facts.",
        "No request is ever too long or malformed.",
      ],
      must: [
        'Messages are `{"role", "text"}`; roles are `system`, `user`, `assistant`, `call` and `result`. `size(message)` is the number of words in `text` plus 4.',
        "`turns(messages)` groups everything but system messages: each turn begins with a `user` message and holds what follows. Messages before the first `user` one form a turn too.",
        "`fit(messages, budget)` returns all system messages, then the **newest whole turns** that fit, in their old order. The newest turn stays even if it's too big.",
        "If the newest turn alone is over the budget, the texts of its `result` messages are cut to their first 20 words plus ` …`, the oldest first, until it fits or none is left.",
        "`remember(messages, budget, summarise)`: if turns were left out, put one system message after the others: `Earlier: ` plus `summarise(dropped messages)`. It counts towards the budget, so more turns may have to go.",
      ],
      theory: [
        h("A desk, not a cupboard"),
        p(
          "The context window is the model's desk. Only what lies on it can be read. If the desk is full, you don't throw things off at random. You keep the rules, today's papers and a note about the rest.",
        ),
        h("Things that belong together"),
        p(
          "An agent's call to a tool and the result are two messages of one event. If you send the result without its call, the model's server refuses the whole request. So cut between **turns**, never inside one.",
        ),
        list(["The rules: always.", "The newest turns: whole.", "The rest: a short summary."]),
        warn(
          "Long tool results are the usual reason for a full desk. 3,000 words of a page, and the agent needed one line.",
        ),
      ],
      client: [
        [
          "What must never be forgotten",
          "never, forget, must, important",
          "Our rules, and what the person told us about themselves.",
        ],
        [
          "How long chats get",
          "long, messages, how many, hour",
          `Forty messages is normal. When ${a(f.who)} is upset, ninety.`,
        ],
        [
          "What fills it up",
          "fills, big, long, result, tool",
          `Our lookup returns the whole page about ${a(f.item)}. Every time.`,
        ],
      ],
      data: [
        [
          "data/chat.json",
          "One long chat.",
          { role: "Who speaks, or a tool's call and result.", text: "What was said." },
          [
            ["role", "text"],
            ["system", "You are kind and brief."],
            ["user", "Hi, I'm Asha."],
            ["call", "find 7"],
            ["result", "a page of 60 words"],
          ],
        ],
      ],
      look: ["Where `call` and `result` stand.", "Which messages are the longest."],
      ignore: ["The wording of the assistant's answers."],
      traps: ["The summary needs room as well.", "The newest turn may be too big all by itself."],
      examples: [
        [
          "fit(chat of 5 turns, small budget)",
          "system + turns 4 and 5",
          "The newest whole turns, in their old order.",
        ],
        [
          "The newest turn has a result of 900 words",
          "The result becomes 20 words and “…”",
          "The question and the answer stay whole.",
        ],
      ],
      bad: [
        '[..., {"role": "result", ...}, ...] without its call',
        "The cut went through the middle of a turn. The server answers with an error, and the person sees “Something went wrong”.",
      ],
      play: [
        [
          "Cut off the oldest",
          "Who am I?",
          [
            ["Dropped", "the rules, and “I'm Asha”", 0, 1, true],
            ["Answer", "I don't know your name.", 800, 700, true],
          ],
          "It forgot the most important things first.",
        ],
        [
          "Rules, summary, newest turns",
          "Who am I?",
          [
            ["Kept", "rules, “Earlier: Asha, asks about 7”, last 3 turns", 0, 1],
            ["Answer", "You're Asha.", 640, 600],
          ],
          "Smaller than before, and it knows more.",
        ],
      ],
      needs: [
        ["The rules", ["check", "note", "data"], "rules, system", "Always there."],
        [
          "The whole chat",
          ["data", "memory"],
          "chat, messages, history",
          "It's kept in full elsewhere.",
        ],
        [
          "The newest whole turns",
          ["app", "memory"],
          "turn, newest, recent, last",
          "Never cut inside one.",
        ],
        [
          "A summary of the rest",
          ["model", "app", "memory"],
          "summar*, earlier, summary",
          "A note in place of a pile.",
        ],
        ["The model with its limit", ["model"], "", "It reads only so much."],
      ],
      board: [
        ["data:Whole chat", "app:Newest whole turns", "model:The model, with its limit"],
        ["check:Rules, always kept", "memory:Summary of what's older"],
      ],
      arrows: [
        ["Rules, always kept", "The model, with its limit"],
        ["Whole chat", "Summary of what's older"],
        ["Summary of what's older", "The model, with its limit"],
      ],
      files: {
        "main.py": `
"""Fits a long chat into a small window. Press Run."""
import json

from memory import remember, size

if __name__ == "__main__":
    chat = json.load(open("data/chat.json", encoding="utf-8"))
    print("before:", sum(map(size, chat)), "words")
    kept = remember(chat, 90, lambda dropped: f"{len(dropped)} messages, the person is Asha")
    for message in kept:
        print(f"{message['role']:>9} | {message['text'][:60]}")
    print("after:", sum(map(size, kept)), "words")
`,
        "memory.py": `
"""What stays on the model's desk."""


def size(message):
    return len(message["text"].split()) + 4


def turns(messages):
    # Your turn: group what belongs together.
    return [[message] for message in messages if message["role"] != "system"]


def fit(messages, budget):
    return messages


def remember(messages, budget, summarise):
    return messages
`,
        "data/chat.json": `
[
  {"role": "system", "text": "You are kind and brief."},
  {"role": "user", "text": "Hi, I'm Asha."},
  {"role": "assistant", "text": "Hello Asha! How can I help?"},
  {"role": "user", "text": "Tell me about ${f.item} 7."},
  {"role": "call", "text": "find 7"},
  {"role": "result", "text": "${f.item} 7 ${"with a very long page of details that nobody needs ".repeat(6).trim()}"},
  {"role": "assistant", "text": "It is ready."},
  {"role": "user", "text": "Good. And number 8?"},
  {"role": "call", "text": "find 8"},
  {"role": "result", "text": "${f.item} 8 is late by ${f.n} days"},
  {"role": "assistant", "text": "It is late by ${f.n} days."},
  {"role": "user", "text": "Who am I?"}
]
`,
      },
      solution: {
        "memory.py": `
"""What stays on the model's desk."""


def size(message):
    return len(message["text"].split()) + 4


def total(messages):
    return sum(size(message) for message in messages)


def turns(messages):
    out = []
    for message in messages:
        if message["role"] == "system":
            continue
        if message["role"] == "user" or not out:
            out.append([])
        out[-1].append(message)
    return out


def shorten(turn, budget):
    turn = [dict(message) for message in turn]
    for message in turn:
        if total(turn) <= budget:
            break
        words = message["text"].split()
        if message["role"] == "result" and len(words) > 20:
            message["text"] = " ".join(words[:20]) + " …"
    return turn


def pick(messages, budget):
    """The turns that stay, and the messages that go."""
    groups = turns(messages)
    if not groups:
        return [], []
    last = shorten(groups[-1], budget)
    kept, left = [last], budget - total(last)
    at = len(groups) - 1
    while at > 0 and total(groups[at - 1]) <= left:
        at -= 1
        kept.insert(0, groups[at])
        left -= total(groups[at])
    return kept, [message for group in groups[:at] for message in group]


def fit(messages, budget):
    rules = [message for message in messages if message["role"] == "system"]
    kept, _ = pick(messages, budget - total(rules))
    return rules + [message for turn in kept for message in turn]


def remember(messages, budget, summarise):
    rules = [message for message in messages if message["role"] == "system"]
    room = budget - total(rules)
    kept, dropped = pick(messages, room)
    note = []
    while dropped:
        note = [{"role": "system", "text": "Earlier: " + summarise(dropped)}]
        again, more = pick(messages, room - total(note))
        if len(more) == len(dropped):
            kept = again
            break
        kept, dropped = again, more
    return rules + note + [message for turn in kept for message in turn]
`,
      },
      visible: [
        [
          "Turns hold what belongs together",
          `
from memory import turns
m = lambda r, t="x": {"role": r, "text": t}
chat = [m("system"), m("assistant"), m("user"), m("call"), m("result"), m("assistant"), m("user")]
expect_equal([[x["role"] for x in turn] for turn in turns(chat)], [["assistant"], ["user", "call", "result", "assistant"], ["user"]])
`,
        ],
        [
          "The rules and the newest whole turns stay",
          `
from memory import fit
m = lambda r, t: {"role": r, "text": t}
chat = [m("system", "be kind"), m("user", "a"), m("assistant", "b"), m("user", "c"), m("assistant", "d"), m("user", "e")]
expect_equal([x["text"] for x in fit(chat, 6 + 5 + 10)], ["be kind", "c", "d", "e"])
expect_equal([x["text"] for x in fit(chat, 6 + 5 + 9)], ["be kind", "e"])
`,
        ],
        [
          "What's dropped leaves a note",
          `
from memory import remember
m = lambda r, t: {"role": r, "text": t}
chat = [m("system", "be kind"), m("user", "I am Asha"), m("user", "c"), m("user", "e")]
got = remember(chat, 6 + 6 + 10, lambda dropped: str(len(dropped)))
expect_equal([x["text"] for x in got], ["be kind", "Earlier: 1", "c", "e"])
`,
        ],
      ],
      hidden: [
        [
          "A huge result is shortened, the question isn't",
          `
from memory import fit
m = lambda r, t: {"role": r, "text": t}
chat = [m("user", "q " * 30), m("call", "find"), m("result", "w " * 500), m("assistant", "ok")]
got = fit(chat, 120)
expect_equal(got[2]["text"], " ".join(["w"] * 20) + " …")
expect_equal(got[0]["text"], "q " * 30)
expect_equal(len(chat[2]["text"].split()), 500, "the chat itself isn't changed")
`,
        ],
        [
          "The oldest result is cut first, and only as needed",
          `
from memory import fit
m = lambda r, t: {"role": r, "text": t}
chat = [m("user", "q"), m("result", "a " * 50), m("result", "b " * 50)]
got = fit(chat, 90)
expect_equal([len(x["text"].split()) for x in got], [1, 21, 50])
`,
        ],
        [
          "The newest turn stays, even when nothing helps",
          `
from memory import fit
expect_equal(len(fit([{"role": "user", "text": "w " * 300}], 50)), 1)
`,
        ],
        [
          "The note needs room too",
          `
from memory import remember, size
m = lambda r, t: {"role": r, "text": t}
chat = [m("user", "a"), m("user", "b"), m("user", "c"), m("user", "d")]
got = remember(chat, 16, lambda dropped: " ".join(x["text"] for x in dropped))
check(sum(map(size, got)) <= 16, "fits the budget", 16, sum(map(size, got)))
expect_equal([x["text"] for x in got], ["Earlier: a b c", "d"])
`,
        ],
        [
          "Nothing dropped, no note",
          `
from memory import remember
chat = [{"role": "user", "text": "a"}]
expect_equal(remember(chat, 100, lambda d: 1 / 0), chat)
expect_equal(remember([], 100, lambda d: 1 / 0), [])
`,
        ],
      ],
      hints: [
        "Write `turns` first: a new list starts at each `user` message. Everything else goes into the last list.",
        "Walk backwards from the newest turn and stop at the first that doesn't fit. Put each at the front, so the order stays.",
        "For the note: pick turns, write the note, then pick again with less room. Repeat until the number of dropped messages no longer changes.",
      ],
      mistakes: [
        "Cutting between a call and its result.",
        "Skipping a big turn and keeping an older one, which leaves a hole.",
        "Changing the original chat while shortening.",
      ],
      ask: [
        ["turn, group, together", "A turn runs from one user message to just before the next."],
        [
          "note, summary, room",
          "The note takes words as well. Take its size off the budget and choose the turns again.",
        ],
        [
          "result, long, shorten",
          "Work on copies of the messages, and cut the oldest results first.",
        ],
      ],
      plan: [
        "Group messages into turns.",
        "Keep the rules and the newest turns that fit.",
        "Shorten results when one turn is too big.",
        "Leave a note for what's gone, within the budget.",
      ],
      changes: [
        {
          title: "Keep the newest messages",
          within: "fit",
          replaces: ["return messages"],
          code: `
    kept = []
    left = budget
    for message in reversed(messages):
        if size(message) > left:
            break
        kept.insert(0, message)
        left -= size(message)
    return kept
`,
          note: "Walks back from the end until the budget is used up.",
          flaw: "It drops the rules first, since they're the oldest. And it cuts wherever the budget ends, also between a call and its result.",
        },
        {
          title: "Group messages into turns",
          within: "turns",
          replaces: [
            "# Your turn: group what belongs together.",
            'return [[message] for message in messages if message["role"] != "system"]',
          ],
          code: `
    out = []
    for message in messages:
        if message["role"] == "system":
            continue
        if message["role"] == "user" or not out:
            out.append([])
        out[-1].append(message)
    return out
`,
          note: "Starts a new group at each user message, so calls stay with their results.",
        },
      ],
      defend: [
        [
          "Why do you drop whole turns and not single messages?",
          [
            [
              "A call and its result belong together",
              "belong",
              "together",
              "call",
              "pair",
              "result",
            ],
            [
              "Otherwise the request is refused or makes no sense",
              "refuse*",
              "error",
              "sense",
              "malformed",
              "confus*",
              "broken",
            ],
          ],
          "A tool's call and its result belong together. If one is missing, the model's server refuses the request, or the model gets confused. A whole turn is always complete.",
        ],
        [
          "The summary forgets the person's allergy. How do you prevent that?",
          [
            [
              "Keep facts apart from the summary",
              "facts",
              "apart",
              "separate",
              "own list",
              "profile",
              "structured",
            ],
            ["Test the summary for what must be in it", "test", "must", "check", "questions"],
          ],
          "I wouldn't leave such facts to a summary. They go into a separate, structured list that is always sent. For the summary, I'd have test chats with facts that must still be there afterwards.",
        ],
      ],
    }),
  ),
];
