import { h, list, p, py, tip, warn } from "../desk/kit.js";
import { brief } from "./brief.js";
import type { BuiltRound } from "./kit.js";

/** Rounds for the AI Engineer path: search, grounding and answers that code can trust. */
export const aiEngineerRounds: BuiltRound[] = [
  brief({
    id: "sim-help-desk-answers",
    role: "ai_engineer",
    difficulty: "easy",
    minutes: 60,
    title: "Answer Only From the Page",
    company: "Vidya Setu",
    hook: "Build the part of a college help desk that finds the right page, quotes it, and admits when it doesn't know.",
    skills: ["RAG", "retrieval", "grounding", "saying no"],
    story: [
      "**Vidya Setu** runs the help desk for 40 colleges. Students ask about fees, hostels and exams, and the answers are all in the handbook. Nobody reads the handbook.",
      "Last month a chatbot told a student the fee deadline was the 20th. It was the 10th, and she paid a late fine. The college nearly cancelled the contract.",
      "They want a bot that answers **only from the handbook**, says which page it used, and says “I don't know” when the handbook doesn't say. You write `helpdesk.py`.",
    ],
    goals: [
      "A student gets the right rule, with the page it came from.",
      "A question the handbook can't answer gets an honest no and a person to contact.",
    ],
    must: [
      "`find(question, pages, k=2)` returns the `k` best pages, best first. A page's score is the number of different question words it contains, ignoring the `STOP` words. Pages that share no word are never returned.",
      "Equal scores keep the handbook's order.",
      "`build_prompt(question, found)` holds every found page's text with its id in square brackets, such as `[fees-2]`, and the question.",
      '`answer(question, pages, llm)` returns `{"text": ..., "sources": [...]}`. The sources are the ids the model quoted, and only ids it was really given.',
      "When no page is found, the model isn't called. The answer is `NOT_FOUND` with no sources.",
    ],
    nice: ["An answer that quotes no page is treated as not found: it may be made up."],
    theory: [
      h("Why not just ask the model?"),
      p(
        "A language model has read a lot, but not your college's handbook. Asked about it, it writes something that **sounds** right. The cure is to look the page up first and put it in front of the model. That's retrieval-augmented generation, or RAG.",
      ),
      list(
        [
          "**Find** the pages that may hold the answer.",
          "**Give** them to the model with the question.",
          "**Answer** using only those pages, and name them.",
        ],
        true,
      ),
      h("The simplest search that works"),
      p(
        "Count how many of the question's words appear on each page. Words like “the” and “is” are on every page, so they say nothing: skip them. Real systems add search by meaning, but they still get tested against this.",
      ),
      py(
        "words = set(question.lower().split()) - {'the', 'is'}\nscore = len(words & set(page_text.lower().split()))",
        "Counting shared words",
      ),
      warn(
        "“What is the fee deadline?” ends in a question mark. If you split on spaces, `deadline?` and `deadline` are different words.",
      ),
    ],
    client: [
      [
        "Wrong answers",
        "wrong, mistake, worst, incorrect, happened, risk",
        "A wrong date costs a student money and costs us the college. No answer is much better than a wrong one.",
      ],
      [
        "Who takes over",
        "person, human, contact, don't know, unknown, escalate",
        "If the bot doesn't know, it should send them to the help desk window. That sentence is already written: NOT_FOUND.",
      ],
      [
        "How students write",
        "students, language, write, type, spelling, hindi",
        "Short messages, no capitals, lots of question marks. “hostel gate time??”",
      ],
      [
        "How often pages change",
        "change, update, new, often, version",
        "Fees change every year. That's why the page id matters: we can check what the bot read.",
      ],
    ],
    data: [
      [
        "data/handbook.json",
        "Six short pages from the student handbook.",
        {
          id: "The page's name. The answer must quote it in square brackets.",
          text: "What the page says.",
        },
        [
          ["id", "text"],
          ["fees-1", "Tuition fees are paid each semester through the student portal."],
          [
            "fees-2",
            "The deadline for semester fees is the 10th of August. A late fine of 500 rupees applies after it.",
          ],
          [
            "hostel-1",
            "The hostel gate closes at 9:30 pm. Late entry needs the warden's permission.",
          ],
          ["exam-1", "Hall tickets are given only after semester fees are paid."],
        ],
      ],
    ],
    look: [
      "`id`: it goes into the prompt and comes back in the answer.",
      "Words that appear on only one page, such as “warden” or “deadline”. They decide the search.",
    ],
    ignore: ["The order of the pages, except to break ties.", "Capital letters and punctuation."],
    traps: [
      "“fees” is on three pages. Counting repeated words would push the wrong one up.",
      "The model may quote a page it was never given, such as `[fees-9]`.",
    ],
    examples: [
      [
        "What is the deadline for semester fees?",
        "“Pay by the 10th of August [fees-2].”  sources: fees-2",
        "The page that holds “deadline”, “semester” and “fees” wins, and the answer names it.",
      ],
      [
        "Can I park my car on campus?",
        "NOT_FOUND, no sources, and the model was never called",
        "No page shares a useful word. Calling the model would only invite a guess.",
      ],
    ],
    bad: [
      "“The deadline is usually the 20th of the month.”",
      "It sounds sure and names no page. “Usually” means it came from the model's general reading, not from this handbook.",
    ],
    given: [["llm.reply(prompt)", "Sends one prompt to the practice model.", "its answer as text"]],
    play: [
      [
        "The question alone",
        "What is the deadline for semester fees?",
        [["Model", "The deadline is usually the 20th of each month.", 38, 520, true]],
        "It had nothing to read, so it wrote what such answers usually look like. This is the answer that cost a student 500 rupees.",
      ],
      [
        "With pages and one rule",
        "Answer only from these pages. Quote the page id in square brackets.\n[fees-2] The deadline for semester fees is the 10th of August…\n\nQuestion: What is the deadline for semester fees?",
        [["Model", "Pay by the 10th of August [fees-2].", 96, 610]],
        "Same model, right answer. The difference is what it was given to read.",
      ],
      [
        "The wrong page",
        "Answer only from these pages…\n[exam-1] Hall tickets are given only after semester fees are paid.\n\nQuestion: What is the deadline for semester fees?",
        [["Model", "You must pay before you get your hall ticket [exam-1].", 88, 590, true]],
        "It followed the rule and still misled the student, because the search brought the wrong page. Most RAG mistakes are search mistakes.",
      ],
    ],
    needs: [
      ["The student who asks", ["user"], "", "Show who starts."],
      ["The handbook", ["data"], "", "The answers live in the pages, not in the model."],
      [
        "A search step before the model",
        ["app", "tool"],
        "find, search, retriev",
        "Without it the model answers from memory.",
      ],
      ["The model", ["model"], "", "It writes the sentence."],
      [
        "What happens when nothing is found",
        ["check", "human"],
        "",
        "The honest no is half of this product.",
      ],
    ],
    board: [
      ["user:Student", "app:find the pages", "model:Language model", "check:Sources must be real"],
      ["data:Handbook", "check:Nothing found?", "human:Help desk window"],
    ],
    arrows: [
      ["Handbook", "find the pages"],
      ["find the pages", "Nothing found?"],
    ],
    files: {
      "main.py": `
"""Asks the help desk two questions. Press Run."""
import json

from helpdesk import NOT_FOUND, answer, build_prompt, find
from llm import PracticeModel

with open("data/handbook.json", encoding="utf-8") as handle:
    PAGES = json.load(handle)

llm = PracticeModel(["Pay by the 10th of August [fees-2]."])
for question in ("What is the deadline for semester fees?", "Can I park my car on campus?"):
    print("Q:", question)
    print("A:", answer(question, PAGES, llm))
`,
      "helpdesk.py": `
"""The help desk: find the right pages, let the model answer from them, check its sources."""
import re

STOP = {"a", "an", "and", "are", "can", "do", "does", "for", "how", "i", "in", "is", "it", "me",
        "my", "of", "on", "or", "the", "to", "what", "when", "where", "which", "with", "you"}
NOT_FOUND = "The handbook doesn't say. Please ask at the help desk window."


def words(text):
    """The different useful words of a text."""
    # Your turn: lower case, no punctuation, no STOP words.
    return set()


def find(question, pages, k=2):
    return []


def build_prompt(question, found):
    return question


def answer(question, pages, llm):
    return {"text": "", "sources": []}
`,
      "llm.py": `
"""The practice model: it gives the next answer of a script and remembers what it was asked."""


class PracticeModel:
    def __init__(self, answers):
        self.answers = list(answers)
        self.prompts = []

    def reply(self, prompt):
        self.prompts.append(prompt)
        return self.answers[min(len(self.prompts), len(self.answers)) - 1]
`,
      "data/handbook.json": `
[
  {"id": "fees-1", "text": "Tuition fees are paid each semester through the student portal. Fees cover lectures and the library."},
  {"id": "fees-2", "text": "The deadline for semester fees is the 10th of August. A late fine of 500 rupees applies after it."},
  {"id": "hostel-1", "text": "The hostel gate closes at 9:30 pm. Late entry needs the warden's permission."},
  {"id": "hostel-2", "text": "Hostel rooms are given by lottery in July. Apply through the portal."},
  {"id": "exam-1", "text": "Hall tickets are given only after semester fees are paid."},
  {"id": "exam-2", "text": "Ask for a recheck of an exam paper within 7 days of the result."}
]
`,
    },
    solution: {
      "helpdesk.py": `
"""The help desk: find the right pages, let the model answer from them, check its sources."""
import re

STOP = {"a", "an", "and", "are", "can", "do", "does", "for", "how", "i", "in", "is", "it", "me",
        "my", "of", "on", "or", "the", "to", "what", "when", "where", "which", "with", "you"}
NOT_FOUND = "The handbook doesn't say. Please ask at the help desk window."


def words(text):
    """The different useful words of a text."""
    return set(re.findall(r"[a-z0-9]+", text.lower())) - STOP


def find(question, pages, k=2):
    wanted = words(question)
    scored = [(len(wanted & words(page["text"])), page) for page in pages]
    # sorted() keeps the order of equals, so ties stay in handbook order.
    best = sorted((pair for pair in scored if pair[0] > 0), key=lambda pair: -pair[0])
    return [page for _, page in best[:k]]


def build_prompt(question, found):
    pages = "\\n".join(f"[{page['id']}] {page['text']}" for page in found)
    return (
        "Answer only from these handbook pages. Quote the page id in square brackets.\\n"
        "If they don't hold the answer, say so.\\n\\n"
        f"{pages}\\n\\nQuestion: {question}"
    )


def answer(question, pages, llm):
    found = find(question, pages)
    if not found:
        return {"text": NOT_FOUND, "sources": []}
    text = llm.reply(build_prompt(question, found))
    given = [page["id"] for page in found]
    sources = [page_id for page_id in given if f"[{page_id}]" in text]
    if not sources:
        return {"text": NOT_FOUND, "sources": []}
    return {"text": text, "sources": sources}
`,
    },
    visible: [
      [
        "The page with the most shared words comes first",
        `
expect_equal([p["id"] for p in find("What is the deadline for semester fees?", PAGES)][0], "fees-2")
`,
      ],
      [
        "The prompt holds the page, its id and the question",
        `
prompt = build_prompt("When does the gate close?", [PAGES[2]])
check("[hostel-1]" in prompt and "9:30 pm" in prompt and "gate close" in prompt, "something is missing from the prompt")
`,
      ],
      [
        "An answer names its page",
        `
out = answer("What is the deadline for semester fees?", PAGES, PracticeModel(["By the 10th of August [fees-2]."]))
expect_equal(out, {"text": "By the 10th of August [fees-2].", "sources": ["fees-2"]})
`,
      ],
    ],
    hidden: [
      [
        "Nothing found means the model isn't called",
        `
llm = PracticeModel(["Yes, near gate 3 [hostel-1]."])
expect_equal(answer("Can I park my car?", PAGES, llm), {"text": NOT_FOUND, "sources": []})
expect_equal(len(llm.prompts), 0)
`,
      ],
      [
        "Question marks and capitals don't hide a word",
        `
expect_equal([p["id"] for p in find("HOSTEL gate??", PAGES)][0], "hostel-1")
`,
      ],
      [
        "A repeated word counts once",
        `
pages = [{"id": "a", "text": "fees fees fees fees"}, {"id": "b", "text": "fees deadline"}]
expect_equal([p["id"] for p in find("fees deadline", pages)], ["b", "a"])
`,
      ],
      [
        "Ties keep the handbook's order and k is respected",
        `
pages = [{"id": str(i), "text": "library"} for i in range(5)]
expect_equal([p["id"] for p in find("library", pages, k=3)], ["0", "1", "2"])
`,
      ],
      [
        "A source the model invented is dropped",
        `
out = answer("deadline for semester fees", PAGES, PracticeModel(["10th of August [fees-2], see also [fees-9]."]))
expect_equal(out["sources"], ["fees-2"])
`,
      ],
      [
        "An answer with no source isn't trusted",
        `
out = answer("deadline for semester fees", PAGES, PracticeModel(["Usually the 20th."]))
expect_equal(out, {"text": NOT_FOUND, "sources": []})
`,
      ],
    ],
    hints: [
      'Start with `words`. `re.findall(r"[a-z0-9]+", text.lower())` gives clean words; turn them into a set and take away STOP.',
      "In `find`, keep pairs of score and page, drop the zeros, and sort by the score only. Python's sort keeps equals in order.",
      "In `answer`, check for an empty list before you call the model. After it answers, keep only the given ids that appear in its text.",
    ],
    mistakes: [
      "Splitting on spaces, so “fees?” never matches “fees”.",
      "Calling the model with no pages and hoping it says no.",
      "Reading ids out of the answer without checking they were given.",
    ],
    ask: [
      [
        "words, stop, punctuation",
        "`words(text)` should return a set of useful words. Lower-case first, take only letters and digits, then remove STOP.",
      ],
      [
        "find, score, sort, tie",
        "Score each page by the size of the overlap between two sets. `sorted` with a key of minus the score keeps equal pages in their first order.",
      ],
      [
        "prompt, build",
        "The prompt needs three things: the rule, the pages with their ids, and the question.",
      ],
      [
        "llm, reply, model",
        "`llm.reply(prompt)` returns text. The practice model keeps what it was asked in `llm.prompts`.",
      ],
      [
        "source, id, quote",
        "A source counts only if it was in the pages you gave and appears in the answer in square brackets.",
      ],
    ],
    plan: [
      "Make `words` clean and test it on “Fees??”.",
      "Write `find` with sets, dropping pages that share nothing.",
      "Build the prompt with the rule, the pages and the question.",
      "In `answer`, return NOT_FOUND before the model is called if nothing was found.",
      "Check the quoted ids against the ones you gave.",
    ],
    changes: [
      {
        title: "Clean the words",
        code: `
    return set(re.findall(r"[a-z0-9]+", text.lower())) - STOP
`,
        replaces: ["# Your turn: lower case, no punctuation, no STOP words.", "return set()"],
        note: "Lower-cases, keeps letters and digits, and removes the common words.",
      },
      {
        title: "Search by counting words",
        code: `
    wanted = words(question)
    scored = sorted(pages, key=lambda page: -sum(page["text"].lower().count(w) for w in wanted))
    return scored[:k]
`,
        replaces: ["return []"],
        within: "find",
        note: "Counts the question's words on each page and returns the best pages.",
        flaw: "It counts repeats, so a page that says “fees” four times beats the right one, and it always returns k pages, even when none of them share a word.",
      },
      {
        title: "Build the prompt",
        code: `
    pages = "\\n".join(f"[{page['id']}] {page['text']}" for page in found)
    return f"Answer only from these pages and quote the page id.\\n{pages}\\n\\nQuestion: {question}"
`,
        replaces: ["return question"],
        note: "Puts the rule, the pages with their ids and the question together.",
      },
    ],
    defend: [
      [
        "Why does your code refuse to call the model when no page is found? The model might know the answer.",
        [
          [
            "Without pages the model guesses",
            "guess*",
            "make* up",
            "made up",
            "invent*",
            "hallucinat*",
            "from memory",
          ],
          [
            "A wrong answer costs more than no answer",
            "wrong answer",
            "cost*",
            "fine",
            "worse",
            "trust",
            "honest",
          ],
        ],
        "Without a page the model would guess from memory, and it would sound just as sure. A wrong date cost a student a fine, so an honest no is better than a confident mistake.",
      ],
      [
        "Search by shared words misses “When must I pay?”, because the page says “deadline”. What would you add?",
        [
          ["Search by meaning with embeddings", "embedding*", "meaning", "vector*", "semantic"],
          [
            "Keep word search too, or measure both",
            "both",
            "hybrid",
            "combine",
            "as well",
            "test*",
            "measure*",
            "synonym*",
          ],
        ],
        "I'd add search by meaning with embeddings, so “pay” finds “fees” and “deadline”. I'd keep the word search as well and combine both, then measure on real questions which finds the right page more often.",
      ],
      [
        "How would you prove to the college that this is safe to launch?",
        [
          [
            "A set of real questions with known answers",
            "real question*",
            "test set",
            "known answer*",
            "examples",
            "past question*",
          ],
          [
            "Check that it says no when it should",
            "say* no",
            "said no",
            "don't know",
            "not in the handbook",
            "refus*",
            "unanswerable",
            "not found",
          ],
        ],
        "I'd collect a hundred real questions with known answers, and include some the handbook can't answer. I'd report how often the right page was found, how often the answer was right, and how often it said no when it should.",
      ],
    ],
  }),
  brief({
    id: "sim-two-searches",
    role: "ai_engineer",
    difficulty: "medium",
    minutes: 75,
    title: "Two Searches Are Better Than One",
    company: "Kitab Ghar",
    hook: "Join keyword search and search by meaning, so “ISBN 9781” and “a sad story about a train” both find their book.",
    skills: ["hybrid search", "BM25", "rank fusion", "evaluation"],
    story: [
      "**Kitab Ghar** sells 2 million second-hand books online. Its search matches words, so “stories that make you cry” finds nothing.",
      "An engineer added search by meaning. Now moods work, but a customer who types an exact ISBN gets a pile of vaguely similar books. Sales of textbooks fell by a third.",
      "Your job is to run both searches and join the lists fairly, and then to **measure** whether it's really better. You write `search.py`.",
    ],
    goals: [
      "Exact things (codes, names) still come first.",
      "Moods and descriptions work too.",
      "The team can see one number that says if a change helped.",
    ],
    must: [
      "`keyword(query, books)` ranks ids with **BM25**, best first, leaving out books that score 0.",
      "`meaning(query_vector, books)` ranks every id by cosine similarity, best first.",
      "`fuse(rankings, k=60)` joins ranked lists with reciprocal rank fusion: each list gives an id `1 / (k + position)`, with the first position being 1. Best first; ties go by id.",
      "`recall_at(k, results, wanted)` is the share of wanted ids found in the first `k` results, and 0.0 when nothing is wanted.",
    ],
    nice: ["Every function copes with an empty list."],
    theory: [
      h("BM25: word search, done well"),
      p(
        "Plain counting has two problems. A word like “story” is in half the books, so matching it means little. And a book that repeats “train” forty times isn't forty times better. BM25 fixes both.",
      ),
      py(
        "idf = log(1 + (N - n + 0.5) / (n + 0.5))      # rare words count more\ntf  = f * (k1 + 1) / (f + k1 * (1 - b + b * length / average))   # repeats fade\nscore = sum(idf * tf for each query word)",
        "N books, n of them with the word, f times in this one. Use k1 = 1.5, b = 0.75",
      ),
      h("Joining two lists"),
      p(
        "BM25 gives 14.2; cosine gives 0.81. You can't add those. **Reciprocal rank fusion** ignores the scores and uses positions: first place in either list is worth a lot, tenth place a little. A book that both lists like rises.",
      ),
      tip(
        "k = 60 comes from the paper that introduced it. A smaller k makes first places count for more.",
      ),
    ],
    client: [
      [
        "What people type",
        "type, search, query, customers, people, write",
        "Half of them type a title or an ISBN. The other half describe a feeling. We never know which.",
      ],
      [
        "What went wrong",
        "wrong, isbn, fell, sales, textbook, problem",
        "Since the new search, an ISBN brings similar books and not the book. Students left. Exact matches must win.",
      ],
      [
        "Speed",
        "fast, slow, speed, seconds, wait",
        "Under half a second, or people think it's broken.",
      ],
      [
        "How you'll judge it",
        "measure, judge, better, success, number, test",
        "Show me one number on real searches, before and after. We've been burnt by “it feels better”.",
      ],
    ],
    data: [
      [
        "data/books.json",
        "Eight books with their text and a small meaning vector (feeling, travel, study).",
        {
          id: "The book's id.",
          text: "Title, ISBN and blurb.",
          vector: "Three numbers from the embedding model. Real ones have hundreds.",
        },
        [
          ["id", "text", "vector"],
          ["b1", "The Last Train Home. A father and son part at a station.", "0.9, 0.7, 0.0"],
          ["b4", "Physics Part 1. ISBN 9781234567890. Mechanics and waves.", "0.0, 0.0, 1.0"],
          ["b5", "Physics Part 2. ISBN 9781234567891. Light and atoms.", "0.0, 0.1, 1.0"],
        ],
      ],
    ],
    look: [
      "`text` for words and codes, `vector` for meaning.",
      "b4 and b5: their meanings are nearly identical, and only the ISBN tells them apart.",
    ],
    ignore: ["The vectors' lengths. Cosine compares direction only."],
    traps: [
      "“ISBN” is in several books, so it must count for little. The number is what matters.",
      "Adding a BM25 score to a cosine lets one of them always win.",
    ],
    examples: [
      [
        "9781234567891",
        "keyword finds b5 alone, so b5 is first after joining",
        "Meaning can't tell the two physics books apart. One exact word can.",
      ],
      [
        "a sad story about parting (feeling 0.9, travel 0.6)",
        "keyword is weak; meaning puts b1 first",
        "No useful word matches, yet the right book comes first.",
      ],
    ],
    bad: [
      "score = bm25 + cosine",
      "BM25 runs to 14 and cosine only to 1, so meaning would hardly ever change the order. It looks joined and isn't.",
    ],
    play: [
      [
        "Words only",
        "a story that makes you cry",
        [["Keyword search", "0 books", 0, 40, true]],
        "No book says “cry”. The customer leaves.",
      ],
      [
        "Meaning only",
        "9781234567891",
        [["Vector search", "b4 (0.99), b5 (0.99), b6 (0.71)", 0, 60, true]],
        "The two physics books are equally close, and the wrong one is first. An embedding is a poor place to keep an exact number.",
      ],
      [
        "Both, joined by rank",
        "9781234567891",
        [
          ["Keyword search", "b5", 0, 40],
          ["Vector search", "b4, b5, b6", 0, 60],
          ["Fusion", "b5, b4, b6", 0, 1],
        ],
        "b5 is on both lists, so it rises to the top.",
      ],
    ],
    needs: [
      ["The search box", ["user"], "", "Where the query comes from."],
      ["Keyword search", [], "keyword, bm25, word", "Exact codes need it."],
      ["Search by meaning", [], "vector, meaning, embedding", "Descriptions need it."],
      ["A step that joins them", [], "fuse, fusion, join, merge", "Two lists must become one."],
      ["A way to measure it", ["check"], "", "Without a number you can't tell if it helped."],
    ],
    board: [
      [
        "user:Customer",
        "tool:Keyword search (BM25)",
        "app:Fuse by rank",
        "check:Recall on 200 real searches",
      ],
      ["model:Embedding model", "tool:Vector search"],
      ["data:Books"],
    ],
    arrows: [
      ["Customer", "Embedding model"],
      ["Vector search", "Fuse by rank"],
      ["Books", "Vector search"],
      ["Books", "Keyword search (BM25)"],
    ],
    files: {
      "main.py": `
"""Runs three searches and shows what each way finds. Press Run."""
import json

from search import fuse, keyword, meaning, recall_at

with open("data/books.json", encoding="utf-8") as handle:
    BOOKS = json.load(handle)

for query, vector in (("9781234567891", [0, 0.05, 1]), ("a sad goodbye on a journey", [0.9, 0.6, 0])):
    words, close = keyword(query, BOOKS), meaning(vector, BOOKS)
    print(query, "\\n  words  ", words[:3], "\\n  meaning", close[:3], "\\n  joined ", fuse([words, close])[:3])
`,
      "search.py": `
"""Two searches and a fair way to join them."""
import math
import re

K1, B = 1.5, 0.75


def tokens(text):
    return re.findall(r"[a-z0-9]+", text.lower())


def keyword(query, books):
    # Your turn: rank ids with BM25, best first, without the books that score 0.
    return []


def meaning(vector, books):
    return []


def fuse(rankings, k=60):
    return []


def recall_at(k, results, wanted):
    return None
`,
      "data/books.json": `
[
  {"id": "b1", "text": "The Last Train Home. A father and son part at a small station.", "vector": [0.9, 0.7, 0.0]},
  {"id": "b2", "text": "Monsoon Letters. A love story told in letters that arrive too late.", "vector": [0.95, 0.1, 0.0]},
  {"id": "b3", "text": "By Train Through the Ghats. Routes, tunnels and train times.", "vector": [0.1, 1.0, 0.1]},
  {"id": "b4", "text": "Physics Part 1. ISBN 9781234567890. Mechanics and waves.", "vector": [0.0, 0.0, 1.0]},
  {"id": "b5", "text": "Physics Part 2. ISBN 9781234567891. Light and atoms.", "vector": [0.0, 0.1, 1.0]},
  {"id": "b6", "text": "Organic Chemistry. ISBN 9789999999999. Notes and past papers.", "vector": [0.1, 0.0, 0.9]},
  {"id": "b7", "text": "The Joke Book. A funny story for every day.", "vector": [0.3, 0.1, 0.1]},
  {"id": "b8", "text": "Cooking for One. Quick meals for students.", "vector": [0.1, 0.1, 0.3]}
]
`,
    },
    solution: {
      "search.py": `
"""Two searches and a fair way to join them."""
import math
import re

K1, B = 1.5, 0.75


def tokens(text):
    return re.findall(r"[a-z0-9]+", text.lower())


def keyword(query, books):
    if not books:
        return []
    docs = {book["id"]: tokens(book["text"]) for book in books}
    average = sum(len(words) for words in docs.values()) / len(docs) or 1
    scores = dict.fromkeys(docs, 0.0)
    for word in set(tokens(query)):
        n = sum(word in words for words in docs.values())
        if n == 0:
            continue
        idf = math.log(1 + (len(docs) - n + 0.5) / (n + 0.5))
        for book_id, words in docs.items():
            f = words.count(word)
            scores[book_id] += idf * f * (K1 + 1) / (f + K1 * (1 - B + B * len(words) / average))
    return sorted((i for i in scores if scores[i] > 0), key=lambda i: (-scores[i], i))


def cosine(a, b):
    size = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(x * x for x in b))
    return sum(x * y for x, y in zip(a, b)) / size if size else 0.0


def meaning(vector, books):
    return [b["id"] for b in sorted(books, key=lambda b: (-cosine(vector, b["vector"]), b["id"]))]


def fuse(rankings, k=60):
    scores = {}
    for ranking in rankings:
        for position, book_id in enumerate(ranking, start=1):
            scores[book_id] = scores.get(book_id, 0.0) + 1 / (k + position)
    return sorted(scores, key=lambda i: (-scores[i], i))


def recall_at(k, results, wanted):
    wanted = set(wanted)
    return len(wanted & set(results[:k])) / len(wanted) if wanted else 0.0
`,
    },
    visible: [
      [
        "An exact code finds its book, and only its book",
        `
expect_equal(keyword("9781234567891", BOOKS), ["b5"])
`,
      ],
      [
        "Meaning ranks by direction",
        `
expect_equal(meaning([0.9, 0.6, 0], BOOKS)[0], "b1")
expect_equal(len(meaning([1, 0, 0], BOOKS)), len(BOOKS))
`,
      ],
      [
        "A book on both lists rises",
        `
expect_equal(fuse([["b5"], ["b4", "b5", "b6"]]), ["b5", "b4", "b6"])
`,
      ],
    ],
    hidden: [
      [
        "A rare word beats a common one",
        `
books = [{"id": "a", "text": "story story story"}, {"id": "b", "text": "zebra tale here"}, {"id": "c", "text": "story of a"}, {"id": "d", "text": "one more story"}]
expect_equal(keyword("zebra story", books)[0], "b")
`,
      ],
      [
        "Repeating a word fades instead of growing for ever",
        `
books = [{"id": "spam", "text": "train " * 40 + "x " * 5}, {"id": "good", "text": "train tunnel"}, {"id": "none", "text": "cooking rice"}]
expect_equal(keyword("train tunnel", books)[0], "good")
`,
      ],
      [
        "Vector length doesn't matter",
        `
books = [{"id": "long", "vector": [9, 9]}, {"id": "right", "vector": [0.1, 0]}]
expect_equal(meaning([1, 0], books), ["right", "long"])
`,
      ],
      [
        "Fusion uses positions from 1 and breaks ties by id",
        `
expect_equal(fuse([["y"], ["x"]]), ["x", "y"])
expect_equal(fuse([["a", "b"], ["c", "b"]], k=1)[0], "b")
`,
      ],
      [
        "Recall is a share, and nothing breaks on empty lists",
        `
expect_close(recall_at(2, ["a", "b", "c"], ["a", "c"]), 0.5)
expect_equal(recall_at(5, ["a"], []), 0.0)
expect_equal((keyword("x", []), meaning([1], []), fuse([])), ([], [], []))
`,
      ],
      [
        "A zero vector is survived",
        `
expect_equal(len(meaning([0, 0, 0], BOOKS)), 8)
`,
      ],
    ],
    hints: [
      "Work out `average` length and, for each query word, `n`: how many books hold it. The formula in the brief then goes word by word.",
      "For cosine, guard against a length of 0 before you divide.",
      "In `fuse`, `enumerate(ranking, start=1)` gives positions from 1. Add up `1 / (k + position)` in a dictionary.",
    ],
    mistakes: [
      "Starting positions at 0, which quietly changes every score.",
      "Returning books with a BM25 score of 0, which pushes noise into the joined list.",
      "Adding raw scores from two different scales.",
    ],
    ask: [
      [
        "bm25, idf, keyword",
        "Go word by word. `idf` depends on how many books hold the word; the second part depends on how often it's in this book and how long the book is.",
      ],
      [
        "cosine, meaning, vector",
        "Cosine is the dot product divided by both lengths. Two zero vectors would divide by zero, so check first.",
      ],
      [
        "fuse, rrf, position, 60",
        "Each list gives `1 / (k + position)`, positions starting at 1. Add them up per id.",
      ],
      ["recall", "Recall at k is: of the ids we wanted, what share is in the first k results?"],
    ],
    plan: [
      "Write BM25 word by word and check that an ISBN finds one book.",
      "Write cosine with a guard for zero vectors.",
      "Fuse by position, starting at 1, with a clear tie rule.",
      "Write recall_at and try all three searches with it.",
    ],
    changes: [
      {
        title: "Add meaning search",
        code: `
    def cosine(a, b):
        size = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(x * x for x in b))
        return sum(x * y for x, y in zip(a, b)) / size if size else 0.0
    return [b["id"] for b in sorted(books, key=lambda b: (-cosine(vector, b["vector"]), b["id"]))]
`,
        note: "Ranks every book by cosine similarity.",
        replaces: ["return []"],
        within: "meaning",
      },
      {
        title: "Join the lists by score",
        code: `
    scores = {}
    for ranking in rankings:
        for position, book_id in enumerate(ranking):
            scores[book_id] = scores.get(book_id, 0) + 1 / (k + position)
    return sorted(scores, key=scores.get)
`,
        note: "Adds up one over the position for each list.",
        replaces: ["return []"],
        within: "fuse",
        flaw: "Positions start at 0, and the list is sorted from worst to best. It also has no rule for ties, so equal books can swap places between runs.",
      },
    ],
    defend: [
      [
        "Why join by rank and not by adding the two scores?",
        [
          [
            "The scores are on different scales",
            "different scale*",
            "scale*",
            "14",
            "0 to 1",
            "can't be compared",
            "not comparable",
            "range*",
          ],
          ["Rank needs no tuning", "position*", "rank*", "no tuning", "no weight*", "simple*"],
        ],
        "The scores are on different scales: BM25 can reach 14 while cosine stops at 1, so adding them lets one side win every time. Positions mean the same thing in both lists and need no tuning.",
      ],
      [
        "Recall@10 went from 0.71 to 0.84, but the shop's sales didn't move. What do you look at?",
        [
          [
            "Whether the right book is near the top",
            "top",
            "first",
            "order",
            "position",
            "near the top",
            "ndcg",
            "mrr",
            "third",
          ],
          [
            "Whether the test searches match real ones",
            "real search*",
            "test set",
            "same as real",
            "sample",
            "logs",
            "represent*",
          ],
        ],
        "Recall@10 doesn't care if the right book is first or tenth, and people click the top three, so I'd measure the position as well. I'd also check that our test set looks like real searches from the logs.",
      ],
      [
        "How would you keep this under half a second for 2 million books?",
        [
          [
            "Use an index instead of comparing every book",
            "index",
            "inverted",
            "approximate",
            "ann",
            "hnsw",
            "not every book",
          ],
          [
            "Run both searches at the same time, or prepare vectors beforehand",
            "same time",
            "parallel",
            "beforehand",
            "precompute*",
            "cache*",
            "in advance",
          ],
        ],
        "An inverted index for words and an approximate vector index mean neither search looks at every book. The book vectors are made beforehand, and the two searches run at the same time.",
      ],
    ],
  }),
  brief({
    id: "sim-claim-reader",
    role: "ai_engineer",
    difficulty: "hard",
    minutes: 90,
    title: "Answers That Code Can Trust",
    company: "Bima Saral",
    hook: "Turn messy insurance claims into clean records, when the model sometimes returns broken JSON and always costs money.",
    skills: ["structured output", "validation", "retries", "cost control"],
    story: [
      "**Bima Saral** gets 9,000 hospital claims a day as typed letters. Clerks copy the patient, the date and the amount into a form. It takes four minutes each.",
      "A language model can read the letters. But about one answer in twenty is broken: JSON cut off halfway, an amount like “₹12,500”, a date like “last Tuesday”. One bad amount already paid ₹1,25,000 instead of ₹12,500.",
      "You write `reader.py`: ask, **check everything**, ask again with the exact problem, and give up safely when the money or the tries run out.",
    ],
    goals: [
      "Clean claims go straight through.",
      "A claim the model can't read reaches a clerk, with the reasons.",
      "Nobody is surprised by the bill.",
    ],
    must: [
      "`parse(text)` finds the JSON object inside a reply, even with words or a code fence around it, and raises `ValueError` when there's none.",
      "`problems(record)` returns a list of plain sentences, empty when the record is good. `patient` is a non-empty string; `date` is a real date as `YYYY-MM-DD`; `amount` is a whole number of rupees from 1 to 500000. Text, decimals and `True` aren't amounts.",
      "`read_claim(letter, llm, budget)` tries at most **3** times. After a bad reply, the next prompt contains the reasons it was refused.",
      "Every call costs `llm.price(prompt)`. A call that would take the total above `budget` is never made.",
      'It returns `{"status": "ok" or "needs_clerk", "record": ..., "reasons": [...], "spent": ..., "tries": ...}`.',
    ],
    nice: ["Keys nobody asked for are dropped from the record."],
    theory: [
      h("Never trust, always check"),
      p(
        'Asking for JSON makes JSON likely, not certain. And valid JSON can still hold nonsense: `{"amount": -5}` parses perfectly. So there are two separate gates: **can I read it?** and **does it make sense?**',
      ),
      h("Asking again, properly"),
      p(
        "Sending the same prompt twice often gives the same mistake. Tell the model what was wrong: “amount must be a whole number, you gave '₹12,500'”. Most second answers are then right.",
      ),
      list([
        "Limit the tries. Three is common.",
        "Limit the money. Check **before** each call, because afterwards it's spent.",
        "When you stop, say why, so a person can finish quickly.",
      ]),
      warn(
        "In Python, `True` is an `int`: `isinstance(True, int)` is `True`. A checker that forgets this accepts `amount: true`.",
      ),
    ],
    client: [
      [
        "The expensive mistake",
        "mistake, wrong, worst, paid, happened, expensive",
        "Someone read “12,500” as 125,000. A clerk must see anything odd. I'd rather pay for a clerk than for that again.",
      ],
      [
        "Limits on amounts",
        "limit, maximum, largest, amount, how much, range",
        "Our largest policy covers 5 lakh. Anything above that is a mistake or a fraud.",
      ],
      [
        "What clerks need",
        "clerk, person, handover, reason, human",
        "Tell them what was wrong. “Date is missing” saves them reading the whole letter.",
      ],
      [
        "Money for the AI",
        "budget, cost, price, bill, spend",
        "We agreed a limit for each claim. It must never go over, not even by one call.",
      ],
    ],
    data: [
      [
        "data/letters.json",
        "Three letters from hospitals, as they arrive.",
        { id: "The claim's number.", letter: "What the hospital wrote." },
        [
          ["id", "letter"],
          ["C-1", "Patient Asha Rao was admitted on 4 March 2026. Total bill Rs. 12,500."],
          ["C-2", "Re: Imran Khan. Treated last Tuesday. Bill 8400/-"],
        ],
      ],
    ],
    look: [
      "Amounts written with commas, signs and “/-”.",
      "Dates in words. Some can't be known from the letter at all.",
    ],
    ignore: ["Greetings, addresses and signatures."],
    traps: [
      "`2026-02-30` has the right shape and isn't a real date.",
      "A reply with a correct answer and a friendly sentence around it is still usable.",
    ],
    examples: [
      [
        'Here you go: ```json {"patient": "Asha Rao", "date": "2026-03-04", "amount": 12500} ```',
        "status ok, 1 try",
        "The words around it are ignored; the object inside is checked.",
      ],
      [
        '{"patient": "Asha Rao", "date": "2026-03-04", "amount": "12,500"} and then a corrected one',
        "status ok, 2 tries",
        "The second prompt said that amount must be a whole number.",
      ],
    ],
    bad: [
      'amount = int(re.sub(r"\\D", "", text))',
      "“12,500.00” becomes 1250000. Quietly repairing money is how the ₹1,25,000 was paid. Ask again instead.",
    ],
    given: [
      ["llm.ask(prompt)", "One call to the practice model.", "its reply as text"],
      ["llm.price(prompt)", "What that call will cost.", "a number of paise"],
    ],
    play: [
      [
        "Just ask",
        "Read this claim and give me the details.",
        [["Model", "The patient is Asha Rao, admitted 4 March, bill Rs. 12,500.", 74, 690, true]],
        "A person can read this. Your code can't.",
      ],
      [
        "Ask for JSON",
        "Return only JSON with patient, date (YYYY-MM-DD) and amount (whole rupees, digits only).",
        [["Model", '{"patient": "Asha Rao", "date": "2026-03-04", "amount": 12500}', 92, 720]],
        "Right this time. At 9,000 claims a day, one in twenty still goes wrong 450 times.",
      ],
      [
        "Ask again with the reason",
        "…\nYour last answer was refused: amount must be a whole number, not '12,500'.",
        [
          ["Model", '{… "amount": "12,500"}', 95, 710, true],
          ["Model", '{… "amount": 12500}', 131, 730],
        ],
        "Naming the exact problem fixed it in one more call.",
      ],
    ],
    needs: [
      ["The letter coming in", ["data", "user"], "", "Where the text starts."],
      ["The model", ["model"], "", "It reads the letter."],
      [
        "A check on every field",
        ["check"],
        "check, valid, problem",
        "Valid JSON can still be nonsense.",
      ],
      [
        "A limit on tries or money",
        ["check"],
        "budget, limit, tries, max",
        "Retries need a brake.",
      ],
      ["A clerk for the rest", ["human"], "", "Something must happen when it can't be read."],
    ],
    board: [
      ["data:Hospital letter", "app:read_claim", "model:Language model", "check:Check every field"],
      ["check:3 tries and a budget", "human:Clerk with the reasons"],
    ],
    arrows: [
      ["Check every field", "read_claim", "ask again"],
      ["read_claim", "3 tries and a budget"],
    ],
    files: {
      "main.py": `
"""Reads one claim whose first answer is broken. Press Run."""
from llm import PracticeModel
from reader import parse, problems, read_claim

llm = PracticeModel([
    '{"patient": "Asha Rao", "date": "2026-03-04", "amount": "12,500"}',
    '{"patient": "Asha Rao", "date": "2026-03-04", "amount": 12500}',
])
result = read_claim("Patient Asha Rao, admitted 4 March 2026. Total bill Rs. 12,500.", llm, budget=100)
for key, value in (result or {}).items():
    print(f"{key}: {value}")
`,
      "reader.py": `
"""Reads a claim letter into a record that code can trust."""
import json
from datetime import date

FIELDS = ("patient", "date", "amount")
MAX_TRIES = 3
MAX_AMOUNT = 500_000

ASK = """Read this claim letter. Return only a JSON object with:
patient (text), date (YYYY-MM-DD), amount (whole rupees, digits only).

Letter: {letter}"""


def parse(text):
    # Your turn: find the JSON object, whatever is written around it.
    raise ValueError("no JSON object in the reply")


def problems(record):
    return ["not checked yet"]


def read_claim(letter, llm, budget):
    return None
`,
      "llm.py": `
"""The practice model: gives the next reply of a script. Each call has a price."""


class PracticeModel:
    def __init__(self, replies, price=10):
        self.replies = list(replies)
        self.prompts = []
        self._price = price

    def price(self, prompt):
        return self._price

    def ask(self, prompt):
        self.prompts.append(prompt)
        return self.replies[min(len(self.prompts), len(self.replies)) - 1]
`,
      "data/letters.json": `
[
  {"id": "C-1", "letter": "Patient Asha Rao was admitted on 4 March 2026. Total bill Rs. 12,500."},
  {"id": "C-2", "letter": "Re: Imran Khan. Treated last Tuesday. Bill 8400/-"},
  {"id": "C-3", "letter": "Discharge note, Meena S., 2026-05-19, amount payable INR 61000"}
]
`,
    },
    solution: {
      "reader.py": `
"""Reads a claim letter into a record that code can trust."""
import json
from datetime import date

FIELDS = ("patient", "date", "amount")
MAX_TRIES = 3
MAX_AMOUNT = 500_000

ASK = """Read this claim letter. Return only a JSON object with:
patient (text), date (YYYY-MM-DD), amount (whole rupees, digits only).

Letter: {letter}"""


def parse(text):
    decoder = json.JSONDecoder()
    start = text.find("{")
    while start >= 0:
        try:
            found, _ = decoder.raw_decode(text, start)
            if isinstance(found, dict):
                return found
        except json.JSONDecodeError:
            pass
        start = text.find("{", start + 1)
    raise ValueError("no JSON object in the reply")


def _real_date(value):
    if not isinstance(value, str) or len(value) != 10:
        return False
    try:
        date.fromisoformat(value)
    except ValueError:
        return False
    return True


def problems(record):
    found = []
    patient, day, amount = (record.get(field) for field in FIELDS)
    if not isinstance(patient, str) or not patient.strip():
        found.append("patient must be the person's name")
    if not _real_date(day):
        found.append(f"date must be a real date as YYYY-MM-DD, not {day!r}")
    # bool is a kind of int in Python, so it has to be ruled out first.
    if isinstance(amount, bool) or not isinstance(amount, int) or not 1 <= amount <= MAX_AMOUNT:
        found.append(f"amount must be a whole number from 1 to {MAX_AMOUNT}, not {amount!r}")
    return found


def read_claim(letter, llm, budget):
    spent, tries, reasons = 0, 0, []
    while tries < MAX_TRIES:
        prompt = ASK.format(letter=letter)
        if reasons:
            prompt += "\\n\\nYour last answer was refused: " + "; ".join(reasons)
        price = llm.price(prompt)
        if spent + price > budget:
            reasons = reasons + ["the budget for this claim is used up"]
            break
        spent += price
        tries += 1
        try:
            record = parse(llm.ask(prompt))
            reasons = problems(record)
        except ValueError as error:
            reasons = [str(error)]
            continue
        if not reasons:
            clean = {field: record[field] for field in FIELDS}
            return {"status": "ok", "record": clean, "reasons": [], "spent": spent, "tries": tries}
    return {"status": "needs_clerk", "record": None, "reasons": reasons, "spent": spent, "tries": tries}
`,
    },
    visible: [
      [
        "JSON is found inside other words",
        `
expect_equal(parse('Sure! {"amount": 5} Hope that helps.'), {"amount": 5})
`,
      ],
      [
        "A good record has no problems, and a bad amount has one",
        `
good = {"patient": "Asha", "date": "2026-03-04", "amount": 12500}
expect_equal(problems(good), [])
expect_equal(len(problems({**good, "amount": "12,500"})), 1)
`,
      ],
      [
        "The second try is told what was wrong",
        `
llm = PracticeModel(['{"patient": "A", "date": "2026-03-04", "amount": "x"}', '{"patient": "A", "date": "2026-03-04", "amount": 9}'])
out = read_claim("letter", llm, 100)
expect_equal((out["status"], out["tries"], out["spent"]), ("ok", 2, 20))
check("amount" in llm.prompts[1].split("refused")[-1], "say what was wrong with the first answer")
`,
      ],
    ],
    hidden: [
      [
        "Broken JSON and empty replies raise ValueError",
        `
for text in ("", "no idea", '{"patient": "A", "da', "[1, 2]"):
    try:
        parse(text)
    except ValueError:
        continue
    check(False, "should refuse " + repr(text))
`,
      ],
      [
        "Braces before the real object don't confuse it",
        `
expect_equal(parse('Use {curly} braces: {"a": {"b": 1}}'), {"a": {"b": 1}})
`,
      ],
      [
        "Dates must be real and amounts must be plain whole numbers",
        `
base = {"patient": "A", "date": "2026-03-04", "amount": 100}
for bad in ({"date": "2026-02-30"}, {"date": "4 March"}, {"date": None}, {"amount": True}, {"amount": 12.5}, {"amount": 0}, {"amount": 500001}, {"patient": "  "}):
    expect_equal(len(problems({**base, **bad})), 1, str(bad))
expect_equal(len(problems({})), 3)
`,
      ],
      [
        "Three bad answers go to a clerk with reasons",
        `
llm = PracticeModel(["nope"])
out = read_claim("letter", llm, 1000)
expect_equal((out["status"], out["record"], out["tries"], len(llm.prompts)), ("needs_clerk", None, 3, 3))
check(len(out["reasons"]) > 0, "the clerk needs a reason")
`,
      ],
      [
        "The budget is never crossed",
        `
llm = PracticeModel(["nope"], price=40)
out = read_claim("letter", llm, 100)
expect_equal((out["spent"], len(llm.prompts)), (80, 2))
llm = PracticeModel(["nope"], price=40)
expect_equal((read_claim("letter", llm, 30)["spent"], len(llm.prompts)), (0, 0))
`,
      ],
      [
        "Extra keys are dropped",
        `
llm = PracticeModel(['{"patient": "A", "date": "2026-03-04", "amount": 9, "note": "hi"}'])
expect_equal(read_claim("x", llm, 100)["record"], {"patient": "A", "date": "2026-03-04", "amount": 9})
`,
      ],
    ],
    hints: [
      "`json.JSONDecoder().raw_decode(text, start)` reads one object from a position and ignores what follows. Try it from each `{`.",
      "Check for `bool` before `int`. For dates, `date.fromisoformat` raises ValueError when the day doesn't exist.",
      "Inside the loop, the order is: build the prompt, ask its price, stop if it's too much, then call. Only then does the money count.",
    ],
    mistakes: [
      "Using a regular expression to repair the amount.",
      "Checking the budget after the call.",
      "Sending the same prompt again and expecting a different answer.",
      "Accepting `true` as an amount.",
    ],
    ask: [
      [
        "parse, json, fence, brace",
        "Look for the first `{` and try to decode from there. If it fails, move to the next one. `raw_decode` doesn't mind text after the object.",
      ],
      [
        "date",
        "`date.fromisoformat(value)` raises ValueError for the 30th of February. Check that it's a 10-character string first.",
      ],
      [
        "amount, bool, true",
        "`True` is an int in Python. Rule out `bool` first, then check for `int` and the range.",
      ],
      [
        "budget, price, spent, cost",
        "Ask `llm.price(prompt)` before you call. If `spent + price` is above the budget, stop.",
      ],
      [
        "retry, again, tries, reason",
        "Keep the list of problems. Add it to the next prompt so the model knows what to fix.",
      ],
    ],
    plan: [
      "Write `parse` and try it on messy replies.",
      "Write `problems`, one field at a time, with a clear sentence each.",
      "Loop up to 3 times: price, budget check, call, parse, check.",
      "Put the reasons into the next prompt.",
      "Return the clerk's record with every reason.",
    ],
    changes: [
      {
        title: "Check each field",
        code: `
    found = []
    if not record.get("patient"):
        found.append("patient is missing")
    if not isinstance(record.get("amount"), int) or record["amount"] < 1:
        found.append("amount must be a whole number")
    return found
`,
        replaces: ['return ["not checked yet"]'],
        note: "Checks the patient and the amount.",
        flaw: "It lets `true` through as an amount, has no upper limit, and never looks at the date.",
      },
      {
        title: "Find the JSON",
        code: `
    decoder = json.JSONDecoder()
    start = text.find("{")
    while start >= 0:
        try:
            found, _ = decoder.raw_decode(text, start)
            if isinstance(found, dict):
                return found
        except json.JSONDecodeError:
            pass
        start = text.find("{", start + 1)
    raise ValueError("no JSON object in the reply")
`,
        replaces: [
          "# Your turn: find the JSON object, whatever is written around it.",
          'raise ValueError("no JSON object in the reply")',
        ],
        note: "Tries to decode from each opening brace and ignores the words around it.",
      },
    ],
    defend: [
      [
        "The model offers a mode that always returns valid JSON. Do you still need `problems`?",
        [
          [
            "Valid JSON can still hold wrong values",
            "valid json",
            "still wrong",
            "wrong value*",
            "nonsense",
            "shape",
            "format",
          ],
          [
            "Rules such as limits and real dates belong to us",
            "limit*",
            "range",
            "real date*",
            "business",
            "500000",
            "5 lakh",
            "rule*",
          ],
        ],
        "Yes. Valid JSON can still hold wrong values: a negative amount, or the 30th of February. The limits come from the business, so our own code has to check them.",
      ],
      [
        "Why check the budget before the call and not after?",
        [
          [
            "After the call the money is already spent",
            "already spent",
            "too late",
            "spent",
            "after",
          ],
          [
            "Then the limit is a real promise",
            "promise",
            "never",
            "guarantee*",
            "go over",
            "exceed",
            "limit",
          ],
        ],
        "After the call the money is already spent, so a check there only tells you that you went over. Checking first means the limit is never crossed.",
      ],
      [
        "Once it's live, how will you know if the model is getting worse?",
        [
          [
            "Watch the share that needs a clerk or a second try",
            "share",
            "rate",
            "clerk",
            "second try",
            "retries",
            "how many",
          ],
          [
            "Have people check a sample of the accepted ones",
            "sample",
            "random",
            "check some",
            "by hand",
            "audit",
            "compare*",
          ],
        ],
        "I'd watch the share of claims that need a clerk and the number of retries each day. Both only show mistakes we catch, so people should also check a random sample of accepted claims against the letters.",
      ],
    ],
  }),
];
