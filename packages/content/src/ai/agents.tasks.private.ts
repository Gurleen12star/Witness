import { p, pyTask, type Built } from "./kit.js";

/** Server only: AI engineering tasks. Models are plain functions, so tests are deterministic. */

const m = (n: number) => `ai-agt-${n}`;

export const agentsBuilt: Built[] = [
  pyTask({
    id: "ai-agt-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "What will this cost?",
    statement: [
      p(
        "Write `request_cost(prompt_tokens, output_tokens, price_in, price_out)` where prices are per million tokens, and `monthly_cost(per_day, days, prompt_tokens, output_tokens, price_in, price_out)` for `per_day` requests a day. Round both to 2 decimals.",
      ),
    ],
    starter: `
def request_cost(prompt_tokens, output_tokens, price_in, price_out):
    pass


def monthly_cost(per_day, days, prompt_tokens, output_tokens, price_in, price_out):
    pass
`,
    visible: [["One request", "expect_close(request_cost(1_000_000, 0, 25, 100), 25.0)"]],
    hidden: [
      ["Both sides", "expect_close(request_cost(2000, 500, 25, 100), 0.1)"],
      ["A month", "expect_close(monthly_cost(1000, 30, 2000, 500, 25, 100), 3000.0)"],
      ["Rounded", "expect_equal(request_cost(1, 1, 1, 1), 0.0)"],
    ],
    hints: [
      "tokens / 1_000_000 × price.",
      "Add input and output costs.",
      "monthly = request cost × per_day × days, rounded at the end.",
    ],
    solution: `
def request_cost(prompt_tokens, output_tokens, price_in, price_out):
    return round(prompt_tokens / 1e6 * price_in + output_tokens / 1e6 * price_out, 2)


def monthly_cost(per_day, days, prompt_tokens, output_tokens, price_in, price_out):
    one = prompt_tokens / 1e6 * price_in + output_tokens / 1e6 * price_out
    return round(one * per_day * days, 2)
`,
    mistakes: ["Rounding each request before multiplying, which adds up errors"],
    tags: ["cost"],
  }),
  pyTask({
    id: "ai-agt-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Retry with exponential backoff",
    statement: [
      p(
        "Write `with_retries(call, attempts, base, sleep)`. Call `call()`; if it raises `TimeoutError` or `ConnectionError`, call `sleep(base * 2**n)` (n = 0, 1, …) and try again, up to `attempts` calls in total, then re-raise the last error. Any other exception is raised at once. Return the first successful result.",
      ),
    ],
    starter: `
def with_retries(call, attempts, base, sleep):
    pass
`,
    visible: [
      [
        "Succeeds on the third try",
        `
waits = []
tries = iter([TimeoutError(), ConnectionError(), "ok"])
def call():
    value = next(tries)
    if isinstance(value, Exception):
        raise value
    return value
expect_equal(with_retries(call, 5, 1.0, waits.append), "ok")
expect_equal(waits, [1.0, 2.0])
`,
      ],
    ],
    hidden: [
      [
        "Gives up after the last attempt",
        `
waits = []
def call():
    raise TimeoutError("slow")
try:
    with_retries(call, 3, 0.5, waits.append)
except TimeoutError:
    pass
else:
    check(False, "should re-raise TimeoutError")
expect_equal(waits, [0.5, 1.0])
`,
      ],
      [
        "Doesn't retry bad requests",
        `
waits = []
def call():
    raise ValueError("bad prompt")
try:
    with_retries(call, 3, 1.0, waits.append)
except ValueError:
    pass
expect_equal(waits, [])
`,
      ],
    ],
    hints: [
      "Loop for n in range(attempts).",
      "Catch only (TimeoutError, ConnectionError).",
      "Don't sleep after the final failure: re-raise instead.",
    ],
    solution: `
def with_retries(call, attempts, base, sleep):
    for n in range(attempts):
        try:
            return call()
        except (TimeoutError, ConnectionError):
            if n == attempts - 1:
                raise
            sleep(base * 2 ** n)
`,
    mistakes: ["Sleeping after the last attempt", "Retrying every exception"],
    tags: ["reliability"],
  }),
  pyTask({
    id: "ai-agt-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "A per-user rate limiter",
    statement: [
      p(
        "Write a class `RateLimiter(limit, window)` with `allow(user, now)` returning True if the user has made fewer than `limit` allowed requests in the last `window` seconds (requests at time ≥ now − window count), recording the request when allowed. Refused requests aren't recorded.",
      ),
    ],
    starter: `
class RateLimiter:
    def __init__(self, limit, window):
        pass

    def allow(self, user, now):
        pass
`,
    visible: [
      [
        "Two per minute",
        "r = RateLimiter(2, 60); expect_equal([r.allow('a', t) for t in (0, 1, 2)], [True, True, False])",
      ],
    ],
    hidden: [
      [
        "The window slides",
        "r = RateLimiter(2, 60); [r.allow('a', t) for t in (0, 30)]; expect_equal([r.allow('a', 59), r.allow('a', 61)], [False, True])",
      ],
      [
        "Users are separate",
        "r = RateLimiter(1, 10); expect_equal([r.allow('a', 0), r.allow('b', 0), r.allow('a', 1)], [True, True, False])",
      ],
      [
        "Refusals don't count",
        "r = RateLimiter(1, 10); r.allow('a', 0); r.allow('a', 5); expect_equal(r.allow('a', 11), True)",
      ],
    ],
    hints: [
      "Keep a list of allowed times per user in a dict.",
      "Drop times older than now − window before deciding.",
      "Use a deque to drop from the left efficiently.",
    ],
    solution: `
from collections import defaultdict, deque


class RateLimiter:
    def __init__(self, limit, window):
        self.limit = limit
        self.window = window
        self.seen = defaultdict(deque)

    def allow(self, user, now):
        times = self.seen[user]
        while times and times[0] < now - self.window:
            times.popleft()
        if len(times) >= self.limit:
            return False
        times.append(now)
        return True
`,
    mistakes: ["Recording refused requests, so a user stays locked out"],
    tags: ["rate limiting"],
  }),
  pyTask({
    id: "ai-agt-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "Read a tool call",
    statement: [
      p(
        'Write `parse_call(reply)` that parses a model reply as JSON and returns `(tool, args)` when it\'s an object with a string `"tool"` and an object `"args"`. Return `None` for anything else, including invalid JSON.',
      ),
    ],
    starter: `
import json


def parse_call(reply):
    pass
`,
    visible: [
      [
        "A good call",
        'expect_equal(parse_call(\'{"tool": "add", "args": {"a": 1}}\'), ("add", {"a": 1}))',
      ],
    ],
    hidden: [
      ["Not JSON", "expect_equal(parse_call('call add please'), None)"],
      ["Missing args", 'expect_equal(parse_call(\'{"tool": "add"}\'), None)'],
      ["Wrong types", 'expect_equal(parse_call(\'{"tool": 5, "args": {}}\'), None)'],
      ["A list isn't a call", "expect_equal(parse_call('[1, 2]'), None)"],
    ],
    hints: [
      "json.loads inside try/except json.JSONDecodeError.",
      "Check isinstance(data, dict).",
      "Check the two fields' types.",
    ],
    solution: `
import json


def parse_call(reply):
    try:
        data = json.loads(reply)
    except json.JSONDecodeError:
        return None
    if not isinstance(data, dict):
        return None
    tool, args = data.get("tool"), data.get("args")
    if isinstance(tool, str) and isinstance(args, dict):
        return tool, args
    return None
`,
    mistakes: ["Letting json errors crash the app"],
    tags: ["tool calling"],
  }),
  pyTask({
    id: "ai-agt-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Run a tool safely",
    statement: [
      p(
        'Write `run_tool(tool, args, tools)`. `tools` maps names to `(function, required_arg_names)`. Return `{"ok": result}` on success, `{"error": "unknown tool: <name>"}`, `{"error": "missing args: a, b"}` (sorted names), `{"error": "unexpected args: x"}` (sorted), or `{"error": "<tool> failed: <message>"}` if the function raises.',
      ),
    ],
    starter: `
def run_tool(tool, args, tools):
    pass
`,
    visible: [
      [
        "Runs it",
        "T = {'add': (lambda a, b: a + b, ['a', 'b'])}; expect_equal(run_tool('add', {'a': 1, 'b': 2}, T), {'ok': 3})",
      ],
    ],
    hidden: [
      ["Unknown tool", "expect_equal(run_tool('rm', {}, {}), {'error': 'unknown tool: rm'})"],
      [
        "Missing args",
        "T = {'add': (lambda a, b: a + b, ['b', 'a'])}; expect_equal(run_tool('add', {}, T), {'error': 'missing args: a, b'})",
      ],
      [
        "Unexpected args",
        "T = {'f': (lambda: 1, [])}; expect_equal(run_tool('f', {'z': 1, 'y': 2}, T), {'error': 'unexpected args: y, z'})",
      ],
      [
        "A failing tool",
        "T = {'div': (lambda a, b: a / b, ['a', 'b'])}; expect_equal(run_tool('div', {'a': 1, 'b': 0}, T), {'error': 'div failed: division by zero'})",
      ],
    ],
    hints: [
      "Look the tool up first.",
      "Compare set(required) with set(args) both ways.",
      "Wrap the call in try/except Exception as error.",
    ],
    solution: `
def run_tool(tool, args, tools):
    if tool not in tools:
        return {"error": f"unknown tool: {tool}"}
    fn, required = tools[tool]
    missing = sorted(set(required) - set(args))
    if missing:
        return {"error": "missing args: " + ", ".join(missing)}
    extra = sorted(set(args) - set(required))
    if extra:
        return {"error": "unexpected args: " + ", ".join(extra)}
    try:
        return {"ok": fn(**args)}
    except Exception as error:
        return {"error": f"{tool} failed: {error}"}
`,
    mistakes: ["Passing unchecked arguments straight to the function"],
    tags: ["tool calling", "safety"],
  }),
  pyTask({
    id: "ai-agt-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "The agent loop",
    statement: [
      p(
        'Write `run_agent(model, tools, question, max_steps)`. Start a transcript `[{"role": "user", "content": question}]`. Each step, call `model(transcript)`: a dict with `"answer"` ends the loop; a dict with `"tool"` and `"args"` runs `tools[tool](**args)` and appends `{"role": "tool", "name": tool, "content": result}`. Return `(answer, transcript)`. After `max_steps` model calls without an answer, return `(None, transcript)`. An unknown tool appends a tool message whose content is `"unknown tool"`.',
      ),
    ],
    starter: `
def run_agent(model, tools, question, max_steps):
    pass
`,
    visible: [
      [
        "Uses a tool, then answers",
        `
def model(t):
    if t[-1]["role"] == "user":
        return {"tool": "add", "args": {"a": 2, "b": 3}}
    return {"answer": f"It is {t[-1]['content']}"}
answer, t = run_agent(model, {"add": lambda a, b: a + b}, "2+3?", 5)
expect_equal(answer, "It is 5")
expect_equal(len(t), 2)
`,
      ],
    ],
    hidden: [
      [
        "Stops a loop",
        `
calls = []
def model(t):
    calls.append(1)
    return {"tool": "noop", "args": {}}
answer, t = run_agent(model, {"noop": lambda: "ok"}, "q", 3)
expect_equal((answer, len(calls), len(t)), (None, 3, 4))
`,
      ],
      [
        "Unknown tools are reported",
        `
def model(t):
    if len(t) == 1:
        return {"tool": "fly", "args": {}}
    return {"answer": t[-1]["content"]}
expect_equal(run_agent(model, {}, "q", 4)[0], "unknown tool")
`,
      ],
      [
        "Direct answer",
        "expect_equal(run_agent(lambda t: {'answer': 'hi'}, {}, 'q', 1), ('hi', [{'role': 'user', 'content': 'q'}]))",
      ],
    ],
    hints: [
      "for _ in range(max_steps): reply = model(transcript).",
      "If 'answer' in reply, return it with the transcript.",
      "Otherwise run the tool (or note it's unknown) and append the result.",
    ],
    solution: `
def run_agent(model, tools, question, max_steps):
    transcript = [{"role": "user", "content": question}]
    for _ in range(max_steps):
        reply = model(transcript)
        if "answer" in reply:
            return reply["answer"], transcript
        name = reply.get("tool")
        if name in tools:
            content = tools[name](**reply.get("args", {}))
        else:
            content = "unknown tool"
        transcript.append({"role": "tool", "name": name, "content": content})
    return None, transcript
`,
    mistakes: ["No step limit, so a confused model loops forever"],
    tags: ["agents"],
  }),
  pyTask({
    id: "ai-agt-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "A grounded prompt",
    statement: [
      p(
        "Write `rag_prompt(question, chunks)` returning: the line `Answer using only the sources below. Cite them like [1]. If they don't contain the answer, say \"I don't know\".`, a blank line, one line `[n] chunk` per chunk numbered from 1, a blank line, and `Question: <question>`.",
      ),
    ],
    starter: `
def rag_prompt(question, chunks):
    pass
`,
    visible: [
      [
        "Two sources",
        `expect_equal(rag_prompt("Free?", ["Yes, free.", "For students."]), 'Answer using only the sources below. Cite them like [1]. If they don\\'t contain the answer, say "I don\\'t know".\\n\\n[1] Yes, free.\\n[2] For students.\\n\\nQuestion: Free?')`,
      ],
    ],
    hidden: [
      ["No sources", `expect_equal(rag_prompt("Q", []).split("\\n")[-1], "Question: Q")`],
      ["Numbering", `check("[3] c" in rag_prompt("Q", ["a", "b", "c"]), "number chunks from 1")`],
    ],
    hints: ["Build a list of lines.", "enumerate(chunks, start=1).", "Join with newlines."],
    solution: `
RULE = 'Answer using only the sources below. Cite them like [1]. If they don\\'t contain the answer, say "I don\\'t know".'


def rag_prompt(question, chunks):
    lines = [RULE, ""]
    lines += [f"[{i}] {chunk}" for i, chunk in enumerate(chunks, start=1)]
    lines += ["", f"Question: {question}"]
    return "\\n".join(lines)
`,
    mistakes: ["Numbering from 0"],
    tags: ["rag", "prompting"],
  }),
  pyTask({
    id: "ai-agt-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Check the citations",
    statement: [
      p(
        "Write `bad_citations(answer, n_sources)` returning the sorted list of distinct citation numbers like `[4]` in the answer that don't refer to a source 1..n_sources. Also write `uncited(answer)` returning True when the answer has no citations and isn't \"I don't know\".",
      ),
    ],
    starter: `
import re


def bad_citations(answer, n_sources):
    pass


def uncited(answer):
    pass
`,
    visible: [["One bad", "expect_equal(bad_citations('Free [1], for students [4].', 2), [4])"]],
    hidden: [
      ["Repeats once, sorted", "expect_equal(bad_citations('[9] [0] [9] [2]', 2), [0, 9])"],
      ["All good", "expect_equal(bad_citations('[1][2]', 2), [])"],
      [
        "Uncited",
        "expect_equal([uncited('It is free.'), uncited('Free [1].'), uncited(\"I don't know\")], [True, False, False])",
      ],
    ],
    hints: [
      "re.findall(r'\\[(\\d+)\\]', answer).",
      "Convert to ints, keep those outside 1..n.",
      "sorted(set(...)).",
    ],
    solution: `
import re


def bad_citations(answer, n_sources):
    numbers = {int(n) for n in re.findall(r"\\[(\\d+)\\]", answer)}
    return sorted(n for n in numbers if not 1 <= n <= n_sources)


def uncited(answer):
    if answer.strip().rstrip(".") == "I don't know":
        return False
    return not re.search(r"\\[\\d+\\]", answer)
`,
    mistakes: ["Treating [0] as valid"],
    tags: ["rag", "evaluation"],
  }),
  pyTask({
    id: "ai-agt-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "Is every sentence grounded?",
    statement: [
      p(
        "Write `ungrounded(answer, sources, min_overlap=0.5)`. Split the answer into sentences on `.`, `!` or `?`; drop empty ones. For each sentence, take its lowercase words of 3+ letters (ignore citations like [1]). It's grounded if some source contains at least `min_overlap` of those words (as lowercase words). Return the ungrounded sentences, stripped, in order. A sentence with no such words counts as grounded.",
      ),
    ],
    starter: `
import re


def ungrounded(answer, sources, min_overlap=0.5):
    pass
`,
    visible: [
      [
        "One invented claim",
        "expect_equal(ungrounded('Witness is free for students. It runs on Mars!', ['Witness is free for students.']), ['It runs on Mars'])",
      ],
    ],
    hidden: [
      [
        "Citations ignored",
        "expect_equal(ungrounded('Students learn coding [1].', ['students learn coding daily']), [])",
      ],
      ["Threshold", "expect_equal(ungrounded('alpha beta gamma delta', ['alpha beta'], 0.5), [])"],
      [
        "Below threshold",
        "expect_equal(ungrounded('alpha beta gamma delta', ['alpha'], 0.5), ['alpha beta gamma delta'])",
      ],
      ["Short words only", "expect_equal(ungrounded('It is. Ok?', []), [])"],
    ],
    hints: [
      "re.split(r'[.!?]', answer) gives sentences.",
      "re.findall(r'[a-z]{3,}', s.lower()) after removing [n] gives words.",
      "Compare against set(re.findall(r'[a-z]+', source.lower())) for each source.",
    ],
    solution: `
import re


def words(text):
    text = re.sub(r"\\[\\d+\\]", " ", text.lower())
    return re.findall(r"[a-z]{3,}", text)


def ungrounded(answer, sources, min_overlap=0.5):
    vocab = [set(re.findall(r"[a-z]+", s.lower())) for s in sources]
    out = []
    for sentence in re.split(r"[.!?]", answer):
        sentence = sentence.strip()
        if not sentence:
            continue
        ws = words(sentence)
        if not ws:
            continue
        if not any(sum(w in v for w in ws) / len(ws) >= min_overlap for v in vocab):
            out.append(sentence)
    return out
`,
    mistakes: ["Counting the citation numbers as words"],
    tags: ["rag", "evaluation"],
  }),
];
