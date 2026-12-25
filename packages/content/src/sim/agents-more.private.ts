import { h, list, p, py, tip, warn } from "../desk/kit.js";
import { brief } from "./brief.js";
import type { BuiltRound } from "./kit.js";

/** More rounds for the Agent and GenAI Developer path. */
export const moreAgentRounds: BuiltRound[] = [
  brief({
    id: "sim-safe-tool-box",
    role: "agent_developer",
    difficulty: "easy",
    minutes: 60,
    title: "A Tool the Model Can't Misuse",
    company: "Ghar Fix",
    hook: "Build the box that sits between an AI and its tools: it describes each tool, checks every input and never crashes.",
    skills: ["tool calling", "input checks", "helpful errors", "permissions"],
    story: [
      "**Ghar Fix** sends plumbers and electricians to homes. Its assistant books visits by calling tools such as `book_visit(service, day, floor)`.",
      'In the first week it booked a “plumbr”, a visit on day 45, and one on floor `"three"`. Twice it deleted a booking nobody asked it to delete. Each time, the whole chat crashed.',
      "You write `toolbox.py`: a small box that holds the tools, tells the model how to use them, and checks every call **before** it runs.",
    ],
    goals: [
      "A bad call becomes a message the model can learn from.",
      "Dangerous tools run only after a person says yes.",
      "Adding a new tool takes one line.",
    ],
    must: [
      '`ToolBox().add(name, func, about, inputs, needs_yes=False)` registers a tool. `inputs` maps each input\'s name to a rule: `{"type": "text" | "number" | "yes_no", "choices": [...], "min": n, "max": n, "optional": True}`. Only `type` is always there.',
      '`describe()` returns a list of `{"name", "about", "inputs"}` in the order the tools were added: exactly what the model is shown.',
      '`call(name, args, approved=False)` returns `{"ok": True, "result": ...}` or `{"ok": False, "error": "..."}`. It never raises.',
      "It refuses unknown tools, missing inputs, inputs nobody asked for, wrong types, values outside `choices` or `min` and `max`. **Every** problem is named in one error.",
      "A tool with `needs_yes` isn't run unless `approved` is True.",
    ],
    nice: ["An unknown tool's error lists the tools that exist."],
    theory: [
      h("Who is in charge?"),
      p(
        "The model writes a **request**: a tool's name and some inputs. Nothing happens until your code decides to run it. That moment, between asking and doing, is where safety lives.",
      ),
      h("Errors are teaching"),
      p(
        "“Error 400” tells the model nothing, so it tries the same thing again. “`day` must be from 1 to 31, not 45” is fixed on the next try. Name every problem at once, or it will take five turns to fix five inputs.",
      ),
      py(
        '{"ok": False, "error": "service must be one of electrician, plumber, not \'plumbr\'; day must be at most 31, not 45"}',
        "One message, both problems",
      ),
      warn(
        "Checking inputs isn't the same as checking permission. A perfectly formed `cancel_visit(id=7)` can still be something nobody asked for.",
      ),
    ],
    client: [
      [
        "Dangerous actions",
        "delete, cancel, dangerous, approve, permission, yes",
        "Cancelling a visit needs a person's yes. It lost us two customers in one day.",
      ],
      [
        "What a wrong booking costs",
        "wrong, cost, booking, mistake, problem",
        "A plumber who drives to a floor that doesn't exist costs us 400 rupees and a bad review.",
      ],
      [
        "New tools",
        "new, add, tools, more, later",
        "We add a tool every month. It shouldn't need a new programmer each time.",
      ],
      [
        "When a tool breaks",
        "break, crash, fail, down, error",
        "Our booking system goes down on Mondays. The chat must say something sensible, not disappear.",
      ],
    ],
    data: [
      [
        "data/calls.json",
        "Six calls the model really made in the first week.",
        { tool: "The tool it asked for.", args: "The inputs it wrote." },
        [
          ["tool", "args"],
          ["book_visit", "service: plumber, day: 12, floor: 3"],
          ["book_visit", "service: plumbr, day: 45"],
          ["cancel_visit", "id: 7"],
          ["send_rocket", "(none)"],
        ],
      ],
    ],
    look: ["Calls with more than one thing wrong. All of it should be reported together."],
    ignore: ["The order of the inputs. They're named."],
    traps: [
      "`True` counts as a number in Python.",
      "A tool can raise an error of its own, and that must not crash the chat.",
    ],
    examples: [
      [
        'call("book_visit", {"service": "plumber", "day": 12})',
        '{"ok": True, "result": "Booked plumber on day 12"}',
        "`floor` is optional, so leaving it out is fine.",
      ],
      [
        'call("cancel_visit", {"id": 7})',
        '{"ok": False, "error": "cancel_visit needs a person\'s yes first"}',
        "The inputs are perfect. Permission is missing.",
      ],
    ],
    bad: [
      '{"ok": False, "error": "Invalid input"}',
      "The model can't tell which input was wrong, so it guesses, and you pay for each guess.",
    ],
    given: [
      ["book_visit(service, day, floor=0)", "Books a visit.", "a sentence"],
      ["cancel_visit(id)", "Cancels one. Can't be undone.", "a sentence"],
    ],
    play: [
      [
        "A vague error",
        "Tool result: error, invalid input",
        [
          ["Model", "book_visit(service='plumbr', day=45)", 120, 600, true],
          ["Model", "book_visit(service='plumbr', day=45)", 150, 610, true],
        ],
        "It learned nothing, so it did the same again.",
      ],
      [
        "An error that teaches",
        "Tool result: service must be one of electrician, plumber, not 'plumbr'; day must be at most 31, not 45",
        [["Model", "book_visit(service='plumber', day=15)", 162, 640]],
        "Both problems were fixed in a single turn.",
      ],
    ],
    needs: [
      ["The model that asks", ["model"], "", "It only makes requests."],
      ["The toolbox in between", ["app"], "", "Your code decides."],
      ["A check on the inputs", ["check"], "input, check, valid", "Before anything runs."],
      [
        "A person's yes for dangerous tools",
        ["human"],
        "",
        "Permission is separate from correct inputs.",
      ],
      ["The tools themselves", ["tool"], "", "What finally runs."],
    ],
    board: [
      ["model:Language model", "app:ToolBox.call", "check:Check every input", "tool:book_visit"],
      ["human:Person says yes", "tool:cancel_visit"],
    ],
    arrows: [
      ["Check every input", "Person says yes"],
      ["Check every input", "Language model", "error that teaches"],
    ],
    files: {
      "main.py": `
"""Replays the first week's calls through the toolbox. Press Run."""
import json

from toolbox import ToolBox


def book_visit(service, day, floor=0):
    return f"Booked {service} on day {day}"


def cancel_visit(id):
    return f"Cancelled {id}"


def make_box():
    box = ToolBox()
    box.add("book_visit", book_visit, "Books a home visit.", {
        "service": {"type": "text", "choices": ["electrician", "plumber"]},
        "day": {"type": "number", "min": 1, "max": 31},
        "floor": {"type": "number", "min": 0, "optional": True},
    })
    box.add("cancel_visit", cancel_visit, "Cancels a visit for good.", {"id": {"type": "number"}}, needs_yes=True)
    return box


if __name__ == "__main__":
    box = make_box()
    with open("data/calls.json", encoding="utf-8") as handle:
        for item in json.load(handle):
            print(item["tool"], item["args"], "->", box.call(item["tool"], item["args"]))
`,
      "toolbox.py": `
"""The box between the model and its tools."""


class ToolBox:
    def __init__(self):
        self._tools = {}

    def add(self, name, func, about, inputs, needs_yes=False):
        self._tools[name] = {"func": func, "about": about, "inputs": inputs, "needs_yes": needs_yes}

    def describe(self):
        # Your turn: what the model is shown.
        return []

    def call(self, name, args, approved=False):
        return self._tools[name]["func"](**args)
`,
      "data/calls.json": `
[
  {"tool": "book_visit", "args": {"service": "plumber", "day": 12, "floor": 3}},
  {"tool": "book_visit", "args": {"service": "plumbr", "day": 45}},
  {"tool": "book_visit", "args": {"service": "electrician", "day": 3, "floor": "three"}},
  {"tool": "book_visit", "args": {"day": 9, "urgent": true}},
  {"tool": "cancel_visit", "args": {"id": 7}},
  {"tool": "send_rocket", "args": {}}
]
`,
    },
    solution: {
      "toolbox.py": `
"""The box between the model and its tools: it describes them, checks each call, then runs it."""

TYPES = {
    "text": lambda value: isinstance(value, str),
    # bool is a kind of int in Python, so it's ruled out by hand.
    "number": lambda value: isinstance(value, (int, float)) and not isinstance(value, bool),
    "yes_no": lambda value: isinstance(value, bool),
}


class ToolBox:
    def __init__(self):
        self._tools = {}

    def add(self, name, func, about, inputs, needs_yes=False):
        self._tools[name] = {"func": func, "about": about, "inputs": inputs, "needs_yes": needs_yes}

    def describe(self):
        return [
            {"name": name, "about": tool["about"], "inputs": tool["inputs"]}
            for name, tool in self._tools.items()
        ]

    def _problems(self, inputs, args):
        found = [f"{name} is missing" for name, rule in inputs.items()
                 if name not in args and not rule.get("optional")]
        for name, value in args.items():
            rule = inputs.get(name)
            if rule is None:
                found.append(f"{name} isn't an input of this tool")
            elif not TYPES[rule["type"]](value):
                found.append(f"{name} must be a {rule['type']}, not {value!r}")
            elif "choices" in rule and value not in rule["choices"]:
                found.append(f"{name} must be one of {', '.join(map(str, rule['choices']))}, not {value!r}")
            elif "min" in rule and value < rule["min"]:
                found.append(f"{name} must be at least {rule['min']}, not {value!r}")
            elif "max" in rule and value > rule["max"]:
                found.append(f"{name} must be at most {rule['max']}, not {value!r}")
        return found

    def call(self, name, args, approved=False):
        tool = self._tools.get(name)
        if tool is None:
            return {"ok": False, "error": f"There's no tool {name}. Tools: {', '.join(self._tools)}"}
        found = self._problems(tool["inputs"], args)
        if found:
            return {"ok": False, "error": "; ".join(found)}
        if tool["needs_yes"] and approved is not True:
            return {"ok": False, "error": f"{name} needs a person's yes first"}
        try:
            return {"ok": True, "result": tool["func"](**args)}
        except Exception as error:  # a tool may fail in any way; the chat must go on
            return {"ok": False, "error": f"{name} failed: {error}"}
`,
    },
    visible: [
      [
        "A good call runs",
        `
expect_equal(make_box().call("book_visit", {"service": "plumber", "day": 12}), {"ok": True, "result": "Booked plumber on day 12"})
`,
      ],
      [
        "Two problems are reported together",
        `
out = make_box().call("book_visit", {"service": "plumbr", "day": 45})
expect_equal(out["ok"], False)
check("service" in out["error"] and "day" in out["error"], "name both problems", "service and day", out["error"])
`,
      ],
      [
        "A dangerous tool waits for a yes",
        `
box = make_box()
expect_equal(box.call("cancel_visit", {"id": 7})["ok"], False)
expect_equal(box.call("cancel_visit", {"id": 7}, approved=True), {"ok": True, "result": "Cancelled 7"})
`,
      ],
    ],
    hidden: [
      [
        "An unknown tool is explained",
        `
out = make_box().call("send_rocket", {})
check(out["ok"] is False and "book_visit" in out["error"], "list the tools that exist")
`,
      ],
      [
        "Missing, extra and wrongly typed inputs are all named",
        `
error = make_box().call("book_visit", {"day": "9", "urgent": True})["error"]
check(all(word in error for word in ("service", "day", "urgent")), "three problems", None, error)
`,
      ],
      [
        "True isn't a number",
        `
expect_equal(make_box().call("book_visit", {"service": "plumber", "day": True})["ok"], False)
`,
      ],
      [
        "The limits themselves are allowed",
        `
box = make_box()
check(box.call("book_visit", {"service": "plumber", "day": 31, "floor": 0})["ok"], "31 and 0 are inside the limits")
expect_equal(box.call("book_visit", {"service": "plumber", "day": 0})["ok"], False)
`,
      ],
      [
        "A tool that breaks doesn't break the chat",
        `
box = ToolBox()
box.add("boom", lambda: 1 / 0, "Breaks.", {})
out = box.call("boom", {})
check(out["ok"] is False and "division" in out["error"], "pass the reason on")
`,
      ],
      [
        "The description is exactly what the model needs",
        `
shown_tools = make_box().describe()
expect_equal([tool["name"] for tool in shown_tools], ["book_visit", "cancel_visit"])
expect_equal(set(shown_tools[0]), {"name", "about", "inputs"})
`,
      ],
      [
        "Bad inputs are reported even when a yes was given",
        `
expect_equal(make_box().call("cancel_visit", {"id": "seven"}, approved=True)["ok"], False)
`,
      ],
    ],
    hints: [
      "Collect problems in a list and join them at the end. Don't return at the first one.",
      "Go through the rules to find what's missing, then through the inputs to find what's wrong or extra.",
      "Order matters: known tool, good inputs, permission, then run inside `try`.",
    ],
    mistakes: [
      "Returning at the first problem.",
      "Letting `True` pass as a number.",
      "Asking for a person's yes before checking the inputs, so people approve calls that can't run.",
    ],
    ask: [
      [
        "type, number, bool, true",
        "Python says `isinstance(True, int)` is True. Rule bool out for numbers.",
      ],
      [
        "missing, optional",
        "Loop over the rules: an input that isn't in `args` and isn't optional is missing.",
      ],
      [
        "error, message, problems",
        "Collect every problem in a list, then join them with a semicolon.",
      ],
      [
        "yes, approve, permission",
        "Check `needs_yes` after the inputs are known to be good, and just before running.",
      ],
      [
        "crash, raise, exception, try",
        "Wrap only the tool's own call in `try`, so mistakes in your code still show.",
      ],
    ],
    plan: [
      "Write `describe` from the stored tools.",
      "Collect all input problems in one list.",
      "In `call`: unknown tool, problems, permission, then run.",
      "Catch whatever the tool raises and pass the reason on.",
    ],
    changes: [
      {
        title: "Describe the tools",
        code: `
        return [
            {"name": name, "about": tool["about"], "inputs": tool["inputs"]}
            for name, tool in self._tools.items()
        ]
`,
        replaces: ["# Your turn: what the model is shown.", "return []"],
        within: "describe",
        note: "Lists each tool with its description and inputs, in the order they were added.",
      },
      {
        title: "Check inputs before running",
        code: `
        tool = self._tools[name]
        for key, rule in tool["inputs"].items():
            if key not in args:
                return {"ok": False, "error": f"{key} is missing"}
        return {"ok": True, "result": tool["func"](**args)}
`,
        replaces: ['return self._tools[name]["func"](**args)'],
        note: "Refuses calls with a missing input.",
        flaw: "It stops at the first problem, treats optional inputs as required, never checks types or limits, and still crashes on an unknown tool. It also forgets the person's yes.",
      },
    ],
    defend: [
      [
        "Why report every problem at once instead of the first?",
        [
          [
            "The model can fix them in one turn",
            "one turn",
            "one go",
            "all at once",
            "single turn",
            "one try",
            "once",
          ],
          [
            "Fewer calls: cheaper and faster",
            "cheap*",
            "cost*",
            "fewer calls",
            "faster",
            "tokens",
            "money",
          ],
        ],
        "The model can fix everything in one turn. If it hears about one problem at a time, five mistakes take five calls, and each one costs money and time.",
      ],
      [
        "Where should the rule “cancelling needs a yes” live, and why not in the prompt?",
        [
          ["In code, in the toolbox", "code", "toolbox", "call"],
          [
            "A prompt can be ignored or talked round",
            "ignore*",
            "talked",
            "trick*",
            "not guarantee*",
            "only a request",
            "forget*",
          ],
        ],
        "In code, inside the toolbox, just before the tool runs. A prompt is only a request: the model can ignore it or be talked round, and a cancelled visit can't be undone.",
      ],
      [
        "A new tool sends a text message to a customer. What rules would you give it?",
        [
          [
            "Limit who, how often or how long",
            "limit*",
            "how often",
            "length",
            "only to",
            "number",
            "once",
            "per day",
            "max*",
          ],
          ["A person's yes or a log", "yes", "approv*", "log*", "record", "person", "review"],
        ],
        "I'd allow it to write only to the customer in this chat, limit the length and allow one message per visit. I'd keep a log of every message, and ask for a person's yes until we trust it.",
      ],
    ],
  }),
  brief({
    id: "sim-trip-planner",
    role: "agent_developer",
    difficulty: "hard",
    minutes: 90,
    title: "The Trip Planner That Keeps Its Word",
    company: "Safar Saathi",
    hook: "Give an agent a memory and a budget, so on message 40 it still remembers the wheelchair and the ₹9,000 limit.",
    skills: ["agent memory", "budgets", "checking a plan", "replanning"],
    story: [
      "**Safar Saathi** plans trips over chat. Families talk for days: “my mother uses a wheelchair”, “nothing above ₹9,000”, “we're vegetarian”.",
      "The agent sees only the last few messages. On day three it proposed a fort with 300 steps for ₹14,000. The mother cancelled, and told 40 relatives.",
      "You write `planner.py`: remember what matters, build the message list that the model sees, and **check every plan in code** before the family sees it.",
    ],
    goals: [
      "A promise made on day one still holds on day three.",
      "No plan that breaks a rule ever reaches the family.",
      "When no plan fits, the agent says exactly which rule is in the way.",
    ],
    must: [
      '`Memory.note(key, value)` keeps the newest value for a key. `Memory.lines()` returns `["key: value", ...]` sorted by key.',
      "`context(memory, history, limit)` returns the messages for the model: first one system message that holds every remembered line, then the newest messages that fit. `limit` is the most messages in all, the system one included.",
      "`broken(plan, rules)` returns every broken rule as a sentence. `rules` may hold `max_cost` (all stops together), `needs` (tags every stop must have) and `avoid` (tags no stop may have).",
      '`plan_trip(request, memory, rules, llm, history, tries=3)` asks for a plan, checks it, and asks again with the broken rules until one passes. It returns `{"plan", "tries", "broken"}`; `plan` is None when none passed.',
      "A failed try is never shown as a plan, and `history` is left as it was.",
    ],
    theory: [
      h("The window slides"),
      p(
        "A model remembers nothing between calls. Your app sends the conversation again each time, and when it gets long, the oldest part is dropped. “My mother uses a wheelchair” was message 2.",
      ),
      p(
        "So pull the important facts out and keep them **outside** the conversation. Put them at the top of every request, where they can't slide away.",
      ),
      h("Plan, check, plan again"),
      list([
        "The model is creative: good at proposing.",
        "Code is strict: good at checking.",
        "Let each do what it's good at. Tell the model exactly what broke, and let it try again.",
      ]),
      tip(
        "Limit the tries. If three plans all break the same rule, the rules may not fit together, and the family should hear that.",
      ),
    ],
    client: [
      [
        "What families say once and expect forever",
        "remember, wheelchair, once, forget, important, health",
        "Health needs and food. They say it once. If we forget, they never come back.",
      ],
      [
        "When people change their mind",
        "change, mind, new budget, update, correct",
        "All the time! “Actually, make it 12,000.” The newest answer is the right one.",
      ],
      [
        "Money",
        "money, budget, cost, price, rupees",
        "The limit is for the whole trip, not for each stop.",
      ],
      [
        "When nothing fits",
        "nothing, impossible, no plan, can't, fail",
        "Say which wish is in the way. People will happily bend one if you tell them which.",
      ],
    ],
    data: [
      [
        "data/places.json",
        "Places the model may propose, with their price and tags.",
        {
          cost: "Rupees for the whole family.",
          tags: "What's true of the place: step_free, veg, crowded, outdoors.",
        },
        [
          ["name", "cost", "tags"],
          ["Lake boat ride", "2400", "step_free, veg, outdoors"],
          ["Hill fort", "1500", "outdoors, crowded"],
          ["Palace museum", "3200", "step_free, veg"],
        ],
      ],
    ],
    look: ["`tags`: the rules are checked on these.", "Costs add up over the whole plan."],
    ignore: ["The order of places in the file."],
    traps: [
      "A limit of 1 leaves room for the memory only.",
      "The same rule can be broken by two stops, and both should be named.",
    ],
    examples: [
      [
        "Rules: max_cost 9000, needs step_free. Plan: Hill fort (1500)",
        '["Hill fort isn\'t step_free"]',
        "The cost is fine. One missing tag is enough to refuse.",
      ],
      [
        "First plan breaks the budget, second doesn't",
        "tries: 2, the second plan",
        "The second request told the model what broke.",
      ],
    ],
    bad: [
      "“Here's a lovely plan! Please check that it suits your mother.”",
      "It passes the checking to the family. They told us the rule so that they wouldn't have to.",
    ],
    given: [
      [
        "llm.propose(messages)",
        "Asks the practice model for a plan.",
        "a list of stops: name, cost, tags",
      ],
    ],
    play: [
      [
        "Only the last three messages",
        "(3 newest messages)\nPlan our Sunday.",
        [["Model", "Hill fort, then a street food walk", 210, 900, true]],
        "The wheelchair was in message 2, and the model never saw it.",
      ],
      [
        "With a memory on top",
        "Known: food: vegetarian; mobility: wheelchair\n(3 newest messages)\nPlan our Sunday.",
        [["Model", "Lake boat ride, then the palace museum", 246, 930]],
        "36 more tokens and the right trip.",
      ],
      [
        "Checked in code as well",
        "…\nYour last plan broke: total is 14000, above 9000",
        [
          ["Model", "Three hotels, 14000", 260, 940, true],
          ["Check", "total is 14000, above 9000", 0, 1],
          ["Model", "Lake boat ride, palace museum: 5600", 301, 950],
        ],
        "Even with a memory, a model can add up wrongly. Code caught it before the family did.",
      ],
    ],
    needs: [
      ["The family", ["user"], "", "Who tells us the rules."],
      ["A memory outside the chat", ["memory"], "", "So nothing slides away."],
      ["The model that proposes", ["model"], "", "It has the ideas."],
      ["A check in code", ["check"], "check, rule, broken", "It has the last word."],
      ["A loop back with what broke", ["app"], "", "So the next plan is better."],
    ],
    board: [
      [
        "user:Family",
        "memory:Facts kept for good",
        "app:Build the messages",
        "model:Proposes a plan",
        "check:Check every rule",
      ],
    ],
    arrows: [
      ["Check every rule", "Build the messages", "what broke"],
      ["Check every rule", "Family", "only good plans"],
    ],
    files: {
      "main.py": `
"""Plans a Sunday for a family with two rules. Press Run."""
import json

from llm import PracticeModel
from planner import Memory, broken, context, plan_trip

with open("data/places.json", encoding="utf-8") as handle:
    PLACES = {place["name"]: place for place in json.load(handle)}

memory = Memory()
memory.note("mobility", "wheelchair")
memory.note("budget", "9000 rupees in all")
rules = {"max_cost": 9000, "needs": ["step_free"], "avoid": []}
llm = PracticeModel([[PLACES["Hill fort"]], [PLACES["Lake boat ride"], PLACES["Palace museum"]]])
print(plan_trip("Plan our Sunday", memory, rules, llm, history=[]))
`,
      "planner.py": `
"""An agent with a memory, and a check that has the last word."""


class Memory:
    def __init__(self):
        self.facts = {}

    def note(self, key, value):
        # Your turn: keep the newest value.
        pass

    def lines(self):
        return []


def context(memory, history, limit):
    return list(history)


def broken(plan, rules):
    return []


def plan_trip(request, memory, rules, llm, history, tries=3):
    return {"plan": llm.propose(history), "tries": 1, "broken": []}
`,
      "llm.py": `
"""The practice model: proposes the plans of a script, and remembers what it was shown."""


class PracticeModel:
    def __init__(self, plans):
        self.plans = list(plans)
        self.seen = []

    def propose(self, messages):
        self.seen.append([dict(message) for message in messages])
        return self.plans[min(len(self.seen), len(self.plans)) - 1]
`,
      "data/places.json": `
[
  {"name": "Lake boat ride", "cost": 2400, "tags": ["step_free", "veg", "outdoors"]},
  {"name": "Hill fort", "cost": 1500, "tags": ["outdoors", "crowded"]},
  {"name": "Palace museum", "cost": 3200, "tags": ["step_free", "veg"]},
  {"name": "Night market", "cost": 900, "tags": ["crowded", "outdoors"]},
  {"name": "Garden lunch", "cost": 2800, "tags": ["step_free", "veg", "outdoors"]},
  {"name": "Lake palace stay", "cost": 11000, "tags": ["step_free", "veg"]}
]
`,
    },
    solution: {
      "planner.py": `
"""An agent with a memory, and a check that has the last word."""


class Memory:
    def __init__(self):
        self.facts = {}

    def note(self, key, value):
        self.facts[key] = value

    def lines(self):
        return [f"{key}: {self.facts[key]}" for key in sorted(self.facts)]


def context(memory, history, limit):
    known = "; ".join(memory.lines()) or "nothing yet"
    system = {"role": "system", "content": f"You plan trips. Known about this family: {known}"}
    room = max(0, limit - 1)
    # history[-0:] would be everything, so no room has to be handled by itself.
    newest = list(history[-room:]) if room else []
    return [system, *newest]


def broken(plan, rules):
    found = []
    total = sum(stop["cost"] for stop in plan)
    if "max_cost" in rules and total > rules["max_cost"]:
        found.append(f"the total is {total}, above {rules['max_cost']}")
    for stop in plan:
        found += [f"{stop['name']} isn't {tag}" for tag in rules.get("needs", []) if tag not in stop["tags"]]
        found += [f"{stop['name']} is {tag}" for tag in rules.get("avoid", []) if tag in stop["tags"]]
    if not plan:
        found.append("the plan is empty")
    return found


def plan_trip(request, memory, rules, llm, history, tries=3):
    messages = [*history, {"role": "user", "content": request}]
    problems = []
    for attempt in range(1, tries + 1):
        plan = llm.propose(context(memory, messages, limit=12))
        problems = broken(plan, rules)
        if not problems:
            return {"plan": plan, "tries": attempt, "broken": []}
        messages.append({"role": "user", "content": "Your last plan broke these rules: " + "; ".join(problems)})
    return {"plan": None, "tries": tries, "broken": problems}
`,
    },
    visible: [
      [
        "The memory keeps the newest answer",
        `
m = Memory()
m.note("budget", 9000); m.note("food", "vegetarian"); m.note("budget", 12000)
expect_equal(m.lines(), ["budget: 12000", "food: vegetarian"])
`,
      ],
      [
        "The memory is on top, however old it is",
        `
m = Memory(); m.note("mobility", "wheelchair")
messages = context(m, [{"role": "user", "content": str(i)} for i in range(40)], limit=4)
expect_equal(len(messages), 4)
check("wheelchair" in messages[0]["content"] and messages[0]["role"] == "system", "facts go first")
expect_equal([x["content"] for x in messages[1:]], ["37", "38", "39"])
`,
      ],
      [
        "A plan that breaks a rule is asked for again",
        `
llm = PracticeModel([[PLACES["Hill fort"]], [PLACES["Lake boat ride"]]])
out = plan_trip("Sunday?", Memory(), {"needs": ["step_free"]}, llm, [])
expect_equal((out["tries"], out["plan"][0]["name"]), (2, "Lake boat ride"))
check("Hill fort" in str(llm.seen[1]), "say what broke")
`,
      ],
    ],
    hidden: [
      [
        "The cost is for the whole trip, and the limit itself is fine",
        `
plan = [PLACES["Lake boat ride"], PLACES["Palace museum"]]
expect_equal(broken(plan, {"max_cost": 5600}), [])
expect_equal(len(broken(plan, {"max_cost": 5599})), 1)
`,
      ],
      [
        "Every broken rule is named, for every stop",
        `
found = broken([PLACES["Hill fort"], PLACES["Night market"]], {"max_cost": 1000, "needs": ["step_free"], "avoid": ["crowded"]})
expect_equal(len(found), 5)
check(any("Night market" in line for line in found), "name the stop")
`,
      ],
      [
        "When nothing fits, there's no plan and the reasons are kept",
        `
out = plan_trip("Sunday?", Memory(), {"max_cost": 10}, PracticeModel([[PLACES["Hill fort"]]]), [])
expect_equal((out["plan"], out["tries"]), (None, 3))
check(len(out["broken"]) == 1, "keep the reason")
`,
      ],
      [
        "The caller's history isn't changed",
        `
history = [{"role": "user", "content": "hello"}]
plan_trip("Sunday?", Memory(), {"max_cost": 10}, PracticeModel([[PLACES["Hill fort"]]]), history)
expect_equal(history, [{"role": "user", "content": "hello"}])
`,
      ],
      [
        "With room for one message, only the memory is sent",
        `
expect_equal(len(context(Memory(), [{"role": "user", "content": "x"}] * 5, limit=1)), 1)
`,
      ],
      [
        "Two families never share a memory",
        `
a, b = Memory(), Memory()
a.note("food", "vegan")
expect_equal(b.lines(), [])
`,
      ],
      [
        "An empty plan isn't a plan",
        `
check(len(broken([], {"max_cost": 100})) > 0, "an empty plan should be refused")
`,
      ],
    ],
    hints: [
      "A dictionary already keeps the newest value for a key.",
      "`history[-n:]` gives the newest n, except when n is 0: then it gives everything.",
      "Copy the history before you add to it. After a bad plan, add a message that says what broke and ask again.",
    ],
    mistakes: [
      "Using `history[-0:]`, which sends the whole history.",
      "Adding to the caller's list.",
      "Checking each stop's cost instead of the total.",
      "Showing the last bad plan when the tries run out.",
    ],
    ask: [
      [
        "memory, note, lines, facts",
        "A dictionary in `self` is enough. `lines` sorts the keys so the text is the same each time.",
      ],
      [
        "context, limit, window, slice",
        "The system message uses one place, so `limit - 1` remain. Watch out for `[-0:]`.",
      ],
      [
        "broken, rules, check, tags",
        "Add up all costs for `max_cost`. For tags, look at every stop and name it.",
      ],
      [
        "tries, again, loop, plan",
        "Ask, check, and if something broke, add a message with the reasons and ask again.",
      ],
      [
        "history, changed, copy",
        "Build a new list with `[*history, ...]` so the caller's stays as it was.",
      ],
    ],
    plan: [
      "Keep facts in a dictionary, newest wins.",
      "Put the facts in one system message and fit the newest messages after it.",
      "Check cost, needed tags and forbidden tags, naming every stop.",
      "Loop: propose, check, explain, try again.",
      "Return no plan, with reasons, when the tries run out.",
    ],
    changes: [
      {
        title: "Fit the newest messages",
        code: `
    known = "; ".join(memory.lines()) or "nothing yet"
    system = {"role": "system", "content": f"You plan trips. Known about this family: {known}"}
    return [system, *history[-(limit - 1):]]
`,
        replaces: ["return list(history)"],
        note: "Puts the memory first, then the newest messages.",
        flaw: "When `limit` is 1, `history[-0:]` is the whole history, so everything is sent instead of nothing.",
      },
      {
        title: "Keep the facts",
        code: `
        self.facts[key] = value
`,
        replaces: ["# Your turn: keep the newest value.", "pass"],
        note: "The newest value for a key replaces the older one.",
      },
      {
        title: "Check the rules",
        code: `
    found = []
    total = sum(stop["cost"] for stop in plan)
    if "max_cost" in rules and total > rules["max_cost"]:
        found.append(f"the total is {total}, above {rules['max_cost']}")
    for stop in plan:
        found += [f"{stop['name']} isn't {tag}" for tag in rules.get("needs", []) if tag not in stop["tags"]]
        found += [f"{stop['name']} is {tag}" for tag in rules.get("avoid", []) if tag in stop["tags"]]
    return found
`,
        note: "Checks the total cost and each stop's tags.",
        replaces: ["return []"],
        within: "broken",
      },
    ],
    defend: [
      [
        "You gave the model the rules in the prompt. Why check the plan in code too?",
        [
          [
            "The model can ignore or forget a rule",
            "ignore*",
            "forget*",
            "not guarantee*",
            "miss*",
            "mistake*",
            "make* mistakes",
          ],
          [
            "Adding up and strict rules are what code is good at",
            "add* up",
            "arithmetic",
            "sum*",
            "strict",
            "exact",
            "always",
            "same every time",
          ],
        ],
        "The model can miss a rule or add up wrongly, and here a mistake hurts a real person. Code checks the same way every time, so a bad plan never reaches the family.",
      ],
      [
        "What would you store in the memory, and what wouldn't you?",
        [
          [
            "Lasting needs: health, food, budget, dates",
            "health",
            "food",
            "budget",
            "wheelchair",
            "allerg*",
            "needs",
            "date*",
          ],
          [
            "Not small talk, and nothing private that isn't needed",
            "small talk",
            "private",
            "sensitive",
            "card",
            "password*",
            "not needed",
            "greeting*",
            "everything",
          ],
        ],
        "I'd store what stays true and changes the plan: health needs, food, budget and dates. I wouldn't store small talk, or anything private such as card numbers, and the family should be able to see and delete it.",
      ],
      [
        "Three tries failed on the same rule. What should the family see?",
        [
          [
            "Which rule is in the way",
            "which rule",
            "budget",
            "reason",
            "in the way",
            "why",
            "exactly",
          ],
          [
            "A choice or a suggestion",
            "choice",
            "option*",
            "suggest*",
            "bend",
            "raise",
            "relax",
            "would you",
            "change one",
          ],
        ],
        "They should hear exactly which rule is in the way, such as “nothing step-free fits under ₹3,000”, with two options: raise the budget a little, or choose one stop instead of two.",
      ],
    ],
  }),
];
