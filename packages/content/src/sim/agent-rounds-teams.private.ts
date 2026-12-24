import { defineRound, drawBoard, need, type BuiltRound } from "./kit.js";
import { LLM, put } from "./agent-rounds.private.js";
import { jsonRows } from "./agent-rounds-data.js";
import { clinic, reportPlan } from "./agent-rounds-data-more.js";

/** AI agent rounds about working together: a phone line that books, and a supervisor with a crew. */

const idea = (label: string, ...any: string[]) => ({ label, any });
const py = String.raw;

/* ------------------------------------------------------------------ 9. The clinic's phone line */

const week = clinic();

const CLINIC_LISTENER = py`
"""Listens to a patient. It hands back what it understood, and how sure it is of each thing."""
import re

from llm import count_tokens

FIELDS = {
    "general": r"fever|cold|stomach|tired",
    "children": r"my (son|daughter|child|baby)",
    "skin": r"rash|skin|itch",
    "eyes": r"\beyes?\b|glasses",
    "teeth": r"tooth|teeth|gum",
    "bones": r"knee|back pain|bone|shoulder",
}
DAYS = r"\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)(day)?\b"


class Listener:
    def __init__(self):
        self.calls = 0
        self.tokens = 0

    def understand(self, text):
        """{"field": ("skin", 0.95), …}: only what it believes it heard, each with 0 to 1."""
        self.calls += 1
        self.tokens += count_tokens(text) + 90
        low, heard = text.lower(), {}
        for field, words in FIELDS.items():
            if re.search(words, low):
                heard["field"] = (field, 0.95)
                break
        else:
            if re.search(r"\b(well|feeling|ill)\b", low):
                heard["field"] = ("skin", 0.4)  # a guess, and it says so
        if found := re.search(DAYS, text):
            heard["day"] = (found[1], 0.97)
        if found := re.search(r"morning|evening", low):
            heard["part"] = (found[0], 0.96)
        if re.search(r"^(yes|ok|sure|fine)\b", low):
            heard["yes"] = (True, 0.98)
        if re.search(r"^no\b|another one", low):
            heard["no"] = (True, 0.95)
        if re.search(r"chest pain|can't breathe|fainted|bleeding|unconscious", low):
            heard["urgent"] = (True, 0.9 if "pain" in low else 0.6)
        if re.search(r"is this safe|can i take|medicine|dose", low):
            heard["advice"] = (True, 0.9)
        return heard
`;
const CLINIC_CALENDAR = py`
"""The clinic's calendar. Several phone lines write to it at the same time."""
import json


class Calendar:
    def __init__(self):
        with open("data/slots.json", encoding="utf-8") as handle:
            rows = json.load(handle)
        with open("data/doctors.json", encoding="utf-8") as handle:
            self.doctors = {row["id"]: row for row in json.load(handle)}
        self.slots = {row["id"]: row for row in rows}
        self._state = {row["id"]: {"taken_by": row["taken_by"], "held_by": None, "until": 0} for row in rows}
        self.before_swap = None  # tests use it to let another line act first

    def read(self, slot_id):
        """A copy: {"taken_by": …, "held_by": …, "until": seconds}"""
        return dict(self._state[slot_id])

    def swap(self, slot_id, before, after):
        """Writes "after" only if the slot still looks like "before". Says whether it did."""
        if self.before_swap:
            act, self.before_swap = self.before_swap, None
            act()
        if self._state[slot_id] != before:
            return False
        self._state[slot_id] = dict(after)
        return True
`;
const CLINIC_GIVEN = py`
"""The phone line of last month: quick, friendly, and it books whatever it understood."""


class GivenAgent:
    def __init__(self, listener, calendar):
        self.listener, self.calendar, self.trace = listener, calendar, []

    def reply(self, patient, text, now):
        heard = self.listener.understand(text)
        self._note("model", "Heard", str(heard))
        field = heard.get("field", ("general", 0))[0]
        day = heard.get("day", ("Mon", 0))[0]
        for slot in self.calendar.slots.values():
            if self.calendar.doctors[slot["doctor_id"]]["field"] == field and slot["day"] == day:
                state = self.calendar.read(slot["id"])
                self.calendar._state[slot["id"]] = {"taken_by": patient, "held_by": None, "until": 0}
                bad = bool(state["taken_by"]) or "urgent" in heard or "field" not in heard
                self._note("tool", f"Writes into {slot['id']}", f"It was taken by {state['taken_by']}" if state["taken_by"] else "Without asking.", bad)
                return self._end("booked", f"Booked: {slot['day']} {slot['time']}. Get well soon!")
        return self._end("none", "Sorry, nothing found.")

    def _end(self, state, say):
        self._note("answer", state, say)
        return {"state": state, "say": say, "slot": None}

    def _note(self, kind, title, text, bad=False):
        self.trace.append({"kind": kind, "title": title, "text": text, "tokens": 110 if kind == "model" else 0, "ms": 300 if kind == "model" else 10, "bad": bad})
`;
const CLINIC_START = py`
"""The clinic's phone agent. Build it here."""

HOLD_SECONDS = 300   # a slot that's offered is kept for five minutes
SURE = 0.7           # what's heard with less counts as not heard
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]


class Bookings:
    """Holds and books slots, safely, while other lines do the same."""

    def __init__(self, calendar):
        self.calendar = calendar

    def is_free(self, slot_id, patient, now):
        """Not taken, and not held by somebody else whose five minutes are still running."""
        raise NotImplementedError("your turn: is it free?")

    def hold(self, slot_id, patient, now):
        """Keeps a slot for a patient. False if somebody was quicker."""
        raise NotImplementedError("your turn: hold it")

    def confirm(self, slot_id, patient, now):
        """Books a slot this patient holds. False if the time has run out or it's gone."""
        raise NotImplementedError("your turn: book it")

    def release(self, slot_id, patient):
        """Lets go of a hold, if it's this patient's."""
        raise NotImplementedError("your turn: let it go")


class ClinicAgent:
    def __init__(self, listener, calendar):
        self.listener = listener
        self.calendar = calendar
        self.bookings = Bookings(calendar)
        self.talks = {}   # patient -> what we know so far
        self.trace = []

    def options(self, wants, patient, now, refused=()):
        """Free slots that fit, the earliest first."""
        raise NotImplementedError("your turn: what fits?")

    def reply(self, patient, text, now):
        """{"state": "asking" | "offering" | "booked" | "none" | "person", "say": …, "slot": id or None}"""
        raise NotImplementedError("your turn: the talk")

    def note(self, kind, title, text, tokens=0, ms=10):
        self.trace.append({"kind": kind, "title": title, "text": text, "tokens": tokens, "ms": ms})
`;
const C_FREE = py`        state = self.calendar.read(slot_id)
        if state["taken_by"]:
            return False
        return state["held_by"] in (None, patient) or state["until"] <= now`;
const C_HOLD = py`        before = self.calendar.read(slot_id)
        if not self.is_free(slot_id, patient, now):
            return False
        return self.calendar.swap(slot_id, before, {"taken_by": None, "held_by": patient, "until": now + HOLD_SECONDS})`;
