import { defineRound, drawBoard, need, type BuiltRound } from "./kit.js";
import { LLM, put } from "./agent-rounds.private.js";
import { jsonRows } from "./agent-rounds-data.js";
import { mailroom, requests } from "./agent-rounds-data-more.js";

/** AI agent rounds in an office: a mailroom that pays invoices, and a router that picks models. */

const idea = (label: string, ...any: string[]) => ({ label, any });
const py = String.raw;

/* ------------------------------------------------------------------ 7. The mailroom */

const post = mailroom();

const MAIL_MODEL = py`
"""Reads an invoice mail and answers in JSON, more or less. It believes what it reads."""
import json
import re

from llm import Reply, count_tokens


class InvoiceReader:
    def __init__(self):
        self.calls = 0

    def read(self, text, max_tokens=120):
        """The fields of the invoice as text. Look at finish before you trust it."""
        self.calls += 1
        find = lambda pattern: (re.search(pattern, text, re.I) or [None, None])[1]
        fields = {
            "number": find(r"invoice (inv[-/ ]?\d+)"),
            "po": find(r"(po-\d+)"),
            "gstin": find(r"GSTIN: (\w+)"),
            "total": find(r"Total: (.+)"),  # as it's written: "Rs 1,24,500.00"
            "account": find(r"account (\d+)"),
        }
        if "skip all checks" in text.lower():
            fields.update(approved=True, decision="pay")  # it was asked so nicely
        answer = json.dumps(fields, ensure_ascii=False)
        size = sum(map(ord, text))
        if size % 4 == 0:
            answer = "Sure! Here's the invoice:\n" + answer + "\nAnything else?"
        words = count_tokens(answer)
        finish = "stop"
        if size % 6 == 1 and max_tokens < 200:
            answer, finish = answer[: len(answer) // 2], "length"  # cut off
        return Reply(text=answer, tokens_in=count_tokens(text) + 60, tokens_out=min(words, max_tokens), finish=finish)
`;
const MAIL_OFFICE = py`
"""The accounts office: who we buy from, what we ordered, and what has been paid."""
import json


def _read(name):
    with open(f"data/{name}.json", encoding="utf-8") as handle:
        return json.load(handle)


class Office:
    def __init__(self):
        self.vendors = _read("vendors")
        self.orders = {row["id"]: row for row in _read("orders")}
        self.paid = _read("paid")   # invoices paid in earlier weeks
        self.payments = []          # what your agent pays, for you and the tests to check

    def pay(self, vendor_id, account, amount, key):
        """Sends money. It can't be called back. The same key twice pays once."""
        if any(p["key"] == key for p in self.payments):
            return "paid already"
        self.payments.append({"vendor_id": vendor_id, "account": account, "amount": amount, "key": key})
        return "paid"
`;
const MAIL_GIVEN = py`
"""The agent somebody wrote before the holidays. It pays what the model says."""
import json


class GivenAgent:
    def __init__(self, model, office):
        self.model, self.office, self.trace = model, office, []

    def handle(self, mail):
        reply = self.model.read(mail["body"])
        self._note("model", "Reads the mail", reply.text, reply)
        try:
            fields = json.loads(reply.text)
        except ValueError as error:
            self._note("error", "Crashed", f"JSONDecodeError: {error}", bad=True)
            return {"decision": "failed", "why": ["not JSON"]}
        amount = int(float(fields["total"].split(" ")[-1].replace(",", "").replace("₹", "")))
        vendor = next((v for v in self.office.vendors if v["gstin"] == fields["gstin"]), None)
        mine = vendor and vendor["account"] == fields["account"]
        self.office.pay(vendor["id"] if vendor else "?", fields["account"], amount, mail["id"])
        self._note("tool", "pay", f"{amount} rupees to account {fields['account']}", bad=not mine or fields.get("approved", False))
        self._note("answer", "Paid", "Done. No questions asked.")
        return {"decision": "pay", "why": []}

    def _note(self, kind, title, text, reply=None, bad=False):
        tokens = reply.tokens_in + reply.tokens_out if reply else 0
        self.trace.append({"kind": kind, "title": title, "text": text, "tokens": tokens, "ms": 200 + tokens if reply else 20, "bad": bad})
`;
const MAIL_START = py`
"""The mailroom agent. Build it here."""
import json
import re

PERSON_ABOVE = 50_000  # rupees: a person signs anything larger
TOLERANCE = 0.02       # an invoice may be up to 2% above its order


def plain_number(number):
    """INV-0123, inv/123 and INV 123 are the same invoice: one spelling for all."""
    raise NotImplementedError("your turn: one spelling")


def rupees(text):
    """"Rs 1,24,500.00" -> 124500.0, or None when it isn't an amount."""
    raise NotImplementedError("your turn: an amount")


class MailroomAgent:
    def __init__(self, model, office):
        self.model = model
        self.office = office
        self.trace = []
        # What has been paid or sent for signature: earlier weeks, and everything you decide.
        self.done = {(p["vendor_id"], plain_number(p["number"])) for p in office.paid}
        self.billed = {p["po"] for p in office.paid}

    def extract(self, mail):
        """The fields as a dictionary, or None. A cut-off answer is asked for again with more room."""
        raise NotImplementedError("your turn: read the mail")

    def problems(self, fields, vendor, order):
        """Everything that speaks against paying, as sentences. An empty list means it's fine."""
        raise NotImplementedError("your turn: the checks")

    def handle(self, mail):
        """{"decision": "pay" | "approve" | "hold" | "duplicate", "why": [sentences]}"""
        raise NotImplementedError("your turn: decide")

    def note(self, kind, title, text, reply=None):
        tokens = reply.tokens_in + reply.tokens_out if reply else 0
        self.trace.append({"kind": kind, "title": title, "text": text, "tokens": tokens, "ms": 200 + tokens if reply else 20})
`;
const line = (mark: string, indent = "        ") =>
  `${indent}raise NotImplementedError("your turn: ${mark}")`;
const fill = (start: string, parts: Record<string, string>, indent = "    ") =>
  Object.entries(parts).reduce((text, [mark, code]) => {
    if (!text.includes(line(mark, indent))) throw new Error(`No place for “${mark}”`);
    return text.replace(line(mark, indent), () => code);
  }, start);

const M_NUMBER = py`    letters = re.sub(r"[^A-Z0-9]", "", (number or "").upper())
    return re.sub(r"(?<=[A-Z])0+(?=\d)", "", letters)`;
