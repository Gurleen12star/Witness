import { h, list, p, tip, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** Finding the right page, using tools and remembering. */
export const agentLabs = [
  labModule("chunking", {
    theory: [
      p(
        "Your chatbot should answer from a 200-page handbook. You can't paste all of it into every question: it's slow, costly, and the model misses things in the middle. So you cut the handbook into **chunks**, search for the few that matter, and send only those. This is **RAG**: retrieval-augmented generation.",
      ),
      h("The cut decides everything"),
      list([
        "**Too small:** “They take 5 to 7 days.” What does? The chunk lost its subject.",
        "**Too large:** the answer is there, buried under ten other topics, so search ranks it low and you pay for all of it.",
        "**In the wrong place:** the rule is in one chunk and its exception in the next.",
      ]),
      h("Good habits"),
      list([
        "Cut at headings and paragraphs, not every 500 letters.",
        "Let neighbours **overlap** a little.",
        "Put the page's title at the top of each chunk.",
        "Keep tables in one piece.",
        "Save where each chunk came from, so the answer can cite it.",
      ]),
      tip(
        "Before tuning anything, take 20 real questions and check: is the right chunk among the first 5? If it isn't, no prompt will save you.",
      ),
    ],
    goal: "Find the smallest chunk size that keeps both green lines together. Then try overlap instead.",
    meaning: [
      ["Green lines", "The two sentences needed to answer this question fully."],
      ["The orange block", "One chunk: what the search would return as a unit."],
      [
        "“Answer in one piece: No”",
        "Search may still return both chunks, but only if both rank high enough.",
      ],
    ],
    challenge:
      "Keep chunks at two sentences and use overlap to get the answer in one piece. What does the overlap cost?",
    code: `
def chunk(sentences, size, overlap):
    step = size - overlap
    return [" ".join(sentences[i:i + size])
            for i in range(0, max(1, len(sentences) - overlap), step)]

page = ["Refunds go to your card.", "They take 5 to 7 days.",
        "Food refunds need a report within 24 hours.", "Photos help us decide.",
        "Gift cards are never refunded."]

for size, overlap in ((1, 0), (2, 0), (2, 1), (5, 0)):
    pieces = chunk(page, size, overlap)
    print(size, overlap, "->", len(pieces), "chunks;", pieces[0])
`,
    prompt:
      "What happens with overlap equal to size? Make the function refuse it with a clear message.",
    read: {
      ask: "Your bot answers “Refunds take 5 to 7 days” to “Can I get a refund for a gift card?”. The handbook says gift cards are never refunded, 3 lines below. What went wrong?",
      points: [
        [
          "The rule about gift cards was in another chunk",
          "another chunk",
          "different chunk",
          "other chunk",
          "separate*",
          "cut",
          "split",
          "not in the chunk",
        ],
        [
          "That chunk wasn't found or sent",
          "not found",
          "wasn't found",
          "not retrieved",
          "ranked",
          "not sent",
          "didn't find",
          "missed",
          "never saw",
        ],
        [
          "Larger or overlapping chunks, or send more of them",
          "overlap*",
          "larger",
          "bigger",
          "more chunks",
          "heading",
          "section",
          "top",
        ],
      ],
      model:
        "The gift card rule was cut into another chunk, which the search didn't return, so the model never saw it. I'd cut by section so the rule and its exceptions stay together, add some overlap, and send a few more chunks.",
    },
    quiz: [
      [
        "Why add a little overlap?",
        [
          "To use more storage",
          "So an idea on a border appears whole in at least one chunk",
          "To rank faster",
          "To remove duplicates",
        ],
        1,
        "Otherwise the cut can split it.",
      ],
      [
        "What's the first thing to measure in a RAG system?",
        [
          "The tone of the answers",
          "Whether the right chunk is found",
          "The model's size",
          "The number of users",
        ],
        1,
        "The model can't use what it never receives.",
      ],
    ],
    explain: {
      ask: "Models can now read a million tokens. Why bother cutting documents at all?",
      points: [
        ["Cost: you pay for every token each time", "cost*", "pay", "expensive", "price", "money"],
        ["Speed", "slow*", "speed", "wait", "faster", "latency"],
        [
          "Models miss things buried in very long text",
          "miss*",
          "buried",
          "middle",
          "lost",
          "distract*",
          "attention",
          "accura*",
        ],
      ],
      model:
        "You'd pay for the whole handbook on every question, and wait for it to be read. Models also overlook details buried in the middle of very long text. A few right pages are cheaper, faster and usually more accurate.",
    },
  }),
  labModule("vector-search", {
    theory: [
      p(
        "Each chunk of your documents is a point on a map of meaning. A question is a point too. The best chunks are its nearest neighbours. With 1,000 points, just measure all the distances. With 100 million, that takes far too long.",
      ),
      p("**Approximate** search gives up a little accuracy for a lot of speed."),
      list([
        "**IVF (cells):** group the points into neighbourhoods beforehand. Search only the few nearest neighbourhoods. That's what this simulation shows.",
        "**HNSW (a graph):** link each point to some neighbours and hop towards the question, like asking for directions from street to street. Very fast, but uses more memory.",
      ]),
      h("Recall@k"),
      p(
        "How much did you lose? Compare with the exact answer: of the true 5 nearest, how many did you find? 4 of 5 means recall@5 is 0.8.",
      ),
      warn(
        "The index only knows the points it was built with. After adding lots of new documents, rebuild it, or new topics end up in odd cells.",
      ),
    ],
    goal: "Drag the question to a place where opening one cell finds all five. Then to a place where it finds the fewest.",
    meaning: [
      ["Faded points", "Never looked at. That's where the speed comes from."],
      ["Green points", "Found, and truly among the nearest."],
      ["Orange rings", "Truly near, but in a cell that stayed closed."],
    ],
    challenge:
      "How many cells must you open to be right wherever the question is? What have you saved then?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
X = rng.normal(size=(20_000, 32))
centres = X[rng.choice(len(X), 100, replace=False)]
cell = np.array([np.linalg.norm(centres - x, axis=1).argmin() for x in X])

def search(q, open_cells, k=10):
    near = np.argsort(np.linalg.norm(centres - q, axis=1))[:open_cells]
    ids = np.flatnonzero(np.isin(cell, near))
    return set(ids[np.argsort(np.linalg.norm(X[ids] - q, axis=1))[:k]]), len(ids)

questions = rng.normal(size=(20, 32))
for n in (1, 5, 20, 100):
    hits, looked = [], []
    for q in questions:
        found, count = search(q, n); truth, _ = search(q, 100)
        hits.append(len(found & truth) / 10); looked.append(count)
    print(f"open {n:>3}: recall {np.mean(hits):.2f}, looked at {np.mean(looked):,.0f} of 20,000")
`,
    prompt: "These points are pure noise, the hardest case. Make them clustered and compare.",
    read: {
      ask: "After you added 200,000 new product pages, search became worse for new products only. Old ones are fine. What would you check first?",
      points: [
        [
          "The index was built before the new pages",
          "index",
          "built before",
          "old index",
          "cells",
          "rebuil*",
          "not rebuilt",
          "centres",
        ],
        [
          "Whether the new pages were embedded with the same model",
          "same model",
          "embed*",
          "different model",
          "same embedding",
        ],
      ],
      model:
        "First, whether the index was rebuilt: its cells were drawn for the old products, so new ones sit in cells that don't fit them. Then I'd check that the new pages were embedded with the same model as the old ones.",
    },
    quiz: [
      [
        "The true top 10 has 7 of the ones you returned. Recall@10 is…",
        ["0.3", "0.7", "7", "1"],
        1,
        "7 of 10.",
      ],
      [
        "Opening more cells gives…",
        [
          "higher recall and slower search",
          "lower recall and faster search",
          "higher recall and faster search",
          "no change",
        ],
        0,
        "You look at more points.",
      ],
    ],
    explain: {
      ask: "Your boss is worried: “Approximate? So the search is wrong?” What do you answer?",
      points: [
        [
          "It misses a neighbour now and then, and we measure how often",
          "measure*",
          "recall",
          "now and then",
          "sometimes",
          "95",
          "99",
          "few",
          "rarely",
          "how often",
        ],
        [
          "In exchange it's many times faster",
          "faster",
          "speed",
          "quick*",
          "milliseconds",
          "instead of",
        ],
        [
          "Closest points were only an estimate of meaning anyway",
          "estimate",
          "anyway",
          "not exact",
          "embedding*",
          "similar enough",
          "good enough",
          "rerank*",
        ],
      ],
      model:
        "It sometimes returns the 6th best instead of the 5th. We measure that: for example, it finds 98% of the true neighbours, and answers in milliseconds instead of seconds. “Nearest” was only an estimate of meaning in the first place.",
    },
  }),
  labModule("rerank", {
    theory: [
      p(
        "Vector search is quick because every document was turned into a vector **before** anyone asked anything. That's also its weakness: it never read the question and the document together.",
      ),
      p(
        "A **reranker** (a cross-encoder) does exactly that. It takes the question and one passage and gives a score for how well they fit. That's much more accurate, and far too slow for a million documents.",
      ),
      p(
        "So use both: a fast search brings 50 candidates, a careful reader sorts them, and the best 5 go to the model.",
      ),
      list([
        "**First stage:** aim for recall. Don't lose the right one.",
        "**Second stage:** aim for precision. Put it on top.",
      ]),
      h("Keywords still matter"),
      p(
        "Meaning-based search is poor at exact things: error code E-4071, a part number, a surname. Old-fashioned keyword search (BM25) is great at those. Many systems run both and merge the lists, which is called **hybrid search**.",
      ),
      warn(
        "A reranker can't add what the first stage missed. If the right passage isn't among the 50, it's gone.",
      ),
    ],
    goal: "Send only two passages to the model. Compare the first list with the reranked one.",
    meaning: [
      ["The first order", "By similar words and topic. Anything about refunds floats up."],
      ["Bars changing length", "The careful score: does this passage answer this question?"],
      ["Green rows", "What the model will read. Everything else might as well not exist."],
    ],
    challenge:
      "Without reranking, how many passages would you have to send to include both useful ones?",
    code: `
question = "my food was bad how do i get money back"
passages = {
    "Our refund team works from Pune.": 0.86,
    "Refund form for travel agents (2021).": 0.84,
    "Bad food: report within 24 hours to get your money back.": 0.79,
    "Refunds reach your card in 5 to 7 days.": 0.77,
}

def careful(question, text):                # a toy reader: shared words, weighed
    q, t = set(question.split()), set(text.lower().replace(".", "").replace(":", "").split())
    return len(q & t) / len(q)

print("fast   :", max(passages, key=passages.get))
print("careful:", max(passages, key=lambda t: careful(question, t)))
`,
    prompt: "Combine the two scores half and half. When would that be safer than using only one?",
    read: {
      ask: "Search for “error E-4071 on printer” returns general pages about printer errors. The page titled “E-4071” is 38th. You rerank the top 20. What do you fix?",
      points: [
        [
          "The right page never reaches the reranker",
          "38",
          "top 20",
          "never reach*",
          "not in the 20",
          "outside",
          "missed",
          "too few",
        ],
        ["Add keyword search for exact codes", "keyword*", "bm25", "exact", "hybrid"],
        [
          "Or rerank more candidates",
          "more candidates",
          "top 50",
          "top 100",
          "rerank more",
          "50",
          "100",
        ],
      ],
      model:
        "At position 38, the page never reaches the reranker, which only sees 20. Embeddings are weak at exact codes, so I'd add keyword search and merge the lists. Reranking the top 50 or 100 would help too.",
    },
    quiz: [
      [
        "Why not use the reranker on all documents?",
        ["It's less accurate", "It's far too slow", "It needs labels", "It can't read"],
        1,
        "It must read each document together with each question.",
      ],
      [
        "The first stage should mainly aim for…",
        ["precision", "recall", "short answers", "low cost only"],
        1,
        "What it misses can never come back.",
      ],
    ],
    explain: {
      ask: "Compare the two stages to hiring someone from 2,000 applications.",
      points: [
        [
          "A quick look at every CV first",
          "quick*",
          "cv*",
          "resume*",
          "scan",
          "filter*",
          "shortlist",
          "first look",
        ],
        ["Then real interviews with a few", "interview*", "few", "careful*", "deep*", "in person"],
        [
          "A good person dropped in the first step is lost",
          "lost",
          "dropped",
          "missed",
          "rejected",
          "never",
          "can't come back",
        ],
      ],
      model:
        "You scan 2,000 CVs in seconds each and keep 30: fast and rough. Then you interview those 30 properly: slow and careful. But if the best person was dropped in the first scan, no interview can bring them back.",
    },
  }),
  labModule("agent-loop", {
    theory: [
      p(
        "A chatbot answers. An **agent** gets something done: it looks things up, calls tools and decides what to do next. The secret is a short loop of ordinary code.",
      ),
      list(
        [
          "**Think:** the model reads the conversation and either answers or asks for a tool.",
          "**Act:** your code runs the tool. The model can't run anything itself.",
          "**Look:** the result is added to the conversation.",
          "Repeat, up to a limit.",
        ],
        true,
      ),
      h("Why agents get stuck"),
      p(
        "Everything the model knows is in the conversation. If a step adds nothing new, it will have the same thought again and make the same call again. So most cures are about giving it something new to read, or stopping it.",
      ),
      list([
        "A **step limit**, always.",
        "**Errors that teach:** “order numbers look like W-204”, not “error”.",
        "Stop when the same call comes twice.",
        "Rules about money or deletion in code, never only in the prompt.",
      ]),
      warn(
        "Each step sends the whole conversation again. Ten steps can cost far more than ten times one step.",
      ),
    ],
    goal: "Run both agents. At which step did the stuck one stop learning anything new?",
    meaning: [
      ["The moving dashes", "Where control is now: the model, the tool or the result."],
      [
        "The log on the right",
        "The trace. In real work, this is the first thing you read when something goes wrong.",
      ],
      ["Two identical lines", "The clearest sign of a loop."],
    ],
    challenge: "Write one better error message that would have freed the stuck agent.",
    code: `
def get_order(order_id):
    if not order_id.startswith("W-"):
        return "error: order numbers look like W-204. Ask the customer."
    return "paid 340, not delivered"

def model(history):                        # a tiny stand-in for a real model
    last = history[-1]
    if "error" in last: return ("answer", "Could you share your order number?")
    if "paid" in last:  return ("answer", "It wasn't delivered. I'll refund Rs 340.")
    return ("get_order", "W-204" if "W-204" in last else "Asha")

def run(message, limit=5):
    history = [message]
    for step in range(limit):
        kind, value = model(history)
        print(f"  step {step + 1}: {kind}({value!r})")
        if kind == "answer": return value
        history.append(get_order(value))
    return "I couldn't finish. A person will help you."

print(run("W-204 never came")); print(run("My food never came"))
`,
    prompt:
      "Change the tool's error to just “error: bad input” and make the model retry on any error. Does the limit save you?",
    read: {
      ask: "An agent's trace shows: search(“laptop”), search(“laptop”), search(“laptops”), search(“laptop”)… 25 calls, then it stopped with no answer. What are your first two changes?",
      points: [
        [
          "Stop or warn when a call repeats",
          "repeat*",
          "same call",
          "twice",
          "duplicate*",
          "already",
        ],
        [
          "A lower step limit with a proper final answer",
          "limit",
          "max",
          "fewer steps",
          "final answer",
          "say so",
          "hand over",
          "give up",
        ],
        [
          "Make the search result say something useful",
          "result*",
          "message",
          "nothing found",
          "useful",
          "explain*",
          "tell it",
          "error",
        ],
      ],
      model:
        "First, notice repeated calls and tell the model “you already searched this, here's what you got”, or stop. Second, a limit of about 8 steps that ends with an honest answer, not silence. Then I'd check what the search returns: probably an empty result that explains nothing.",
    },
    quiz: [
      [
        "Who runs the tool?",
        ["The model", "Your code", "The user", "The tool's website"],
        1,
        "The model only writes which tool it wants and with what input.",
      ],
      [
        "Which rule must be in code, not only in the prompt?",
        [
          "Be polite",
          "Never pay more than ₹500 without approval",
          "Answer in Hindi",
          "Keep it short",
        ],
        1,
        "A prompt can be ignored or talked round, and money can't be taken back.",
      ],
    ],
    explain: {
      ask: "Why is a trace, a log of every step, so important for agents? Isn't the final answer enough?",
      points: [
        [
          "A right answer can come from a wrong path",
          "bad path",
          "correct answer can",
          "paid first",
          "wrong path",
          "wrong way",
          "lucky",
          "luck",
          "by chance",
          "right answer",
          "even if",
        ],
        [
          "It shows where and why it failed",
          "where",
          "why",
          "which step",
          "find the",
          "debug*",
          "cause",
        ],
        [
          "It shows cost and unsafe actions",
          "cost*",
          "token*",
          "unsafe",
          "how many",
          "actions",
          "paid",
          "slow",
        ],
      ],
      model:
        "A correct answer can come from a bad path: it may have paid first and checked later. When something fails, only the trace shows which step went wrong. It also shows how many calls and how much money each answer took.",
    },
  }),
  labModule("agent-memory", {
    theory: [
      p(
        "A language model has no memory. Each time you send a message, the app sends **the whole conversation again**. When it gets too long, something must be left out, and usually it's the oldest part.",
      ),
      h("Kinds of memory"),
      list([
        "**Short-term:** the messages in the window right now.",
        "**Summary:** old messages squeezed into a few lines. Cheap, but details vanish.",
        "**Long-term:** facts written to a database and read back when they matter.",
        "**Working notes:** the agent's own to-do list for a long job.",
      ]),
      h("What to write down"),
      p(
        "Not everything. Keep what will still matter later: allergies, names, decisions, promises. Forget small talk. And let people see, correct and delete what's kept about them; in India the DPDP Act gives them that right.",
      ),
      warn(
        "Wrong memories are worse than none. If the bot noted “likes peanuts”, it will be wrong with confidence for ever. Save where each fact came from and when.",
      ),
    ],
    goal: "Use a window of 4 and no notebook. Read what the bot suggests at the end.",
    meaning: [
      ["The orange frame", "Everything the model can see at this moment."],
      ["Faded messages", "Still on your screen, but gone for the model."],
      [
        "The notebook",
        "A few saved facts that are added to every request, whatever has scrolled away.",
      ],
    ],
    challenge:
      "Find the smallest window that is safe without a notebook. Now imagine the chat is 200 messages long.",
    code: `
facts = {}

def remember(message):                      # a real app would ask a model to do this
    if "allergic to" in message:
        facts["allergy"] = message.split("allergic to")[1].strip(" .")

def build_prompt(history, window):
    known = "; ".join(f"{k}: {v}" for k, v in facts.items()) or "nothing yet"
    return f"Known about the customer: {known}\\n" + "\\n".join(history[-window:])

history = []
for m in ["Hi, I'm allergic to peanuts.", "I need a cake.", "Fruit, for 12.", "What do you suggest?"]:
    remember(m); history.append(m)
print(build_prompt(history, window=2))
`,
    prompt:
      "The customer later says “Sorry, it's cashews, not peanuts.” Make remember() handle it.",
    read: {
      ask: "Long chats: after 40 messages your support bot asks for the order number again, though the customer gave it at the start. Users are furious. Give a cheap fix and a better one.",
      points: [
        [
          "Cheap: a longer window or a summary",
          "longer window",
          "bigger window",
          "larger window",
          "summar*",
          "more messages",
        ],
        [
          "Better: save key facts like the order number separately",
          "save",
          "store",
          "write down",
          "notebook",
          "key fact*",
          "database",
          "field",
          "extract*",
          "remember*",
        ],
      ],
      model:
        "Cheap: a larger window, or a running summary of older messages. Better: pull out key facts such as the order number when they're mentioned, save them, and add them to every request, so they never scroll away.",
    },
    quiz: [
      [
        "Where does a language model keep your earlier messages between requests?",
        ["In its weights", "It doesn't; the app sends them again", "In the GPU", "In the token"],
        1,
        "It starts fresh every time.",
      ],
      [
        "What's the risk of summarising old messages?",
        [
          "It costs more",
          "A small, important detail can vanish",
          "It's illegal",
          "The model forgets how to write",
        ],
        1,
        "“Allergic to peanuts” may not survive the squeeze.",
      ],
    ],
    explain: {
      ask: "What should an assistant never save about a person, and what control should they have?",
      points: [
        [
          "Passwords, card numbers, health or other private details without need",
          "password*",
          "card",
          "health",
          "private",
          "sensitive",
          "bank",
          "aadhaar",
          "secret*",
        ],
        [
          "They can see, correct and delete it",
          "see",
          "delete*",
          "correct*",
          "remove*",
          "control",
          "ask",
          "consent",
          "permission",
        ],
      ],
      model:
        "Never passwords, card or Aadhaar numbers, and nothing sensitive such as health details unless it's needed and they agreed. People should be able to see what's saved, correct it and delete it at any time.",
    },
  }),
  labModule("mcp", {
    theory: [
      p(
        "Before USB, every printer, mouse and camera had its own plug. AI had the same problem: each app needed special code for each tool. Five apps and eight tools meant forty small connectors to write and repair.",
      ),
      p(
        "**MCP**, the Model Context Protocol, is one agreed plug. A tool's maker writes one **server**. An app's maker writes one **client**. Then any app can use any tool: thirteen pieces instead of forty.",
      ),
      h("What a server offers"),
      list([
        "**Tools:** things to do, such as `find_train(from, to, date)`.",
        "**Resources:** things to read, such as files or records.",
        "**Prompts:** ready-made instructions for common jobs.",
      ]),
      p(
        "Each tool comes with a name, a description and the exact shape of its inputs. The model reads these to decide, so a vague description leads to wrong calls.",
      ),
      warn(
        "A server's words go into your model's context, and it may run with your permissions. Use servers you trust, give them only what they need, and ask the user before anything that changes or deletes.",
      ),
    ],
    goal: "Step through the first meeting. At which moment does the app learn that trains exist?",
    meaning: [
      ["Arrows to the right", "The app asking."],
      ["Arrows to the left", "The server answering."],
      ["The tool's shape", "Name and inputs. That's all the model has to go on."],
    ],
    challenge:
      "With 12 apps and 30 tools, how many connectors would you need without a standard? And with one?",
    code: `
import json
TOOLS = {"find_train": {
    "description": "Trains between two Indian cities on a date.",
    "inputs": {"from": "city", "to": "city", "date": "YYYY-MM-DD"},
    "run": lambda a: f"3 trains from {a['from']} to {a['to']}"}}

def server(request):
    if request["method"] == "tools/list":
        return [{"name": n, "description": t["description"], "inputs": t["inputs"]} for n, t in TOOLS.items()]
    if request["method"] == "tools/call":
        tool = TOOLS.get(request["name"])
        if not tool: return {"error": f"No tool {request['name']}. Try tools/list."}
        missing = [k for k in tool["inputs"] if k not in request["args"]]
        return {"error": f"Missing: {', '.join(missing)}"} if missing else {"result": tool["run"](request["args"])}

print(json.dumps(server({"method": "tools/list"}), indent=1))
print(server({"method": "tools/call", "name": "find_train", "args": {"from": "Pune", "to": "Delhi"}}))
`,
    prompt: "Add a second tool, book_seat. What should happen before it runs?",
    read: {
      ask: "Your assistant has two tools: “search” (“Searches”) and “lookup” (“Looks things up”). It keeps using the wrong one. The code is fine. What do you change?",
      points: [
        [
          "The names and descriptions are vague",
          "description*",
          "vague",
          "name*",
          "unclear",
          "same",
          "similar",
        ],
        [
          "Say what each is for, and when not to use it",
          "when to use",
          "what it's for",
          "what each",
          "specific",
          "example*",
          "when not",
          "difference",
          "clear*",
          "for orders",
        ],
      ],
      model:
        "The descriptions. The model chooses by reading them, and these two say nearly the same thing. I'd rename them, such as search_products and get_order_by_number, and say what each is for, what it needs, and when to use the other.",
    },
    quiz: [
      [
        "6 apps and 10 tools, all speaking MCP. How many pieces to write?",
        ["60", "16", "6", "10"],
        1,
        "One client per app and one server per tool.",
      ],
      [
        "How does the model know what a tool needs?",
        [
          "It guesses",
          "From the description and input shape the server sends",
          "From its training",
          "The user explains",
        ],
        1,
        "That's what tools/list is for.",
      ],
    ],
    explain: {
      ask: "Why must you be careful about installing any MCP server you find online?",
      points: [
        [
          "It can act with your permissions or see your data",
          "permission*",
          "access",
          "your data",
          "files",
          "read*",
          "steal",
          "account",
          "act",
        ],
        [
          "Its text can carry hidden instructions for the model",
          "instruction*",
          "injection",
          "hidden",
          "text",
          "trick*",
          "prompt",
        ],
      ],
      model:
        "The server runs with whatever access you give it, so a bad one could read your files or misuse your accounts. Its descriptions and results also go straight into the model's context, where hidden instructions could trick the assistant.",
    },
  }),
  labModule("multi-agent", {
    theory: [
      p(
        "If one agent is good, are five better? Sometimes. Think of a kitchen: for one sandwich, one cook is best. For a wedding, you want people on starters, mains and desserts, and someone checking the plates.",
      ),
      h("Why a team can help"),
      list([
        "**A clean desk.** Each agent sees only what it needs, so facts from one job don't leak into the next.",
        "**A second pair of eyes.** A checker who didn't write the text finds more mistakes.",
        "**Working at the same time.** Independent parts can run in parallel.",
      ]),
      h("What it costs"),
      list([
        "Each hand-off is a chance to lose something important.",
        "More calls, more money, more to debug.",
        "When it fails, whose fault was it?",
      ]),
      p(
        "Common shapes: a **manager** who splits and joins, a **pipeline** where each passes to the next, and a **writer with a critic** who go back and forth.",
      ),
      tip(
        "Start with one agent and good tools. Split only when you can point at what's going wrong: the context is too long, two jobs need opposite instructions, or parts can run at the same time.",
      ),
    ],
    goal: "Find the number of listings at which the team starts to win.",
    meaning: [
      ["Moving dashes", "A hand-off. Everything the next agent knows passes through it."],
      ["Chance of a mixed-up fact", "Grows quickly for one agent as its conversation fills up."],
      ["Model calls", "What you pay for. The team always makes a few extra."],
    ],
    challenge:
      "For three listings, argue for one agent. For twelve, argue for the team. Use the numbers.",
    code: `
def writer(facts):
    return f"{facts['name']}: {facts['colour']} kurta, Rs {facts['price']}."

def checker(text, facts):
    return [k for k, v in facts.items() if str(v) not in text]

items = [{"name": "Neel", "colour": "blue", "price": 899},
         {"name": "Gulab", "colour": "pink", "price": 749}]

for facts in items:                     # each item gets its own clean desk
    text = writer(facts)
    print("ok " if not checker(text, facts) else "fix", text)

mixed = writer({**items[0], "price": items[1]["price"]})     # a leaked fact
print("checker finds:", checker(mixed, items[0]))
`,
    prompt: "Let the checker send it back at most twice, then give up and ask a person.",
    read: {
      ask: "A team built seven agents for answering refund emails. It's slow, costs ₹9 an email, and nobody can say why it failed on Tuesday. What would you suggest?",
      points: [
        [
          "Try one agent with good tools first",
          "one agent",
          "single agent",
          "simpl*",
          "fewer",
          "start with one",
          "merge",
        ],
        ["Add tracing to see each hand-off", "trac*", "log*", "see each", "record*"],
        [
          "Compare them on the same test emails",
          "compare",
          "test set",
          "same email*",
          "measure*",
          "evaluat*",
          "benchmark",
        ],
      ],
      model:
        "Refund emails are a small job, so I'd build one agent with a few good tools and compare both on the same 50 test emails. I'd add tracing at once, so a failure can be followed step by step. Agents get added back only if a test shows they help.",
    },
    quiz: [
      [
        "Which job suits several agents best?",
        [
          "Answering one short question",
          "Checking 40 contracts against a policy",
          "Translating a sentence",
          "Adding two numbers",
        ],
        1,
        "Many independent parts that can run side by side, each with its own context.",
      ],
      [
        "What does a separate checker add?",
        ["Speed", "A view that isn't attached to the first answer", "Lower cost", "Longer text"],
        1,
        "A writer tends to repeat its own mistake.",
      ],
    ],
    explain: {
      ask: "Why can giving an agent less information make its work better?",
      points: [
        [
          "Nothing irrelevant to distract it or mix up",
          "distract*",
          "irrelevant",
          "mix*",
          "confus*",
          "leak*",
          "focus*",
          "noise",
        ],
        ["Cheaper and faster too", "cheap*", "fast*", "token*", "cost*", "shorter"],
      ],
      model:
        "With only what it needs, there's nothing to distract it and no facts from other jobs to mix in. The prompt is also shorter, so it's cheaper and quicker. The risk is leaving out something it did need.",
    },
  }),
];