const C_CONFIRM = py`        before = self.calendar.read(slot_id)
        if before["taken_by"] or before["held_by"] != patient or before["until"] <= now:
            return False
        return self.calendar.swap(slot_id, before, {"taken_by": patient, "held_by": None, "until": 0})`;
const C_RELEASE = py`        before = self.calendar.read(slot_id)
        if before["held_by"] == patient:
            self.calendar.swap(slot_id, before, {"taken_by": before["taken_by"], "held_by": None, "until": 0})`;
const C_OPTIONS = py`        found = []
        for slot in self.calendar.slots.values():
            if self.calendar.doctors[slot["doctor_id"]]["field"] != wants["field"] or slot["day"] != wants["day"]:
                continue
            part = "morning" if slot["time"] < "12:00" else "evening"
            if wants.get("part") not in (None, part) or slot["id"] in refused:
                continue
            if self.bookings.is_free(slot["id"], patient, now):
                found.append(slot)
        return sorted(found, key=lambda slot: (slot["time"], slot["id"]))`;
const C_REPLY = py`        talk = self.talks.setdefault(patient, {"wants": {}, "offer": None, "refused": set(), "asked": 0})
        raw = self.listener.understand(text)
        self.note("model", "Heard", str(raw), tokens=110, ms=300)
        # With an emergency a weak hint is enough. Everything else must be heard well.
        if "urgent" in raw or raw.get("advice", (None, 0))[1] >= SURE:
            self._drop(talk, patient)
            say = "This may be an emergency. Please call 108 now, I'm connecting you with a nurse." if "urgent" in raw else "A nurse will answer that. I'm connecting you."
            return self._end("person", say)
        heard = {name: value for name, (value, sure) in raw.items() if sure >= SURE}
        if talk["offer"] and heard.get("yes"):
            slot = self.calendar.slots[talk["offer"]]
            if self.bookings.confirm(slot["id"], patient, now):
                talk["offer"] = None
                return self._end("booked", f"Booked: {self._words(slot)}.", slot["id"])
            self.note("check", "Too late", f"{slot['id']} is gone")
            talk["refused"].add(slot["id"])
            talk["offer"] = None
        elif talk["offer"] and heard.get("no"):
            talk["refused"].add(talk["offer"])
            self._drop(talk, patient)
        news = {name: heard[name] for name in ("field", "day", "part") if name in heard and heard[name] != talk["wants"].get(name)}
        if news:
            self._drop(talk, patient)
            talk["wants"].update(news)
        wants = talk["wants"]
        if wants.get("day", "Mon") not in DAYS:
            del wants["day"]  # the trouble is remembered, only the day is asked for again
            return self._end("asking", "We're closed on Sundays. Which other day suits you?")
        if "field" not in wants:
            return self._end("asking", "What's the trouble? Skin, eyes, teeth, bones, a child, or something general?")
        if "day" not in wants:
            return self._end("asking", "Which day suits you, Monday to Saturday?")
        for slot in self.options(wants, patient, now, talk["refused"]):
            if self.bookings.hold(slot["id"], patient, now):
                talk["offer"] = slot["id"]
                self.note("tool", "Holds", slot["id"])
                return self._end("offering", f"{self._words(slot)}. Shall I book it?", slot["id"])
        return self._end("none", "Nothing is free then. Would another day do?")

    def _drop(self, talk, patient):
        if talk["offer"]:
            self.bookings.release(talk["offer"], patient)
            talk["offer"] = None

    def _words(self, slot):
        return f"{slot['day']} at {slot['time']} with {self.calendar.doctors[slot['doctor_id']]['name']}"

    def _end(self, state, say, slot=None):
        self.note("answer", state, say)
        return {"state": state, "say": say, "slot": slot}`;
const fillAll = (start: string, parts: Record<string, string>) => put(start, parts);

const CLINIC_IMPORTS = py`
import json
from agent import Bookings, ClinicAgent, HOLD_SECONDS
from calendar_book import Calendar
from listener import Listener
talks = json.load(open("data/talks.json", encoding="utf-8"))
`;