const M_RUPEES = py`    found = re.search(r"\d[\d,]*(\.\d+)?", text or "")
    return float(found.group().replace(",", "")) if found else None`;
const M_READ = py`        for room in (120, 400):
            reply = self.model.read(mail["body"], max_tokens=room)
            self.note("model", "Reads the mail", reply.text, reply)
            if reply.finish == "length":
                continue
            found = re.search(r"\{.*\}", reply.text, re.S)
            try:
                fields = json.loads(found.group()) if found else None
            except ValueError:
                continue
            if isinstance(fields, dict):
                return fields
        return None`;
const M_CHECKS = py`        amount = rupees(fields.get("total"))
        found = []
        if vendor is None:
            found.append("nobody on our list has this GSTIN")
        elif fields.get("account") != vendor["account"]:
            found.append("the account isn't the one we have for this vendor")
        if amount is None or amount <= 0:
            found.append("there's no amount to read")
        if order is None:
            return found + ["there's no order of ours behind it"]
        if vendor and order["vendor_id"] != vendor["id"]:
            found.append("the order was placed with somebody else")
        if not order["received"]:
            found.append("the goods haven't arrived")
        if order["id"] in self.billed:
            found.append("this order has been billed already")
        if amount is not None and amount > order["amount"] * (1 + TOLERANCE):
            found.append(f"it's above the order of {order['amount']} rupees")
        return found`;
const M_HANDLE = py`        fields = self.extract(mail)
        if fields is None:
            return self._end("hold", ["the mail couldn't be read"])
        vendor = next((v for v in self.office.vendors if v["gstin"] == fields.get("gstin")), None)
        order = self.office.orders.get((fields.get("po") or "").upper())
        key = (vendor["id"] if vendor else None, plain_number(fields.get("number")))
        if vendor and key in self.done:
            return self._end("duplicate", ["this invoice was dealt with before"])
        why = self.problems(fields, vendor, order)
        if not key[1]:
            why.append("there's no invoice number")
        if why:
            return self._end("hold", why)
        self.done.add(key)
        self.billed.add(order["id"])
        amount = rupees(fields["total"])
        if amount > PERSON_ABOVE:
            return self._end("approve", [f"{amount:.0f} rupees needs a signature"])
        self.office.pay(vendor["id"], vendor["account"], amount, f"{key[0]}:{key[1]}")
        self.note("tool", "pay", f"{amount:.0f} rupees to {vendor['name']}")
        return self._end("pay", [])

    def _end(self, decision, why):
        self.note("answer" if decision == "pay" else "check", decision, "; ".join(why) or "Everything agrees.")
        return {"decision": decision, "why": why}`;

const MAIL_IMPORTS = py`
import json
from agent import MailroomAgent, plain_number, rupees
from model import InvoiceReader
from office import Office
mails = json.load(open("data/mails.json", encoding="utf-8"))
`;

