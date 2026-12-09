import type { TaskPrivate } from "@witness/shared";
import { scenario } from "../helpers.js";
import { jsDomTasks } from "./dom-tasks.js";

const files = (index: string, script: string) => ({ "index.html": index, "script.js": script });

/** The page of each task, so the reference answers run against it. */
const pageOf = (id: string) => jsDomTasks.find((task) => task.id === id)!.starter["index.html"]!;

/** Server-only: hidden checks and reference answers for modules 7 and 8. */
export const jsDomTasksPrivate: Record<string, TaskPrivate> = {
  "js-7-easy": {
    hiddenChecks: [
      scenario(
        "The note keeps its words",
        [],
        [{ selector: "#note", text: "Check your marks below." }],
      ),
      scenario("The link keeps its words", [], [{ selector: "#docs", text: "Read the guide" }]),
      scenario("There is still one heading", [], [{ selector: "h1", count: 1 }]),
      scenario(
        "The heading doesn't have the note's class",
        [],
        [{ selector: "#title.ready", exists: false }],
      ),
    ],
    solution: files(
      pageOf("js-7-easy"),
      'document.querySelector("#title").textContent = "Welcome, Asha!";\ndocument.querySelector("#note").classList.add("ready");\ndocument.querySelector("#docs").setAttribute("href", "https://example.com/guide");\n',
    ),
    commonMistakes: [
      "Using innerText or value instead of textContent",
      "Writing the class with a dot: classList.add('.ready')",
      "Setting the attribute href to the wrong text",
    ],
  },
  "js-7-medium": {
    hiddenChecks: [
      scenario(
        "Every item has the right words",
        [],
        [
          { selector: "#marks li:nth-child(1)", text: "Mark: 72" },
          { selector: "#marks li:nth-child(2)", text: "Mark: 85" },
          { selector: "#marks li:nth-child(3)", text: "Mark: 40" },
          { selector: "#marks li:nth-child(4)", text: "Mark: 91" },
        ],
      ),
      scenario(
        "The failing mark is the third",
        [],
        [{ selector: "#marks li.fail", text: "Mark: 40" }],
      ),
      scenario(
        "Only the failing mark has the class",
        [],
        [
          { selector: "#marks li:nth-child(1).fail", exists: false },
          { selector: "#marks li:nth-child(4).fail", exists: false },
        ],
      ),
    ],
    solution: files(
      pageOf("js-7-medium"),
      'const marks = [72, 85, 40, 91];\nconst list = document.querySelector("#marks");\n\nfor (const mark of marks) {\n  const item = document.createElement("li");\n  item.textContent = "Mark: " + mark;\n  if (mark < 50) item.classList.add("fail");\n  list.append(item);\n}\n',
    ),
    commonMistakes: [
      "Using <= 50, which fails a mark of exactly 50",
      "Making the items but never appending them",
      "Putting every item in one li",
    ],
  },
  "js-7-hard": {
    hiddenChecks: [
      scenario(
        "The first and last rows are big",
        [],
        [
          { selector: "#cart tbody tr:nth-child(1).big", exists: true },
          { selector: "#cart tbody tr:nth-child(3).big", exists: true },
        ],
      ),
      scenario(
        "The header is not marked",
        [],
        [
          { selector: "#cart thead .big", exists: false },
          { selector: "#cart tr.big", count: 2 },
        ],
      ),
      scenario(
        "The table is untouched",
        [],
        [
          { selector: "#cart tbody tr", count: 3 },
          { selector: "#cart .price", text: "40" },
        ],
      ),
    ],
    solution: files(
      pageOf("js-7-hard"),
      'const rows = document.querySelectorAll("#cart tbody tr");\nlet total = 0;\n\nfor (const row of rows) {\n  const price = Number(row.querySelector(".price").textContent);\n  const qty = Number(row.querySelector(".qty").textContent);\n  const line = price * qty;\n  total = total + line;\n  if (line >= 100) row.classList.add("big");\n}\n\ndocument.querySelector("#total").textContent = "Total: " + total;\n',
    ),
    commonMistakes: [
      "Adding the text of the cells, which joins them as text",
      "Using the price alone to decide which rows are big",
      "Counting the header row",
    ],
  },
  "js-8-easy": {
    hiddenChecks: [
      scenario("It starts at 0", [], [{ selector: "#count", text: "0" }]),
      scenario("One click makes 1", [{ click: "#plus" }], [{ selector: "#count", text: "1" }]),
      scenario(
        "Five clicks make 5",
        Array.from({ length: 5 }, () => ({ click: "#plus" })),
        [{ selector: "#count", text: "5" }],
      ),
      scenario(
        "After a reset, it counts from 0 again",
        [{ click: "#plus" }, { click: "#plus" }, { click: "#reset" }, { click: "#plus" }],
        [{ selector: "#count", text: "1" }],
      ),
      scenario(
        "Reset with no clicks stays 0",
        [{ click: "#reset" }],
        [{ selector: "#count", text: "0" }],
      ),
    ],
    solution: files(
      pageOf("js-8-easy"),
      'let n = 0;\nconst count = document.querySelector("#count");\n\ndocument.querySelector("#plus").addEventListener("click", () => {\n  n = n + 1;\n  count.textContent = n;\n});\n\ndocument.querySelector("#reset").addEventListener("click", () => {\n  n = 0;\n  count.textContent = n;\n});\n',
    ),
    commonMistakes: [
      "Making the variable inside the handler, so it is 0 on every click",
      "Calling the handler with brackets",
      "Reset that changes the variable but not the page",
    ],
  },
  "js-8-medium": {
    hiddenChecks: [
      scenario(
        "Exactly 40 characters leave 0",
        [{ type: "#msg", text: "y".repeat(40) }],
        [
          { selector: "#left", text: "0 left" },
          { selector: "#left.over", exists: false },
        ],
      ),
      scenario(
        "41 characters go over",
        [{ type: "#msg", text: "y".repeat(41) }],
        [{ selector: "#left", text: "-1 left", hasClass: "over" }],
      ),
      scenario(
        "Going back under removes the class",
        [
          { type: "#msg", text: "y".repeat(45) },
          { type: "#msg", text: "y".repeat(10) },
        ],
        [
          { selector: "#left", text: "30 left" },
          { selector: "#left.over", exists: false },
        ],
      ),
      scenario(
        "Spaces count as characters",
        [{ type: "#msg", text: "a b" }],
        [{ selector: "#left", text: "37 left" }],
      ),
    ],
    solution: files(
      pageOf("js-8-medium"),
      'const box = document.querySelector("#msg");\nconst out = document.querySelector("#left");\n\nbox.addEventListener("input", () => {\n  const left = 40 - box.value.length;\n  out.textContent = left + " left";\n  out.classList.toggle("over", left < 0);\n});\n',
    ),
    commonMistakes: [
      "Reading the box's value outside the handler, so it is always empty",
      "Adding the over class and never removing it",
      "Using >= or <= wrongly so that exactly 40 counts as over",
    ],
  },
  "js-8-hard": {
    hiddenChecks: [
      scenario(
        "The text is trimmed",
        [{ type: "#task", text: "  Call Ravi  " }, { submit: "#add-form" }],
        [{ selector: "#tasks li span", text: "Call Ravi" }],
      ),
      scenario(
        "Each task has a remove button",
        [{ type: "#task", text: "One" }, { submit: "#add-form" }],
        [{ selector: "#tasks li button.remove", count: 1 }],
      ),
      scenario(
        "Tasks keep their order",
        [
          { type: "#task", text: "One" },
          { submit: "#add-form" },
          { type: "#task", text: "Two" },
          { submit: "#add-form" },
          { type: "#task", text: "Three" },
          { submit: "#add-form" },
        ],
        [
          { selector: "#tasks li:nth-child(1) span", text: "One" },
          { selector: "#tasks li:nth-child(3) span", text: "Three" },
          { selector: "#left", text: "3 tasks left" },
        ],
      ),
      scenario(
        "The middle task can be removed",
        [
          { type: "#task", text: "One" },
          { submit: "#add-form" },
          { type: "#task", text: "Two" },
          { submit: "#add-form" },
          { type: "#task", text: "Three" },
          { submit: "#add-form" },
          { click: "#tasks li:nth-child(2) .remove" },
        ],
        [
          { selector: "#tasks li", count: 2 },
          { selector: "#tasks li:nth-child(2) span", text: "Three" },
          { selector: "#left", text: "2 tasks left" },
        ],
      ),
      scenario(
        "Removing every task says 0",
        [{ type: "#task", text: "One" }, { submit: "#add-form" }, { click: "#tasks .remove" }],
        [
          { selector: "#tasks li", count: 0 },
          { selector: "#left", text: "0 tasks left" },
        ],
      ),
      scenario(
        "A blank task changes nothing",
        [
          { type: "#task", text: "One" },
          { submit: "#add-form" },
          { type: "#task", text: " " },
          { submit: "#add-form" },
        ],
        [
          { selector: "#tasks li", count: 1 },
          { selector: "#left", text: "1 task left" },
        ],
      ),
    ],
    solution: files(
      pageOf("js-8-hard"),
      'const form = document.querySelector("#add-form");\nconst input = document.querySelector("#task");\nconst list = document.querySelector("#tasks");\nconst left = document.querySelector("#left");\n\nfunction update() {\n  const count = list.children.length;\n  left.textContent = count + (count === 1 ? " task left" : " tasks left");\n}\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const text = input.value.trim();\n  if (text === "") return;\n  const item = document.createElement("li");\n  const label = document.createElement("span");\n  label.textContent = text;\n  const remove = document.createElement("button");\n  remove.className = "remove";\n  remove.textContent = "Remove";\n  item.append(label, " ", remove);\n  list.append(item);\n  input.value = "";\n  update();\n});\n\nlist.addEventListener("click", (event) => {\n  if (event.target.classList.contains("remove")) {\n    event.target.closest("li").remove();\n    update();\n  }\n});\n',
    ),
    commonMistakes: [
      "Not calling event.preventDefault(), so the form reloads the page",
      "Adding a listener only to the buttons that exist at the start",
      "Counting by adding one and taking one away, and drifting out of step",
      "Saying 1 tasks left",
    ],
  },
};