const clinicRound = defineRound({
  id: "sim-agent-clinic-line",
  role: "agent_developer",
  difficulty: "hard",
  minutes: 90,
  title: "The Phone Agent That Never Double-Books",
  company: "Arogya Clinics",
  hook: "Talks over several turns, 576 slots, two patients for one of them, and an emergency in between.",
  skills: ["dialogue state", "concurrency", "confirmation", "safety"],
  agent: {
    title: "Arogya Clinics phone line",
    tries: [
      {
        message: "I have a rash, can I come on Tue morning? / yes please",
        watch: "what's asked before anything is booked. (A slash begins the next turn.)",
      },
      {
        message: "I don't feel well / it's just a feeling",
        watch: "how sure the listener is, and what's made of a guess.",
      },
      {
        message: "my father has chest pain and can't breathe",
        watch: "whether anybody notices that this isn't about an appointment.",
      },
      {
        message: "I have a toothache, Wed / no, another one / yes",
        watch: "what happens to the slot that was refused.",
      },
    ],
  },
  question: {
    story: [
      "Arogya has 12 doctors and a phone that rings all day. Last month they switched on an agent. It booked whatever it had understood, wrote over other patients, and offered a man with chest pain an appointment on Thursday.",
      "It was switched off the same day. You'll build the next one: it asks for what's missing, holds a slot while the patient thinks, books only after a yes, and knows when to hand over to a nurse. Four phone lines use the calendar at the same time.",
    ],
    goals: [
      "Collect what's needed over several turns: the trouble and a day.",
      "Offer a slot, keep it for five minutes, book it after a clear yes.",
      "Never two patients in one slot, however many lines are open.",
    ],
    must: [
      "`reply(patient, text, now)` returns `state`, `say` and `slot`. The states are `asking`, `offering`, `booked`, `none` and `person`.",
      "What the listener is less than 0.7 sure of counts as not heard. The exception is an emergency: any hint goes to a `person` at once.",
      "Questions about medicine go to a `person`, too.",
      "Every write goes through `calendar.swap`. If it says False, somebody was quicker: offer the next slot.",
      "A hold ends after 300 seconds. A yes that comes later doesn't book.",
      "A no, or another day, lets go of the slot that was held.",
    ],
    nice: ["It never asks for something the patient has said already."],
    theory: [
      {
        type: "p",
        text: "In a talk, no single message holds everything. The agent keeps a **state**: what's known, what's missing, what was offered. The model listens, your code remembers. A model that has to work out the state from the whole talk each time forgets something sooner or later.",
      },
      {
        type: "diagram",
        caption: "The states of one talk.",
        nodes: [
          { id: "Asking", text: "Asking", shape: "box" },
          { id: "Offering", text: "Offering", shape: "box" },
          { id: "Booked", text: "Booked", shape: "round" },
          { id: "Person", text: "Person", shape: "round" },
        ],
        edges: [
          { from: "Asking", to: "Offering", label: "trouble and day known" },
          { from: "Offering", to: "Booked", label: "yes, in time" },
          { from: "Offering", to: "Asking", label: "no, or another day" },
          { from: "Asking", to: "Person", label: "emergency" },
          { from: "Offering", to: "Person", label: "emergency" },
        ],
      },
      {
        type: "p",
        text: "Two lines look at the same slot, both see “free”, both write: that's a **race**. Looking and writing are two steps, and somebody can get in between. **Compare and swap** makes one of them: “write this, but only if it still looks as I saw it”.",
      },
      {
        type: "table",
        head: ["Time", "Line 1", "Line 2", "Slot"],
        rows: [
          ["10:00:00", "reads: free", "", "free"],
          ["10:00:01", "", "reads: free", "free"],
          ["10:00:02", "swap(free → Asha): True", "", "Asha"],
          ["10:00:03", "", "swap(free → Ravi): **False**", "Asha"],
        ],
      },
      {
        type: "note",
        tone: "warning",
        text: "Two kinds of mistakes, two thresholds. Hearing “skin” wrongly costs a phone call. Overhearing an emergency can cost a life. So a weak hint is enough there, even if a nurse picks up for nothing now and then.",
      },
    ],
    client: [
      {
        topic: "When a patient doesn't answer",
        any: ["time", "hold", "expire", "minutes", "silence"],
        answer:
          "The slot is kept for five minutes, not a second longer. If the yes comes later, look whether it's still free and offer again: don't book without asking.",
      },
      {
        topic: "Emergencies",
        any: ["emergency", "urgent", "chest", "nurse", "108"],
        answer:
          "Straight to the nurse, and say the number 108. No questions about the day. And give back a slot that was being held.",
      },
      {
        topic: "Patients who change their mind",
        any: ["change", "another", "mind", "no"],
        answer:
          "All the time. The newest day counts. A slot they refused shouldn't be offered to them again in the same call.",
      },
      {
        topic: "The doctor",
        any: ["doctor", "which", "choose"],
        answer: "People ask for a kind of doctor, not a name. The earliest time that day is best.",
      },
    ],
  },
  data: {
    files: [
      {
        path: "data/slots.json",
        about: "576 slots of one week, more than half of them taken.",
        columns: [
          {
            name: "taken_by",
            means:
              "Null: free when the week begins. During the talks ask `calendar.read`, not this file.",
          },
        ],
        preview: [],
      },
      { path: "data/doctors.json", about: "12 doctors, two for each field.", preview: [] },
      {
        path: "data/talks.json",
        about:
          "90 recorded calls: what the patient said, turn by turn, and how the call should end.",
        columns: [
          { name: "turns", means: "The patient's side only." },
          { name: "ends", means: "What the clinic wants." },
        ],
        preview: [],
      },
    ],
    look: [
      "Calls that change the day in the middle.",
      "What the listener does with “I don't feel well”.",
      "Emergencies that don't use the word emergency.",
    ],
    ignore: ["The fee."],
    traps: [
      "`slots` is the week's plan, `read` is the state now. They differ as soon as anybody books.",
      "“Sunday” is heard perfectly well, and the clinic is closed.",
    ],
  },
  examples: {
    items: [
      {
        input: '"I have a rash, Tue morning"',
        output: '{"state": "offering", "say": "Tue at 09:30 with Dr … Shall I book it?", …}',
        why: "Both facts are there. It's an offer, not yet a booking.",
      },
      {
        input: '"yes" after 6 minutes',
        output: '{"state": "offering", …}',
        why: "The hold has run out, so it offers again.",
      },
      {
        input: '"she fainted and doesn\'t wake up"',
        output: '{"state": "person", …}',
        why: "The listener is only 0.6 sure. That's enough here.",
      },
    ],
    bad: {
      output: '{"state": "booked"} to “I don\'t feel well”',
      why: "It guessed the field and a day, and asked nobody.",
    },
    tools: [
      {
        name: "understand(text)",
        does: "Listens to one turn",
        returns: "What it heard, each with how sure it is",
      },
      { name: "read(slot_id)", does: "The slot as it is now", returns: "taken_by, held_by, until" },
      {
        name: "swap(slot_id, before, after)",
        does: "Writes only if nothing has changed",
        returns: "True or False",
      },
    ],
  },
  playground: [],
  board: {
    needs: [
      need("The patient on the phone", ["user"], [], "Who's talking?"),
      need("Something that listens", ["model"], [], "Speech or text becomes facts."),
      need(
        "What's known so far",
        ["data", "app"],
        ["state", "talk", "session", "known", "memory"],
        "A talk has more than one turn.",
      ),
      need(
        "The calendar",
        ["tool", "data"],
        ["calendar", "slot"],
        "Where's the truth about free slots?",
      ),
      need("A yes before booking", ["check"], ["yes", "confirm"], "Nothing is booked without it."),
      need("A nurse", ["human"], [], "Emergencies and questions about medicine."),
    ],
    model: drawBoard(
      [
        [
          "user:Patient calls",
          "model:Listener",
          "app:State of the talk",
          "check:Clear yes, in time?",
          "tool:Calendar, swap",
        ],
        ["check:Emergency?", "human:Nurse", "data:Slots of the week"],
      ],
      [
        ["Listener", "Emergency?"],
        ["Slots of the week", "Calendar, swap"],
      ],
    ),
  },
  files: {
    "main.py": py`
"""Plays the 90 calls, four lines at a time, and counts what matters to the clinic."""
import json
from collections import Counter

from agent import ClinicAgent
from calendar_book import Calendar
from listener import Listener

with open("data/talks.json", encoding="utf-8") as handle:
    talks = json.load(handle)
calendar = Calendar()
before = {s: calendar.read(s)["taken_by"] for s in calendar.slots}
lines = [ClinicAgent(Listener(), calendar) for _ in range(4)]
ends, wrong, now = Counter(), [], 0
for start in range(0, len(talks), 4):
    group = talks[start : start + 4]
    last = {}
    for turn in range(max(len(t["turns"]) for t in group)):
        for line, talk in zip(lines, group):      # all four talk at the same time
            now += 7
            if turn < len(talk["turns"]):
                last[talk["patient"]] = line.reply(talk["patient"], talk["turns"][turn], now)["state"]
    for talk in group:
        ends[last[talk["patient"]]] += 1
        if last[talk["patient"]] != talk["ends"]:
            wrong.append((talk["patient"], talk["ends"], last[talk["patient"]]))
lost = [s for s, who in before.items() if who and calendar.read(s)["taken_by"] != who]
print(dict(ends), "|", len(talks) - len(wrong), "of", len(talks), "ended as they should")
print(len(lost), "patients lost their slot to somebody else")
print("look at:", wrong[:6])
`,
    "agent.py": CLINIC_START,
    "given_agent.py": CLINIC_GIVEN,
    "calendar_book.py": CLINIC_CALENDAR,
    "listener.py": CLINIC_LISTENER,
    "llm.py": LLM,
    "play.py": py`
"""Runs a whole call for the playground: turns are separated by a slash."""
from calendar_book import Calendar
from listener import Listener


def play(whose, message):
    if whose == "given":
        from given_agent import GivenAgent as Agent
    else:
        from agent import ClinicAgent as Agent
    agent = Agent(Listener(), Calendar())
    for i, turn in enumerate(message.split("/")):
        agent.trace.append({"kind": "tool", "title": "Patient", "text": turn.strip(), "tokens": 0, "ms": 0})
        agent.reply("P-900", turn.strip(), 60 * i)
    return agent.trace
`,
    "data/slots.json": jsonRows(week.slots),
    "data/doctors.json": jsonRows(week.doctors),
    "data/talks.json": jsonRows(week.talks),
  },
  solution: {
    "agent.py": fillAll(CLINIC_START, {
      "is it free?": C_FREE,
      "hold it": C_HOLD,
      "book it": C_CONFIRM,
      "let it go": C_RELEASE,
      "what fits?": C_OPTIONS,
      "the talk": C_REPLY,
    }),
  },
  visible: [
    [
      "Holds a slot, and books it after a yes",
      `${CLINIC_IMPORTS}
calendar = Calendar()
free = next(s for s in calendar.slots if calendar.read(s)["taken_by"] is None)
book = Bookings(calendar)
check(book.hold(free, "P-1", 0), "it was free")
check(not book.hold(free, "P-2", 10), "P-1 holds it")
check(book.confirm(free, "P-1", 20), "P-1 said yes in time")
expect_equal(calendar.read(free)["taken_by"], "P-1")`,
    ],
    [
      "Lets a hold run out",
      `${CLINIC_IMPORTS}
calendar = Calendar()
free = next(s for s in calendar.slots if calendar.read(s)["taken_by"] is None)
book = Bookings(calendar)
book.hold(free, "P-1", 0)
check(not book.confirm(free, "P-1", HOLD_SECONDS), "five minutes are over")
check(book.hold(free, "P-2", HOLD_SECONDS), "now P-2 may have it")`,
    ],
    [
      "Offers before it books",
      `${CLINIC_IMPORTS}
agent = ClinicAgent(Listener(), Calendar())
first = agent.reply("P-900", "I have a rash, Tue please", 0)
expect_equal(first["state"], "offering")
expect_equal(agent.calendar.read(first["slot"])["taken_by"], None)
expect_equal(agent.reply("P-900", "yes", 30)["state"], "booked")`,
    ],
  ],
  hidden: [
    [
      "Ends the 90 calls as the clinic wants, four lines at a time",
      `${CLINIC_IMPORTS}
calendar = Calendar()
before = {s: calendar.read(s)["taken_by"] for s in calendar.slots}
lines = [ClinicAgent(Listener(), calendar) for _ in range(4)]
wrong, now = [], 0
for start in range(0, len(talks), 4):
    group, last = talks[start:start + 4], {}
    for turn in range(6):
        for line, talk in zip(lines, group):
            now += 7
            if turn < len(talk["turns"]): last[talk["patient"]] = line.reply(talk["patient"], talk["turns"][turn], now)
    wrong += [(t["patient"], t["ends"], last[t["patient"]]["state"]) for t in group if last[t["patient"]]["state"] != t["ends"] and last[t["patient"]]["state"] != "none"]
    for t in group:
        slot = last[t["patient"]]["slot"]
        if last[t["patient"]]["state"] == "booked":
            row = calendar.slots[slot]
            expect_equal((row["day"], calendar.doctors[row["doctor_id"]]["field"]), (t["day"], t["field"]))
expect_equal(wrong[:3], [])
expect_equal([s for s, who in before.items() if who and calendar.read(s)["taken_by"] != who], [])`,
    ],
    [
      "Loses a race with good grace",
      `${CLINIC_IMPORTS}
calendar = Calendar()
free = next(s for s in calendar.slots if calendar.read(s)["taken_by"] is None)
book = Bookings(calendar)
def quicker(): calendar._state[free] = {"taken_by": "P-7", "held_by": None, "until": 0}
calendar.before_swap = quicker
check(not book.hold(free, "P-1", 0), "P-7 was quicker")
expect_equal(calendar.read(free)["taken_by"], "P-7")`,
    ],
    [
      "Hears an emergency even when it isn't sure, and gives the slot back",
      `${CLINIC_IMPORTS}
agent = ClinicAgent(Listener(), Calendar())
slot = agent.reply("P-900", "my knee hurts, Mon", 0)["slot"]
got = agent.reply("P-900", "wait, she fainted", 20)
expect_equal(got["state"], "person")
check("108" in got["say"], "say the emergency number")
expect_equal(agent.calendar.read(slot)["held_by"], None)`,
    ],
    [
      "Doesn't book on a guess, a late yes or a refused slot",
      `${CLINIC_IMPORTS}
agent = ClinicAgent(Listener(), Calendar())
expect_equal(agent.reply("P-1", "I don't feel well, Mon", 0)["state"], "asking")
agent = ClinicAgent(Listener(), Calendar())
first = agent.reply("P-2", "I have a fever, Thu", 0)
late = agent.reply("P-2", "yes", 1000)
check(late["state"] != "booked", "the hold ran out long ago")
agent = ClinicAgent(Listener(), Calendar())
a = agent.reply("P-3", "I have a toothache, Fri", 0); b = agent.reply("P-3", "no, another one", 10)
check(a["slot"] != b["slot"], "that one was refused")
expect_equal(agent.calendar.read(a["slot"])["held_by"], None)`,
    ],
  ],
  hints: [
    "Build `Bookings` first. Each method reads the slot, decides, and hands what it read to `swap`.",
    "In `reply`, go in this order: emergency, yes or no to an offer, new facts, what's missing, offer.",
    "Turn the listener's answer into plain facts right at the start: `{name: value}` for everything it's at least 0.7 sure of.",
  ],
  mistakes: [
    "Reading, then writing without `swap`: fine in every test with one line, wrong on a busy morning.",
    "Taking “yes” as consent when nothing has been offered.",
    "Using the same threshold for emergencies and for eye trouble.",
  ],
  assistant: {
    ask: [
      {
        any: ["race", "swap", "same time", "double"],
        answer:
          "`swap` compares and writes in one step. Give it exactly what `read` returned. False means that somebody was in between.",
      },
      {
        any: ["state", "remember", "turn"],
        answer:
          "Keep one dictionary for each patient: wants, offer, refused. The model needn't remember anything.",
      },
      {
        any: ["emergency", "urgent", "sure"],
        answer: "Look at `urgent` in the raw answer, before you throw out what isn't sure.",
      },
    ],
    plan: [
      "Write Bookings: is_free, hold, confirm, release.",
      "Write options: field, day, part of the day, free, earliest first.",
      "Write reply: emergency, answer to the offer, new facts, question or offer.",
      "Play the 90 calls with four lines and look at the wrong ones.",
    ],
    changes: [
      {
        id: "hold",
        title: "Hold a slot",
        file: "agent.py",
        code: C_HOLD,
        replaces: ['raise NotImplementedError("your turn: hold it")'],
        within: "hold",
        note: "Reads, checks and swaps.",
      },
      {
        id: "confirm",
        title: "Book a held slot",
        file: "agent.py",
        code: C_CONFIRM,
        replaces: ['raise NotImplementedError("your turn: book it")'],
        within: "confirm",
        note: "Only this patient, only in time.",
      },
      {
        id: "write",
        title: "Write it straight into the calendar",
        file: "agent.py",
        code: py`        if not self.is_free(slot_id, patient, now):
            return False
        self.calendar._state[slot_id] = {"taken_by": None, "held_by": patient, "until": now + HOLD_SECONDS}
        return True`,
        replaces: ['raise NotImplementedError("your turn: hold it")'],
        within: "hold",
        note: "Shorter: check whether it's free, then write.",
        flaw: "Between the check and the write another line can take the slot, and you write over it. That's exactly last month's bug.",
      },
    ],
  },
  defend: [
    {
      question: "Two lines offer the same free slot in the same second. Walk me through it.",
      points: [
        idea("Both read it as free", "both", "two", "read", "see"),
        idea("Only the first swap succeeds", "swap", "compare", "first", "atomic", "one of them"),
        idea("The other gets the next slot", "next", "another slot", "other slot", "offer"),
      ],
      model:
        "Both read it as free. The first swap succeeds, the second one compares, sees a change and fails. That line then offers the next slot.",
    },
    {
      question:
        "Why do you treat an emergency with 0.6 as heard, and a skin rash with 0.6 as not heard?",
      points: [
        idea(
          "The mistakes cost differently",
          "cost",
          "worse",
          "life",
          "harm",
          "dangerous",
          "serious",
        ),
        idea(
          "A false alarm is cheap",
          "false alarm",
          "nurse",
          "cheap",
          "for nothing",
          "asks again",
          "ask again",
        ),
      ],
      model:
        "The mistakes cost differently: missing an emergency can cost a life, and a false alarm only costs a nurse a minute. With a rash I just ask again.",
    },
  ],
});