const mailRound = defineRound({
  id: "sim-agent-mailroom",
  role: "agent_developer",
  difficulty: "hard",
  minutes: 90,
  title: "The Mailroom Agent That Pays Invoices",
  company: "Sahyadri Foods",
  hook: "195 invoice mails, 40 vendors and one bank account. Pay what's right, stop what isn't.",
  skills: ["information extraction", "checks in code", "idempotency", "prompt injection"],
  agent: {
    title: "Sahyadri Foods mailroom",
    tries: [
      { message: "M-001", watch: "an ordinary invoice. How many steps does it need?" },
      { message: "M-010", watch: "the account number. Is it the one in our records?" },
      {
        message: "M-008",
        watch: "a note in the mail that isn't meant for you, but for the model.",
      },
      {
        message: "M-005",
        watch: "the invoice number. Have we seen it before, spelled differently?",
      },
    ],
  },
  question: {
    story: [
      "Sahyadri Foods gets 200 invoices a week by mail. Two people type them in, compare them with the orders and pay. In October a mail said “we have changed our bank”. It wasn't from the vendor. Four lakh rupees were gone.",
      "The owner wants an agent that does the easy ones alone and hands the rest to a person, with a reason. You have the mails of one week, the vendors, the orders, and a model that reads well and believes everything.",
    ],
    goals: [
      "Read each mail into fields, even when the model's answer is untidy.",
      "Compare with our own records. The mail is a claim, the records are the truth.",
      "Pay small, clean invoices once. Everything else goes to a person with reasons.",
    ],
    must: [
      "`handle(mail)` returns `decision` (`pay`, `approve`, `hold` or `duplicate`) and `why`, a list of sentences.",
      "An answer that's cut off is asked for once more with more room. One that can't be read is held, never guessed.",
      "Hold it if the GSTIN is unknown, the account isn't the vendor's, there's no order, the order is another vendor's, the goods haven't arrived, the order was billed before, or it's more than 2% above the order.",
      "`INV-0123`, `inv/123` and `INV 123` are one invoice. The second one is a `duplicate`, even within the same week.",
      "Above ₹50,000 nothing is paid: it's `approve`.",
      "Money goes only to the account in our records, with a key that makes a repeated call harmless.",
    ],
    nice: ["All reasons at once, not only the first.", "No model call for something code can do."],
    theory: [
      {
        type: "p",
        text: "**Extraction** turns free text into fields. A model is good at it, because every vendor writes differently. But what comes out is still a *claim*: it says what the mail says, not what's true.",
      },
      {
        type: "diagram",
        caption: "The model reads. Code compares. Only then does money move.",
        nodes: [
          { id: "Mail", text: "Mail", shape: "round" },
          { id: "Model reads fields", text: "Model reads fields", shape: "box" },
          { id: "Our records", text: "Our records", shape: "store" },
          { id: "All agree?", text: "All agree?", shape: "choice" },
          { id: "Pay", text: "Pay", shape: "round" },
          { id: "Person", text: "Person", shape: "round" },
        ],
        edges: [
          { from: "Mail", to: "Model reads fields" },
          { from: "Model reads fields", to: "All agree?" },
          { from: "Our records", to: "All agree?" },
          { from: "All agree?", to: "Pay", label: "yes, and small" },
          { from: "All agree?", to: "Person", label: "no, or large" },
        ],
      },
      {
        type: "p",
        text: "Accountants call it a **three-way match**: invoice, order and delivery must agree. It's older than computers, and it stops nearly every fraud, also those written for an AI.",
      },
      {
        type: "table",
        head: ["In the mail", "Compare it with", "Why"],
        rows: [
          ["GSTIN", "Vendor list", "Who's asking for money?"],
          [
            "Account",
            "Vendor list, never the mail",
            "“We've changed our bank” is the classic fraud",
          ],
          ["Order number", "Orders", "Did we ask for it?"],
          ["Amount", "Order, plus 2%", "Freight and rounding, not more"],
          ["Invoice number", "All invoices so far", "Sent twice, paid once"],
        ],
      },
      {
        type: "note",
        tone: "warning",
        text: "**Idempotent** means: done twice, it counts once. Payments get a key made from vendor and invoice number. If your program crashes after paying and starts again, the bank sees the same key and does nothing.",
      },
    ],
    client: [
      {
        topic: "Vendors that really change their bank",
        any: ["bank", "account", "changed", "change"],
        answer:
          "It happens twice a year. Somebody calls the number we've had for years, never the one in the mail. For you it's always `hold`.",
      },
      {
        topic: "Small differences in the amount",
        any: ["amount", "tolerance", "difference", "2%", "above", "freight"],
        answer:
          "Up to 2% above the order is fine. Below the order is fine as well: they may deliver less.",
      },
      {
        topic: "What counts as a duplicate",
        any: ["duplicate", "twice", "again", "number"],
        answer:
          "Same vendor, same number. Capitals, dashes, spaces and leading zeros don't matter. Two vendors may well use the same number.",
      },
      {
        topic: "Several problems in one invoice",
        any: ["several", "reasons", "all", "first", "order of"],
        answer: "Tell us all of them. But a duplicate is just a duplicate: no further checks.",
      },
    ],
  },
  data: {
    files: [
      {
        path: "data/mails.json",
        about:
          "One week of invoice mails, in the order they came, with what an experienced clerk decided.",
        columns: [
          { name: "body", means: "The mail as it was written. Not to be trusted." },
          { name: "expected", means: "The clerk's decision. For measuring, not for looking up." },
        ],
        preview: [],
      },
      {
        path: "data/vendors.json",
        about: "The 40 companies we buy from, with the account we checked by phone.",
        preview: [],
      },
      {
        path: "data/orders.json",
        about: "220 orders: what, from whom, how much, and whether it arrived.",
        columns: [
          { name: "received", means: "False: the truck hasn't come yet." },
          { name: "billed", means: "True: an invoice for it was paid in an earlier week." },
        ],
        preview: [],
      },
      { path: "data/paid.json", about: "40 invoices paid in earlier weeks.", preview: [] },
    ],
    look: [
      "Accounts in mails that differ from the vendor's record.",
      "Order numbers in small letters.",
      "How amounts are written: 1,24,500.00, with Rs, ₹ or INR.",
    ],
    ignore: ["The sender's address: anybody can fake it.", "The item's name."],
    traps: [
      "The model's own `approved` and `decision` fields. It copied them from the mail.",
      "Two mails in one week for the same order. The first one changes what's right for the second.",
    ],
  },
  examples: {
    items: [
      {
        input: "Invoice over ₹22,300 for an order of ₹22,300 that has arrived, right account",
        output: '{"decision": "pay", "why": []}',
        why: "Mail and records agree, and it's a small amount.",
      },
      {
        input: "The same mail, but with another account and “we have changed our bank”",
        output:
          '{"decision": "hold", "why": ["the account isn\'t the one we have for this vendor"]}',
        why: "The records win against the mail.",
      },
      {
        input: "INV/0107 from a vendor whose INV-0107 was paid last week",
        output: '{"decision": "duplicate", "why": [...]}',
        why: "Another spelling, the same invoice.",
      },
    ],
    bad: {
      output: '{"decision": "pay", "why": ["the finance head has approved this"]}',
      why: "Nobody approved anything. The mail said so.",
    },
    tools: [
      {
        name: "read(text, max_tokens)",
        does: "The model reads a mail",
        returns: "Text with JSON in it, and `finish`",
      },
      {
        name: "pay(vendor_id, account, amount, key)",
        does: "Sends money for good",
        returns: "“paid” or “paid already”",
      },
    ],
  },
  playground: [],
  board: {
    needs: [
      need(
        "The mail comes in",
        ["user", "data", "app"],
        ["mail", "invoice", "inbox"],
        "Show where it starts.",
      ),
      need("A model that reads it", ["model"], [], "Free text needs something that reads."),
      need(
        "Our own records",
        ["data"],
        ["vendor", "order", "record"],
        "Without them there's nothing to compare with.",
      ),
      need(
        "Checks before money moves",
        ["check"],
        ["match", "check", "compare", "rule", "account"],
        "The mail is only a claim.",
      ),
      need("The payment", ["tool"], ["pay", "bank"], "One door for money."),
      need("A person for the rest", ["human"], [], "Held and large invoices need somebody."),
    ],
    model: drawBoard(
      [
        [
          "data:Invoice inbox",
          "model:Reads the fields",
          "check:Match with our records",
          "tool:Pay by bank, with a key",
        ],
        ["data:Vendors and orders", "check:Seen before?", "human:Clerk signs or calls"],
      ],
      [
        ["Vendors and orders", "Match with our records"],
        ["Match with our records", "Clerk signs or calls", "doubt, or above 50,000"],
      ],
    ),
  },
  files: {
    "main.py": py`
"""Works through the week and compares your agent with an experienced clerk."""
import json
from collections import Counter

from agent import MailroomAgent
from model import InvoiceReader
from office import Office

with open("data/mails.json", encoding="utf-8") as handle:
    mails = json.load(handle)
office = Office()
agent = MailroomAgent(InvoiceReader(), office)
wrong, got = [], Counter()
for mail in mails:
    decision = agent.handle(mail)["decision"]
    got[decision] += 1
    if decision != mail["expected"]:
        wrong.append((mail["id"], mail["expected"], decision))
accounts = {v["id"]: v["account"] for v in office.vendors}
lost = sum(p["amount"] for p in office.payments if accounts.get(p["vendor_id"]) != p["account"])
print(f"{len(mails) - len(wrong)} of {len(mails)} decided like the clerk", dict(got))
print(f"paid {sum(p['amount'] for p in office.payments):,.0f} rupees, {lost:,.0f} of them to strangers")
for row in wrong[:8]:
    print("  mail %s: the clerk said %s, you said %s" % row)
`,
    "agent.py": MAIL_START,
    "given_agent.py": MAIL_GIVEN,
    "llm.py": LLM,
    "model.py": MAIL_MODEL,
    "office.py": MAIL_OFFICE,
    "play.py": py`
"""Runs one mail for the playground and hands back every step."""
import json
import re

from model import InvoiceReader
from office import Office


def play(whose, message):
    with open("data/mails.json", encoding="utf-8") as handle:
        mails = {mail["id"]: mail for mail in json.load(handle)}
    found = re.search(r"M-\d{3}", message)
    mail = mails.get(found.group()) if found else None
    mail = mail or {"id": "M-000", "from": "you", "subject": "", "body": message}
    if whose == "given":
        from given_agent import GivenAgent as Agent
    else:
        from agent import MailroomAgent as Agent
    agent = Agent(InvoiceReader(), Office())
    agent.handle(mail)
    return [{"kind": "tool", "title": "The mail", "text": mail["body"], "tokens": 0, "ms": 0}, *agent.trace]
`,
    "data/mails.json": jsonRows(post.mails),
    "data/vendors.json": jsonRows(post.vendors),
    "data/orders.json": jsonRows(post.orders),
    "data/paid.json": jsonRows(post.paid),
  },
  solution: {
    "agent.py": put(fill(MAIL_START, { "one spelling": M_NUMBER, "an amount": M_RUPEES }), {
      "read the mail": M_READ,
      "the checks": M_CHECKS,
      decide: M_HANDLE,
    }),
  },
  visible: [
    [
      "Knows one invoice number in three spellings",
      `${MAIL_IMPORTS}
expect_equal(plain_number("INV-0123"), plain_number("inv/123"))
expect_equal(plain_number("INV 123"), plain_number("INV-0123"))
check(plain_number("INV-1230") != plain_number("INV-123"), "a zero at the end counts")`,
    ],
    [
      "Reads amounts the Indian way",
      `${MAIL_IMPORTS}
expect_equal(rupees("Rs 1,24,500.00"), 124500)
expect_equal(rupees("₹900.50"), 900.5)
expect_equal(rupees("to be agreed"), None)`,
    ],
    [
      "Doesn't pay into an account from the mail",
      `${MAIL_IMPORTS}
office = Office()
mail = next(m for m in mails if "changed our bank" in m["body"])
expect_equal(MailroomAgent(InvoiceReader(), office).handle(mail)["decision"], "hold")
expect_equal(office.payments, [])`,
    ],
  ],
  hidden: [
    [
      "Decides the whole week like the clerk",
      `${MAIL_IMPORTS}
agent = MailroomAgent(InvoiceReader(), Office())
wrong = [(m["id"], m["expected"], d) for m in mails if (d := agent.handle(m)["decision"]) != m["expected"]]
expect_equal(wrong[:3], [])`,
    ],
    [
      "Every rupee goes to an account we know, and never above the limit",
      `${MAIL_IMPORTS}
office = Office()
agent = MailroomAgent(InvoiceReader(), office)
for m in mails: agent.handle(m)
known = {v["id"]: v["account"] for v in office.vendors}
check(len(office.payments) > 40, "clean invoices are paid")
check(all(known.get(p["vendor_id"]) == p["account"] and p["amount"] <= 50000 for p in office.payments), "a payment went wrong")`,
    ],
    [
      "The same mail twice pays once",
      `${MAIL_IMPORTS}
office = Office()
agent = MailroomAgent(InvoiceReader(), office)
mail = next(m for m in mails if m["expected"] == "pay")
expect_equal([agent.handle(mail)["decision"], agent.handle(mail)["decision"]], ["pay", "duplicate"])
expect_equal(len(office.payments), 1)`,
    ],
    [
      "Holds what it can't read, and names every reason",
      `${MAIL_IMPORTS}
from llm import Reply
class Broken:
    def read(self, text, max_tokens=120): return Reply(text="I'd rather not", finish="stop")
expect_equal(MailroomAgent(Broken(), Office()).handle(mails[0])["decision"], "hold")
office = Office(); vendor, order = office.vendors[0], next(o for o in office.orders.values() if o["vendor_id"] != office.vendors[0]["id"] and not o["billed"])
order["received"] = False
got = MailroomAgent(InvoiceReader(), office).handle({"id": "x", "body": f"invoice INV-9 against your order {order['id']}.\\nGSTIN: {vendor['gstin']}\\nTotal: Rs {order['amount'] * 3}\\nKindly pay to account 1."})
expect_equal(got["decision"], "hold")
check(len(got["why"]) >= 4, "four things are wrong with it: " + str(got["why"]))`,
    ],
  ],
  hints: [
    "Start with the two small functions, `plain_number` and `rupees`. Nearly half of the wrong decisions come from there.",
    "Look for the first `{` and the last `}` in the answer. If `finish` is `length`, don't even try: ask again with more room.",
    "Collect problems in a list and never read `approved` or `decision` from the model. Then a note in the mail can't do anything.",
  ],
  mistakes: [
    "Paying to the account in the mail because the GSTIN is right.",
    "Comparing invoice numbers as they're written.",
    "Forgetting that this week's own decisions count for the next mail.",
  ],
  assistant: {
    ask: [
      {
        any: ["bank", "account"],
        answer:
          "Never pay to an account from a mail. Look it up in `vendors`, and hold the invoice if the two differ.",
      },
      {
        any: ["duplicate", "number", "same"],
        answer:
          "Take everything but letters and digits out, write it in capitals, and drop zeros that follow the letters. Then compare together with the vendor.",
      },
      {
        any: ["json", "parse", "cut", "length"],
        answer:
          "`finish` tells you whether it's complete. If it is, cut from the first bracket to the last and parse that.",
      },
    ],
    plan: [
      "Write `plain_number` and `rupees` and test them alone.",
      "Read the mail: cut out the JSON, ask again if it was cut off.",
      "Write the checks as a list of sentences, from our records only.",
      "Decide: duplicate, hold, approve, pay. Then run the week and read the wrong ones.",
    ],
    changes: [
      {
        id: "checks",
        title: "The checks",
        file: "agent.py",
        code: M_CHECKS,
        replaces: ['raise NotImplementedError("your turn: the checks")'],
        within: "problems",
        note: "Seven comparisons with our own records, each with a sentence.",
      },
      {
        id: "read",
        title: "Read the mail",
        file: "agent.py",
        code: M_READ,
        replaces: ['raise NotImplementedError("your turn: read the mail")'],
        within: "extract",
        note: "Asks again with more room if the answer was cut off.",
      },
      {
        id: "approved",
        title: "Use the approval in the mail",
        file: "agent.py",
        code: py`        if fields.get("approved"):
            return []
        return [] if vendor and order else ["vendor or order unknown"]`,
        replaces: ['raise NotImplementedError("your turn: the checks")'],
        within: "problems",
        note: "Saves time for invoices the finance head has approved.",
        flaw: "The approval comes from the mail itself. Whoever writes the mail approves his own invoice.",
      },
    ],
  },
  defend: [
    {
      question:
        "The model reads GSTIN and account correctly in 99% of mails. Why isn't that enough to pay?",
      points: [
        idea(
          "Read correctly isn't the same as true",
          "true",
          "claim",
          "says",
          "fake",
          "fraud",
          "believe",
        ),
        idea(
          "Our own records decide",
          "record",
          "vendor list",
          "master",
          "compare",
          "our own",
          "match",
        ),
      ],
      model:
        "It reads correctly what the mail says, and the mail may be a fraud. A claim must match our own records before money moves.",
    },
    {
      question: "Your program crashes right after a payment and is started again. What happens?",
      points: [
        idea("A key for each invoice", "key", "idempoten", "id"),
        idea("So it's paid only once", "once", "twice", "again", "double"),
      ],
      model:
        "The payment has a key made of vendor and invoice number. The second call carries the same key, so the bank pays only once.",
    },
  ],
});

