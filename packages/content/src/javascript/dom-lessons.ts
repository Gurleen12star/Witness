import type { Lesson } from "@witness/shared";
import { check, html, js, list, p, page, tip, warn } from "../helpers.js";

/** JavaScript, Intermediate: modules 7 (the DOM) and 8 (events). */
export const jsDomLessons: Lesson[] = [
  /* --------------------------------------------------------------------- Module 7: the DOM */
  {
    id: "js-7-1",
    title: "Finding and changing elements",
    minutes: 12,
    blocks: [
      p(
        "When a browser reads your HTML it builds a **tree** of objects, one for every element. That tree is the **DOM** (Document Object Model). JavaScript can read it and change it, and the page on screen changes straight away.",
      ),
      p(
        "Everything starts from `document`. To get hold of an element, ask for it with a CSS selector, the same kind you wrote in CSS:",
      ),
      js(
        'const title = document.querySelector("#title");      // the first match\nconst items = document.querySelectorAll(".item");     // every match\nconsole.log(items.length);',
        "querySelector finds one, querySelectorAll finds all",
      ),
      p(
        "`querySelector` gives back the element, or `null` when nothing matches. An element has properties you can read and change:",
      ),
      js(
        'title.textContent = "Welcome, Asha!";        // change the words\ntitle.classList.add("highlight");            // add a class\ntitle.classList.remove("hidden");            // take one away\ntitle.classList.toggle("open");              // add it if missing, remove it if there\ndocument.querySelector("a").setAttribute("href", "https://example.com");',
        "Changing an element",
      ),
      list([
        "`textContent` reads or sets the text inside an element, as plain text.",
        "`classList` adds and removes classes, so your CSS decides how it looks.",
        "`setAttribute(name, value)` and `getAttribute(name)` work on any attribute: `href`, `src`, `alt`...",
        "`value` reads what is typed in an `input`.",
      ]),
      warn(
        "A script that runs before the page is built finds nothing: `querySelector` gives `null`, and using it stops your script with a TypeError. Put the script tag at the **end** of the body, or give it the `defer` attribute, so the elements exist when it runs.",
      ),
      html(
        page("My marks", '<h1 id="title">Loading...</h1>\n<script src="script.js"></script>'),
        "The script goes last, after the elements it uses",
      ),
      tip(
        "Prefer `classList` to changing styles one by one. Keep how things look in your CSS file, and use JavaScript only to say which state an element is in.",
      ),
      {
        type: "tryit",
        language: "html",
        code: '<h1 id="title">Loading...</h1>\n<p class="note">Read me first.</p>\n<script>\n  const title = document.querySelector("#title");\n  title.textContent = "Welcome!";\n  document.querySelector(".note").classList.add("done");\n  console.log(document.querySelectorAll("p").length);\n</script>',
        prompt: "Change the note's text too, and add a second paragraph to see the count change.",
      },
      check(
        "js-7-1-a",
        "What does `document.querySelector('.card')` give when no element has that class?",
        ["An empty list", "undefined", "null", "An error"],
        2,
        "querySelector gives null when nothing matches. Using that null (null.textContent) is what causes the error.",
      ),
      check(
        "js-7-1-b",
        "Why does the script tag go at the end of the body?",
        [
          "Scripts must always be last",
          "So the elements it looks for are already built",
          "It makes the page faster to print",
          "So the script can't change them",
        ],
        1,
        "The browser builds the page from top to bottom. A script at the end finds every element above it.",
      ),
    ],
    practice: {
      goal: "Change the heading to say your name, and add the class highlight to the paragraph.",
      files: {
        "index.html": page(
          "Practice",
          '<h1 id="title">Hello</h1>\n<p id="note">A note.</p>\n<script src="script.js"></script>',
        ),
        "script.js": "// Find each element with querySelector, then change it\n",
      },
    },
  },
  {
    id: "js-7-2",
    title: "Making new elements",
    minutes: 12,
    blocks: [
      p(
        "Often the page needs elements that were not in the HTML: one row for each item in a list that came from somewhere else. You make them in JavaScript, fill them in, and put them in the page.",
      ),
      js(
        'const list = document.querySelector("#marks");\nconst marks = [72, 85, 40];\n\nfor (const mark of marks) {\n  const item = document.createElement("li"); // made, but not in the page yet\n  item.textContent = "Mark: " + mark;\n  list.append(item);                          // now it is\n}',
        "One list item for each mark",
      ),
      list([
        '`document.createElement("li")` makes an element that is not in the page yet.',
        "`parent.append(child)` puts it at the end of the parent. `prepend` puts it first.",
        "`element.remove()` takes an element out of the page.",
        "`parent.replaceChildren()` with nothing inside empties the parent.",
      ]),
      p("To read or build from what is already there, move through the tree:"),
      js(
        'const rows = document.querySelectorAll("#cart tbody tr");\nlet total = 0;\nfor (const row of rows) {\n  const price = Number(row.querySelector(".price").textContent);\n  total = total + price;\n}\nconsole.log(total);',
        "Read numbers from a table",
      ),
      p(
        'Text in the page is always **text**. `Number("40")` turns it into the number 40. Without that, `"40" + "10"` is `"4010"`.',
      ),
      warn(
        "Never put text that came from a user into `innerHTML`. If it holds a `<script>` or an `onerror` attribute, the page will run it: a hole attackers use. `textContent` always treats it as plain text, so use it whenever you are not writing the HTML yourself.",
      ),
      js(
        'const name = "<img src=x onerror=alert(1)>";\nbox.textContent = name; // shown as text, harmless\n// box.innerHTML = name; // would run the attacker\'s code',
        "Text, not markup",
      ),
      {
        type: "tryit",
        language: "html",
        code: '<ul id="names"></ul>\n<script>\n  const names = ["Asha", "Ravi", "Meena"];\n  for (const name of names) {\n    const item = document.createElement("li");\n    item.textContent = name;\n    document.querySelector("#names").append(item);\n  }\n</script>',
        prompt: "Add a class to every second item, or show the position: 1. Asha.",
      },
      check(
        "js-7-2-a",
        "After `document.createElement('li')`, where is the new element?",
        [
          "At the end of the page",
          "Nowhere yet: you must put it in the page",
          "At the top of the body",
          "Inside the nearest list",
        ],
        1,
        "createElement makes an element in memory. It shows up only once you append it to something that is in the page.",
      ),
      check(
        "js-7-2-b",
        "A table cell holds the text `40`. What is `cell.textContent + 10`?",
        ["50", '"4010"', "NaN", "An error"],
        1,
        "textContent is text, so + joins. Use Number(cell.textContent) + 10 to get 50.",
      ),
    ],
    practice: {
      goal: "Make one list item for each name in the array, and put them in the list.",
      files: {
        "index.html": page("Practice", '<ul id="names"></ul>\n<script src="script.js"></script>'),
        "script.js": 'const names = ["Asha", "Ravi", "Meena"];\n',
      },
    },
  },

  /* -------------------------------------------------------------------- Module 8: events */
  {
    id: "js-8-1",
    title: "Reacting to clicks",
    minutes: 12,
    blocks: [
      p(
        "A page that never changes by itself is only half useful. An **event** is something that happens: a click, a key press, a form being sent. You tell the browser which function to run when it does:",
      ),
      js(
        'const button = document.querySelector("#plus");\nconst count = document.querySelector("#count");\nlet clicks = 0;\n\nbutton.addEventListener("click", () => {\n  clicks = clicks + 1;\n  count.textContent = clicks;\n});',
        "Count the clicks",
      ),
      p(
        "`addEventListener(type, function)` doesn't run the function now. It hands it over, and the browser calls it every time the event happens. That function is called a **handler**.",
      ),
      list([
        "The state (here `clicks`) lives in a variable **outside** the handler, so it survives between clicks.",
        "Each handler updates the variable **and** the page. The page doesn't redraw itself from the variable.",
        'The function you pass is not followed by brackets: `addEventListener("click", handle)`. With brackets, `handle()` would run it at once and pass its answer.',
      ]),
      p(
        "The handler receives an **event** object. `event.target` is the element that was really clicked, which matters when one handler covers many elements:",
      ),
      js(
        'const list = document.querySelector("#tasks");\nlist.addEventListener("click", (event) => {\n  if (event.target.classList.contains("remove")) {\n    event.target.closest("li").remove();\n  }\n});',
        "One listener for every Remove button, even ones added later",
      ),
      p(
        "That trick is called **event delegation**. Clicks **bubble** up from the button to its parents, so a listener on the list hears every click inside it. Buttons you add later are covered without adding anything.",
      ),
      tip(
        "If nothing happens on a click, check three things: the selector found the element (not null), the listener was added, and you didn't call the function with brackets.",
      ),
      {
        type: "tryit",
        language: "html",
        code: '<button id="go">Click me</button>\n<p id="out">Not clicked yet</p>\n<script>\n  let times = 0;\n  document.querySelector("#go").addEventListener("click", () => {\n    times = times + 1;\n    document.querySelector("#out").textContent = "Clicked " + times + " times";\n  });\n</script>',
        prompt: "Make it say 'time' for one click and 'times' for more.",
      },
      check(
        "js-8-1-a",
        "What is wrong with `button.addEventListener('click', save())`?",
        [
          "Nothing",
          "save runs at once, and its answer is passed to the listener",
          "click must be capital",
          "It needs a second argument",
        ],
        1,
        "With brackets the function is called immediately. Pass the function itself: save, without brackets.",
      ),
      check(
        "js-8-1-b",
        "Why is `let clicks = 0` outside the handler?",
        [
          "It's faster",
          "A variable inside would start at 0 on every click",
          "Handlers can't use variables",
          "It must be global",
        ],
        1,
        "The handler runs from the top each time. A variable made inside it is new on every click.",
      ),
    ],
    practice: {
      goal: "Make the button add one to the number each time it is clicked.",
      files: {
        "index.html": page(
          "Practice",
          '<p>Clicks: <span id="count">0</span></p>\n<button id="plus">Add one</button>\n<script src="script.js"></script>',
        ),
        "script.js": "// Find the button and the span, keep a variable, and add a click listener\n",
      },
    },
  },
  {
    id: "js-8-2",
    title: "Typing and forms",
    minutes: 12,
    blocks: [
      p(
        "Two more events cover most forms. `input` fires on every change while someone types. `submit` fires when a form is sent (the button, or Enter).",
      ),
      js(
        'const box = document.querySelector("#msg");\nconst left = document.querySelector("#left");\n\nbox.addEventListener("input", () => {\n  left.textContent = 40 - box.value.length + " left";\n});',
        "Characters left, live",
      ),
      p(
        "`box.value` is what is in the field right now. Read it **inside** the handler, so you always get the latest text, not what it held when the page loaded.",
      ),
      js(
        'const form = document.querySelector("#add-form");\nconst input = document.querySelector("#task");\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();          // stop the page from reloading\n  const text = input.value.trim(); // drop spaces at both ends\n  if (text === "") return;         // nothing to add\n  console.log("add", text);\n  input.value = "";                // empty the box for the next one\n});',
        "Handling a form yourself",
      ),
      warn(
        "A form sent without `event.preventDefault()` makes the browser load a new page, and everything your script built disappears. When your JavaScript handles a form, call it first.",
      ),
      list([
        "Listen for `submit` on the **form**, not for `click` on the button. Enter works too, and so do assistive tools.",
        "`trim()` removes spaces at both ends: ignore entries that are blank once trimmed.",
        "After adding something, **clear the field** and update anything that depends on the list, such as a count.",
      ]),
      p(
        "A count that depends on a list is easiest to keep right by working it out from the page each time, instead of adding and subtracting by hand: `list.children.length` is always the true number of items.",
      ),
      {
        type: "tryit",
        language: "html",
        code: '<form id="f"><input id="name" /><button>Greet</button></form>\n<p id="hello"></p>\n<script>\n  document.querySelector("#f").addEventListener("submit", (event) => {\n    event.preventDefault();\n    const name = document.querySelector("#name").value.trim();\n    document.querySelector("#hello").textContent = name ? "Hello, " + name : "Type a name";\n  });\n</script>',
        prompt: "Clear the input after greeting, then try it with only spaces.",
      },
      check(
        "js-8-2-a",
        "Which event fires on every change while someone types in a box?",
        ["change", "input", "submit", "keep"],
        1,
        "input fires on every edit. change fires only when the box loses focus after a change.",
      ),
      check(
        "js-8-2-b",
        "What does `event.preventDefault()` do in a submit handler?",
        [
          "Stops the event from bubbling",
          "Stops the browser from sending the form and reloading",
          "Clears the form",
          "Nothing, it is optional",
        ],
        1,
        "The browser's default for a submit is to load a new page. preventDefault cancels that, so your script can handle the form.",
      ),
      check(
        "js-8-2-c",
        "A user types only spaces and presses Add. What should a to-do list do?",
        [
          "Add a blank item",
          "Add an item of spaces",
          "Ignore it: trimmed, the text is empty",
          "Show an error page",
        ],
        2,
        "trim() makes it empty, and an empty task is worth nothing, so the handler returns without adding.",
      ),
    ],
    practice: {
      goal: "When the form is sent, put what was typed into the paragraph, and empty the box.",
      files: {
        "index.html": page(
          "Practice",
          '<form id="f"><input id="name" /><button>Show</button></form>\n<p id="out"></p>\n<script src="script.js"></script>',
        ),
        "script.js": "// Listen for submit on the form, and call event.preventDefault() first\n",
      },
    },
  },
];