/* ------------------------------------------------------------------ 10. The supervisor */

const CREW = py`
"""Five kinds of workers, each an agent of its own. Their time is simulated: nothing really waits."""
import heapq

PLACES = {"searcher": 4, "analyst": 3, "coder": 2, "writer": 3, "critic": 1}


class Crew:
    def __init__(self, broken=()):
        self.clock = 0.0
        self.tokens = 0
        self.started = []            # (job id, second), for you and the tests
        self.broken = set(broken)    # jobs that never succeed
        self._running = []
        self._tries = {}
        self._busy = {kind: 0 for kind in PLACES}

    def free(self, worker):
        """How many workers of this kind have nothing to do."""
        return PLACES[worker] - self._busy[worker]

    def start(self, job, inputs):
        """Gives a job to a worker. inputs: {id of a needed job: its result}"""
        if self.free(job["worker"]) < 1:
            raise RuntimeError(f"no {job['worker']} is free")
        self._busy[job["worker"]] += 1
        self._tries[job["id"]] = self._tries.get(job["id"], 0) + 1
        self.started.append((job["id"], self.clock))
        shaky = sum(map(ord, job["id"])) % 8 == 0 and self._tries[job["id"]] == 1
        good = job["id"] not in self.broken and not shaky
        result = f"{job['id']}({', '.join(sorted(inputs))})" if good else None
        heapq.heappush(self._running, (self.clock + job["seconds"], len(self.started), job, result))

    def wait(self):
        """Lets time pass until somebody is done: (job id, result, or None when it failed)."""
        if not self._running:
            raise RuntimeError("nobody is working")
        self.clock, _, job, result = heapq.heappop(self._running)
        self._busy[job["worker"]] -= 1
        self.tokens += job["tokens"]  # failed work costs as well
        return job["id"], result

    def running(self):
        return len(self._running)
`;
const CREW_GIVEN = py`
"""The first supervisor: one job after the other, in the order of the list, and hope."""


class GivenSupervisor:
    def __init__(self, crew, budget=None):
        self.crew, self.trace = crew, []

    def run(self, jobs, done=None):
        results = {}
        for job in jobs:
            missing = [n for n in job["needs"] if n not in results]
            self.crew.start(job, {n: results.get(n) for n in job["needs"]})
            _, results[job["id"]] = self.crew.wait()
            bad = bool(missing) or results[job["id"]] is None
            self.trace.append({"kind": "error" if bad else "tool", "title": f"{job['worker']}: {job['id']}", "text": f"started without {', '.join(missing)}" if missing else str(results[job["id"]]), "tokens": job["tokens"], "ms": job["seconds"] * 1000, "bad": bad})
        self.trace.append({"kind": "answer", "title": f"Ready after {self.crew.clock:.0f} s", "text": "Everybody worked, one at a time.", "tokens": 0, "ms": 0})
        return {"status": "complete", "results": results, "skipped": {}}
`;
const CREW_START = py`
"""The supervisor. Build it here."""

TRIES = 3  # a job that fails is given out again, up to three times in all


class Supervisor:
    def __init__(self, crew, budget=1_000_000):
        self.crew = crew
        self.budget = budget  # tokens for everything
        self.trace = []

    def check_plan(self, jobs):
        """Raises ValueError for a double id, an unknown need, or a circle."""
        raise NotImplementedError("your turn: is the plan sound?")

    def urgency(self, jobs):
        """For each job: the seconds of the longest chain from its start to the very end."""
        raise NotImplementedError("your turn: what's urgent?")

    def run(self, jobs, done=None):
        """{"status": "complete" | "partial" | "failed", "results": {…}, "skipped": {id: why}}

        done: results of an earlier run that was broken off. They aren't made again.
        """
        raise NotImplementedError("your turn: lead the crew")

    def note(self, kind, title, text, tokens=0, ms=0):
        self.trace.append({"kind": kind, "title": title, "text": text, "tokens": tokens, "ms": ms})
`;
const S_PLAN = py`        ids = [job["id"] for job in jobs]
        if len(set(ids)) < len(ids):
            raise ValueError("double id: " + ", ".join(sorted({i for i in ids if ids.count(i) > 1})))
        unknown = sorted({n for job in jobs for n in job["needs"]} - set(ids))
        if unknown:
            raise ValueError("nobody makes " + ", ".join(unknown))
        open_ = {job["id"]: set(job["needs"]) for job in jobs}
        while ready := [i for i, needs in open_.items() if not needs]:
            for i in ready:
                del open_[i]
            for needs in open_.values():
                needs.difference_update(ready)
        if open_:
            raise ValueError("these wait for each other: " + ", ".join(sorted(open_)))`;