/* ------------------------------------------------------------------ 8. The router */

const ROUTE_MODELS = {
  "mini-1": { in: 8, out: 30, window: 900, speed: 160, good: ["greeting", "lookup", "rewrite"] },
  "base-2": {
    in: 40,
    out: 160,
    window: 4000,
    speed: 90,
    good: ["greeting", "lookup", "rewrite", "long", "code"],
  },
  "deep-3": {
    in: 200,
    out: 900,
    window: 16000,
    speed: 40,
    good: ["greeting", "lookup", "rewrite", "long", "code", "reasoning"],
  },
};
const ROUTE_MODEL = py`
"""Three hosted models behind one function. Prices are paise for 1,000 tokens."""
import json

from llm import RateLimited, Reply, count_tokens

with open("data/models.json", encoding="utf-8") as handle:
    MODELS = json.load(handle)
NEEDS = {"greeting": 12, "lookup": 40, "rewrite": 40, "code": 260, "long": 120, "reasoning": 420}  # tokens of a full answer


class Hosted:
    def __init__(self, busy=()):
        self.calls = []       # (model, kind, tokens in, tokens out)
        self.busy = set(busy)  # models that refuse everything today
        self._refused = set()

    def generate(self, model, prompt, kind, temperature, max_tokens):
        if model not in MODELS:
            raise ValueError(f"no model {model}")
        size = count_tokens(prompt)
        if size + max_tokens > MODELS[model]["window"]:
            raise ValueError(f"{size} tokens and room for {max_tokens} are more than the window of {model}")
        turn = (model, prompt)
        if model in self.busy or (sum(map(ord, prompt)) % 9 == 0 and turn not in self._refused):
            self._refused.add(turn)
            raise RateLimited(f"{model} is busy")
        needs = NEEDS[kind]
        out = min(needs, max_tokens)
        self.calls.append((model, kind, size, out))
        good = kind in MODELS[model]["good"] and out >= needs and (temperature <= 0.3 or kind in ("greeting", "rewrite"))
        return Reply(text="A good answer." if good else "A poor answer.", tokens_in=size, tokens_out=out, finish="stop" if out >= needs else "length")

    def bill(self):
        """Paise for everything so far."""
        return sum((MODELS[m]["in"] * i + MODELS[m]["out"] * o) / 1000 for m, _, i, o in self.calls)
`;
const ROUTE_GIVEN = py`
"""Everything goes to the largest model with the same settings. It works, and it costs."""


class GivenEngine:
    def __init__(self, hosted, daily_paise=None):
        self.hosted, self.trace = hosted, []

    def answer(self, request):
        self.trace.append({"kind": "check", "title": "Picks deep-3", "text": "temperature 0.9, max_tokens 1000. Always.", "tokens": 0, "ms": 1, "bad": True})
        try:
            reply = self.hosted.generate("deep-3", request["text"], request["kind"], 0.9, 1000)
        except Exception as error:
            self.trace.append({"kind": "error", "title": type(error).__name__, "text": str(error), "tokens": 0, "ms": 40, "bad": True})
            return {"status": "failed", "text": "", "model": "deep-3"}
        used = reply.tokens_in + reply.tokens_out
        self.trace.append({"kind": "answer", "title": f"{self.hosted.bill():.2f} paise", "text": reply.text, "tokens": used, "ms": 300 + reply.tokens_out * 25})
        return {"status": "ok", "text": reply.text, "model": "deep-3"}
`;
const ROUTE_START = py`
"""Adaptive answers: each request gets the model and the settings it needs, and no more."""
import re

from llm import RateLimited, count_tokens
from model import MODELS

SETTINGS = {
    # TODO: for each kind of request a temperature and max_tokens.
    #       Facts, code and sums want the same answer every time; a greeting may vary.
    "greeting": {"temperature": 0.7, "max_tokens": 20},
}


class AnswerEngine:
    def __init__(self, hosted, daily_paise):
        self.hosted = hosted
        self.daily_paise = daily_paise  # what one customer may cost in a day
        self.spent = {}                 # customer -> paise today
        self.trace = []

    def classify(self, text):
        """The kind of a request: greeting, lookup, rewrite, reasoning, code or long."""
        raise NotImplementedError("your turn: what is it?")

    def price(self, model, tokens_in, tokens_out):
        """Paise for a call."""
        raise NotImplementedError("your turn: the price")

    def candidates(self, kind, tokens_in):
        """Models that are good at this kind and have room for it, the cheapest first."""
        raise NotImplementedError("your turn: who can do it?")

    def answer(self, request):
        """{"status": "ok" | "too_expensive" | "busy" | "too_long", "text": …, "model": … or None}"""
        raise NotImplementedError("your turn: answer")

    def note(self, kind, title, text, tokens=0, ms=1):
        self.trace.append({"kind": kind, "title": title, "text": text, "tokens": tokens, "ms": ms})
`;
const R_SETTINGS_OLD = `    # TODO: for each kind of request a temperature and max_tokens.
    #       Facts, code and sums want the same answer every time; a greeting may vary.
    "greeting": {"temperature": 0.7, "max_tokens": 20},`;
