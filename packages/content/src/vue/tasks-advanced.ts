import { scenario, scenarioWith } from "../helpers.js";
import { sfc, type VueSpec } from "./kit.js";

const NONE: [string, string, string] = ["", "", ""];

const MAIN_PINIA =
  'import { createApp } from "vue";\nimport { createPinia } from "pinia";\nimport App from "./App.vue";\n\ncreateApp(App).use(createPinia()).mount("#app");\n';
const MAIN_ROUTER =
  'import { createApp } from "vue";\nimport App from "./App.vue";\nimport router from "./router.js";\n\ncreateApp(App).use(router).mount("#app");\n';
const MAIN_BOTH =
  'import { createApp } from "vue";\nimport { createPinia } from "pinia";\nimport App from "./App.vue";\nimport router from "./router.js";\n\ncreateApp(App).use(createPinia()).use(router).mount("#app");\n';

const PRODUCTS = [
  { id: 1, name: "Pen", price: 20 },
  { id: 2, name: "Book", price: 150 },
  { id: 3, name: "Bag", price: 600 },
];

/** Vue Advanced: shared state and composables, performance, a complete project; and the level test. */
export const advancedSpecs: VueSpec[] = [
  /* ---------------------------------------------------------- 7: shared state */
  {
    id: "vue-7-easy",
    module: "vue-7",
    difficulty: "easy",
    title: "A counter composable",
    text: [
      "`App.vue` already uses `useCounter` from `useCounter.js`. Write that composable: `useCounter(start = 0)` returns `count` (a ref starting at `start`) and the functions `inc`, `dec` and `reset`. `dec` never goes below 0, and `reset` goes back to `start`.",
    ],
    example: ["useCounter(5), inc, inc, reset", "5"],
    starter: {
      "useCounter.js":
        'import { ref } from "vue";\n\nexport function useCounter(start = 0) {\n  // Return count, inc, dec and reset.\n}\n',
      "App.vue": sfc(
        '  <main>\n    <p id="count">{{ count }}</p>\n    <button id="inc" @click="inc">+</button>\n    <button id="dec" @click="dec">-</button>\n    <button id="reset" @click="reset">Reset</button>\n  </main>',
        'import { useCounter } from "./useCounter.js";\n\nconst { count, inc, dec, reset } = useCounter(5);',
      ),
    },
    visible: [
      scenario("It starts at five", [], [{ selector: "#count", text: "5" }]),
      scenario(
        "Plus and minus",
        [{ click: "#inc" }, { click: "#inc" }, { click: "#dec" }],
        [{ selector: "#count", text: "6" }],
      ),
    ],
    hidden: [
      scenario(
        "Reset goes back to the start",
        [{ click: "#inc" }, { click: "#inc" }, { click: "#reset" }],
        [{ selector: "#count", text: "5" }],
      ),
      scenario(
        "Never below zero",
        [
          { click: "#dec" },
          { click: "#dec" },
          { click: "#dec" },
          { click: "#dec" },
          { click: "#dec" },
          { click: "#dec" },
          { click: "#dec" },
        ],
        [{ selector: "#count", text: "0" }],
      ),
    ],
    solution: {
      "useCounter.js":
        'import { ref } from "vue";\n\nexport function useCounter(start = 0) {\n  const count = ref(start);\n  const inc = () => {\n    count.value += 1;\n  };\n  const dec = () => {\n    count.value = Math.max(0, count.value - 1);\n  };\n  const reset = () => {\n    count.value = start;\n  };\n  return { count, inc, dec, reset };\n}\n',
      "App.vue": sfc(
        '  <main>\n    <p id="count">{{ count }}</p>\n    <button id="inc" @click="inc">+</button>\n    <button id="dec" @click="dec">-</button>\n    <button id="reset" @click="reset">Reset</button>\n  </main>',
        'import { useCounter } from "./useCounter.js";\n\nconst { count, inc, dec, reset } = useCounter(5);',
      ),
    },
    hints: [
      "A composable is an ordinary function that makes refs and returns what the component needs.",
      "const count = ref(start), then small functions that change count.value.",
      "Return an object with count, inc, dec and reset.",
    ],
    mistakes: [
      "Returning count.value (a number) instead of the ref, so the page never updates",
      "Resetting to 0 instead of to start",
    ],
  },
  {
    id: "vue-7-medium",
    module: "vue-7",
    difficulty: "medium",
    title: "A cart store",
    text: [
      "Write the Pinia store in `cart.js`: `useCart` has the state `items` (a list of `{ id, name, price }`, empty at first); the getters `count` (how many items) and `total` (the sum of the prices); and the actions `add(product)`, `remove(id)` (removes one item with that id) and `clear()`.",
      '`App.vue` lists the products as buttons `<button class="add">`, shows `<p id="count">Items: N</p>` and `<p id="total">Total: N</p>`, and one `<li>` for each cart item with a `<button class="remove">`. A `<button id="clear">` empties the cart. Connect them to the store.',
    ],
    example: ["Add Pen and Book", "Items: 2, Total: 170"],
    starter: {
      "main.js": MAIN_PINIA,
      "cart.js":
        'import { defineStore } from "pinia";\n\nexport const useCart = defineStore("cart", {\n  // state, getters and actions\n});\n',
      "App.vue": sfc(
        '  <main>\n    <button v-for="p in products" :key="p.id" class="add">{{ p.name }}</button>\n    <p id="count">Items: 0</p>\n    <p id="total">Total: 0</p>\n    <ul></ul>\n    <button id="clear">Clear</button>\n  </main>',
        `import { useCart } from "./cart.js";\n\nconst products = ${JSON.stringify(PRODUCTS)};`,
      ),
    },
    visible: [
      scenario(
        "An empty cart",
        [],
        [
          { selector: "#count", text: "Items: 0" },
          { selector: "#total", text: "Total: 0" },
          { selector: "li", count: 0 },
        ],
      ),
      scenario(
        "Adding two",
        [{ click: ".add:nth-of-type(1)" }, { click: ".add:nth-of-type(2)" }],
        [
          { selector: "#count", text: "Items: 2" },
          { selector: "#total", text: "Total: 170" },
          { selector: "li", count: 2 },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Removing one",
        [
          { click: ".add:nth-of-type(1)" },
          { click: ".add:nth-of-type(3)" },
          { click: "li:nth-of-type(1) .remove" },
        ],
        [
          { selector: "#count", text: "Items: 1" },
          { selector: "#total", text: "Total: 600" },
        ],
      ),
      scenario(
        "Clearing",
        [{ click: ".add:nth-of-type(2)" }, { click: ".add:nth-of-type(2)" }, { click: "#clear" }],
        [
          { selector: "#count", text: "Items: 0" },
          { selector: "li", count: 0 },
        ],
      ),
      scenario(
        "The same product twice",
        [{ click: ".add:nth-of-type(2)" }, { click: ".add:nth-of-type(2)" }],
        [
          { selector: "#total", text: "Total: 300" },
          { selector: "li", count: 2 },
        ],
      ),
    ],
    solution: {
      "main.js": MAIN_PINIA,
      "cart.js":
        'import { defineStore } from "pinia";\n\nlet next = 1;\n\nexport const useCart = defineStore("cart", {\n  state: () => ({ items: [] }),\n  getters: {\n    count: (state) => state.items.length,\n    total: (state) => state.items.reduce((sum, item) => sum + item.price, 0),\n  },\n  actions: {\n    add(product) {\n      this.items.push({ key: next++, id: product.id, name: product.name, price: product.price });\n    },\n    remove(key) {\n      this.items = this.items.filter((item) => item.key !== key);\n    },\n    clear() {\n      this.items = [];\n    },\n  },\n});\n',
      "App.vue": sfc(
        '  <main>\n    <button v-for="p in products" :key="p.id" class="add" @click="cart.add(p)">{{ p.name }}</button>\n    <p id="count">Items: {{ cart.count }}</p>\n    <p id="total">Total: {{ cart.total }}</p>\n    <ul>\n      <li v-for="item in cart.items" :key="item.key">\n        {{ item.name }}\n        <button class="remove" @click="cart.remove(item.key)">x</button>\n      </li>\n    </ul>\n    <button id="clear" @click="cart.clear()">Clear</button>\n  </main>',
        `import { useCart } from "./cart.js";\n\nconst products = ${JSON.stringify(PRODUCTS)};\nconst cart = useCart();`,
      ),
    },
    hints: [
      "A store has three parts: state (a function returning an object), getters (computed values) and actions (functions that change it).",
      "Give each cart item its own key, so two of the same product can be removed one at a time.",
      "In App.vue call const cart = useCart() and use cart.items, cart.count, cart.add(p) and so on.",
    ],
    mistakes: [
      "Removing by product id, which removes both copies of a product bought twice",
      "Using an arrow function for an action that needs `this`",
    ],
  },
  {
    id: "vue-7-hard",
    module: "vue-7",
    difficulty: "hard",
    title: "A to-do store",
    text: [
      "Write `todos.js`: a Pinia store `useTodos` with the state `items` (`{ id, text, done }`, empty) and `filter` (`all`, `open` or `done`, starting at `all`); the getters `visible` (items matching the filter) and `left` (how many are not done); and the actions `add(text)` (trimmed, ignoring empty text, new items are not done), `toggle(id)`, `remove(id)` and `setFilter(name)`.",
      '`App.vue` is partly written. Finish `TodoForm.vue` (`<input id="new">` and `<button id="add">`, a form that adds the text and clears the box) and `TodoList.vue` (an `<li>` for each visible todo with `<input type="checkbox" class="toggle">` and `<button class="remove">`). The filter buttons `#all`, `#open`, `#done` and `<p id="left">N left</p>` are already in `App.vue`.',
    ],
    starter: {
      "main.js": MAIN_PINIA,
      "todos.js":
        'import { defineStore } from "pinia";\n\nexport const useTodos = defineStore("todos", {\n  // state, getters and actions\n});\n',
      "TodoForm.vue": sfc("  <form><!-- input and button --></form>"),
      "TodoList.vue": sfc("  <ul><!-- the todos --></ul>"),
      "App.vue": sfc(
        '  <main>\n    <TodoForm />\n    <TodoList />\n    <button id="all" @click="todos.setFilter(\'all\')">All</button>\n    <button id="open" @click="todos.setFilter(\'open\')">Open</button>\n    <button id="done" @click="todos.setFilter(\'done\')">Done</button>\n    <p id="left">{{ todos.left }} left</p>\n  </main>',
        'import { useTodos } from "./todos.js";\nimport TodoForm from "./TodoForm.vue";\nimport TodoList from "./TodoList.vue";\n\nconst todos = useTodos();',
      ),
    },
    visible: [
      scenario(
        "It starts empty",
        [],
        [
          { selector: "li", count: 0 },
          { selector: "#left", text: "0 left" },
        ],
      ),
      scenario(
        "Adding",
        [{ type: "#new", text: "Read" }, { submit: "form" }],
        [
          { selector: "li", count: 1 },
          { selector: "#left", text: "1 left" },
          { selector: "#new", value: "" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Spaces alone are ignored",
        [{ type: "#new", text: "  " }, { submit: "form" }],
        [{ selector: "li", count: 0 }],
      ),
      scenario(
        "Toggling and filtering",
        [
          { type: "#new", text: "One" },
          { submit: "form" },
          { type: "#new", text: "Two" },
          { submit: "form" },
          { click: "li:nth-of-type(1) .toggle" },
          { click: "#open" },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "li", includes: "Two" },
          { selector: "#left", text: "1 left" },
        ],
      ),
      scenario(
        "The done filter",
        [
          { type: "#new", text: "One" },
          { submit: "form" },
          { type: "#new", text: "Two" },
          { submit: "form" },
          { click: "li:nth-of-type(2) .toggle" },
          { click: "#done" },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "li", includes: "Two" },
        ],
      ),
      scenario(
        "Removing",
        [
          { type: "#new", text: "One" },
          { submit: "form" },
          { type: "#new", text: "Two" },
          { submit: "form" },
          { click: "li:nth-of-type(1) .remove" },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "li", includes: "Two" },
        ],
      ),
      scenario(
        "Back to all",
        [
          { type: "#new", text: "One" },
          { submit: "form" },
          { click: "li .toggle" },
          { click: "#open" },
          { click: "#all" },
        ],
        [{ selector: "li", count: 1 }],
      ),
    ],
    solution: {
      "main.js": MAIN_PINIA,
      "todos.js":
        'import { defineStore } from "pinia";\n\nlet next = 1;\n\nexport const useTodos = defineStore("todos", {\n  state: () => ({ items: [], filter: "all" }),\n  getters: {\n    visible: (state) =>\n      state.items.filter((t) =>\n        state.filter === "open" ? !t.done : state.filter === "done" ? t.done : true,\n      ),\n    left: (state) => state.items.filter((t) => !t.done).length,\n  },\n  actions: {\n    add(text) {\n      const clean = text.trim();\n      if (clean) this.items.push({ id: next++, text: clean, done: false });\n    },\n    toggle(id) {\n      const item = this.items.find((t) => t.id === id);\n      if (item) item.done = !item.done;\n    },\n    remove(id) {\n      this.items = this.items.filter((t) => t.id !== id);\n    },\n    setFilter(name) {\n      this.filter = name;\n    },\n  },\n});\n',
      "TodoForm.vue": sfc(
        '  <form @submit.prevent="submit">\n    <input id="new" v-model="text" />\n    <button id="add">Add</button>\n  </form>',
        'import { ref } from "vue";\nimport { useTodos } from "./todos.js";\n\nconst todos = useTodos();\nconst text = ref("");\n\nfunction submit() {\n  todos.add(text.value);\n  text.value = "";\n}',
      ),
      "TodoList.vue": sfc(
        '  <ul>\n    <li v-for="t in todos.visible" :key="t.id">\n      <input type="checkbox" class="toggle" :checked="t.done" @change="todos.toggle(t.id)" />\n      <span>{{ t.text }}</span>\n      <button class="remove" @click="todos.remove(t.id)">x</button>\n    </li>\n  </ul>',
        'import { useTodos } from "./todos.js";\n\nconst todos = useTodos();',
      ),
      "App.vue": sfc(
        '  <main>\n    <TodoForm />\n    <TodoList />\n    <button id="all" @click="todos.setFilter(\'all\')">All</button>\n    <button id="open" @click="todos.setFilter(\'open\')">Open</button>\n    <button id="done" @click="todos.setFilter(\'done\')">Done</button>\n    <p id="left">{{ todos.left }} left</p>\n  </main>',
        'import { useTodos } from "./todos.js";\nimport TodoForm from "./TodoForm.vue";\nimport TodoList from "./TodoList.vue";\n\nconst todos = useTodos();',
      ),
    },
    hints: [
      "visible and left are getters. A getter gets the state as its argument.",
      "Components call useTodos() themselves: they all get the same store, so nothing needs to be passed down.",
      "In TodoList, loop over todos.visible and call todos.toggle(id) and todos.remove(id).",
    ],
    mistakes: [
      "Keeping a copy of the list in a component, so it falls out of step with the store",
      "Changing the list inside a getter",
    ],
  },

  /* ------------------------------------------------------------- 8: performance */
  {
    id: "vue-8-easy",
    module: "vue-8",
    difficulty: "easy",
    title: "Prices worked out",
    text: [
      '`prices` is a list of numbers. Show `<p id="subtotal">Subtotal: N</p>`, `<p id="tax">Tax: N</p>` (18% of the subtotal, rounded to the nearest whole number) and `<p id="total">Total: N</p>`, each a `computed` value. The button `#add` adds 100 to the list.',
    ],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <p id="subtotal"></p>\n    <p id="tax"></p>\n    <p id="total"></p>\n    <button id="add" @click="prices.push(100)">Add 100</button>\n  </main>',
        'import { ref, computed } from "vue";\n\nconst prices = ref([200, 300]);',
      ),
    },
    visible: [
      scenario(
        "The first figures",
        [],
        [
          { selector: "#subtotal", text: "Subtotal: 500" },
          { selector: "#tax", text: "Tax: 90" },
          { selector: "#total", text: "Total: 590" },
        ],
      ),
      scenario(
        "Adding a price",
        [{ click: "#add" }],
        [
          { selector: "#subtotal", text: "Subtotal: 600" },
          { selector: "#total", text: "Total: 708" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Rounding",
        [{ click: "#add" }, { click: "#add" }, { click: "#add" }],
        [
          { selector: "#subtotal", text: "Subtotal: 800" },
          { selector: "#tax", text: "Tax: 144" },
          { selector: "#total", text: "Total: 944" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <p id="subtotal">Subtotal: {{ subtotal }}</p>\n    <p id="tax">Tax: {{ tax }}</p>\n    <p id="total">Total: {{ total }}</p>\n    <button id="add" @click="prices.push(100)">Add 100</button>\n  </main>',
        'import { ref, computed } from "vue";\n\nconst prices = ref([200, 300]);\nconst subtotal = computed(() => prices.value.reduce((a, b) => a + b, 0));\nconst tax = computed(() => Math.round(subtotal.value * 0.18));\nconst total = computed(() => subtotal.value + tax.value);',
      ),
    },
    hints: [
      "One computed can use another, so total can use subtotal and tax.",
      "reduce adds a list up: prices.value.reduce((a, b) => a + b, 0).",
      "Math.round(subtotal.value * 0.18) gives the tax.",
    ],
    mistakes: ["Storing the totals in refs and updating them by hand when a price is added"],
  },
  {
    id: "vue-8-medium",
    module: "vue-8",
    difficulty: "medium",
    title: "Count real changes",
    text: [
      'Add `<input id="q">` joined to a ref. Make a computed `clean` that is the text trimmed and in lower case, and use `watch` on `clean` to count how many times it changed. Show `<p id="changes">Changes: N</p>`, starting at 0, and `<p id="clean">You searched for: CLEAN</p>`.',
      "Typing `Vue` and then ` vue ` makes only one change, because the cleaned text did not change the second time.",
    ],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <p id="changes">Changes: 0</p>\n    <p id="clean"></p>\n  </main>',
        'import { ref, computed, watch } from "vue";',
      ),
    },
    visible: [
      scenario("It starts at zero", [], [{ selector: "#changes", text: "Changes: 0" }]),
      scenario(
        "Typing counts",
        [{ type: "#q", text: "Vue" }],
        [
          { selector: "#changes", text: "Changes: 1" },
          { selector: "#clean", text: "You searched for: vue" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Only real changes count",
        [
          { type: "#q", text: "Vue" },
          { type: "#q", text: " vue " },
        ],
        [{ selector: "#changes", text: "Changes: 1" }],
      ),
      scenario(
        "Another word counts",
        [
          { type: "#q", text: "Vue" },
          { type: "#q", text: " vue " },
          { type: "#q", text: "css" },
        ],
        [
          { selector: "#changes", text: "Changes: 2" },
          { selector: "#clean", text: "You searched for: css" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <input id="q" v-model="query" />\n    <p id="changes">Changes: {{ changes }}</p>\n    <p id="clean">You searched for: {{ clean }}</p>\n  </main>',
        'import { ref, computed, watch } from "vue";\n\nconst query = ref("");\nconst changes = ref(0);\nconst clean = computed(() => query.value.trim().toLowerCase());\n\nwatch(clean, () => {\n  changes.value += 1;\n});',
      ),
    },
    hints: [
      "watch(source, callback) runs the callback when source changes.",
      "Watch the computed clean, not the raw query: a computed that gives the same value does not trigger the watcher.",
      "In the callback add one to the counter ref.",
    ],
    mistakes: [
      "Watching the raw text, so the second typing counts as a change",
      "Counting inside the computed, which should only calculate",
    ],
  },
  {
    id: "vue-8-hard",
    module: "vue-8",
    difficulty: "hard",
    title: "Show more",
    text: [
      '`rows` has 120 items `{ id, name }` named `Row 1` to `Row 120`. Show the first 10 as `<li>` items, keyed by id. `<button id="more">Show 10 more</button>` shows 10 more each time it is clicked, and is gone once every row is shown.',
      '`<p id="shown">Showing N of M</p>` says how many are visible. `<input id="q">` filters the rows by name (ignoring capitals); a new search goes back to showing 10, and M is the number of matching rows. Use `computed` for the lists.',
    ],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <input id="q" />\n    <p id="shown"></p>\n    <ul></ul>\n    <button id="more">Show 10 more</button>\n  </main>',
        'import { ref, computed, watch } from "vue";\n\nconst rows = Array.from({ length: 120 }, (_, i) => ({ id: i + 1, name: "Row " + (i + 1) }));',
      ),
    },
    visible: [
      scenario(
        "Ten at first",
        [],
        [
          { selector: "li", count: 10 },
          { selector: "#shown", text: "Showing 10 of 120" },
        ],
      ),
      scenario(
        "Show more",
        [{ click: "#more" }],
        [
          { selector: "li", count: 20 },
          { selector: "#shown", text: "Showing 20 of 120" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "All shown hides the button",
        Array.from({ length: 11 }, () => ({ click: "#more" })),
        [
          { selector: "li", count: 120 },
          { selector: "#more", exists: false },
          { selector: "#shown", text: "Showing 120 of 120" },
        ],
      ),
      scenario(
        "A search",
        [{ type: "#q", text: "row 11" }],
        [{ selector: "#shown", text: "Showing 10 of 11" }],
      ),
      scenario(
        "A small result hides the button",
        [{ type: "#q", text: "row 120" }],
        [
          { selector: "li", count: 1 },
          { selector: "#more", exists: false },
          { selector: "#shown", text: "Showing 1 of 1" },
        ],
      ),
      scenario(
        "A new search goes back to ten",
        [{ click: "#more" }, { click: "#more" }, { type: "#q", text: "row" }],
        [
          { selector: "li", count: 10 },
          { selector: "#shown", text: "Showing 10 of 120" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <input id="q" v-model="q" />\n    <p id="shown">Showing {{ visible.length }} of {{ matches.length }}</p>\n    <ul>\n      <li v-for="r in visible" :key="r.id">{{ r.name }}</li>\n    </ul>\n    <button v-if="visible.length < matches.length" id="more" @click="limit += 10">Show 10 more</button>\n  </main>',
        'import { ref, computed, watch } from "vue";\n\nconst rows = Array.from({ length: 120 }, (_, i) => ({ id: i + 1, name: "Row " + (i + 1) }));\n\nconst q = ref("");\nconst limit = ref(10);\n\nconst matches = computed(() => {\n  const term = q.value.trim().toLowerCase();\n  return rows.filter((r) => r.name.toLowerCase().includes(term));\n});\nconst visible = computed(() => matches.value.slice(0, limit.value));\n\nwatch(q, () => {\n  limit.value = 10;\n});',
      ),
    },
    hints: [
      "Two computed lists: the matches, and the first `limit` of them.",
      "A button that is not needed should not exist: use v-if with visible.length < matches.length.",
      "A watch on the query puts limit back to 10.",
    ],
    mistakes: [
      "Slicing the rows before filtering, so a search misses rows past the first page",
      "Forgetting to reset the limit when the search changes",
    ],
  },

  /* ------------------------------------------------------------ 9: a complete project */
  {
    id: "vue-9-easy",
    module: "vue-9",
    difficulty: "easy",
    title: "A quiz",
    text: [
      '`questions` holds two questions, each with `text`, `options` (a list of three strings) and `answer` (the index of the right one). Show one question at a time: `<h2 id="question">` with its text and a `<button class="option">` for each option.',
      'Clicking an option shows `<p id="feedback">Correct!</p>` or `<p id="feedback">Not quite</p>`, and the options can no longer be clicked (they get `disabled`). Then `<button id="next">Next</button>` appears. After the last question show `<p id="score">Score: N / 2</p>` and nothing else.',
    ],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <h2 id="question"></h2>\n  </main>',
        'import { ref, computed } from "vue";\n\nconst questions = [\n  { text: "Which tag makes a link?", options: ["a", "p", "div"], answer: 0 },\n  { text: "Which one is a Vue ref?", options: ["let", "ref", "var"], answer: 1 },\n];',
      ),
    },
    visible: [
      scenario(
        "The first question",
        [],
        [
          { selector: "#question", text: "Which tag makes a link?" },
          { selector: ".option", count: 3 },
          { selector: "#feedback", exists: false },
        ],
      ),
      scenario(
        "A right answer",
        [{ click: ".option:nth-of-type(1)" }],
        [
          { selector: "#feedback", text: "Correct!" },
          { selector: ".option", disabled: true },
          { selector: "#next", exists: true },
        ],
      ),
    ],
    hidden: [
      scenario(
        "A wrong answer",
        [{ click: ".option:nth-of-type(2)" }],
        [{ selector: "#feedback", text: "Not quite" }],
      ),
      scenario(
        "Next moves on",
        [{ click: ".option:nth-of-type(1)" }, { click: "#next" }],
        [
          { selector: "#question", text: "Which one is a Vue ref?" },
          { selector: "#feedback", exists: false },
          { selector: "#next", exists: false },
        ],
      ),
      scenario(
        "The score",
        [
          { click: ".option:nth-of-type(1)" },
          { click: "#next" },
          { click: ".option:nth-of-type(2)" },
          { click: "#next" },
        ],
        [
          { selector: "#score", text: "Score: 2 / 2" },
          { selector: "#question", exists: false },
        ],
      ),
      scenario(
        "A wrong score",
        [
          { click: ".option:nth-of-type(3)" },
          { click: "#next" },
          { click: ".option:nth-of-type(2)" },
          { click: "#next" },
        ],
        [{ selector: "#score", text: "Score: 1 / 2" }],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <p v-if="finished" id="score">Score: {{ score }} / {{ questions.length }}</p>\n    <template v-else>\n      <h2 id="question">{{ current.text }}</h2>\n      <button v-for="(option, i) in current.options" :key="option" class="option" :disabled="picked !== null" @click="pick(i)">{{ option }}</button>\n      <template v-if="picked !== null">\n        <p id="feedback">{{ picked === current.answer ? "Correct!" : "Not quite" }}</p>\n        <button id="next" @click="next">Next</button>\n      </template>\n    </template>\n  </main>',
        'import { ref, computed } from "vue";\n\nconst questions = [\n  { text: "Which tag makes a link?", options: ["a", "p", "div"], answer: 0 },\n  { text: "Which one is a Vue ref?", options: ["let", "ref", "var"], answer: 1 },\n];\n\nconst index = ref(0);\nconst picked = ref(null);\nconst score = ref(0);\n\nconst finished = computed(() => index.value >= questions.length);\nconst current = computed(() => questions[index.value]);\n\nfunction pick(i) {\n  picked.value = i;\n  if (i === current.value.answer) score.value += 1;\n}\n\nfunction next() {\n  picked.value = null;\n  index.value += 1;\n}',
      ),
    },
    hints: [
      "State: which question you are on, which option was picked (null before), and the score.",
      "finished and current are computed from the index. v-if the score, v-else the question.",
      "pick(i) stores the choice and scores a point if it is right; next clears the choice and moves on.",
    ],
    mistakes: [
      "Letting the person answer twice and scoring both times",
      "Reading current when the quiz has finished, which is undefined",
    ],
  },
  {
    id: "vue-9-medium",
    module: "vue-9",
    difficulty: "medium",
    title: "A student directory",
    text: [
      'Build a small app with Vue Router and data from a server. `/` shows the students from `GET /api/students` (`{ id, name, course }`): `<p id="status">Loading...</p>` while waiting, then `<li>` items, each with a `<RouterLink>` to `/students/ID`. `<input id="q">` filters by name (ignoring capitals).',
      '`/students/:id` loads `GET /api/students/ID` and shows `<h1>` with the name and `<p id="course">Course: COURSE</p>`; while loading `<p id="status">Loading...</p>`; if the server answers 404 show `<p id="missing">No student with that id</p>`. A `<RouterLink id="back" to="/">All students</RouterLink>` is on both pages.',
    ],
    starter: {
      "main.js": MAIN_ROUTER,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\n\nexport default createRouter({ history: createWebHistory(), routes: [] });\n',
      "App.vue": sfc("  <RouterView />"),
      "StudentList.vue": sfc("  <main></main>"),
      "StudentPage.vue": sfc("  <main></main>"),
    },
    visible: [
      scenarioWith("Loading first", [], [{ selector: "#status", text: "Loading..." }], {
        api: { "GET /api/students": { body: [] } },
      }),
      scenarioWith(
        "The list",
        [{ respond: true }],
        [
          { selector: "li", count: 3 },
          { selector: "#status", exists: false },
        ],
        {
          api: {
            "GET /api/students": {
              body: [
                { id: 1, name: "Asha", course: "Vue" },
                { id: 2, name: "Ravi", course: "CSS" },
                { id: 3, name: "Bina", course: "HTML" },
              ],
            },
          },
        },
      ),
      scenarioWith(
        "A student page",
        [{ respond: true }],
        [
          { selector: "h1", text: "Ravi" },
          { selector: "#course", text: "Course: CSS" },
        ],
        {
          at: "/students/2",
          api: { "GET /api/students/2": { body: { id: 2, name: "Ravi", course: "CSS" } } },
        },
      ),
    ],
    hidden: [
      scenarioWith(
        "Searching",
        [{ respond: true }, { type: "#q", text: "RA" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", includes: "Ravi" },
        ],
        {
          api: {
            "GET /api/students": {
              body: [
                { id: 1, name: "Asha", course: "Vue" },
                { id: 2, name: "Ravi", course: "CSS" },
                { id: 3, name: "Bina", course: "HTML" },
              ],
            },
          },
        },
      ),
      scenarioWith(
        "Clicking a student",
        [{ respond: true }, { click: "li:nth-of-type(1) a" }, { respond: true }],
        [{ selector: "h1", text: "Asha" }],
        {
          api: {
            "GET /api/students": { body: [{ id: 1, name: "Asha", course: "Vue" }] },
            "GET /api/students/1": { body: { id: 1, name: "Asha", course: "Vue" } },
          },
        },
      ),
      scenarioWith(
        "A missing student",
        [{ respond: true }],
        [
          { selector: "#missing", text: "No student with that id" },
          { selector: "h1", exists: false },
          { selector: "#back", exists: true },
        ],
        { at: "/students/99", api: { "GET /api/students/99": { status: 404, body: {} } } },
      ),
      scenarioWith(
        "Back to the list",
        [{ respond: true }, { click: "#back" }, { respond: true }],
        [{ selector: "li", count: 1 }],
        {
          at: "/students/1",
          api: {
            "GET /api/students": { body: [{ id: 1, name: "Asha", course: "Vue" }] },
            "GET /api/students/1": { body: { id: 1, name: "Asha", course: "Vue" } },
          },
        },
      ),
    ],
    solution: {
      "main.js": MAIN_ROUTER,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\nimport StudentList from "./StudentList.vue";\nimport StudentPage from "./StudentPage.vue";\n\nexport default createRouter({\n  history: createWebHistory(),\n  routes: [\n    { path: "/", component: StudentList },\n    { path: "/students/:id", component: StudentPage },\n  ],\n});\n',
      "App.vue": sfc("  <RouterView />"),
      "StudentList.vue": sfc(
        '  <main>\n    <input id="q" v-model="q" />\n    <p v-if="loading" id="status">Loading...</p>\n    <ul v-else>\n      <li v-for="s in shown" :key="s.id">\n        <RouterLink :to="\'/students/\' + s.id">{{ s.name }}</RouterLink>\n      </li>\n    </ul>\n  </main>',
        'import { ref, computed, onMounted } from "vue";\n\nconst students = ref([]);\nconst loading = ref(true);\nconst q = ref("");\n\nconst shown = computed(() => {\n  const term = q.value.trim().toLowerCase();\n  return students.value.filter((s) => s.name.toLowerCase().includes(term));\n});\n\nonMounted(async () => {\n  const res = await fetch("/api/students");\n  students.value = await res.json();\n  loading.value = false;\n});',
      ),
      "StudentPage.vue": sfc(
        '  <main>\n    <p v-if="state === \'loading\'" id="status">Loading...</p>\n    <p v-else-if="state === \'missing\'" id="missing">No student with that id</p>\n    <template v-else>\n      <h1>{{ student.name }}</h1>\n      <p id="course">Course: {{ student.course }}</p>\n    </template>\n    <RouterLink id="back" to="/">All students</RouterLink>\n  </main>',
        'import { ref, onMounted } from "vue";\nimport { useRoute } from "vue-router";\n\nconst route = useRoute();\nconst state = ref("loading");\nconst student = ref(null);\n\nonMounted(async () => {\n  const res = await fetch("/api/students/" + route.params.id);\n  if (!res.ok) {\n    state.value = "missing";\n    return;\n  }\n  student.value = await res.json();\n  state.value = "done";\n});',
      ),
    },
    hints: [
      "Two pages, so two components and two routes, plus the RouterView in App.vue.",
      "Each page loads its own data in onMounted. The id comes from useRoute().params.id.",
      "On the student page check res.ok before reading the body, and keep the back link outside the v-if chain.",
    ],
    mistakes: [
      "Putting the back link inside the v-else, so it disappears on the error page",
      "Filtering on the server's data in place, which loses students when the search is cleared",
    ],
  },
  {
    id: "vue-9-hard",
    module: "vue-9",
    difficulty: "hard",
    title: "A small shop",
    text: [
      'Build a shop with Vue Router, Pinia and data from a server. `/` shows `<p id="status">Loading...</p>` and then the products from `GET /api/products` (`{ id, name, price }`) as `<li>` items, each with `<button class="add">Add</button>`. If the request fails show `<p id="error">Could not load products</p>`.',
      '`/cart` shows one `<li>` for each cart item (with `<button class="remove">`), `<p id="total">Total: N</p>` and `<button id="clear">`. When the cart is empty it shows `<p id="empty">Your cart is empty</p>`.',
      '`App.vue` always shows `<RouterLink id="shop-link" to="/">Shop</RouterLink>` and `<RouterLink id="cart-link" to="/cart">Cart (N)</RouterLink>`, where N is how many items are in the cart. The cart is a Pinia store in `cart.js` and survives moving between pages.',
    ],
    starter: {
      "main.js": MAIN_BOTH,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\n\nexport default createRouter({ history: createWebHistory(), routes: [] });\n',
      "cart.js":
        'import { defineStore } from "pinia";\n\nexport const useCart = defineStore("cart", {\n  // state, getters, actions\n});\n',
      "App.vue": sfc("  <RouterView />"),
      "ProductsPage.vue": sfc("  <main></main>"),
      "CartPage.vue": sfc("  <main></main>"),
    },
    visible: [
      scenarioWith(
        "Loading first",
        [],
        [
          { selector: "#status", text: "Loading..." },
          { selector: "#cart-link", text: "Cart (0)" },
        ],
        { api: { "GET /api/products": { body: PRODUCTS } } },
      ),
      scenarioWith(
        "The products",
        [{ respond: true }],
        [
          { selector: "li", count: 3 },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/products": { body: PRODUCTS } } },
      ),
      scenarioWith(
        "Adding to the cart",
        [{ respond: true }, { click: "li:nth-of-type(2) .add" }],
        [{ selector: "#cart-link", text: "Cart (1)" }],
        { api: { "GET /api/products": { body: PRODUCTS } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "The cart page",
        [
          { respond: true },
          { click: "li:nth-of-type(1) .add" },
          { click: "li:nth-of-type(3) .add" },
          { click: "#cart-link" },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "#total", text: "Total: 620" },
          { selector: "#empty", exists: false },
        ],
        { api: { "GET /api/products": { body: PRODUCTS } } },
      ),
      scenarioWith(
        "The cart survives a trip back",
        [
          { respond: true },
          { click: "li:nth-of-type(1) .add" },
          { click: "#cart-link" },
          { click: "#shop-link" },
          { respond: true },
        ],
        [{ selector: "#cart-link", text: "Cart (1)" }],
        { api: { "GET /api/products": { body: PRODUCTS } } },
      ),
      scenarioWith(
        "Removing from the cart",
        [
          { respond: true },
          { click: "li:nth-of-type(2) .add" },
          { click: "li:nth-of-type(3) .add" },
          { click: "#cart-link" },
          { click: "li:nth-of-type(1) .remove" },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "#total", text: "Total: 600" },
          { selector: "#cart-link", text: "Cart (1)" },
        ],
        { api: { "GET /api/products": { body: PRODUCTS } } },
      ),
      scenarioWith(
        "An empty cart",
        [],
        [
          { selector: "#empty", text: "Your cart is empty" },
          { selector: "li", count: 0 },
          { selector: "#total", text: "Total: 0" },
        ],
        { at: "/cart", api: { "GET /api/products": { body: PRODUCTS } } },
      ),
      scenarioWith(
        "Clearing",
        [
          { respond: true },
          { click: "li:nth-of-type(1) .add" },
          { click: "#cart-link" },
          { click: "#clear" },
        ],
        [
          { selector: "#empty", exists: true },
          { selector: "#cart-link", text: "Cart (0)" },
        ],
        { api: { "GET /api/products": { body: PRODUCTS } } },
      ),
      scenarioWith(
        "A failed load",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load products" },
          { selector: "li", count: 0 },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/products": { status: 500, body: {} } } },
      ),
    ],
    solution: {
      "main.js": MAIN_BOTH,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\nimport ProductsPage from "./ProductsPage.vue";\nimport CartPage from "./CartPage.vue";\n\nexport default createRouter({\n  history: createWebHistory(),\n  routes: [\n    { path: "/", component: ProductsPage },\n    { path: "/cart", component: CartPage },\n  ],\n});\n',
      "cart.js":
        'import { defineStore } from "pinia";\n\nlet next = 1;\n\nexport const useCart = defineStore("cart", {\n  state: () => ({ items: [] }),\n  getters: {\n    count: (state) => state.items.length,\n    total: (state) => state.items.reduce((sum, item) => sum + item.price, 0),\n  },\n  actions: {\n    add(product) {\n      this.items.push({ key: next++, name: product.name, price: product.price });\n    },\n    remove(key) {\n      this.items = this.items.filter((item) => item.key !== key);\n    },\n    clear() {\n      this.items = [];\n    },\n  },\n});\n',
      "App.vue": sfc(
        '  <nav>\n    <RouterLink id="shop-link" to="/">Shop</RouterLink>\n    <RouterLink id="cart-link" to="/cart">Cart ({{ cart.count }})</RouterLink>\n  </nav>\n  <RouterView />',
        'import { useCart } from "./cart.js";\n\nconst cart = useCart();',
      ),
      "ProductsPage.vue": sfc(
        '  <main>\n    <p v-if="state === \'loading\'" id="status">Loading...</p>\n    <p v-else-if="state === \'error\'" id="error">Could not load products</p>\n    <ul v-else>\n      <li v-for="p in products" :key="p.id">\n        {{ p.name }} - {{ p.price }}\n        <button class="add" @click="cart.add(p)">Add</button>\n      </li>\n    </ul>\n  </main>',
        'import { ref, onMounted } from "vue";\nimport { useCart } from "./cart.js";\n\nconst cart = useCart();\nconst state = ref("loading");\nconst products = ref([]);\n\nonMounted(async () => {\n  try {\n    const res = await fetch("/api/products");\n    if (!res.ok) throw new Error("bad");\n    products.value = await res.json();\n    state.value = "done";\n  } catch {\n    state.value = "error";\n  }\n});',
      ),
      "CartPage.vue": sfc(
        '  <main>\n    <p v-if="cart.count === 0" id="empty">Your cart is empty</p>\n    <ul>\n      <li v-for="item in cart.items" :key="item.key">\n        {{ item.name }}\n        <button class="remove" @click="cart.remove(item.key)">x</button>\n      </li>\n    </ul>\n    <p id="total">Total: {{ cart.total }}</p>\n    <button id="clear" @click="cart.clear()">Clear</button>\n  </main>',
        'import { useCart } from "./cart.js";\n\nconst cart = useCart();',
      ),
    },
    hints: [
      "Start with the store: items, a count getter, a total getter, and add, remove and clear.",
      "Because the store is shared, App.vue (the link count), the products page and the cart page all call useCart() and see the same cart.",
      "The products page owns the loading and error states; the cart page needs no request.",
    ],
    mistakes: [
      "Keeping the cart in the products page, so it is lost when you move to the cart page",
      "Forgetting the empty-cart message",
    ],
  },

  /* ------------------------------------------------------------------ level test */
  {
    id: "vue-at-1",
    module: "vue-test",
    difficulty: "easy",
    title: "A toggle composable",
    text: [
      '`App.vue` uses `useToggle` from `useToggle.js`. Write it: `useToggle(start = false)` returns `on` (a ref) and `toggle` (flips it). `App.vue` shows `<p id="panel">Open</p>` only while `on` is true, and has `<button id="toggle">`.',
    ],
    starter: {
      "useToggle.js":
        'import { ref } from "vue";\n\nexport function useToggle(start = false) {\n  // Return on and toggle.\n}\n',
      "App.vue": sfc(
        '  <main>\n    <button id="toggle" @click="toggle">Toggle</button>\n    <p v-if="on" id="panel">Open</p>\n  </main>',
        'import { useToggle } from "./useToggle.js";\n\nconst { on, toggle } = useToggle();',
      ),
    },
    visible: [
      scenario("Closed at first", [], [{ selector: "#panel", exists: false }]),
      scenario(
        "Open after a click",
        [{ click: "#toggle" }],
        [{ selector: "#panel", text: "Open" }],
      ),
    ],
    hidden: [
      scenario(
        "Closed again",
        [{ click: "#toggle" }, { click: "#toggle" }],
        [{ selector: "#panel", exists: false }],
      ),
    ],
    solution: {
      "useToggle.js":
        'import { ref } from "vue";\n\nexport function useToggle(start = false) {\n  const on = ref(start);\n  const toggle = () => {\n    on.value = !on.value;\n  };\n  return { on, toggle };\n}\n',
      "App.vue": sfc(
        '  <main>\n    <button id="toggle" @click="toggle">Toggle</button>\n    <p v-if="on" id="panel">Open</p>\n  </main>',
        'import { useToggle } from "./useToggle.js";\n\nconst { on, toggle } = useToggle();',
      ),
    },
    hints: NONE,
    mistakes: ["Returning on.value"],
  },
  {
    id: "vue-at-2",
    module: "vue-test",
    difficulty: "easy",
    title: "Min, max and sum",
    text: [
      '`numbers` starts as `[4, 9, 2]`. Show `<p id="min">Min: N</p>`, `<p id="max">Max: N</p>` and `<p id="sum">Sum: N</p>` as computed values. `<button id="add">` adds the number 20 to the list. An empty list shows 0 for all three.',
    ],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <button id="add" @click="numbers.push(20)">Add 20</button>\n  </main>',
        'import { ref, computed } from "vue";\nconst numbers = ref([4, 9, 2]);',
      ),
    },
    visible: [
      scenario(
        "The figures",
        [],
        [
          { selector: "#min", text: "Min: 2" },
          { selector: "#max", text: "Max: 9" },
          { selector: "#sum", text: "Sum: 15" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "After adding",
        [{ click: "#add" }],
        [
          { selector: "#max", text: "Max: 20" },
          { selector: "#sum", text: "Sum: 35" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <p id="min">Min: {{ min }}</p>\n    <p id="max">Max: {{ max }}</p>\n    <p id="sum">Sum: {{ sum }}</p>\n    <button id="add" @click="numbers.push(20)">Add 20</button>\n  </main>',
        'import { ref, computed } from "vue";\nconst numbers = ref([4, 9, 2]);\nconst min = computed(() => (numbers.value.length ? Math.min(...numbers.value) : 0));\nconst max = computed(() => (numbers.value.length ? Math.max(...numbers.value) : 0));\nconst sum = computed(() => numbers.value.reduce((a, b) => a + b, 0));',
      ),
    },
    hints: NONE,
    mistakes: ["Math.min of an empty list is Infinity"],
  },
  {
    id: "vue-at-3",
    module: "vue-test",
    difficulty: "medium",
    title: "Two views of one counter",
    text: [
      'Write the Pinia store `counter.js` with `count` (0) and the actions `inc()` and `reset()`. `Header.vue` shows `<p id="a">Header: N</p>`, `Panel.vue` shows `<p id="b">Panel: N</p>` and `<button id="inc">`, `<button id="reset">`. Both read the same store; `App.vue` shows both.',
    ],
    starter: {
      "main.js": MAIN_PINIA,
      "counter.js":
        'import { defineStore } from "pinia";\n\nexport const useCounter = defineStore("counter", {});\n',
      "Header.vue": sfc("  <header></header>"),
      "Panel.vue": sfc("  <section></section>"),
      "App.vue": sfc(
        "  <main>\n    <Header />\n    <Panel />\n  </main>",
        'import Header from "./Header.vue";\nimport Panel from "./Panel.vue";',
      ),
    },
    visible: [
      scenario(
        "Both start at 0",
        [],
        [
          { selector: "#a", text: "Header: 0" },
          { selector: "#b", text: "Panel: 0" },
        ],
      ),
      scenario(
        "Both follow",
        [{ click: "#inc" }, { click: "#inc" }],
        [
          { selector: "#a", text: "Header: 2" },
          { selector: "#b", text: "Panel: 2" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Reset",
        [{ click: "#inc" }, { click: "#reset" }],
        [
          { selector: "#a", text: "Header: 0" },
          { selector: "#b", text: "Panel: 0" },
        ],
      ),
    ],
    solution: {
      "main.js": MAIN_PINIA,
      "counter.js":
        'import { defineStore } from "pinia";\n\nexport const useCounter = defineStore("counter", {\n  state: () => ({ count: 0 }),\n  actions: {\n    inc() {\n      this.count += 1;\n    },\n    reset() {\n      this.count = 0;\n    },\n  },\n});\n',
      "Header.vue": sfc(
        '  <header><p id="a">Header: {{ counter.count }}</p></header>',
        'import { useCounter } from "./counter.js";\nconst counter = useCounter();',
      ),
      "Panel.vue": sfc(
        '  <section>\n    <p id="b">Panel: {{ counter.count }}</p>\n    <button id="inc" @click="counter.inc()">+1</button>\n    <button id="reset" @click="counter.reset()">Reset</button>\n  </section>',
        'import { useCounter } from "./counter.js";\nconst counter = useCounter();',
      ),
      "App.vue": sfc(
        "  <main>\n    <Header />\n    <Panel />\n  </main>",
        'import Header from "./Header.vue";\nimport Panel from "./Panel.vue";',
      ),
    },
    hints: NONE,
    mistakes: ["Using a ref in each component, so they do not share"],
  },
  {
    id: "vue-at-4",
    module: "vue-test",
    difficulty: "medium",
    title: "A search address",
    text: [
      '`/` shows `<h1>Search</h1>` and a `<RouterLink id="go" to="/search?q=vue">Search for vue</RouterLink>`. `/search` shows `<p id="q">Searching for TERM</p>`, where TERM is the `q` in the address (`/search?q=vue`), or `nothing` when there is none. Fill in `router.js` and `Search.vue`.',
    ],
    starter: {
      "main.js": MAIN_ROUTER,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\n\nexport default createRouter({ history: createWebHistory(), routes: [] });\n',
      "App.vue": sfc("  <RouterView />"),
      "Home.vue": sfc(
        '  <main>\n    <h1>Search</h1>\n    <RouterLink id="go" to="/search?q=vue">Search for vue</RouterLink>\n  </main>',
      ),
      "Search.vue": sfc("  <main></main>"),
    },
    visible: [
      scenario("The home page", [], [{ selector: "h1", text: "Search" }]),
      scenarioWith("A term", [], [{ selector: "#q", text: "Searching for vue" }], {
        at: "/search?q=vue",
      }),
    ],
    hidden: [
      scenarioWith("No term", [], [{ selector: "#q", text: "Searching for nothing" }], {
        at: "/search",
      }),
      scenario("The link", [{ click: "#go" }], [{ selector: "#q", text: "Searching for vue" }]),
    ],
    solution: {
      "main.js": MAIN_ROUTER,
      "router.js":
        'import { createRouter, createWebHistory } from "vue-router";\nimport Home from "./Home.vue";\nimport Search from "./Search.vue";\n\nexport default createRouter({\n  history: createWebHistory(),\n  routes: [\n    { path: "/", component: Home },\n    { path: "/search", component: Search },\n  ],\n});\n',
      "App.vue": sfc("  <RouterView />"),
      "Home.vue": sfc(
        '  <main>\n    <h1>Search</h1>\n    <RouterLink id="go" to="/search?q=vue">Search for vue</RouterLink>\n  </main>',
      ),
      "Search.vue": sfc(
        '  <main>\n    <p id="q">Searching for {{ route.query.q || "nothing" }}</p>\n  </main>',
        'import { useRoute } from "vue-router";\nconst route = useRoute();',
      ),
    },
    hints: NONE,
    mistakes: ["Reading params instead of query"],
  },
  {
    id: "vue-at-5",
    module: "vue-test",
    difficulty: "medium",
    title: "Sort the students",
    text: [
      '`students` holds `{ name, marks }` for Ravi 72, Asha 91, Bina 85. Show `<li>` items with `NAME (MARKS)`. `<button id="by-name">` sorts by name A to Z, `<button id="by-marks">` sorts by marks, highest first. At first they show in the order given. The data array itself must not be reordered.',
    ],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <button id="by-name">Name</button>\n    <button id="by-marks">Marks</button>\n    <ul></ul>\n  </main>',
        'import { ref, computed } from "vue";\nconst students = ref([\n  { name: "Ravi", marks: 72 },\n  { name: "Asha", marks: 91 },\n  { name: "Bina", marks: 85 },\n]);',
      ),
    },
    visible: [
      scenario("The given order", [], [{ selector: "li:nth-of-type(1)", text: "Ravi (72)" }]),
      scenario(
        "By name",
        [{ click: "#by-name" }],
        [
          { selector: "li:nth-of-type(1)", text: "Asha (91)" },
          { selector: "li:nth-of-type(3)", text: "Ravi (72)" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "By marks",
        [{ click: "#by-marks" }],
        [
          { selector: "li:nth-of-type(1)", text: "Asha (91)" },
          { selector: "li:nth-of-type(2)", text: "Bina (85)" },
          { selector: "li:nth-of-type(3)", text: "Ravi (72)" },
        ],
      ),
      scenario(
        "Changing the mind",
        [{ click: "#by-marks" }, { click: "#by-name" }],
        [{ selector: "li:nth-of-type(2)", text: "Bina (85)" }],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <button id="by-name" @click="order = \'name\'">Name</button>\n    <button id="by-marks" @click="order = \'marks\'">Marks</button>\n    <ul>\n      <li v-for="s in sorted" :key="s.name">{{ s.name }} ({{ s.marks }})</li>\n    </ul>\n  </main>',
        'import { ref, computed } from "vue";\nconst students = ref([\n  { name: "Ravi", marks: 72 },\n  { name: "Asha", marks: 91 },\n  { name: "Bina", marks: 85 },\n]);\nconst order = ref("given");\nconst sorted = computed(() => {\n  const copy = [...students.value];\n  if (order.value === "name") copy.sort((a, b) => a.name.localeCompare(b.name));\n  if (order.value === "marks") copy.sort((a, b) => b.marks - a.marks);\n  return copy;\n});',
      ),
    },
    hints: NONE,
    mistakes: ["Sorting the original array in place, so the given order is lost"],
  },
  {
    id: "vue-at-6",
    module: "vue-test",
    difficulty: "hard",
    title: "Products from a store",
    text: [
      'Write the store `products.js`: `useProducts` has `items` (empty), `status` (`idle`, `loading`, `error` or `done`) and `count` (a getter), and the async action `load()` which sets `loading`, asks `GET /api/products`, and sets `done` with the items, or `error` if the answer is not ok or the request fails. `App.vue` calls `load()` once when it starts and shows `<p id="status">Loading...</p>`, `<p id="error">Could not load</p>` or an `<li>` per product, and `<p id="count">N products</p>` in all cases (N is 0 until loaded).',
    ],
    starter: {
      "main.js": MAIN_PINIA,
      "products.js":
        'import { defineStore } from "pinia";\n\nexport const useProducts = defineStore("products", {});\n',
      "App.vue": sfc(
        '  <main>\n    <p id="count">0 products</p>\n  </main>',
        'import { onMounted } from "vue";\nimport { useProducts } from "./products.js";',
      ),
    },
    visible: [
      scenarioWith(
        "Loading",
        [],
        [
          { selector: "#status", text: "Loading..." },
          { selector: "#count", text: "0 products" },
        ],
        { api: { "GET /api/products": { body: PRODUCTS } } },
      ),
      scenarioWith(
        "Loaded",
        [{ respond: true }],
        [
          { selector: "li", count: 3 },
          { selector: "#count", text: "3 products" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/products": { body: PRODUCTS } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "An error",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load" },
          { selector: "li", count: 0 },
          { selector: "#count", text: "0 products" },
        ],
        { api: { "GET /api/products": { status: 500, body: {} } } },
      ),
      scenarioWith(
        "A network failure",
        [{ respond: true }],
        [{ selector: "#error", text: "Could not load" }],
        { api: { "GET /api/products": { error: true } } },
      ),
    ],
    solution: {
      "main.js": MAIN_PINIA,
      "products.js":
        'import { defineStore } from "pinia";\n\nexport const useProducts = defineStore("products", {\n  state: () => ({ items: [], status: "idle" }),\n  getters: {\n    count: (state) => state.items.length,\n  },\n  actions: {\n    async load() {\n      this.status = "loading";\n      try {\n        const res = await fetch("/api/products");\n        if (!res.ok) throw new Error("bad");\n        this.items = await res.json();\n        this.status = "done";\n      } catch {\n        this.status = "error";\n      }\n    },\n  },\n});\n',
      "App.vue": sfc(
        '  <main>\n    <p v-if="products.status === \'loading\'" id="status">Loading...</p>\n    <p v-else-if="products.status === \'error\'" id="error">Could not load</p>\n    <ul v-else>\n      <li v-for="p in products.items" :key="p.id">{{ p.name }}</li>\n    </ul>\n    <p id="count">{{ products.count }} products</p>\n  </main>',
        'import { onMounted } from "vue";\nimport { useProducts } from "./products.js";\n\nconst products = useProducts();\nonMounted(() => products.load());',
      ),
    },
    hints: NONE,
    mistakes: ["Calling load in the template"],
  },
];