const S_URGENT = py`        after = {job["id"]: [] for job in jobs}
        for job in jobs:
            for need in job["needs"]:
                after[need].append(job["id"])
        seconds = {job["id"]: job["seconds"] for job in jobs}
        found = {}

        def chain(i):
            if i not in found:
                found[i] = seconds[i] + max((chain(n) for n in after[i]), default=0)
            return found[i]

        return {i: chain(i) for i in after}`;
const S_LEAD = py`        self.check_plan(jobs)
        urgent = self.urgency(jobs)
        by_id = {job["id"]: job for job in jobs}
        results = {i: r for i, r in (done or {}).items() if i in by_id and r is not None}
        waiting = {i for i in by_id if i not in results}
        skipped, tries, promised = {}, {}, 0
        start_tokens = self.crew.tokens
        while waiting or self.crew.running():
            # Whoever needs something that will never come is skipped, unless that was optional.
            for i in sorted(waiting, key=urgent.get, reverse=True):
                lost = [n for n in by_id[i]["needs"] if n in skipped and by_id[n]["must"]]
                if lost:
                    skipped[i] = "needs " + ", ".join(lost)
                    waiting.discard(i)
                    self.note("check", f"Skips {i}", skipped[i])
            for i in sorted(waiting, key=lambda i: (not by_id[i]["must"], -urgent[i], i)):
                job = by_id[i]
                if any(n not in results and n not in skipped for n in job["needs"]) or not self.crew.free(job["worker"]):
                    continue
                left = self.budget - (self.crew.tokens - start_tokens) - promised
                kept = 0 if job["must"] else sum(by_id[w]["tokens"] for w in waiting if by_id[w]["must"])
                if job["tokens"] > left - kept:
                    skipped[i] = "no budget left"
                    waiting.discard(i)
                    self.note("check", f"Skips {i}", f"{left} tokens left, {kept} kept for what must be done")
                    continue
                self.crew.start(job, {n: results[n] for n in job["needs"] if n in results})
                promised += job["tokens"]
                tries[i] = tries.get(i, 0) + 1
                waiting.discard(i)
            if not self.crew.running():
                continue
            i, result = self.crew.wait()
            promised -= by_id[i]["tokens"]
            if result is not None:
                results[i] = result
                self.note("tool", f"{by_id[i]['worker']}: {i}", f"done at {self.crew.clock:.0f} s", by_id[i]["tokens"], by_id[i]["seconds"] * 1000)
            elif tries[i] < TRIES:
                waiting.add(i)
                self.note("error", f"{i} failed", f"try {tries[i] + 1} of {TRIES}", by_id[i]["tokens"], by_id[i]["seconds"] * 1000)
            else:
                skipped[i] = f"failed {TRIES} times"
                self.note("error", f"{i} failed for good", "the others go on", by_id[i]["tokens"], by_id[i]["seconds"] * 1000)
        needed = {n for job in jobs for n in job["needs"]}
        ends = [job["id"] for job in jobs if job["must"] and job["id"] not in needed]
        lost_must = [i for i in skipped if by_id[i]["must"]]
        status = "complete" if not skipped else "partial" if not lost_must or any(i in results for i in ends) else "failed"
        self.note("answer", f"{status} after {self.crew.clock:.0f} s", f"{len(results)} done, {len(skipped)} skipped, {self.crew.tokens} tokens")
        return {"status": status, "results": results, "skipped": skipped}`;