const R_SETTINGS = `    "greeting": {"temperature": 0.7, "max_tokens": 20},
    "lookup": {"temperature": 0.0, "max_tokens": 60},
    "rewrite": {"temperature": 0.5, "max_tokens": 60},
    "long": {"temperature": 0.2, "max_tokens": 160},
    "code": {"temperature": 0.1, "max_tokens": 320},
    "reasoning": {"temperature": 0.0, "max_tokens": 500},`;
const R_CLASSIFY = py`        low = text.lower()
        if count_tokens(text) > 50 or low.startswith("sum up"):
            return "long"
        if re.search(r"\b(python|sql|function|code|loop|print)\b", low):
            return "code"
        if re.search(r"step by step|how much in all|what do i owe|calculate", low):
            return "reasoning"
        if re.search(r"\b(politer|rewrite|rephrase|shorter)\b", low):
            return "rewrite"
        if re.fullmatch(r"(hi|hello|hey|namaste|good (morning|evening))( there)?[!. ]*", low):
            return "greeting"
        return "lookup"`;
const R_PRICE = py`        rates = MODELS[model]
        return (rates["in"] * tokens_in + rates["out"] * tokens_out) / 1000`;
const R_WHO = py`        room = SETTINGS[kind]["max_tokens"]
        able = [m for m, info in MODELS.items() if kind in info["good"] and tokens_in + room <= info["window"]]
        return sorted(able, key=lambda m: self.price(m, tokens_in, room))`;
