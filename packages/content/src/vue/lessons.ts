import type { Lesson } from "@witness/shared";
import { list, p, tip, warn } from "../helpers.js";
import { jsCode, lesson, vue } from "./kit.js";

/** Vue 3: nine modules, two lessons each. */
export const vueLessons: Lesson[] = [
  /* ------------------------------------------------------------------ 1: components */
  lesson(
    "vue-1-1",
    "Your first component",
    10,
    [
      p(
        "A page built by hand grows tangled: the same header is copied onto ten pages, and one change means ten edits. **Vue** lets you build a page out of small, reusable pieces called **components**, and it keeps what is on the screen in step with your data.",
      ),
      p(
        "A component lives in a **single-file component**: a file ending in `.vue` with up to three parts. The `<template>` is the markup, the `<script setup>` holds the data and logic, and `<style>` holds the CSS.",
      ),
      vue(
        '<script setup>\nimport { ref } from "vue";\nconst course = ref("Vue");\n</script>\n\n<template>\n  <main>\n    <h1>Learning {{ course }}</h1>\n    <p>2 + 3 is {{ 2 + 3 }}.</p>\n  </main>\n</template>\n\n<style>\nh1 { color: #2f7d5b; }\n</style>',
        "A component with data, markup and style",
      ),
      p("Three things to remember:"),
      list([
        "`{{ ... }}` shows the result of any JavaScript **expression** in the page. It cannot hold a statement such as `if`.",
        "`ref(value)` makes **reactive** data. In the template you use the name as it is; in the script you read and change it with `.value`.",
        "A template has **one** root tag or several: Vue 3 allows more than one, but a single `<main>` is tidy.",
      ]),
      warn(
        "Forgetting `.value` in the script is the most common slip: `count = 5` replaces the ref and nothing updates; `count.value = 5` is what you want.",
      ),
      tip(
        "If the page goes blank, read the red message under Output. It names the file. A missing closing tag or a misspelled name in the template are the usual causes.",
      ),
    ],
    {
      code: '<script setup>\nimport { ref } from "vue";\nconst name = ref("Asha");\n</script>\n\n<template>\n  <main>\n    <h1>Hello, {{ name }}</h1>\n    <p>Change the name, then run it again.</p>\n  </main>\n</template>\n',
      prompt: "Change the name, and add a second paragraph that shows `10 * 4`.",
    },
    [
      [
        "Which line shows the value of `score` inside a heading?",
        ["<h1>score</h1>", "<h1>{{ score }}</h1>", "<h1>{score}</h1>", "<h1>${score}</h1>"],
        1,
        "Double curly braces mean 'work this out'. Without them the page shows the word score.",
      ],
      [
        "Inside `<script setup>`, how do you change `const count = ref(0)` to 5?",
        ["count = 5", "count.value = 5", "count(5)", "count.set(5)"],
        1,
        "A ref is a box with the value inside it, and you reach inside with `.value`. The template does this for you.",
      ],
    ],
  ),
  lesson(
    "vue-1-2",
    "Pieces that fit together",
    10,
    [
      p(
        "Big pages are made of small components. Put each piece in its own file, then **import** it and use it as a tag. In `<script setup>` an imported component is ready to use in the template straight away.",
      ),
      vue(
        '<!-- Header.vue -->\n<template>\n  <header><h1>Witness</h1></header>\n</template>\n\n<!-- App.vue -->\n<script setup>\nimport Header from "./Header.vue";\n</script>\n\n<template>\n  <Header />\n  <main><p>Welcome back.</p></main>\n</template>',
        "App uses Header as a tag",
      ),
      list([
        "Name component files with a capital letter, such as `Header.vue` and `StudentCard.vue`.",
        "Use the component as a tag. `<Header />` and `<header-card />` both work; PascalCase is the usual choice.",
        "Each use is a separate copy. Three `<Counter />` tags give three counters that do not affect each other.",
      ]),
      p(
        "Styles written in `<style>` apply to the whole page here, so give a class a clear name such as `.card-title`, not `.title`.",
      ),
      tip(
        "Split a page when a piece has a name you can say aloud (the header, one student's card) or when you would copy it. Do not split every tag.",
      ),
    ],
    {
      code: '<script setup>\nimport { ref } from "vue";\n\nconst count = ref(0);\n</script>\n\n<template>\n  <main>\n    <p>Clicked {{ count }} times</p>\n    <button @click="count++">Add one</button>\n  </main>\n</template>\n',
      prompt:
        "Click the button, then change the template so the button text reads `Clicked` once the count is above 0 (try `v-if` next lesson if you like).",
    },
    [
      [
        "A file `Card.vue` is used in `App.vue` three times as `<Card />`. How many separate cards are there?",
        ["One shared card", "Three, each with its own data", "None until you register it", "Two"],
        1,
        "Every tag creates its own copy of the component, with its own state.",
      ],
      [
        "What do you write in `<script setup>` to use `Footer.vue` as `<Footer />`?",
        [
          'import Footer from "./Footer.vue";',
          'require("./Footer.vue")',
          "use Footer;",
          "components.add(Footer)",
        ],
        0,
        "An import is all `<script setup>` needs: whatever it imports is available in the template.",
      ],
    ],
  ),

  /* -------------------------------------------------------------- 2: props and events */
  lesson(
    "vue-2-1",
    "Props: data passed down",
    10,
    [
      p(
        "A component that always shows the same words is not much use. **Props** are the inputs of a component: the parent hands them down as attributes, and the component reads them.",
      ),
      vue(
        '<!-- Greeting.vue -->\n<script setup>\ndefineProps({\n  name: { type: String, default: "friend" },\n});\n</script>\n\n<template>\n  <p>Hello, {{ name }}</p>\n</template>\n\n<!-- App.vue -->\n<Greeting name="Asha" />\n<Greeting />',
        "A prop with a default",
      ),
      p(
        'A plain attribute gives a **string**. To pass a number, a boolean or a variable, put a colon in front of the name: `:age="17"`, `:student="currentStudent"`. The colon means \'this is an expression, not text\'.',
      ),
      list([
        "Data flows **down**: parent to child. A child never changes its props; if it must tell the parent something, it sends an **event** (next lesson).",
        "`defineProps` takes a list of names, or an object with types and defaults, as above.",
        "In the script, use `const props = defineProps(...)` and read `props.name`. In the template just write `name`.",
      ]),
      warn(
        '`<Card count="5" />` passes the **text** `"5"`. Write `:count="5"` to pass the number 5.',
      ),
    ],
    {
      code: '<script setup>\nconst props = defineProps({\n  name: { type: String, default: "friend" },\n  marks: { type: Number, default: 0 },\n});\n</script>\n\n<template>\n  <p>{{ props.name }} scored {{ props.marks }}</p>\n</template>\n',
      prompt:
        "This file is a component. In the editor you can see it with its defaults. Change a default and run again.",
    },
    [
      [
        "How do you pass the number 90 to a prop named `marks`?",
        ['marks="90"', ':marks="90"', "marks=(90)", "{marks: 90}"],
        1,
        'The colon makes the value an expression, so it stays a number. Without it the prop is the text `"90"`.',
      ],
      [
        "Which way does data flow between components?",
        [
          "Child to parent",
          "Parent to child, through props",
          "Both ways, automatically",
          "Sideways",
        ],
        1,
        "Props flow down. A child asks the parent for changes with events.",
      ],
    ],
  ),
  lesson(
    "vue-2-2",
    "State, events and computed values",
    12,
    [
      p(
        '**State** is data that changes while the page is open. Make it with `ref`, change it in a function, and Vue redraws only what depends on it. **Events** let the user trigger those changes: `@click="..."` listens for clicks.',
      ),
      vue(
        '<script setup>\nimport { ref, computed } from "vue";\n\nconst price = ref(500);\nconst qty = ref(1);\nconst total = computed(() => price.value * qty.value);\n\nfunction add() {\n  qty.value += 1;\n}\n</script>\n\n<template>\n  <p>{{ qty }} x ₹{{ price }} = ₹{{ total }}</p>\n  <button @click="add">One more</button>\n</template>',
        "Events and a computed value",
      ),
      p(
        "`computed` is a value worked out **from other state**. It stays in step by itself, and it is only recalculated when something it uses changes. Prefer it to copying values by hand.",
      ),
      p(
        "A child talks to its parent with an **emitted event**. The child declares it with `defineEmits` and calls `emit`; the parent listens with `@name`:",
      ),
      vue(
        '<!-- Like.vue -->\n<script setup>\nconst emit = defineEmits(["liked"]);\n</script>\n<template>\n  <button @click="emit(\'liked\')">Like</button>\n</template>\n\n<!-- App.vue -->\n<Like @liked="likes++" />',
        "A child tells the parent",
      ),
      tip("An event name says what happened (`liked`, `saved`), not what the parent should do."),
    ],
    {
      code: '<script setup>\nimport { ref, computed } from "vue";\n\nconst qty = ref(1);\nconst total = computed(() => qty.value * 120);\n</script>\n\n<template>\n  <main>\n    <p id="total">Total: ₹{{ total }}</p>\n    <button @click="qty++">Add one</button>\n  </main>\n</template>\n',
      prompt: "Add a second button that takes one away, but never goes below 1.",
    },
    [
      [
        "Why use `computed` for `total = price * qty` instead of setting `total` in every function?",
        [
          "It is faster to type",
          "It stays correct by itself whenever price or qty changes",
          "Refs cannot hold numbers",
          "It runs only once, ever",
        ],
        1,
        "A computed value follows what it depends on, so you cannot forget to update it.",
      ],
      [
        "How does a child component tell its parent that something happened?",
        [
          "It changes the parent's data directly",
          "It emits an event the parent listens for",
          "It calls `parent.update()`",
          "It cannot",
        ],
        1,
        "Events go up, props go down. That keeps each piece easy to follow.",
      ],
    ],
  ),

  /* ----------------------------------------------------------- 3: lists and conditions */
  lesson(
    "vue-3-1",
    "Lists with v-for",
    10,
    [
      p(
        "Real pages show collections: students, products, messages. `v-for` repeats an element once for each item in an array.",
      ),
      vue(
        '<script setup>\nconst courses = ["HTML", "CSS", "Vue"];\n</script>\n\n<template>\n  <ul>\n    <li v-for="course in courses" :key="course">{{ course }}</li>\n  </ul>\n</template>',
        "One <li> for each course",
      ),
      p(
        "The `:key` tells Vue **which item is which**. When the list changes (an item is removed, the order changes) Vue uses the keys to move the right elements and keep their state. Use something **unique and stable**, such as an `id`.",
      ),
      list([
        '`v-for="(item, index) in items"` also gives the position.',
        '`v-for="n in 5"` counts from 1 to 5.',
        "Put `v-for` on the element that should repeat, not on its parent.",
      ]),
      warn(
        "Do not use the position as the key if items can be removed or reordered: the keys then stick to places, not items, and state (a ticked box, typed text) jumps to the wrong row.",
      ),
    ],
    {
      code: '<script setup>\nimport { ref } from "vue";\nconst students = ref([\n  { id: 1, name: "Asha" },\n  { id: 2, name: "Ravi" },\n]);\n</script>\n\n<template>\n  <ul>\n    <li v-for="s in students" :key="s.id">{{ s.name }}</li>\n  </ul>\n</template>\n',
      prompt: "Add a third student, and show each one's position as `1. Asha`.",
    },
    [
      [
        "What makes a good `:key` in a list of students?",
        [
          "The position in the array",
          "A random number each time",
          "The student's unique id",
          "The word `key`",
        ],
        2,
        "A key must be unique among the items and stay the same for the same item.",
      ],
      [
        "Where does `v-for` go?",
        [
          "On the parent `<ul>`, to repeat the list",
          "On the element that should be repeated",
          "In the script",
          "On the root of the component",
        ],
        1,
        "The element with `v-for` is the one drawn once per item.",
      ],
    ],
  ),
  lesson(
    "vue-3-2",
    "Showing things only sometimes",
    10,
    [
      p(
        "A page changes with the situation: a message when a list is empty, a button only for signed-in users.",
      ),
      list([
        '`v-if="condition"` adds the element only when the condition is true. `v-else-if` and `v-else` give the other cases.',
        '`v-show="condition"` always keeps the element but hides it with CSS. Use it for things that flip often.',
        "A `<template v-if>` wraps several elements under one condition without adding a tag.",
      ]),
      vue(
        '<script setup>\nimport { ref, computed } from "vue";\nconst items = ref([]);\nconst empty = computed(() => items.value.length === 0);\n</script>\n\n<template>\n  <p v-if="empty">Nothing here yet.</p>\n  <ul v-else>\n    <li v-for="i in items" :key="i">{{ i }}</li>\n  </ul>\n</template>',
        "An empty state",
      ),
      p(
        "To show **part** of a list, make a `computed` that filters it, and loop over that. The original data stays untouched.",
      ),
      tip(
        "Always plan the empty state. A list that shows nothing at all looks broken; one that says what to do next looks finished.",
      ),
    ],
    {
      code: '<script setup>\nimport { ref, computed } from "vue";\nconst tasks = ref([\n  { id: 1, text: "Read", done: true },\n  { id: 2, text: "Write", done: false },\n]);\nconst open = computed(() => tasks.value.filter((t) => !t.done));\n</script>\n\n<template>\n  <ul>\n    <li v-for="t in open" :key="t.id">{{ t.text }}</li>\n  </ul>\n  <p v-if="open.length === 0">All done.</p>\n</template>\n',
      prompt: "Add a checkbox that, when ticked, shows all the tasks, finished ones too.",
    },
    [
      [
        "What is the difference between `v-if` and `v-show`?",
        [
          "None",
          "`v-if` adds or removes the element; `v-show` keeps it and hides it with CSS",
          "`v-show` removes the element from the page",
          "`v-if` only works on lists",
        ],
        1,
        "`v-if` creates and destroys; `v-show` toggles `display: none`.",
      ],
      [
        "How do you show only the unfinished tasks without changing the data?",
        [
          "Delete the finished ones",
          "Loop over a `computed` that filters the array",
          "Use `v-else` on the list",
          "You can't",
        ],
        1,
        "A computed filter leaves the original array alone and updates itself.",
      ],
    ],
  ),

  /* ---------------------------------------------------------------------------- 4: forms */
  lesson(
    "vue-4-1",
    "v-model: inputs that follow your data",
    10,
    [
      p(
        "A form field has a value of its own, and your data has one too. `v-model` joins them: typing changes the data, and changing the data changes the field.",
      ),
      vue(
        '<script setup>\nimport { ref } from "vue";\nconst name = ref("");\nconst plan = ref("free");\nconst agree = ref(false);\n</script>\n\n<template>\n  <input v-model="name" placeholder="Your name" />\n  <select v-model="plan">\n    <option value="free">Free</option>\n    <option value="pro">Pro</option>\n  </select>\n  <label><input type="checkbox" v-model="agree" /> I agree</label>\n  <p>{{ name }} chose {{ plan }}{{ agree ? ", agreed" : "" }}</p>\n</template>',
        "Three fields, one data each",
      ),
      list([
        "Text fields and textareas bind a string. A checkbox binds `true` or `false`. A select binds the chosen `value`.",
        "`v-model.trim` removes spaces at the ends, and `v-model.number` turns the text into a number.",
        "Give every field a `<label>`, joined with `for` and `id`, so everyone can find and use it.",
      ]),
      warn(
        'Start the data with the right type: `ref("")` for text, `ref(false)` for a checkbox, `ref(0)` for a number.',
      ),
    ],
    {
      code: '<script setup>\nimport { ref } from "vue";\nconst name = ref("");\n</script>\n\n<template>\n  <main>\n    <label for="n">Your name</label>\n    <input id="n" v-model.trim="name" />\n    <p id="hello">Hello, {{ name || "stranger" }}</p>\n  </main>\n</template>\n',
      prompt: "Add a checkbox `Shout` that makes the greeting upper case when it is ticked.",
    },
    [
      [
        "What does `v-model` do on an input?",
        [
          "Only shows the data",
          "Keeps the input's value and your data in step, both ways",
          "Validates the input",
          "Sends the form",
        ],
        1,
        "It is both the `:value` and the `@input` in one.",
      ],
      [
        "What type of data does a checkbox with `v-model` give?",
        ["A string", "A number", "true or false", "An array of strings only"],
        2,
        "A single checkbox binds a boolean.",
      ],
    ],
  ),
  lesson(
    "vue-4-2",
    "Forms that check their input",
    12,
    [
      p(
        "People make mistakes. A good form tells them what is wrong, **where**, and how to fix it, without hiding the field they were using.",
      ),
      vue(
        '<script setup>\nimport { ref, computed } from "vue";\nconst email = ref("");\nconst sent = ref(false);\nconst problem = computed(() =>\n  email.value.includes("@") ? "" : "Enter an email with an @."\n);\nfunction submit() {\n  if (!problem.value) sent.value = true;\n}\n</script>\n\n<template>\n  <form @submit.prevent="submit">\n    <input v-model="email" />\n    <p v-if="problem" class="error">{{ problem }}</p>\n    <button :disabled="Boolean(problem)">Join</button>\n  </form>\n  <p v-if="sent">Welcome!</p>\n</template>',
        "A computed error, a disabled button",
      ),
      list([
        "`@submit.prevent` stops the browser reloading the page, then runs your function.",
        "Work out each problem with `computed`: the error is **derived** from the data, never stored.",
        '`:disabled="..."` binds an attribute to an expression.',
        "Check on the server too: browser checks help people, but they can be skipped.",
      ]),
      tip(
        "Show an error next to the field it is about, in plain words: 'Use at least 8 characters', not 'Invalid'.",
      ),
    ],
    {
      code: '<script setup>\nimport { ref, computed } from "vue";\nconst password = ref("");\nconst short = computed(() => password.value.length < 8);\n</script>\n\n<template>\n  <form @submit.prevent>\n    <label for="pw">Password</label>\n    <input id="pw" type="password" v-model="password" />\n    <p v-if="short" id="error">Use at least 8 characters.</p>\n    <button :disabled="short">Save</button>\n  </form>\n</template>\n',
      prompt: "Also require at least one digit, with its own message.",
    },
    [
      [
        "What does `@submit.prevent` do?",
        [
          "Blocks the submit button",
          "Stops the page reloading and runs your handler",
          "Deletes the form",
          "Validates the fields",
        ],
        1,
        "`.prevent` calls `event.preventDefault()` for you.",
      ],
      [
        "Where should the text of an error message come from?",
        [
          "A variable you set in every handler",
          "A computed value worked out from the data",
          "The server only",
          "The label",
        ],
        1,
        "Worked out from the data, an error cannot go out of date.",
      ],
    ],
  ),

  /* ------------------------------------------------------------------- 5: fetching data */
  lesson(
    "vue-5-1",
    "Loading data from a server",
    12,
    [
      p(
        "Most apps ask a server for their data. The answer takes time and can fail, so the page needs three states: **loading**, **failed**, and **done** (which may be empty).",
      ),
      vue(
        '<script setup>\nimport { ref, onMounted } from "vue";\n\nconst students = ref([]);\nconst loading = ref(true);\nconst failed = ref(false);\n\nonMounted(async () => {\n  try {\n    const res = await fetch("/api/students");\n    if (!res.ok) throw new Error("bad answer");\n    students.value = await res.json();\n  } catch {\n    failed.value = true;\n  } finally {\n    loading.value = false;\n  }\n});\n</script>\n\n<template>\n  <p v-if="loading">Loading...</p>\n  <p v-else-if="failed">Could not load the students.</p>\n  <p v-else-if="students.length === 0">No students yet.</p>\n  <ul v-else>\n    <li v-for="s in students" :key="s.id">{{ s.name }}</li>\n  </ul>\n</template>',
        "Loading, error, empty and data",
      ),
      list([
        "`onMounted` runs once, when the component first appears. That is the place to start the request.",
        "`fetch` does not fail on a 404 or 500. Check `res.ok` yourself.",
        "Use `try`, `catch` and `finally` so the loading state always ends.",
      ]),
      tip(
        "The order of the `v-if` chain matters: ask about loading first, then failure, then empty.",
      ),
    ],
    {
      code: '<script setup>\nimport { ref, onMounted } from "vue";\nconst message = ref("Loading...");\nonMounted(() => {\n  setTimeout(() => (message.value = "Ready"), 100);\n});\n</script>\n\n<template>\n  <p>{{ message }}</p>\n</template>\n',
      prompt:
        "Replace the timer with a real `fetch` of any JSON address and show a field from the answer.",
    },
    [
      [
        "When should a component start loading its data?",
        ["In the template", "In `onMounted`", "In `v-if`", "Never"],
        1,
        "`onMounted` runs after the component has appeared, once.",
      ],
      [
        "A server answers 500. What does `fetch` do?",
        ["Throws an error", "Gives a response with `ok` false", "Returns null", "Retries"],
        1,
        "`fetch` only throws on network failure. Always check `res.ok`.",
      ],
    ],
  ),
  lesson(
    "vue-5-2",
    "Sending data",
    12,
    [
      p(
        "Saving is the other half: send what the user entered, then show that it worked (or did not).",
      ),
      vue(
        '<script setup>\nimport { ref } from "vue";\nconst note = ref("");\nconst status = ref("");\n\nasync function save() {\n  status.value = "Saving...";\n  const res = await fetch("/api/notes", {\n    method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify({ text: note.value }),\n  });\n  status.value = res.ok ? "Saved" : "Could not save";\n}\n</script>\n\n<template>\n  <form @submit.prevent="save">\n    <input v-model="note" />\n    <button :disabled="!note">Save</button>\n  </form>\n  <p>{{ status }}</p>\n</template>',
        "A POST with a JSON body",
      ),
      list([
        '`method: "POST"` and a `body` of JSON text. The header tells the server how to read it.',
        "Say what is happening: 'Saving...', then 'Saved'. Silence looks like a broken button.",
        "Disable the button while a request is in flight, so a double click does not send two.",
      ]),
      warn("Never trust only the client: the server must also check what it is sent."),
    ],
    {
      code: '<script setup>\nimport { ref } from "vue";\nconst busy = ref(false);\nasync function run() {\n  busy.value = true;\n  await new Promise((done) => setTimeout(done, 200));\n  busy.value = false;\n}\n</script>\n\n<template>\n  <button :disabled="busy" @click="run">{{ busy ? "Working..." : "Go" }}</button>\n</template>\n',
      prompt: "Count how many times the job finished, and show the count.",
    },
    [
      [
        "Which tells the server that the body is JSON?",
        [
          "`method: POST`",
          '`headers: { "Content-Type": "application/json" }`',
          "`body: json`",
          "`mode: json`",
        ],
        1,
        "The Content-Type header says how to read the body.",
      ],
      [
        "Why disable the button while saving?",
        [
          "To make it grey",
          "To stop a second click sending the same request again",
          "Because buttons break",
          "To save memory",
        ],
        1,
        "A double click would otherwise send the data twice.",
      ],
    ],
  ),

  /* -------------------------------------------------------------------------- 6: routing */
  lesson(
    "vue-6-1",
    "Pages with Vue Router",
    12,
    [
      p(
        "A single-page app shows different pages without reloading. **Vue Router** matches the address to a component. Real projects start the app in `main.js`; so does this editor when the file exists.",
      ),
      jsCode(
        '// router.js\nimport { createRouter, createWebHistory } from "vue-router";\nimport Home from "./Home.vue";\nimport About from "./About.vue";\n\nexport default createRouter({\n  history: createWebHistory(),\n  routes: [\n    { path: "/", component: Home },\n    { path: "/about", component: About },\n  ],\n});\n\n// main.js\nimport { createApp } from "vue";\nimport App from "./App.vue";\nimport router from "./router.js";\n\ncreateApp(App).use(router).mount("#app");',
        "A router with two pages",
      ),
      vue(
        '<!-- App.vue -->\n<template>\n  <nav>\n    <RouterLink to="/">Home</RouterLink>\n    <RouterLink to="/about">About</RouterLink>\n  </nav>\n  <RouterView />\n</template>',
        "Links and the place the page appears",
      ),
      list([
        '`<RouterLink to="/about">` is a link that changes the page without reloading.',
        "`<RouterView />` is the hole where the matched page appears.",
        "Pages are ordinary components. Keep them in their own files, such as `Home.vue`.",
      ]),
    ],
    {
      code: "<template>\n  <main>\n    <h1>Home</h1>\n    <p>Routing needs main.js and router.js. Open the Routing tasks to build one.</p>\n  </main>\n</template>\n",
      prompt: "Read the router above, then try the first Routing task to build it for real.",
    },
    [
      [
        "What does `<RouterView />` do?",
        [
          "Links to a page",
          "Shows the component that matches the address",
          "Reloads the page",
          "Lists all routes",
        ],
        1,
        "It is the slot where the current page appears.",
      ],
      [
        "Why use `<RouterLink>` and not `<a href>`?",
        [
          "It looks nicer",
          "It changes the page without reloading the whole app",
          "It is required by HTML",
          "It is faster to type",
        ],
        1,
        "A normal link asks the server for a new page; RouterLink swaps the component in place.",
      ],
    ],
  ),
  lesson(
    "vue-6-2",
    "Route parameters and guards",
    12,
    [
      p(
        "Some pages are the same shape with different data: `/students/1`, `/students/2`. A `:` in the path makes a **parameter**.",
      ),
      jsCode(
        '{ path: "/students/:id", component: Student }\n\n// Student.vue\nimport { useRoute } from "vue-router";\nconst route = useRoute();\n// route.params.id is "1" for /students/1',
        "A route with a parameter",
      ),
      p(
        "Parameters are always **text**. Convert with `Number(route.params.id)` before looking an item up by a numeric id.",
      ),
      p(
        "A **guard** runs before every page change and can send the visitor somewhere else. It is how 'you must sign in' works:",
      ),
      jsCode(
        'router.beforeEach((to) => {\n  if (to.path === "/dashboard" && !auth.loggedIn) return "/login";\n});',
        "Sending signed-out visitors to the login page",
      ),
      list([
        "`useRouter()` gives you `push(path)` to move to another page from code.",
        "A guard that returns a path redirects; returning nothing lets the visit through.",
        "A guard is a convenience, not security: the server must refuse the data as well.",
      ]),
    ],
    {
      code: '<script setup>\nconst name = "Asha";\n</script>\n\n<template>\n  <h1>Student {{ name }}</h1>\n</template>\n',
      prompt:
        "Think about where `name` would come from if the address was /students/2, then try the task.",
    },
    [
      [
        "In the route `/students/:id`, what type is `route.params.id`?",
        ["A number", "A string", "A boolean", "An object"],
        1,
        "Everything in an address is text. Convert it when you need a number.",
      ],
      [
        "What can a guard do?",
        [
          "Only block the page",
          "Redirect the visitor to another path before the page shows",
          "Change the CSS",
          "Close the browser",
        ],
        1,
        "Returning a path from `beforeEach` sends the visitor there instead.",
      ],
    ],
  ),

  /* -------------------------------------------------------------------- 7: shared state */
  lesson(
    "vue-7-1",
    "A store for shared state",
    12,
    [
      p(
        "When two distant components need the same data (the cart, the signed-in user), passing props through every layer gets clumsy. A **store** keeps that state in one place that any component can read. **Pinia** is Vue's store.",
      ),
      jsCode(
        'import { defineStore } from "pinia";\n\nexport const useCart = defineStore("cart", {\n  state: () => ({ items: [] }),\n  getters: {\n    count: (state) => state.items.length,\n  },\n  actions: {\n    add(name) {\n      this.items.push(name);\n    },\n  },\n});',
        "A cart store: state, getters and actions",
      ),
      vue(
        '<script setup>\nimport { useCart } from "./cart.js";\nconst cart = useCart();\n</script>\n<template>\n  <button @click="cart.add(\'Pen\')">Add</button>\n  <p>{{ cart.count }} items</p>\n</template>',
        "Any component can use the store",
      ),
      list([
        "**State** is the data, **getters** are computed values, **actions** are the functions that change it.",
        "Every component that calls `useCart()` gets the **same** store.",
        "Install Pinia once, in `main.js`: `createApp(App).use(createPinia())`.",
      ]),
      tip(
        "Keep only truly shared state in a store. A field's text belongs in the component that owns the field.",
      ),
    ],
    {
      code: '<script setup>\nimport { reactive } from "vue";\n\n// A tiny shared object: every component that imports it sees the same one.\nconst state = reactive({ count: 0 });\n</script>\n\n<template>\n  <button @click="state.count++">{{ state.count }}</button>\n</template>\n',
      prompt: "Change `reactive` to hold two numbers, and show their sum.",
    },
    [
      [
        "What is a Pinia getter?",
        [
          "A function that fetches data",
          "A computed value based on the store's state",
          "A way to delete state",
          "A component",
        ],
        1,
        "Getters are computed properties of the store.",
      ],
      [
        "Two components call `useCart()`. How many carts are there?",
        ["Two", "One, shared", "None until saved", "It depends on the order"],
        1,
        "A store is created once; every call returns it.",
      ],
    ],
  ),
  lesson(
    "vue-7-2",
    "Your own composables",
    10,
    [
      p(
        "A **composable** is a function that uses Vue's reactivity and returns state and functions to share a piece of behaviour. By habit its name starts with `use`.",
      ),
      jsCode(
        'import { ref } from "vue";\n\nexport function useToggle(start = false) {\n  const on = ref(start);\n  const toggle = () => (on.value = !on.value);\n  return { on, toggle };\n}',
        "A composable: a reusable toggle",
      ),
      vue(
        '<script setup>\nimport { useToggle } from "./useToggle.js";\nconst { on, toggle } = useToggle();\n</script>\n<template>\n  <button @click="toggle">{{ on ? "On" : "Off" }}</button>\n</template>',
        "Using it",
      ),
      list([
        "Each call creates **new** state, so two components using `useToggle()` each get their own toggle. (A store is what you want for shared state.)",
        "Composables can use `ref`, `computed`, `watch` and lifecycle hooks like `onMounted`.",
        "Return refs inside a plain object; destructure them where you use them.",
      ]),
    ],
    {
      code: '<script setup>\nimport { ref } from "vue";\n\nfunction useCounter() {\n  const count = ref(0);\n  const add = () => count.value++;\n  return { count, add };\n}\nconst { count, add } = useCounter();\n</script>\n\n<template>\n  <button @click="add">{{ count }}</button>\n</template>\n',
      prompt: "Give `useCounter` a `reset` function and a button for it.",
    },
    [
      [
        "Two components each call `useToggle()`. Do they share the toggle?",
        ["Yes, always", "No, each gets its own", "Only if they are siblings", "Only after refresh"],
        1,
        "A composable creates fresh state on every call. Share state with a store.",
      ],
      [
        "By habit, how is a composable named?",
        ["`getX`", "`useX`", "`xHook`", "`Xcomposable`"],
        1,
        "`useCounter`, `useToggle`: the `use` prefix signals it is a composable.",
      ],
    ],
  ),

  /* ----------------------------------------------------------------------- 8: performance */
  lesson(
    "vue-8-1",
    "Compute once, watch what changes",
    12,
    [
      p(
        "A page feels fast when it does less. Vue already redraws only what changed, but you decide **how much work** each change causes.",
      ),
      list([
        "`computed` **caches**: it recalculates only when something it reads changes. A method called in the template runs again on every redraw.",
        "`watch(source, callback)` runs code **when a value changes**: saving a draft, starting a search. It is not for things you can compute.",
        "Watch a `computed` to ignore changes that do not matter, such as extra spaces in a search box.",
      ]),
      vue(
        '<script setup>\nimport { ref, computed, watch } from "vue";\n\nconst query = ref("");\nconst clean = computed(() => query.value.trim().toLowerCase());\nconst searches = ref(0);\n\nwatch(clean, () => (searches.value += 1));\n</script>',
        "The watcher only fires when the cleaned text changes",
      ),
      warn(
        "Do not put slow work, or changes to state, inside a `computed`. A computed only calculates and returns.",
      ),
      tip(
        "Measure before you optimise. Most pages are fast enough: clear code beats a clever trick.",
      ),
    ],
    {
      code: '<script setup>\nimport { ref, computed } from "vue";\nconst numbers = ref([4, 8, 15, 16]);\nconst total = computed(() => numbers.value.reduce((a, b) => a + b, 0));\n</script>\n\n<template>\n  <p>Total {{ total }}</p>\n  <button @click="numbers.push(23)">Add 23</button>\n</template>\n',
      prompt: "Add an `average` computed value that uses `total`.",
    },
    [
      [
        "When does a `computed` run again?",
        ["On every redraw", "Only when a value it read has changed", "Every second", "Never"],
        1,
        "That caching is what makes it cheaper than a method in the template.",
      ],
      [
        "What is `watch` for?",
        [
          "Working out a value to display",
          "Running code when a value changes, such as a save or a search",
          "Making the page faster by itself",
          "Replacing `v-if`",
        ],
        1,
        "Use computed for values to show; use watch for side effects.",
      ],
    ],
  ),
  lesson(
    "vue-8-2",
    "Rendering less",
    10,
    [
      p("Keys, small components and shallow data keep long lists quick."),
      list([
        '**Keys by id.** With `:key="item.id"` Vue reuses the right row when the list changes. With the index as key, a row\'s own state can end up on the wrong item.',
        "**Small components.** A child redraws only when its own props change, so splitting a busy page lets the rest stand still.",
        "**`shallowRef`** keeps the value reactive only when you replace it as a whole. It suits big read-only data such as a list of 10 000 rows.",
        "**`v-once`** draws an element one time and never again, for content that never changes.",
        "**Pagination or 'show more'** beats drawing thousands of rows at once.",
      ]),
      vue(
        '<li v-for="row in rows" :key="row.id">\n  <RowItem :row="row" />\n</li>',
        "Keyed by id, one small component per row",
      ),
      tip(
        "A list that draws 20 rows and offers 'Show 20 more' is easier to use and faster than one that draws everything.",
      ),
    ],
    {
      code: '<script setup>\nimport { ref, computed } from "vue";\nconst all = Array.from({ length: 50 }, (_, i) => "Item " + (i + 1));\nconst shown = ref(5);\nconst visible = computed(() => all.slice(0, shown.value));\n</script>\n\n<template>\n  <ul>\n    <li v-for="item in visible" :key="item">{{ item }}</li>\n  </ul>\n  <button @click="shown += 5">Show 5 more</button>\n</template>\n',
      prompt: "Hide the button when every item is already shown.",
    },
    [
      [
        'Why is `:key="index"` risky when rows can be removed?',
        [
          "It is slower",
          "State can end up on the wrong item after the list changes",
          "It is a syntax error",
          "It breaks `v-if`",
        ],
        1,
        "The index belongs to a place, not an item, so it changes when the list does.",
      ],
      [
        "What does `shallowRef` do?",
        [
          "Makes a value read-only",
          "Tracks only the replacement of the whole value, not what is inside",
          "Deletes old values",
          "Caches the DOM",
        ],
        1,
        "It avoids the cost of watching every field of a big object.",
      ],
    ],
  ),

  /* ------------------------------------------------------------------ 9: a complete project */
  lesson(
    "vue-9-1",
    "Planning a project",
    10,
    [
      p(
        "A project that works is planned in small, checkable steps. Before writing code, answer three questions.",
      ),
      list([
        "**What does a person do?** 'Add a task, tick it, delete it, filter by status, see it again tomorrow.'",
        "**What data is there?** One task: `id`, `text`, `done`. The list of tasks. The current filter.",
        "**Which piece owns it?** The list lives in one place; small components only show it and send events.",
      ]),
      p("Then build in the order a person would use it:"),
      list(
        [
          "Show a fixed list, to get the look right.",
          "Add: a field and a button that put a new item in the list.",
          "Change and remove: tick, edit, delete.",
          "Derive: counts and filters, as `computed` values.",
          "Save: load on start, save on change.",
        ],
        true,
      ),
      tip(
        "Do not try to build everything in one go. Make the list appear, commit, then add one feature at a time.",
      ),
    ],
    {
      code: '<script setup>\nimport { ref } from "vue";\nconst tasks = ref([\n  { id: 1, text: "Plan the project", done: true },\n  { id: 2, text: "Build the list", done: false },\n]);\n</script>\n\n<template>\n  <ul>\n    <li v-for="t in tasks" :key="t.id">{{ t.done ? "done:" : "todo:" }} {{ t.text }}</li>\n  </ul>\n</template>\n',
      prompt:
        "Write down (in a comment) the data your own project would hold, then add one more field to a task.",
    },
    [
      [
        "Which comes first when you start a project?",
        [
          "The final styling",
          "What the person does, and what data that needs",
          "Deploying",
          "A store",
        ],
        1,
        "Know the person's journey and the data before the first line of code.",
      ],
      [
        "Where should the list of tasks live?",
        [
          "In every small component",
          "In one owner, with small components receiving it as props",
          "Only in the CSS",
          "In the URL",
        ],
        1,
        "One owner keeps the data consistent; children show it and send events.",
      ],
    ],
  ),
  lesson(
    "vue-9-2",
    "Finishing and shipping",
    10,
    [
      p("A finished app handles the unhappy paths, works for everyone and can be deployed."),
      list([
        "**All the states.** Loading, empty, error and success each have a clear message.",
        "**Everyone can use it.** Fields have labels, buttons are real `<button>`s, colour is not the only signal, and the page works with the keyboard.",
        "**A small bundle.** Import only what you use and load big pages only when they are visited.",
        "**Checked.** Click through it like a user, with the network off and with a very long name.",
        "**Deployed.** `npm run build` makes a folder of static files that any static host can serve.",
      ]),
      p("Before you call it done, try this list:"),
      list(
        [
          "Reload the page. Is anything lost that should not be?",
          "Make the screen narrow. Does anything overflow?",
          "Use only the keyboard. Can you reach and use everything?",
          "Turn the network off. Does the app say what happened?",
        ],
        true,
      ),
    ],
    {
      code: '<script setup>\nimport { ref } from "vue";\nconst items = ref([]);\nconst text = ref("");\nfunction add() {\n  if (!text.value.trim()) return;\n  items.value.push({ id: Date.now(), text: text.value.trim() });\n  text.value = "";\n}\n</script>\n\n<template>\n  <form @submit.prevent="add">\n    <label for="t">New item</label>\n    <input id="t" v-model="text" />\n    <button>Add</button>\n  </form>\n  <p v-if="items.length === 0">Nothing yet. Add your first item.</p>\n  <ul><li v-for="i in items" :key="i.id">{{ i.text }}</li></ul>\n</template>\n',
      prompt: "Add a delete button to each item.",
    },
    [
      [
        "Which is NOT part of a finished app?",
        [
          "Loading and error messages",
          "Labels on form fields",
          "Only the happy path working",
          "A production build",
        ],
        2,
        "A finished app copes with loading, empty and failed states, not just the case where everything works.",
      ],
      [
        "What does `npm run build` produce?",
        [
          "A running server",
          "A folder of static files ready to host",
          "A database",
          "A test report",
        ],
        1,
        "Vue apps compile to static HTML, CSS and JavaScript.",
      ],
    ],
  ),
];