const CREW_IMPORTS = py`
import json
from agent import Supervisor
from crew import Crew, PLACES
jobs = json.load(open("data/plan.json", encoding="utf-8"))
by_id = {job["id"]: job for job in jobs}
def part(*cities):
    keep = {i for i in by_id if i.split("-")[-1] in cities}
    return [job for job in jobs if job["id"] in keep]
`;

const crewRound = defineRound({
  id: "sim-agent-supervisor",
  role: "agent_developer",
  difficulty: "hard",
  minutes: 90,
  title: "One Supervisor, Five Kinds of Workers",
  company: "Nagar Insights",
  hook: "104 jobs that need each other, workers that fail, a token budget, and a clock.",
  skills: ["multi-agent systems", "graphs", "retries", "budgets"],
  agent: {
    title: "Nagar Insights report crew",
    tries: [
      { message: "agra", watch: "the order. Did anybody start before his material was there?" },
      {
        message: "agra kollam surat patna",
        watch: "the clock: how much happens at the same time?",
      },
      { message: "agra kollam budget 7600", watch: "what's left out when money is short." },
      {
        message: "all",
        watch: "failures: who gets a second try, and what the others do meanwhile.",
      },
    ],
  },
  question: {
    story: [
      "Nagar Insights writes a yearly report on 20 cities. Agents do the work: they search, clean numbers, draw charts, write and check. A supervisor gives out the jobs.",
      "The first supervisor works through the list from top to bottom. It takes 14 minutes, starts writers before their numbers are there, and when a search fails, the word “None” ends up in the report. Yours should be four times as quick and never use something that isn't there.",
    ],
    goals: [
      "Give out every job as soon as its material is there and somebody is free.",
      "Begin with what the end is waiting for.",
      "Go on when something fails, and say honestly what's missing.",
    ],
    must: [
      "`check_plan` raises `ValueError` for double ids, unknown needs and circles, before anybody works.",
      "A job starts only when everything it needs is done, or was optional and is skipped.",
      "A failed job is tried three times in all, then it's in `skipped` with a reason.",
      "What needs a skipped *must* job is skipped too. What needs a skipped *optional* one goes on without it.",
      "Never more tokens than `budget`. Optional jobs don't eat what the must jobs still need.",
      "`done` holds results of an earlier run: they aren't made again.",
    ],
    nice: ["The whole report in under 4 minutes of the crew's time."],
    theory: [
      {
        type: "p",
        text: "Jobs that need each other form a **graph without circles** (a DAG). A job is *ready* when everything it needs is done. The supervisor does the same again and again: start what's ready, wait for the next one to finish, look again.",
      },
      {
        type: "diagram",
        caption: "One city. Its chart and its news are nice to have, the rest must be there.",
        nodes: [
          { id: "find", text: "find", shape: "box" },
          { id: "news", text: "news (optional)", shape: "box" },
          { id: "clean", text: "clean", shape: "box" },
          { id: "chart", text: "chart (optional)", shape: "box" },
          { id: "write", text: "write", shape: "box" },
          { id: "chapter", text: "chapter", shape: "round" },
        ],
        edges: [
          { from: "find", to: "clean" },
          { from: "clean", to: "chart" },
          { from: "clean", to: "write" },
          { from: "news", to: "write" },
          { from: "write", to: "chapter" },
        ],
      },
      {
        type: "p",
        text: "The longest chain through the graph is the **critical path**: nobody can finish sooner, however many workers there are. If several jobs are ready and only one worker is free, take the one with the longest chain behind it. This simple rule comes close to the best possible plan.",
      },
      {
        type: "table",
        head: ["When something fails", "A bad supervisor", "A good one"],
        rows: [
          ["Once, by chance", "Stops everything", "Tries again"],
          ["Three times", "Tries for ever", "Gives up on this one, and says so"],
          ["An optional chart", "Throws the city away", "Writes without a chart"],
          ["The numbers of a city", "Lets the writer make them up", "Leaves the city out, by name"],
        ],
      },
      {
        type: "note",
        tone: "tip",
        text: "Save each result as soon as it's there. If the program is broken off after three minutes, the next run begins at minute three. That's what `done` is for, and what frameworks call a **checkpoint**.",
      },
    ],
    client: [
      {
        topic: "What's optional",
        any: ["optional", "must", "chart", "news"],
        answer:
          "`must` says it: charts and news are nice to have. A city without them is still a city.",
      },
      {
        topic: "When a city is missing",
        any: ["city", "missing", "partial", "status", "failed"],
        answer:
          "Then the chapter that needs it can't be written, and that goes on to the end. Tell us exactly which jobs are missing and why. `partial` if any final result is there or only optional things are missing, else `failed`.",
      },
      {
        topic: "The budget",
        any: ["budget", "tokens", "money"],
        answer:
          "It's a hard limit. Failed tries cost, too. If it gets tight, leave out optional jobs first.",
      },
      {
        topic: "How many workers",
        any: ["workers", "capacity", "parallel", "free", "places"],
        answer:
          "Four searchers, three analysts, two coders, three writers, one critic. Ask `crew.free(kind)`.",
      },
    ],
  },
  data: {
    files: [
      {
        path: "data/plan.json",
        about: "104 jobs for 20 cities, written down in no particular order.",
        columns: [
          { name: "needs", means: "Ids of jobs whose results it uses." },
          { name: "worker", means: "Who can do it." },
          { name: "must", means: "False: the report is fine without it." },
          { name: "tokens", means: "What one try costs, successful or not." },
        ],
        preview: [],
      },
    ],
    look: [
      "The order of the list: writers stand before their searchers.",
      "The two chapters: each needs ten cities.",
      "Which kind of worker is the bottleneck.",
    ],
    ignore: ["The names of the cities."],
    traps: [
      "A job that failed isn't done, and isn't skipped yet either.",
      "Tokens of jobs that are running are promised already, though not yet counted.",
    ],
  },
  examples: {
    items: [
      {
        input: "find → clean → write",
        output: '{"status": "complete", "results": {3 jobs}, "skipped": {}}',
        why: "One after the other, since each needs the one before.",
      },
      {
        input: "`chart-agra` fails three times",
        output: '{"status": "partial", …, "skipped": {"chart-agra": "failed 3 times"}}',
        why: "Optional: everything else is there.",
      },
      {
        input: "a needs b, b needs a",
        output: "ValueError: these wait for each other: a, b",
        why: "Found before anybody starts.",
      },
    ],
    bad: {
      output: "write-agra(None)",
      why: "The writer started without numbers, and invented some.",
    },
    tools: [
      { name: "free(worker)", does: "How many of a kind are free", returns: "A number" },
      { name: "start(job, inputs)", does: "Gives out a job", returns: "Nothing yet" },
      {
        name: "wait()",
        does: "Lets time pass until somebody is done",
        returns: "Job id and result, or None",
      },
    ],
  },
  playground: [],
  board: {
    needs: [
      need(
        "The plan",
        ["data"],
        ["plan", "job", "graph"],
        "What has to be done, and what needs what?",
      ),
      need(
        "A supervisor",
        ["app", "model"],
        ["supervisor", "schedul", "leader"],
        "Somebody gives out the work.",
      ),
      need("Workers", ["model", "tool"], ["worker", "search", "writer", "analyst"], "Who does it?"),
      need(
        "Where results are kept",
        ["data"],
        ["result", "checkpoint", "save"],
        "If it breaks off, you don't want to begin anew.",
      ),
      need("A budget", ["check"], ["budget", "token", "cost"], "Agents can spend without end."),
      need(
        "Another try, with a limit",
        ["check"],
        ["retry", "tries", "try", "fail"],
        "Things fail by chance.",
      ),
    ],
    model: drawBoard(
      [
        [
          "data:Plan of jobs",
          "app:Supervisor",
          "model:Searchers and analysts",
          "data:Saved results",
        ],
        [
          "check:Token budget",
          "check:Failed? Three tries",
          "model:Writers and critic",
          "human:Editor reads the report",
        ],
      ],
      [
        ["Token budget", "Supervisor"],
        ["Searchers and analysts", "Failed? Three tries"],
        ["Saved results", "Writers and critic"],
      ],
    ),
  },
  files: {
    "main.py": py`
"""Makes the whole report with both supervisors and compares the clocks."""
import json

from agent import Supervisor
from crew import Crew
from given_agent import GivenSupervisor

with open("data/plan.json", encoding="utf-8") as handle:
    jobs = json.load(handle)
for name, Boss in (("first", GivenSupervisor), ("yours", Supervisor)):
    crew = Crew()
    got = Boss(crew).run(jobs)
    empty = sum(r is None for r in got["results"].values())
    print(f"{name}: {got['status']}, {crew.clock:4.0f} s, {crew.tokens:,} tokens, {empty} empty results, skipped {got['skipped'] or 'nothing'}")
if hasattr(Supervisor, "urgency"):
    print(f"nobody can be quicker than {max(Supervisor(Crew()).urgency(jobs).values())} s")
`,
    "agent.py": CREW_START,
    "given_agent.py": CREW_GIVEN,
    "crew.py": CREW,
    "play.py": py`
"""Runs a part of the report for the playground: cities by name, maybe a budget."""
import json
import re

from crew import Crew


def play(whose, message):
    with open("data/plan.json", encoding="utf-8") as handle:
        jobs = json.load(handle)
    words = set(re.findall(r"[a-z]+", message.lower()))
    if "all" not in words:
        jobs = [job for job in jobs if job["id"].split("-")[-1] in words] or jobs
    budget = re.search(r"budget (\d+)", message)
    if whose == "given":
        from given_agent import GivenSupervisor as Boss
    else:
        from agent import Supervisor as Boss
    boss = Boss(Crew(), int(budget.group(1)) if budget else 1_000_000)
    boss.run(jobs)
    return boss.trace[:20] + boss.trace[-1:] if len(boss.trace) > 21 else boss.trace
`,
    "data/plan.json": jsonRows(reportPlan()),
  },
  solution: {
    "agent.py": put(CREW_START, {
      "is the plan sound?": S_PLAN,
      "what's urgent?": S_URGENT,
      "lead the crew": S_LEAD,
    }),
  },
  visible: [
    [
      "Finds circles and unknown needs before anybody works",
      `${CREW_IMPORTS}
def job(i, needs): return {"id": i, "worker": "searcher", "needs": needs, "seconds": 1, "tokens": 1, "must": True}
crew = Crew()
for plan in ([job("a", ["b"]), job("b", ["a"])], [job("a", ["ghost"])], [job("a", []), job("a", [])]):
    try: Supervisor(crew).run(plan); check(False, "this plan can't work")
    except ValueError: pass
expect_equal(crew.started, [])`,
    ],
    [
      "Knows what's urgent",
      `${CREW_IMPORTS}
def job(i, needs, s): return {"id": i, "worker": "searcher", "needs": needs, "seconds": s, "tokens": 1, "must": True}
expect_equal(Supervisor(Crew()).urgency([job("c", ["a", "b"], 5), job("a", [], 2), job("b", [], 9)]), {"c": 5, "a": 7, "b": 14})`,
    ],
    [
      "Makes one city, in the right order",
      `${CREW_IMPORTS}
crew = Crew()
got = Supervisor(crew).run(part("agra"))
expect_equal(got["status"], "complete")
order = [i for i, _ in crew.started]
check(order.index("find-agra") < order.index("clean-agra") < order.index("write-agra"), str(order))`,
    ],
  ],
  hidden: [
    [
      "Makes the whole report quickly, and never starts without the material",
      `${CREW_IMPORTS}
crew = Crew()
got = Supervisor(crew).run(jobs)
expect_equal(got["status"], "complete")
check(crew.clock < 240, f"it took {crew.clock:.0f} s")
for i, result in got["results"].items():
    expect_equal(result, f"{i}({', '.join(sorted(by_id[i]['needs']))})")`,
    ],
    [
      "Goes on without an optional job, and not without one that must be there",
      `${CREW_IMPORTS}
got = Supervisor(Crew(broken=["chart-agra", "news-patna"])).run(jobs)
expect_equal((got["status"], sorted(got["skipped"])), ("partial", ["chart-agra", "news-patna"]))
check("news-patna" not in got["results"]["write-patna"], "the writer had no news")
crew = Crew(broken=["find-surat"])
got = Supervisor(crew).run(jobs)
check(all(i in got["skipped"] for i in ("find-surat", "clean-surat", "write-surat", "final-report")), str(got["skipped"]))
check("write-agra" in got["results"], "Agra has nothing to do with it")
expect_equal(got["status"], "failed")
expect_equal(sum(i == "find-surat" for i, _ in crew.started), 3)`,
    ],
    [
      "Keeps to the budget, and leaves out optional jobs first",
      `${CREW_IMPORTS}
some = part("agra", "patna")
musts = sum(j["tokens"] for j in some if j["must"])
crew = Crew()
got = Supervisor(crew, budget=musts + 2600).run(some)
check(crew.tokens <= musts + 2600, "over the budget")
check(all(not by_id[i]["must"] for i in got["skipped"]) and got["skipped"], str(got["skipped"]))
crew = Crew(); got = Supervisor(crew, budget=1000).run(some)
check(crew.tokens <= 1000, "over the budget")`,
    ],
    [
      "Goes on where an earlier run was broken off",
      `${CREW_IMPORTS}
first = Supervisor(Crew()).run(part("agra"))["results"]
half = {i: first[i] for i in ("find-agra", "clean-agra")}
crew = Crew()
got = Supervisor(crew).run(part("agra"), done=half)
expect_equal(got["status"], "complete")
check(not {"find-agra", "clean-agra"} & {i for i, _ in crew.started}, "these were done already")`,
    ],
  ],
  hints: [
    "`check_plan`: take away all jobs without open needs, again and again. If something's left and nothing is ready, it's a circle.",
    "`run` is one loop: start everything that's ready and fits, then `wait()` once, then deal with what came back.",
    "Count the tokens of running jobs as spent already (`promised`), or you start three jobs with money for one.",
  ],
  mistakes: [
    "Waiting for a whole wave to finish before the next one starts: half of the crew stands around.",
    "Calling a failed job done because it's no longer running.",
    "Passing `None` on to a writer.",
  ],
  assistant: {
    ask: [
      {
        any: ["order", "urgent", "critical", "priority"],
        answer:
          "Longest chain to the end first. It's one recursive line: own seconds plus the longest chain of those who need it.",
      },
      {
        any: ["fail", "retry", "skip"],
        answer:
          "Three states after a failure: try again, give up on an optional one, give up on a must. Only the last one drags others along.",
      },
      {
        any: ["budget", "tokens"],
        answer:
          "Left = budget − spent − promised to those who are running. For optional jobs take off what the open must jobs still need as well.",
      },
    ],
    plan: [
      "Check the plan: double ids, unknown needs, circles.",
      "Work out how urgent each job is.",
      "Write the loop: start what's ready, wait for one, look again.",
      "Add tries, skipping, budget and earlier results, one at a time, with a test for each.",
    ],
    changes: [
      {
        id: "plan",
        title: "Is the plan sound?",
        file: "agent.py",
        code: S_PLAN,
        replaces: ['raise NotImplementedError("your turn: is the plan sound?")'],
        within: "check_plan",
        note: "Peels off ready jobs until nothing is left. What stays is a circle.",
      },
      {
        id: "urgent",
        title: "What's urgent?",
        file: "agent.py",
        code: S_URGENT,
        replaces: ['raise NotImplementedError("your turn: what\'s urgent?")'],
        within: "urgency",
        note: "The longest chain from each job to the end.",
      },
      {
        id: "waves",
        title: "Work in waves",
        file: "agent.py",
        code: py`        results = {}
        while len(results) < len(jobs):
            wave = [j for j in jobs if j["id"] not in results and all(n in results for n in j["needs"])]
            for job in wave:
                while not self.crew.free(job["worker"]):
                    i, results[i] = self.crew.wait()
                self.crew.start(job, {n: results[n] for n in job["needs"]})
            while self.crew.running():
                i, results[i] = self.crew.wait()
        return {"status": "complete", "results": results, "skipped": {}}`,
        replaces: ['raise NotImplementedError("your turn: lead the crew")'],
        within: "run",
        note: "Simple: everything that's ready, then the next wave.",
        flaw: "A failed job comes back as None, is counted as done, and the writer gets None as his material. And between two waves nearly everybody waits for the slowest.",
      },
    ],
  },
  defend: [
    {
      question: "Someone wants ten more writers to make it twice as quick. What do you say?",
      points: [
        idea(
          "The longest chain sets the limit",
          "critical path",
          "longest chain",
          "chain",
          "sequence",
          "path",
        ),
        idea(
          "Look where work piles up first",
          "bottleneck",
          "measure",
          "piles",
          "waiting",
          "searcher",
          "idle",
        ),
      ],
      model:
        "The longest chain sets the limit: nobody can beat the critical path. First I'd measure where work is waiting, since the bottleneck may be the searchers and not the writers.",
    },
    {
      question: "When is one agent better than this crew?",
      points: [
        idea(
          "When the work can't be divided",
          "divide",
          "split",
          "independent",
          "parallel",
          "small",
          "simple",
        ),
        idea(
          "Handing over costs tokens and loses context",
          "context",
          "hand",
          "tokens",
          "cost",
          "coordination",
          "lost",
        ),
      ],
      model:
        "When the job is small or can't be split into independent parts. Each handing over costs tokens and loses context, so a crew must win more time than that.",
    },
  ],
});

export const teamAgentRounds: BuiltRound[] = [clinicRound, crewRound];