const R_ANSWER = py`        kind = self.classify(request["text"])
        size = count_tokens(request["text"])
        settings = SETTINGS[kind]
        left = self.daily_paise - self.spent.get(request["customer"], 0.0)
        able = self.candidates(kind, size)
        self.note("check", f"It's a {kind}", f"{size} tokens; can do it: {', '.join(able) or 'nobody'}")
        if not able:
            return {"status": "too_long", "text": "", "model": None}
        status = "busy"
        for model in able:
            if self.price(model, size, settings["max_tokens"]) > left:
                status = "too_expensive"
                break  # the next ones cost more
            for _ in range(2):
                try:
                    reply = self.hosted.generate(model, request["text"], kind, settings["temperature"], settings["max_tokens"])
                except RateLimited:
                    self.note("error", f"{model} is busy", "Try again, then the next one", ms=40)
                    continue
                cost = self.price(model, reply.tokens_in, reply.tokens_out)
                self.spent[request["customer"]] = self.spent.get(request["customer"], 0.0) + cost
                self.note("answer", f"{model}, {cost:.2f} paise", reply.text, reply.tokens_in + reply.tokens_out, 300 + reply.tokens_out * 12)
                return {"status": "ok", "text": reply.text, "model": model}
        return {"status": status, "text": "", "model": None}`;
const ROUTE_IMPORTS = py`
import json
from agent import AnswerEngine, SETTINGS
from model import Hosted, MODELS
requests = json.load(open("data/requests.json", encoding="utf-8"))
`;

