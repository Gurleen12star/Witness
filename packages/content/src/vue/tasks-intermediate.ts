import { scenario, scenarioWith } from "../helpers.js";
import { sfc, type VueSpec } from "./kit.js";

const NONE: [string, string, string] = ["", "", ""];

const STUDENTS = [
  { id: 1, name: "Asha", course: "Vue" },
  { id: 2, name: "Ravi", course: "CSS" },
  { id: 3, name: "Bina", course: "HTML" },
];

const MAIN =
  'import { createApp } from "vue";\nimport App from "./App.vue";\nimport router from "./router.js";\n\ncreateApp(App).use(router).mount("#app");\n';

/** Vue Intermediate: forms, fetching data, routing; and the level test. */
export const intermediateSpecs: VueSpec[] = [
  /* ------------------------------------------------------------------ 4: forms */
  {
    id: "vue-4-easy",
    module: "vue-4",
    difficulty: "easy",
    title: "Live greeting",
    text: [
      'Add `<input id="name">` joined to your data with `v-model`, and `<p id="hello">`. The paragraph says `Hello, NAME` as you type. When the box is empty (or only spaces) it says `Hello, stranger`.',
    ],
    example: ["Type Asha", "Hello, Asha"],
    starter: {
      "App.vue": sfc(
        "  <main>\n    <!-- The input and the greeting go here. -->\n  </main>",
        'import { ref } from "vue";',
      ),
    },
    visible: [
      scenario("It starts with stranger", [], [{ selector: "#hello", text: "Hello, stranger" }]),
      scenario(
        "Typing a name",
        [{ type: "#name", text: "Asha" }],
        [{ selector: "#hello", text: "Hello, Asha" }],
      ),
    ],
    hidden: [
      scenario(
        "Spaces alone count as empty",
        [{ type: "#name", text: "   " }],
        [{ selector: "#hello", text: "Hello, stranger" }],
      ),
      scenario(
        "Spaces around a name are trimmed",
        [{ type: "#name", text: "  Ravi " }],
        [{ selector: "#hello", text: "Hello, Ravi" }],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <input id="name" v-model.trim="name" />\n    <p id="hello">Hello, {{ name || "stranger" }}</p>\n  </main>',
        'import { ref } from "vue";\nconst name = ref("");',
      ),
    },
    hints: [
      "Keep the text in a ref and join it to the input with v-model.",
      "v-model.trim removes spaces at both ends, so spaces alone become an empty string.",
      'In the paragraph, show {{ name || "stranger" }}.',
    ],
    mistakes: [
      "Forgetting the stranger case",
      "Trimming only in the display so the data keeps the spaces (fine here, but v-model.trim is simpler)",
    ],
  },
  {
    id: "vue-4-medium",
    module: "vue-4",
    difficulty: "medium",
    title: "A sign-up form",
    text: [
      'Build a sign-up form with `<input id="email">`, `<input id="password" type="password">` and `<button id="join">Join</button>`.',
      'The email needs an `@`: otherwise show `<p id="email-error">Enter an email with an @</p>`. The password needs at least 8 characters: otherwise show `<p id="pw-error">Use at least 8 characters</p>`. Errors are shown only for fields that are not empty.',
      'The button is disabled while anything is wrong or empty. When the form is sent (submit it with `@submit.prevent`) show `<p id="done">Welcome, EMAIL</p>`.',
    ],
    example: ["Type a@b.in and secret123, then Join", "Welcome, a@b.in"],
    starter: {
      "App.vue": sfc(
        '  <form id="signup">\n    <input id="email" />\n    <input id="password" type="password" />\n    <button id="join">Join</button>\n  </form>',
        'import { ref, computed } from "vue";',
      ),
    },
    visible: [
      scenario(
        "The button starts disabled",
        [],
        [
          { selector: "#join", disabled: true },
          { selector: "#email-error", exists: false },
        ],
      ),
      scenario(
        "A bad email shows its error",
        [{ type: "#email", text: "asha" }],
        [{ selector: "#email-error", text: "Enter an email with an @" }],
      ),
      scenario(
        "A good form can be sent",
        [
          { type: "#email", text: "a@b.in" },
          { type: "#password", text: "secret123" },
          { submit: "#signup" },
        ],
        [
          { selector: "#join", disabled: false },
          { selector: "#done", text: "Welcome, a@b.in" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "A short password shows its error",
        [
          { type: "#email", text: "a@b.in" },
          { type: "#password", text: "short" },
        ],
        [
          { selector: "#pw-error", text: "Use at least 8 characters" },
          { selector: "#join", disabled: true },
          { selector: "#email-error", exists: false },
        ],
      ),
      scenario(
        "Nothing is welcomed before sending",
        [
          { type: "#email", text: "a@b.in" },
          { type: "#password", text: "secret123" },
        ],
        [{ selector: "#done", exists: false }],
      ),
      scenario(
        "Fixing the mistakes removes the errors",
        [
          { type: "#email", text: "asha" },
          { type: "#email", text: "asha@b.in" },
        ],
        [{ selector: "#email-error", exists: false }],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <form id="signup" @submit.prevent="send">\n    <input id="email" v-model="email" />\n    <p v-if="emailError" id="email-error">{{ emailError }}</p>\n    <input id="password" type="password" v-model="password" />\n    <p v-if="pwError" id="pw-error">{{ pwError }}</p>\n    <button id="join" :disabled="!ok">Join</button>\n    <p v-if="sent" id="done">Welcome, {{ email }}</p>\n  </form>',
        'import { ref, computed } from "vue";\n\nconst email = ref("");\nconst password = ref("");\nconst sent = ref(false);\n\nconst emailError = computed(() =>\n  email.value && !email.value.includes("@") ? "Enter an email with an @" : "",\n);\nconst pwError = computed(() =>\n  password.value && password.value.length < 8 ? "Use at least 8 characters" : "",\n);\nconst ok = computed(\n  () => email.value.includes("@") && password.value.length >= 8,\n);\n\nfunction send() {\n  if (ok.value) sent.value = true;\n}',
      ),
    },
    hints: [
      "Make each error a computed value worked out from the field. It is empty when there is nothing to complain about.",
      "Show an error with v-if only when it is not an empty string. The button uses :disabled with a computed ok.",
      "On submit, check ok first and then set a sent flag that shows the welcome message.",
    ],
    mistakes: [
      "Showing errors on empty fields, which scolds the person before they have typed anything",
      "Forgetting `.prevent`, so the page reloads",
    ],
  },
  {
    id: "vue-4-hard",
    module: "vue-4",
    difficulty: "hard",
    title: "An order form",
    text: [
      'Build an order form. A `<select id="plan">` with `Free` (value `free`, price 0), `Pro` (value `pro`, price 500) and `Team` (value `team`, price 1200). A number field `<input id="seats" type="number">` starting at 1 (never below 1, even if the person types less). A checkbox `<input id="gift" type="checkbox">` that adds 50.',
      'Show `<p id="total">Total: N</p>` which is price x seats, plus 50 for a gift. The plan starts as `free`.',
      'The form `<form id="order">` shows, once it is submitted, `<p id="summary">PLAN x SEATS = N</p>` using the plan\'s value, for example `pro x 3 = 1500`.',
    ],
    example: ["Choose Pro, seats 3, submit", "pro x 3 = 1500"],
    starter: {
      "App.vue": sfc(
        '  <form id="order">\n    <select id="plan">\n      <option value="free">Free</option>\n      <option value="pro">Pro</option>\n      <option value="team">Team</option>\n    </select>\n    <input id="seats" type="number" />\n    <label><input id="gift" type="checkbox" /> Gift</label>\n    <button>Order</button>\n  </form>',
        'import { ref, computed } from "vue";\n\nconst PRICES = { free: 0, pro: 500, team: 1200 };',
      ),
    },
    visible: [
      scenario("It starts free, one seat", [], [{ selector: "#total", text: "Total: 0" }]),
      scenario(
        "Pro for three seats",
        [
          { select: "#plan", value: "pro" },
          { type: "#seats", text: "3" },
        ],
        [{ selector: "#total", text: "Total: 1500" }],
      ),
      scenario(
        "Submitting shows the summary",
        [{ select: "#plan", value: "pro" }, { type: "#seats", text: "3" }, { submit: "#order" }],
        [{ selector: "#summary", text: "pro x 3 = 1500" }],
      ),
    ],
    hidden: [
      scenario(
        "A gift adds fifty",
        [{ select: "#plan", value: "team" }, { click: "#gift" }],
        [{ selector: "#total", text: "Total: 1250" }],
      ),
      scenario(
        "Fewer than one seat counts as one",
        [
          { select: "#plan", value: "pro" },
          { type: "#seats", text: "0" },
        ],
        [{ selector: "#total", text: "Total: 500" }],
      ),
      scenario(
        "No summary before submitting",
        [{ select: "#plan", value: "pro" }],
        [{ selector: "#summary", exists: false }],
      ),
      scenario(
        "The gift is in the summary total",
        [
          { click: "#gift" },
          { type: "#seats", text: "2" },
          { select: "#plan", value: "pro" },
          { submit: "#order" },
        ],
        [{ selector: "#summary", text: "pro x 2 = 1050" }],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <form id="order" @submit.prevent="submitted = true">\n    <select id="plan" v-model="plan">\n      <option value="free">Free</option>\n      <option value="pro">Pro</option>\n      <option value="team">Team</option>\n    </select>\n    <input id="seats" type="number" v-model.number="seats" />\n    <label><input id="gift" type="checkbox" v-model="gift" /> Gift</label>\n    <p id="total">Total: {{ total }}</p>\n    <button>Order</button>\n    <p v-if="submitted" id="summary">{{ plan }} x {{ count }} = {{ total }}</p>\n  </form>',
        'import { ref, computed } from "vue";\n\nconst PRICES = { free: 0, pro: 500, team: 1200 };\n\nconst plan = ref("free");\nconst seats = ref(1);\nconst gift = ref(false);\nconst submitted = ref(false);\n\nconst count = computed(() => Math.max(1, Number(seats.value) || 1));\nconst total = computed(() => PRICES[plan.value] * count.value + (gift.value ? 50 : 0));',
      ),
    },
    hints: [
      "Keep plan, seats and gift in refs joined with v-model. Use .number on the seats field.",
      "Make a computed count that is never below 1, then a computed total from the price, count and gift.",
      "Show the summary with v-if on a submitted flag that the form's submit sets.",
    ],
    mistakes: [
      "Using the raw seats value, so 0 or an empty box gives a wrong total",
      'Using the string `"3"` instead of a number (forgetting `.number`)',
    ],
  },

  /* ------------------------------------------------------------ 5: fetching data */
  {
    id: "vue-5-easy",
    module: "vue-5",
    difficulty: "easy",
    title: "A message from the server",
    text: [
      'On start, ask `/api/hello` for its JSON `{ "message": "..." }`. While waiting show `<p id="status">Loading...</p>`. When the answer comes, show `<p id="msg">` with the message and nothing else.',
    ],
    example: ["Server says Namaste", "Namaste"],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <p id="status">Loading...</p>\n  </main>',
        'import { ref, onMounted } from "vue";',
      ),
    },
    visible: [
      scenarioWith(
        "It waits first",
        [],
        [
          { selector: "#status", text: "Loading..." },
          { selector: "#msg", exists: false },
        ],
        { api: { "GET /api/hello": { body: { message: "Namaste" } } } },
      ),
      scenarioWith(
        "Then shows the message",
        [{ respond: true }],
        [
          { selector: "#msg", text: "Namaste" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/hello": { body: { message: "Namaste" } } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "Another message",
        [{ respond: true }],
        [{ selector: "#msg", text: "Vanakkam" }],
        { api: { "GET /api/hello": { body: { message: "Vanakkam" } } } },
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <p v-if="message === null" id="status">Loading...</p>\n    <p v-else id="msg">{{ message }}</p>\n  </main>',
        'import { ref, onMounted } from "vue";\n\nconst message = ref(null);\n\nonMounted(async () => {\n  const res = await fetch("/api/hello");\n  const data = await res.json();\n  message.value = data.message;\n});',
      ),
    },
    hints: [
      "Start the request in onMounted, so it runs once when the component appears.",
      "Keep the message in a ref that starts as null. While it is null, show Loading.",
      "fetch gives a promise: await it, then await res.json() for the data.",
    ],
    mistakes: [
      "Fetching in the template or in a function that runs on every redraw",
      "Showing the loading text and the message together",
    ],
  },
  {
    id: "vue-5-medium",
    module: "vue-5",
    difficulty: "medium",
    title: "Loading, error and empty",
    text: [
      "Load the students from `/api/students` and show every state the page can be in:",
      'While waiting: `<p id="status">Loading...</p>` and nothing else. If the request fails, or the server answers with an error status such as 500: `<p id="error">Could not load students</p>` and `<button id="retry">Try again</button>`. If the list is empty: `<p id="empty">No students yet</p>`. Otherwise a `<ul>` with one `<li>` for each student\'s `name`.',
      "**Try again** goes back to Loading... and asks again. `fetch` does not fail on a 500, so check `res.ok` yourself.",
    ],
    example: ["Server answers 500", "Could not load students and a Try again button"],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <p id="status">Loading...</p>\n  </main>',
        'import { ref, onMounted } from "vue";',
      ),
    },
    visible: [
      scenarioWith(
        "A good answer shows the list",
        [{ respond: true }],
        [
          { selector: "li", count: 3 },
          { selector: "#status", exists: false },
          { selector: "#error", exists: false },
        ],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
      scenarioWith(
        "A server error shows retry",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load students" },
          { selector: "#retry", text: "Try again" },
          { selector: "li", count: 0 },
        ],
        { api: { "GET /api/students": { status: 500, body: { error: "oops" } } } },
      ),
      scenarioWith(
        "An empty list says so",
        [{ respond: true }],
        [
          { selector: "#empty", text: "No students yet" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/students": { body: [] } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "A network failure shows the error",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load students" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/students": { error: true } } },
      ),
      scenarioWith(
        "The names are shown",
        [{ respond: true }],
        [{ selector: "li:nth-of-type(2)", text: "Ravi" }],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
      scenarioWith(
        "Trying again goes back to loading",
        [
          { respond: true },
          { click: "#retry" },
          {
            expect: [
              { selector: "#status", text: "Loading..." },
              { selector: "#error", exists: false },
            ],
          },
        ],
        [],
        { api: { "GET /api/students": { status: 500, body: {} } } },
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <p v-if="state === \'loading\'" id="status">Loading...</p>\n    <div v-else-if="state === \'error\'">\n      <p id="error">Could not load students</p>\n      <button id="retry" @click="load">Try again</button>\n    </div>\n    <p v-else-if="students.length === 0" id="empty">No students yet</p>\n    <ul v-else>\n      <li v-for="s in students" :key="s.id">{{ s.name }}</li>\n    </ul>\n  </main>',
        'import { ref, onMounted } from "vue";\n\nconst state = ref("loading");\nconst students = ref([]);\n\nasync function load() {\n  state.value = "loading";\n  try {\n    const res = await fetch("/api/students");\n    if (!res.ok) throw new Error("bad answer");\n    students.value = await res.json();\n    state.value = "done";\n  } catch {\n    state.value = "error";\n  }\n}\n\nonMounted(load);',
      ),
    },
    hints: [
      "One piece of state saying which of loading, error or done you are in is easier than separate flags.",
      "Put the request in a function called load, which sets loading first. Call it from onMounted and from the retry button.",
      "Inside try, throw if res.ok is false. The catch sets the error state.",
    ],
    mistakes: [
      "Not checking res.ok, so a 500 shows an empty page",
      "Forgetting to set loading again when retrying",
    ],
  },
  {
    id: "vue-5-hard",
    module: "vue-5",
    difficulty: "hard",
    title: "Notes that are saved",
    text: [
      'Load the notes from `GET /api/notes` (a list of `{ id, text }`) into a `<ul>` of `<li>`. Above them, `<input id="note">` and `<button id="save">Save</button>` in a `<form id="form">`.',
      'Submitting sends `POST /api/notes` with the JSON body `{ "text": TEXT }`, the text trimmed. The server answers with the saved note `{ id, text }`, which is added to the **end** of the list, and the box is cleared. Empty text is not sent.',
      'While the request is in flight the button is disabled and says `Saving...`. If the server answers with an error show `<p id="error">Could not save</p>` and keep the text in the box.',
    ],
    example: ["Type Buy milk, Save", "Buy milk is added after the others"],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <form id="form">\n      <input id="note" />\n      <button id="save">Save</button>\n    </form>\n    <ul></ul>\n  </main>',
        'import { ref, onMounted } from "vue";',
      ),
    },
    visible: [
      scenarioWith(
        "The notes load",
        [{ respond: true }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1)", text: "Read" },
        ],
        {
          api: {
            "GET /api/notes": {
              body: [
                { id: 1, text: "Read" },
                { id: 2, text: "Write" },
              ],
            },
          },
        },
      ),
      scenarioWith(
        "Saving adds the note at the end",
        [
          { respond: true },
          { type: "#note", text: "  Buy milk " },
          { submit: "#form" },
          { respond: true },
        ],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(3)", text: "Buy milk" },
          { selector: "#note", value: "" },
        ],
        {
          api: {
            "GET /api/notes": {
              body: [
                { id: 1, text: "Read" },
                { id: 2, text: "Write" },
              ],
            },
            "POST /api/notes": { body: { id: 3, text: "Buy milk" } },
          },
          sent: [{ method: "POST", url: "/api/notes", body: { text: "Buy milk" } }],
        },
      ),
    ],
    hidden: [
      scenarioWith(
        "The button is disabled while saving",
        [
          { respond: true },
          { type: "#note", text: "Ship" },
          { submit: "#form" },
          {
            expect: [
              { selector: "#save", disabled: true },
              { selector: "#save", text: "Saving..." },
            ],
          },
          { respond: true },
        ],
        [
          { selector: "#save", disabled: false },
          { selector: "#save", text: "Save" },
        ],
        {
          api: {
            "GET /api/notes": { body: [] },
            "POST /api/notes": { body: { id: 1, text: "Ship" } },
          },
        },
      ),
      scenarioWith(
        "A failed save shows an error and keeps the text",
        [
          { respond: true },
          { type: "#note", text: "Ship" },
          { submit: "#form" },
          { respond: true },
        ],
        [
          { selector: "#error", text: "Could not save" },
          { selector: "#note", value: "Ship" },
          { selector: "li", count: 0 },
        ],
        { api: { "GET /api/notes": { body: [] }, "POST /api/notes": { status: 500, body: {} } } },
      ),
      scenarioWith(
        "Empty text is not sent",
        [{ respond: true }, { type: "#note", text: "   " }, { submit: "#form" }, { respond: true }],
        [{ selector: "li", count: 0 }],
        {
          api: { "GET /api/notes": { body: [] }, "POST /api/notes": { body: { id: 9, text: "" } } },
          sent: [],
        },
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <form id="form" @submit.prevent="save">\n      <input id="note" v-model="text" />\n      <button id="save" :disabled="saving">{{ saving ? "Saving..." : "Save" }}</button>\n    </form>\n    <p v-if="failed" id="error">Could not save</p>\n    <ul>\n      <li v-for="n in notes" :key="n.id">{{ n.text }}</li>\n    </ul>\n  </main>',
        'import { ref, onMounted } from "vue";\n\nconst notes = ref([]);\nconst text = ref("");\nconst saving = ref(false);\nconst failed = ref(false);\n\nonMounted(async () => {\n  const res = await fetch("/api/notes");\n  notes.value = await res.json();\n});\n\nasync function save() {\n  const clean = text.value.trim();\n  if (!clean || saving.value) return;\n  saving.value = true;\n  failed.value = false;\n  try {\n    const res = await fetch("/api/notes", {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify({ text: clean }),\n    });\n    if (!res.ok) throw new Error("bad answer");\n    notes.value.push(await res.json());\n    text.value = "";\n  } catch {\n    failed.value = true;\n  } finally {\n    saving.value = false;\n  }\n}',
      ),
    },
    hints: [
      "You need these pieces of state: the notes, the text, whether you are saving, and whether the save failed.",
      "Trim the text first and return if it is empty. Set saving before the request and clear it in finally.",
      "Add the server's answer (not your own object) to the list. Only clear the box after a good answer.",
    ],
    mistakes: [
      "Clearing the box before the server has answered, so a failed save loses the text",
      "Adding the typed text instead of the note the server sent back (the id would be missing)",
    ],
  },

  /* ------------------------------------------------------------------ 6: routing */
  {
    id: "vue-6-easy",
    module: "vue-6",
    difficulty: "easy",
    title: "A two-page site",
    text: [
      "Use Vue Router to make two pages: `/` shows `<h1>Home</h1>` (in `Home.vue`) and `/about` shows `<h1>About</h1>` (in `About.vue`).",
      'Above the pages, always visible, `App.vue` has a `<nav>` with `<RouterLink id="home-link" to="/">Home</RouterLink>` and `<RouterLink id="about-link" to="/about">About</RouterLink>`, then the `<RouterView />`. Fill in `router.js`; `main.js` is done for you.',
    ],
    example: ["Click About", "The heading says About"],
    starter: {
      "main.js": MAIN,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\n\nexport default createRouter({\n  history: createWebHistory(),\n  routes: [\n    // Two routes: "/" and "/about".\n  ],\n});\n',
      "App.vue": sfc(
        "  <nav>\n    <!-- Two links. -->\n  </nav>\n  <!-- The page appears here. -->",
      ),
      "Home.vue": sfc("  <h1>Home</h1>"),
      "About.vue": sfc("  <h1>About</h1>"),
    },
    visible: [
      scenario("It starts on the home page", [], [{ selector: "h1", text: "Home" }]),
      scenario(
        "The About link goes to About",
        [{ click: "#about-link" }],
        [
          { selector: "h1", text: "About" },
          { selector: "h1", count: 1 },
        ],
      ),
      scenarioWith("The address /about opens About", [], [{ selector: "h1", text: "About" }], {
        at: "/about",
      }),
      scenario(
        "The links are real links",
        [],
        [{ selector: "#about-link", attr: ["href", "/about"] }],
      ),
    ],
    hidden: [
      scenario(
        "The nav stays on every page",
        [{ click: "#about-link" }],
        [{ selector: "nav a", count: 2 }],
      ),
      scenario(
        "Home again",
        [{ click: "#about-link" }, { click: "#home-link" }],
        [{ selector: "h1", text: "Home" }],
      ),
    ],
    solution: {
      "main.js": MAIN,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\nimport Home from "./Home.vue";\nimport About from "./About.vue";\n\nexport default createRouter({\n  history: createWebHistory(),\n  routes: [\n    { path: "/", component: Home },\n    { path: "/about", component: About },\n  ],\n});\n',
      "App.vue": sfc(
        '  <nav>\n    <RouterLink id="home-link" to="/">Home</RouterLink>\n    <RouterLink id="about-link" to="/about">About</RouterLink>\n  </nav>\n  <RouterView />',
      ),
      "Home.vue": sfc("  <h1>Home</h1>"),
      "About.vue": sfc("  <h1>About</h1>"),
    },
    hints: [
      "Each route is an object with a path and a component.",
      'In router.js import the two pages and list { path: "/", component: Home } and the same for /about.',
      "In App.vue use RouterLink with a to attribute for each link, and RouterView where the page should appear.",
    ],
    mistakes: [
      "Using plain <a href> tags, which reload the page",
      "Leaving out <RouterView />, so no page ever shows",
    ],
  },
  {
    id: "vue-6-medium",
    module: "vue-6",
    difficulty: "medium",
    title: "Student pages",
    text: [
      "The students are in `students.js`. Build these pages: `/students` lists one `<li>` for each student, with a `<RouterLink>` to `/students/ID` showing the name.",
      '`/students/:id` shows `<h1>` with the name, `<p id="course">Course: COURSE</p>` and `<RouterLink id="back" to="/students">Back to students</RouterLink>`. For an id nobody has it shows `<p id="missing">No student with that id</p>`.',
      "The top page `/` redirects to `/students`. Remember: the id in the address is text, so convert it with `Number()`.",
    ],
    example: ["Open /students/2", "Ravi, Course: CSS"],
    starter: {
      "main.js": MAIN,
      "students.js": `export const STUDENTS = ${JSON.stringify(STUDENTS)};\n`,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\n\nexport default createRouter({\n  history: createWebHistory(),\n  routes: [],\n});\n',
      "App.vue": sfc("  <RouterView />"),
      "StudentList.vue": sfc("  <main><!-- The list. --></main>"),
      "StudentPage.vue": sfc("  <main><!-- One student. --></main>"),
    },
    visible: [
      scenario("The home page lands on the list", [], [{ selector: "li", count: 3 }]),
      scenario(
        "A link opens a student",
        [{ click: "li:nth-of-type(2) a" }],
        [
          { selector: "h1", text: "Ravi" },
          { selector: "#course", text: "Course: CSS" },
        ],
      ),
      scenarioWith("Deep link to a student", [], [{ selector: "h1", text: "Bina" }], {
        at: "/students/3",
      }),
    ],
    hidden: [
      scenarioWith(
        "An unknown id",
        [],
        [
          { selector: "#missing", text: "No student with that id" },
          { selector: "h1", exists: false },
        ],
        { at: "/students/99" },
      ),
      scenarioWith("Back to the list", [{ click: "#back" }], [{ selector: "li", count: 3 }], {
        at: "/students/1",
      }),
      scenarioWith(
        "The link href",
        [],
        [{ selector: "li:nth-of-type(1) a", attr: ["href", "/students/1"] }],
        { at: "/students" },
      ),
    ],
    solution: {
      "main.js": MAIN,
      "students.js": `export const STUDENTS = ${JSON.stringify(STUDENTS)};\n`,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\nimport StudentList from "./StudentList.vue";\nimport StudentPage from "./StudentPage.vue";\n\nexport default createRouter({\n  history: createWebHistory(),\n  routes: [\n    { path: "/", redirect: "/students" },\n    { path: "/students", component: StudentList },\n    { path: "/students/:id", component: StudentPage },\n  ],\n});\n',
      "App.vue": sfc("  <RouterView />"),
      "StudentList.vue": sfc(
        '  <main>\n    <ul>\n      <li v-for="s in STUDENTS" :key="s.id">\n        <RouterLink :to="\'/students/\' + s.id">{{ s.name }}</RouterLink>\n      </li>\n    </ul>\n  </main>',
        'import { STUDENTS } from "./students.js";',
      ),
      "StudentPage.vue": sfc(
        '  <main>\n    <template v-if="student">\n      <h1>{{ student.name }}</h1>\n      <p id="course">Course: {{ student.course }}</p>\n    </template>\n    <p v-else id="missing">No student with that id</p>\n    <RouterLink id="back" to="/students">Back to students</RouterLink>\n  </main>',
        'import { computed } from "vue";\nimport { useRoute } from "vue-router";\nimport { STUDENTS } from "./students.js";\n\nconst route = useRoute();\nconst student = computed(() => STUDENTS.find((s) => s.id === Number(route.params.id)));',
      ),
    },
    hints: [
      "Routes: a redirect from /, the list at /students and the page at /students/:id.",
      "In the page, useRoute() gives route.params.id. It is text, so compare with Number(route.params.id).",
      "Make the student a computed value with STUDENTS.find, and show the details with v-if and the message with v-else.",
    ],
    mistakes: [
      "Comparing the text id with a number using ===, so nothing is ever found",
      "Reading route.params.id once instead of using computed, so it does not follow the address",
    ],
  },
  {
    id: "vue-6-hard",
    module: "vue-6",
    difficulty: "hard",
    title: "A page behind a login",
    text: [
      '`auth.js` exports a reactive `auth` object with `loggedIn` (false at the start). Build three pages: `/` shows `<h1>Welcome</h1>`; `/login` shows `<h1>Log in</h1>` and `<button id="login">Log in</button>`; `/dashboard` shows `<h1>Dashboard</h1>` and `<button id="logout">Log out</button>`.',
      "Clicking **Log in** sets `auth.loggedIn` to true and goes to `/dashboard`. Clicking **Log out** sets it to false and goes to `/login`.",
      "A visitor who is not logged in must not see `/dashboard`: a navigation guard in `router.js` sends them to `/login`. A logged-in visitor who opens `/login` is sent to `/dashboard`.",
    ],
    example: ["Open /dashboard when logged out", "The Log in page appears"],
    starter: {
      "main.js": MAIN,
      "auth.js":
        'import { reactive } from "vue";\n\nexport const auth = reactive({ loggedIn: false });\n',
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\n\nexport default createRouter({\n  history: createWebHistory(),\n  routes: [],\n});\n',
      "App.vue": sfc("  <RouterView />"),
      "Home.vue": sfc("  <h1>Welcome</h1>"),
      "Login.vue": sfc("  <main><!-- The login page. --></main>"),
      "Dashboard.vue": sfc("  <main><!-- The dashboard. --></main>"),
    },
    visible: [
      scenario("The home page", [], [{ selector: "h1", text: "Welcome" }]),
      scenarioWith(
        "The dashboard is closed to visitors",
        [],
        [{ selector: "h1", text: "Log in" }],
        { at: "/dashboard" },
      ),
      scenarioWith(
        "Logging in opens the dashboard",
        [{ click: "#login" }],
        [{ selector: "h1", text: "Dashboard" }],
        { at: "/login" },
      ),
    ],
    hidden: [
      scenarioWith(
        "Logging out goes back to the login page",
        [{ click: "#login" }, { click: "#logout" }],
        [{ selector: "h1", text: "Log in" }],
        { at: "/login" },
      ),
      scenarioWith(
        "After logging out the dashboard is closed again",
        [{ click: "#login" }, { click: "#logout" }],
        [{ selector: "#logout", exists: false }],
        { at: "/login" },
      ),
      scenarioWith(
        "A logged-in visitor skips the login page",
        [{ click: "#login" }, { expect: [{ selector: "h1", text: "Dashboard" }] }],
        [{ selector: "#login", exists: false }],
        { at: "/login" },
      ),
    ],
    solution: {
      "main.js": MAIN,
      "auth.js":
        'import { reactive } from "vue";\n\nexport const auth = reactive({ loggedIn: false });\n',
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\nimport { auth } from "./auth.js";\nimport Home from "./Home.vue";\nimport Login from "./Login.vue";\nimport Dashboard from "./Dashboard.vue";\n\nconst router = createRouter({\n  history: createWebHistory(),\n  routes: [\n    { path: "/", component: Home },\n    { path: "/login", component: Login },\n    { path: "/dashboard", component: Dashboard },\n  ],\n});\n\nrouter.beforeEach((to) => {\n  if (to.path === "/dashboard" && !auth.loggedIn) return "/login";\n  if (to.path === "/login" && auth.loggedIn) return "/dashboard";\n});\n\nexport default router;\n',
      "App.vue": sfc("  <RouterView />"),
      "Home.vue": sfc("  <h1>Welcome</h1>"),
      "Login.vue": sfc(
        '  <main>\n    <h1>Log in</h1>\n    <button id="login" @click="login">Log in</button>\n  </main>',
        'import { useRouter } from "vue-router";\nimport { auth } from "./auth.js";\n\nconst router = useRouter();\n\nfunction login() {\n  auth.loggedIn = true;\n  router.push("/dashboard");\n}',
      ),
      "Dashboard.vue": sfc(
        '  <main>\n    <h1>Dashboard</h1>\n    <button id="logout" @click="logout">Log out</button>\n  </main>',
        'import { useRouter } from "vue-router";\nimport { auth } from "./auth.js";\n\nconst router = useRouter();\n\nfunction logout() {\n  auth.loggedIn = false;\n  router.push("/login");\n}',
      ),
    },
    hints: [
      "A guard is router.beforeEach((to) => ...). Returning a path sends the visitor there.",
      "Export the router from router.js after adding the guard, so main.js can use it.",
      "In the pages, useRouter() gives push. Change auth.loggedIn first, then push, so the guard sees the new value.",
    ],
    mistakes: [
      "Pushing before setting loggedIn, so the guard sends the visitor straight back to the login",
      "Only hiding the dashboard link, which does nothing when the address is typed",
    ],
  },

  /* ------------------------------------------------------------------ level test */
  {
    id: "vue-it-1",
    module: "vue-test",
    difficulty: "easy",
    title: "A character counter",
    text: [
      'A `<textarea id="bio">` joined to your data, and `<p id="count">N / 100</p>`, where N is how many characters have been typed. It starts at `0 / 100`. When N is over 100 the paragraph also gets the class `over`.',
    ],
    starter: { "App.vue": "" },
    visible: [
      scenario("It starts at zero", [], [{ selector: "#count", text: "0 / 100" }]),
      scenario(
        "Typing counts",
        [{ type: "#bio", text: "Hello" }],
        [{ selector: "#count", text: "5 / 100" }],
      ),
    ],
    hidden: [
      scenario(
        "Over the limit",
        [{ type: "#bio", text: "x".repeat(101) }],
        [
          { selector: "#count", text: "101 / 100" },
          { selector: "#count", hasClass: "over" },
        ],
      ),
      scenario(
        "At the limit is fine",
        [{ type: "#bio", text: "x".repeat(100) }],
        [{ selector: ".over", exists: false }],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <textarea id="bio" v-model="bio"></textarea>\n    <p id="count" :class="{ over: bio.length > 100 }">{{ bio.length }} / 100</p>\n  </main>',
        'import { ref } from "vue";\nconst bio = ref("");',
      ),
    },
    hints: NONE,
    mistakes: ["Using >= so exactly 100 is counted as over"],
  },
  {
    id: "vue-it-2",
    module: "vue-test",
    difficulty: "easy",
    title: "Pick a colour",
    text: [
      'A `<select id="color">` with `Red` (value `red`) and `Blue` (value `blue`), starting on red. `<p id="chosen">Color: red</p>` follows it, and `<div id="box">` gets the class of the chosen colour.',
    ],
    starter: { "App.vue": "" },
    visible: [
      scenario(
        "It starts on red",
        [],
        [
          { selector: "#chosen", text: "Color: red" },
          { selector: "#box", hasClass: "red" },
        ],
      ),
      scenario(
        "Choosing blue",
        [{ select: "#color", value: "blue" }],
        [
          { selector: "#chosen", text: "Color: blue" },
          { selector: "#box", hasClass: "blue" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Only the chosen class",
        [{ select: "#color", value: "blue" }],
        [{ selector: ".red", exists: false }],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <select id="color" v-model="color">\n      <option value="red">Red</option>\n      <option value="blue">Blue</option>\n    </select>\n    <p id="chosen">Color: {{ color }}</p>\n    <div id="box" :class="color"></div>\n  </main>',
        'import { ref } from "vue";\nconst color = ref("red");',
      ),
    },
    hints: NONE,
    mistakes: ["Leaving the old class on the box"],
  },
  {
    id: "vue-it-3",
    module: "vue-test",
    difficulty: "medium",
    title: "Who am I",
    text: [
      'Load `/api/me` (`{ name, plan }`). Until it answers show `<p id="status">Loading...</p>`. Then show `<p id="name">` with the name and `<p id="plan">Plan: PLAN</p>`. If the request fails show `<p id="error">Could not load</p>` instead.',
    ],
    starter: { "App.vue": "" },
    visible: [
      scenarioWith("Loading first", [], [{ selector: "#status", text: "Loading..." }], {
        api: { "GET /api/me": { body: { name: "Asha", plan: "pro" } } },
      }),
      scenarioWith(
        "Then the person",
        [{ respond: true }],
        [
          { selector: "#name", text: "Asha" },
          { selector: "#plan", text: "Plan: pro" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/me": { body: { name: "Asha", plan: "pro" } } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "An error",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load" },
          { selector: "#name", exists: false },
        ],
        { api: { "GET /api/me": { status: 500, body: {} } } },
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <p v-if="state === \'loading\'" id="status">Loading...</p>\n    <p v-else-if="state === \'error\'" id="error">Could not load</p>\n    <template v-else>\n      <p id="name">{{ me.name }}</p>\n      <p id="plan">Plan: {{ me.plan }}</p>\n    </template>\n  </main>',
        'import { ref, onMounted } from "vue";\nconst state = ref("loading");\nconst me = ref(null);\nonMounted(async () => {\n  try {\n    const res = await fetch("/api/me");\n    if (!res.ok) throw new Error("bad");\n    me.value = await res.json();\n    state.value = "done";\n  } catch {\n    state.value = "error";\n  }\n});',
      ),
    },
    hints: NONE,
    mistakes: ["Not checking res.ok"],
  },
  {
    id: "vue-it-4",
    module: "vue-test",
    difficulty: "medium",
    title: "Search the list",
    text: [
      '`names` holds `Asha`, `Ravi`, `Bina` and `Ravina`. `<input id="q">` filters them: show only the names that contain what was typed, ignoring capital letters and spaces at the ends. If none match show `<p id="none">No match</p>`. Names are `<li>` items.',
    ],
    starter: {
      "App.vue": sfc(
        "  <main></main>",
        'import { ref, computed } from "vue";\nconst names = ["Asha", "Ravi", "Bina", "Ravina"];',
      ),
    },
    visible: [
      scenario(
        "All names at first",
        [],
        [
          { selector: "li", count: 4 },
          { selector: "#none", exists: false },
        ],
      ),
      scenario("Searching for ra", [{ type: "#q", text: "ra" }], [{ selector: "li", count: 2 }]),
    ],
    hidden: [
      scenario(
        "Capitals and spaces do not matter",
        [{ type: "#q", text: "  INA " }],
        [{ selector: "li", count: 2 }],
      ),
      scenario(
        "Nothing matches",
        [{ type: "#q", text: "zzz" }],
        [
          { selector: "li", count: 0 },
          { selector: "#none", text: "No match" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <input id="q" v-model="q" />\n    <p v-if="shown.length === 0" id="none">No match</p>\n    <ul>\n      <li v-for="n in shown" :key="n">{{ n }}</li>\n    </ul>\n  </main>',
        'import { ref, computed } from "vue";\nconst names = ["Asha", "Ravi", "Bina", "Ravina"];\nconst q = ref("");\nconst shown = computed(() => {\n  const term = q.value.trim().toLowerCase();\n  return names.filter((n) => n.toLowerCase().includes(term));\n});',
      ),
    },
    hints: NONE,
    mistakes: ["Comparing without lower case"],
  },
  {
    id: "vue-it-5",
    module: "vue-test",
    difficulty: "medium",
    title: "A small site with an old address",
    text: [
      '`/` shows `<h1>Home</h1>` and `/help` shows `<h1>Help</h1>`. The old address `/support` goes to `/help`. `App.vue` has `<RouterLink id="help-link" to="/help">Help</RouterLink>` and the `<RouterView />`. Fill in `router.js` and `App.vue`.',
    ],
    starter: {
      "main.js": MAIN,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\n\nexport default createRouter({ history: createWebHistory(), routes: [] });\n',
      "App.vue": sfc("  <RouterView />"),
      "Home.vue": sfc("  <h1>Home</h1>"),
      "Help.vue": sfc("  <h1>Help</h1>"),
    },
    visible: [
      scenario("Home", [], [{ selector: "h1", text: "Home" }]),
      scenario("The help link", [{ click: "#help-link" }], [{ selector: "h1", text: "Help" }]),
    ],
    hidden: [
      scenarioWith("The old address redirects", [], [{ selector: "h1", text: "Help" }], {
        at: "/support",
      }),
    ],
    solution: {
      "main.js": MAIN,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\nimport Home from "./Home.vue";\nimport Help from "./Help.vue";\n\nexport default createRouter({\n  history: createWebHistory(),\n  routes: [\n    { path: "/", component: Home },\n    { path: "/help", component: Help },\n    { path: "/support", redirect: "/help" },\n  ],\n});\n',
      "App.vue": sfc(
        '  <nav><RouterLink id="help-link" to="/help">Help</RouterLink></nav>\n  <RouterView />',
      ),
      "Home.vue": sfc("  <h1>Home</h1>"),
      "Help.vue": sfc("  <h1>Help</h1>"),
    },
    hints: NONE,
    mistakes: ["Making /support its own page rather than a redirect"],
  },
  {
    id: "vue-it-6",
    module: "vue-test",
    difficulty: "hard",
    title: "A comment box",
    text: [
      'A form `<form id="form">` with `<input id="author">`, `<textarea id="text">` and `<button id="send">Send</button>`. Submitting posts `{ "author": AUTHOR, "text": TEXT }` to `POST /api/comments`. The server answers `{ id, author, text }`; show each comment as an `<li>` with `AUTHOR: TEXT`, and clear both fields.',
      'While sending, the button is disabled. If either field is empty (after trimming) nothing is sent. If the server answers with an error show `<p id="error">Could not send</p>` and keep what was typed.',
    ],
    starter: { "App.vue": "" },
    visible: [
      scenarioWith(
        "Sending a comment",
        [
          { type: "#author", text: "Asha" },
          { type: "#text", text: "Nice" },
          { submit: "#form" },
          { respond: true },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Asha: Nice" },
          { selector: "#author", value: "" },
          { selector: "#text", value: "" },
        ],
        {
          api: { "POST /api/comments": { body: { id: 1, author: "Asha", text: "Nice" } } },
          sent: [{ method: "POST", url: "/api/comments", body: { author: "Asha", text: "Nice" } }],
        },
      ),
    ],
    hidden: [
      scenarioWith(
        "The button is disabled while sending",
        [
          { type: "#author", text: "A" },
          { type: "#text", text: "B" },
          { submit: "#form" },
          { expect: [{ selector: "#send", disabled: true }] },
          { respond: true },
        ],
        [{ selector: "#send", disabled: false }],
        { api: { "POST /api/comments": { body: { id: 1, author: "A", text: "B" } } } },
      ),
      scenarioWith(
        "An error keeps the text",
        [
          { type: "#author", text: "A" },
          { type: "#text", text: "B" },
          { submit: "#form" },
          { respond: true },
        ],
        [
          { selector: "#error", text: "Could not send" },
          { selector: "#text", value: "B" },
          { selector: "li", count: 0 },
        ],
        { api: { "POST /api/comments": { status: 500, body: {} } } },
      ),
      scenarioWith(
        "Two comments",
        [
          { type: "#author", text: "A" },
          { type: "#text", text: "one" },
          { submit: "#form" },
          { respond: true },
          { type: "#author", text: "B" },
          { type: "#text", text: "two" },
          { submit: "#form" },
          { respond: true },
        ],
        [{ selector: "li", count: 2 }],
        { api: { "POST /api/comments": { body: { id: 1, author: "A", text: "one" } } } },
      ),
      scenarioWith(
        "Empty fields are not sent",
        [
          { type: "#author", text: " " },
          { type: "#text", text: "Hi" },
          { submit: "#form" },
          { respond: true },
        ],
        [{ selector: "li", count: 0 }],
        { api: { "POST /api/comments": { body: { id: 1, author: "", text: "Hi" } } }, sent: [] },
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <form id="form" @submit.prevent="send">\n      <input id="author" v-model="author" />\n      <textarea id="text" v-model="text"></textarea>\n      <button id="send" :disabled="sending">Send</button>\n    </form>\n    <p v-if="failed" id="error">Could not send</p>\n    <ul>\n      <li v-for="c in comments" :key="c.key">{{ c.author }}: {{ c.text }}</li>\n    </ul>\n  </main>',
        'import { ref } from "vue";\nconst author = ref("");\nconst text = ref("");\nconst comments = ref([]);\nconst sending = ref(false);\nconst failed = ref(false);\nlet next = 1;\n\nasync function send() {\n  const a = author.value.trim();\n  const t = text.value.trim();\n  if (!a || !t || sending.value) return;\n  sending.value = true;\n  failed.value = false;\n  try {\n    const res = await fetch("/api/comments", {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify({ author: a, text: t }),\n    });\n    if (!res.ok) throw new Error("bad");\n    comments.value.unshift({ ...(await res.json()), key: next++ });\n    author.value = "";\n    text.value = "";\n  } catch {\n    failed.value = true;\n  } finally {\n    sending.value = false;\n  }\n}',
      ),
    },
    hints: NONE,
    mistakes: [
      "Using the server id as the key when two comments can share it, so keep a key of your own that is always unique",
    ],
  },
];