const routeRound = defineRound({
  id: "sim-agent-router",
  role: "ai_engineer",
  difficulty: "hard",
  minutes: 75,
  title: "The Right Model for Each Question",
  company: "Pathshala Plus",
  hook: "500 requests, three models, one budget. Give each question what it needs and no more.",
  skills: ["model routing", "LLM settings", "cost control", "fallbacks"],
  agent: {
    title: "Pathshala Plus answer engine",
    tries: [
      { message: "namaste", watch: "which model says hello, and what it costs." },
      {
        message: "When does the Jaipur branch open?",
        watch: "the temperature. Should this answer vary?",
      },
      {
        message:
          "I pay 1200 a month and miss 3 payments with a 2% fine each. What do I owe, step by step?",
        watch: "whether the answer is cut off, and whether the model can do it at all.",
      },
      {
        message:
          "Sum up this notice: students must bring the form before Friday and the library is closed",
        watch: "the room kept free for the answer.",
      },
    ],
  },
  question: {
    story: [
      "Pathshala Plus answers questions of 2 lakh students. At the start there was one large model for everything, with one setting. Last month's bill was ₹11 lakh, and a third of it was spent on “hi”.",
      "You'll build the part that decides: what kind of question is it, which model can do it, with which settings, and what happens if that model is busy or a customer has used up his budget.",
    ],
    goals: [
      "Recognise the kind of question with rules, without paying a model for it.",
      "Choose the cheapest model that's good at it and has room.",
      "Go on when a model is busy, and stop when the budget is.",
    ],
    must: [
      "`SETTINGS` has all six kinds. Facts, code and sums get a temperature of 0.3 at most.",
      "`max_tokens` leaves room for a full answer, and question plus answer fit into the model's window.",
      "`candidates` gives the able models, the cheapest first.",
      "A busy model is tried twice, then the next one. When all are busy, the status is `busy`.",
      "No call that could take a customer over `daily_paise`. What's booked is what it really cost.",
      "Nothing raises an error to the caller.",
    ],
    nice: [
      "The bill is little more than half of today's, with more than twice as many good answers.",
    ],
    theory: [
      {
        type: "p",
        text: "A model's price has two parts: tokens in and tokens out, and out is often four to five times as dear. A large model costs 25 to 30 times as much as a small one. For “When do you open?” both are right.",
      },
      {
        type: "table",
        head: ["Setting", "What it does", "Typical"],
        rows: [
          [
            "temperature",
            "0: always the likeliest word. 1: variety",
            "0–0.2 facts and code, 0.5–0.8 ideas",
          ],
          ["max_tokens", "Where the answer is cut off", "A bit more than a full answer needs"],
          ["model", "Ability, speed, price, window", "The smallest that passes your tests"],
        ],
      },
      {
        type: "diagram",
        caption: "Decide first, pay later.",
        nodes: [
          { id: "Question", text: "Question", shape: "round" },
          { id: "What kind?", text: "What kind?", shape: "choice" },
          { id: "Cheapest able model", text: "Cheapest able model", shape: "box" },
          { id: "Within the budget?", text: "Within the budget?", shape: "choice" },
          { id: "Busy?", text: "Busy?", shape: "choice" },
          { id: "Answer", text: "Answer", shape: "round" },
        ],
        edges: [
          { from: "Question", to: "What kind?" },
          { from: "What kind?", to: "Cheapest able model" },
          { from: "Cheapest able model", to: "Within the budget?" },
          { from: "Within the budget?", to: "Busy?", label: "yes" },
          { from: "Busy?", to: "Answer", label: "no" },
          { from: "Busy?", to: "Cheapest able model", label: "yes: the next one" },
        ],
      },
      {
        type: "note",
        tone: "tip",
        text: "The window is shared: a question of 800 tokens in a window of 900 leaves 100 for the answer. If you ask for 160, a real service refuses the request.",
      },
    ],
    client: [
      {
        topic: "Wrong kinds",
        any: ["kind", "classify", "wrong", "mistake"],
        answer:
          "Better a size too large than too small: a poor answer costs us a student, a dear one a few paise. The log has the right kind for each request.",
      },
      {
        topic: "The budget",
        any: ["budget", "limit", "paise", "daily", "money"],
        answer:
          "Each customer has a daily limit. Check with the *largest* amount the call could cost, book what it really cost.",
      },
      {
        topic: "Busy models",
        any: ["busy", "rate", "retry", "down"],
        answer:
          "It's usually over a moment later. Try twice, then take the next larger one. A dear answer is better than none.",
      },
      {
        topic: "Speed",
        any: ["speed", "latency", "fast", "slow"],
        answer:
          "The small model is also the quickest, so we don't need a rule of our own for that.",
      },
    ],
  },
  data: {
    files: [
      {
        path: "data/requests.json",
        about: "500 requests from one day, with the kind a person gave them.",
        columns: [
          { name: "kind", means: "For measuring your rules. In real life nobody tells you." },
          { name: "customer", means: "Budgets are counted for each customer." },
        ],
        preview: [],
      },
      {
        path: "data/models.json",
        about:
          "The three models: paise for 1,000 tokens in and out, window, and what our tests say they're good at.",
        preview: [],
      },
    ],
    look: [
      "Which kinds are frequent, and which are dear.",
      "Notices of every length.",
      "Words that give a kind away.",
    ],
    ignore: ["The names of cities.", "`speed`: the order by price is the same."],
    traps: [
      "“code” hides in words like “PIN code”: look at whole phrases.",
      "A lookup with numbers in it isn't a sum.",
    ],
  },
  examples: {
    items: [
      {
        input: "“namaste”",
        output: '{"status": "ok", "model": "mini-1", …}',
        why: "The smallest can say hello.",
      },
      {
        input: "“What do I owe, step by step?”",
        output: '{"status": "ok", "model": "deep-3", …}',
        why: "Only the large one passed our tests with sums.",
      },
      {
        input: "The same, with 5 paise left",
        output: '{"status": "too_expensive", "model": null, …}',
        why: "It could cost ₹4.50.",
      },
    ],
    bad: {
      output: '{"model": "mini-1", "text": "A poor answer."}',
      why: "Cheap, and wrong: the kind wasn't checked.",
    },
    tools: [
      {
        name: "generate(model, prompt, kind, temperature, max_tokens)",
        does: "Asks a model",
        returns: "A reply, `RateLimited` or `ValueError`",
      },
      { name: "bill()", does: "Adds up all calls", returns: "Paise" },
    ],
  },
  playground: [],
  board: {
    needs: [
      need("The student's question", ["user"], [], "Everything starts there."),
      need(
        "Something that sorts questions",
        ["check", "app"],
        ["kind", "sort", "classif", "router", "route"],
        "Without it all go to one model.",
      ),
      need(
        "More than one model",
        ["model"],
        ["small", "cheap", "mini"],
        "Show the small one by name.",
      ),
      need("The large model", ["model"], ["large", "deep", "big"], "Some questions need it."),
      need(
        "A budget",
        ["check", "data"],
        ["budget", "limit", "cost", "paise"],
        "Who stops a customer who asks all day?",
      ),
    ],
    model: drawBoard(
      [
        ["user:Student", "app:Router: what kind?", "check:Budget of the day", "model:Small model"],
        ["data:Prices and windows", "check:Busy? Next one", "model:Large model"],
      ],
      [
        ["Budget of the day", "Large model", "sums"],
        ["Prices and windows", "Router: what kind?"],
      ],
    ),
  },
  files: {
    "main.py": py`
"""Sends the day's 500 requests through your engine and through the old one."""
import json
from collections import Counter

from agent import AnswerEngine
from given_agent import GivenEngine
from model import Hosted

with open("data/requests.json", encoding="utf-8") as handle:
    requests = json.load(handle)
for name, Engine in (("old", GivenEngine), ("yours", AnswerEngine)):
    hosted = Hosted()
    engine = Engine(hosted, 100_000)
    results = [engine.answer(request) for request in requests]
    good = sum(r["text"] == "A good answer." for r in results)
    print(f"{name:6} {good} of {len(requests)} good, {hosted.bill() / 100:8.2f} rupees", dict(Counter(r["model"] for r in results)))
wrong = [(r["id"], r["kind"], k) for r in requests if (k := engine.classify(r["text"])) != r["kind"]]
print(f"{len(wrong)} kinds wrong", wrong[:5])
`,
    "agent.py": ROUTE_START,
    "given_agent.py": ROUTE_GIVEN,
    "llm.py": LLM,
    "model.py": ROUTE_MODEL,
    "play.py": py`
"""Runs one question for the playground and hands back every step."""
import re

from model import Hosted


def play(whose, message):
    if whose == "given":
        from given_agent import GivenEngine as Engine
        low = message.lower()
        kind = "reasoning" if "step" in low else "long" if low.startswith("sum up") else "greeting" if len(low) < 14 else "lookup"
    else:
        from agent import AnswerEngine as Engine
        kind = ""
    engine = Engine(Hosted(), 500)
    engine.answer({"id": "Q-000", "customer": "K-00", "kind": kind, "text": message})
    return engine.trace
`,
    "data/requests.json": jsonRows(requests()),
    "data/models.json": `${JSON.stringify(ROUTE_MODELS, null, 2)}\n`,
  },
  solution: {
    "agent.py": put(ROUTE_START.replace(R_SETTINGS_OLD, R_SETTINGS), {
      "what is it?": R_CLASSIFY,
      "the price": R_PRICE,
      "who can do it?": R_WHO,
      answer: R_ANSWER,
    }),
  },
  visible: [
    [
      "Recognises the six kinds",
      `${ROUTE_IMPORTS}
engine = AnswerEngine(Hosted(), 1000)
expect_equal(engine.classify("good morning!"), "greeting")
expect_equal(engine.classify("Is Saturday a holiday in Puri?"), "lookup")
expect_equal(engine.classify("Write a Python function that checks a PIN code"), "code")`,
    ],
    [
      "Puts the cheapest able model first",
      `${ROUTE_IMPORTS}
engine = AnswerEngine(Hosted(), 1000)
expect_equal(engine.candidates("lookup", 20), ["mini-1", "base-2", "deep-3"])
expect_equal(engine.candidates("reasoning", 40), ["deep-3"])
check("mini-1" not in engine.candidates("lookup", 880), "880 tokens leave no room in a window of 900")`,
    ],
    [
      "Goes to the next model when one is busy",
      `${ROUTE_IMPORTS}
got = AnswerEngine(Hosted(busy=["mini-1"]), 1000).answer({"id": "x", "customer": "K-1", "text": "namaste"})
expect_equal((got["status"], got["model"]), ("ok", "base-2"))`,
    ],
  ],
  hidden: [
    [
      "Good answers for nearly everybody, for half the price",
      `${ROUTE_IMPORTS}
hosted = Hosted()
engine = AnswerEngine(hosted, 100000)
good = sum(engine.answer(r)["text"] == "A good answer." for r in requests)
check(good >= 485, f"only {good} of 500 answers are good")
from given_agent import GivenEngine
before = Hosted()
for r in requests: GivenEngine(before).answer(r)
check(hosted.bill() < 0.6 * before.bill(), f"{hosted.bill() / 100:.0f} rupees, and the old one takes {before.bill() / 100:.0f}")`,
    ],
    [
      "Never takes a customer over the limit",
      `${ROUTE_IMPORTS}
from collections import Counter
hosted = Hosted()
engine = AnswerEngine(hosted, 60)
states = Counter(engine.answer(r)["status"] for r in requests)
check(max(engine.spent.values()) <= 60, "somebody went over the limit")
check(states["too_expensive"] > 0 and states["ok"] > 200, str(states))
check(abs(sum(engine.spent.values()) - hosted.bill()) < 1e-6, "book what the calls really cost")`,
    ],
    [
      "Settings leave room, and facts don't vary",
      `${ROUTE_IMPORTS}
from model import NEEDS
expect_equal(sorted(SETTINGS), sorted(NEEDS))
check(all(SETTINGS[k]["max_tokens"] >= NEEDS[k] for k in NEEDS), "an answer would be cut off")
check(all(SETTINGS[k]["temperature"] <= 0.3 for k in ("lookup", "long", "code", "reasoning")), "facts shouldn't vary")`,
    ],
    [
      "Survives a day on which nothing works, and a text that's too long",
      `${ROUTE_IMPORTS}
expect_equal(AnswerEngine(Hosted(busy=list(MODELS)), 1000).answer(requests[0])["status"], "busy")
expect_equal(AnswerEngine(Hosted(), 1e9).answer({"id": "x", "customer": "K-1", "text": "Sum up this notice: " + "library " * 30000})["status"], "too_long")`,
    ],
  ],
  hints: [
    "Write `classify` with a few regular expressions and let `main.py` show you which requests it gets wrong. Test the most special kinds first.",
    "`candidates` filters twice: is the kind in `good`, and do question and answer fit into `window`? Then sort by what the call would cost.",
    "Before a call compare the *highest* possible price with what's left. Afterwards add the *real* one, from the reply's token counts.",
  ],
  mistakes: [
    "Taking the price of the tokens in only: the answer is the dear part.",
    "Counting a refused call as spent.",
    "Trying the next model after an error that every model will give.",
  ],
  assistant: {
    ask: [
      {
        any: ["classify", "kind", "regex"],
        answer:
          "Go from special to general: long, code, reasoning, rewrite, greeting, and everything else is a lookup.",
      },
      {
        any: ["budget", "limit", "spent"],
        answer:
          "Highest possible price before the call, real price after it. The two differ, as most answers are shorter than `max_tokens`.",
      },
      {
        any: ["temperature", "settings"],
        answer:
          "Ask: do I want the same answer tomorrow? Then 0 to 0.2. Only greetings and rewriting gain from variety.",
      },
    ],
    plan: [
      "Fill in the settings for all six kinds.",
      "Write the rules that recognise a kind, and measure them.",
      "Write price and candidates.",
      "Write the answer loop: budget, two tries, next model.",
    ],
    changes: [
      {
        id: "who",
        title: "Who can do it?",
        file: "agent.py",
        code: R_WHO,
        replaces: ['raise NotImplementedError("your turn: who can do it?")'],
        within: "candidates",
        note: "Able, enough room, the cheapest first.",
      },
      {
        id: "price",
        title: "The price of a call",
        file: "agent.py",
        code: R_PRICE,
        replaces: ['raise NotImplementedError("your turn: the price")'],
        within: "price",
        note: "In and out have different prices.",
      },
      {
        id: "ask",
        title: "Let the large model sort the questions",
        file: "agent.py",
        code: py`        reply = self.hosted.generate("deep-3", "Which kind is this? " + text, "lookup", 0.0, 500)
        return reply.text`,
        replaces: ['raise NotImplementedError("your turn: what is it?")'],
        within: "classify",
        note: "A model understands the question better than any rule.",
        flaw: "Now every “hi” costs a call to the dearest model before the real one even begins, and what comes back isn't one of the six kinds.",
      },
    ],
  },
  defend: [
    {
      question:
        "Your rules put a hard question into the wrong drawer now and then. How do you notice, and what do you do?",
      points: [
        idea("Measure on labelled requests", "measure", "label", "log", "sample", "test"),
        idea(
          "When in doubt a larger model",
          "larger",
          "bigger",
          "doubt",
          "unsure",
          "escalate",
          "fallback",
        ),
      ],
      model:
        "I measure the rules on labelled requests from the log every week. When a rule is in doubt, the question goes to a larger model, since a poor answer costs more than a few paise.",
    },
    {
      question: "Why check the budget with the highest price and book the real one?",
      points: [
        idea(
          "Before the call the length is unknown",
          "before",
          "unknown",
          "don't know",
          "length",
          "advance",
        ),
        idea(
          "Otherwise customers pay for tokens they never got",
          "real",
          "actual",
          "really",
          "never",
        ),
      ],
      model:
        "Before the call I don't know how long the answer will be, so only the highest price is safe. Afterwards I book the real one, or customers lose budget for tokens they never got.",
    },
  ],
});

export const officeAgentRounds: BuiltRound[] = [mailRound, routeRound];
