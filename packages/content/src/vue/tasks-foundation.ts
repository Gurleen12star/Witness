import { scenario } from "../helpers.js";
import { sfc, type VueSpec } from "./kit.js";

const NONE: [string, string, string] = ["", "", ""];

/** Vue Foundation: components, props and events, lists and conditions; and the level test. */
export const foundationSpecs: VueSpec[] = [
  /* ---------------------------------------------------------------- 1: components */
  {
    id: "vue-1-easy",
    module: "vue-1",
    difficulty: "easy",
    title: "Say hello",
    text: [
      "Make `App.vue` show a heading `<h1>` that says `Hello, Witness`, and a paragraph `<p>` that says `6 x 7 = 42`. Work out the 42 inside `{{ }}`, from `6 * 7`.",
    ],
    example: ["App", "A heading, then a paragraph with the sum worked out"],
    starter: {
      "App.vue": sfc("  <main>\n    <!-- Your heading and paragraph go here. -->\n  </main>"),
    },
    visible: [
      scenario("The heading says hello", [], [{ selector: "h1", text: "Hello, Witness" }]),
      scenario("The paragraph shows the sum", [], [{ selector: "p", text: "6 x 7 = 42" }]),
    ],
    hidden: [
      scenario(
        "One heading and one paragraph",
        [],
        [
          { selector: "h1", count: 1 },
          { selector: "p", count: 1 },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        "  <main>\n    <h1>Hello, Witness</h1>\n    <p>6 x 7 = {{ 6 * 7 }}</p>\n  </main>",
      ),
    },
    hints: [
      "A template holds markup. Put the heading and the paragraph inside the main tag.",
      "To show a calculation, put it between double curly braces inside the paragraph, after the words 6 x 7 =.",
      "The heading is a plain h1. The paragraph holds the text 6 x 7 = followed by {{ 6 * 7 }}.",
    ],
    mistakes: [
      "Typing the answer 42 instead of working it out in braces",
      "Using single braces, which Vue does not read",
    ],
  },
  {
    id: "vue-1-medium",
    module: "vue-1",
    difficulty: "medium",
    title: "Header, main and footer",
    text: [
      "Build a page from three pieces. `Header.vue` holds a `<header>` with `<h1>Witness</h1>`, and `Footer.vue` holds a `<footer>` with `<p>Made in India</p>`.",
      "`App.vue` shows the `Header`, then a `<main>` with `<p>Welcome back.</p>`, then the `Footer`, in that order. Import the two components in `<script setup>`.",
    ],
    example: ["App", "header, then main, then footer, each in its place"],
    starter: {
      "App.vue": sfc("  <main>\n    <p>Welcome back.</p>\n  </main>"),
      "Header.vue": sfc("  <!-- A header with the name of the site. -->"),
      "Footer.vue": sfc("  <!-- A footer with where it was made. -->"),
    },
    visible: [
      scenario("The header shows the name", [], [{ selector: "header h1", text: "Witness" }]),
      scenario(
        "The footer says where it was made",
        [],
        [{ selector: "footer p", text: "Made in India" }],
      ),
      scenario("They come in order", [], [{ selector: "header + main + footer", exists: true }]),
    ],
    hidden: [
      scenario(
        "Each appears once, and the welcome stays",
        [],
        [
          { selector: "header", count: 1 },
          { selector: "footer", count: 1 },
          { selector: "main p", text: "Welcome back." },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        "  <Header />\n  <main>\n    <p>Welcome back.</p>\n  </main>\n  <Footer />",
        'import Header from "./Header.vue";\nimport Footer from "./Footer.vue";',
      ),
      "Header.vue": sfc("  <header><h1>Witness</h1></header>"),
      "Footer.vue": sfc("  <footer><p>Made in India</p></footer>"),
    },
    hints: [
      "Write each piece in its own file, then bring it into App.vue with import.",
      'In App.vue add: import Header from "./Header.vue"; and the same for Footer, inside <script setup>.',
      "Then the template is <Header />, then the main with the paragraph, then <Footer />.",
    ],
    mistakes: [
      "Writing the header and footer straight into App.vue and not using the components",
      "Forgetting to import a component, so its tag shows as an unknown element",
    ],
  },
  {
    id: "vue-1-hard",
    module: "vue-1",
    difficulty: "hard",
    title: "Three counters",
    text: [
      "`Counter.vue` is a small component with its own count. It shows `<p>Count: 0</p>` and a button `+1`; each click of the button adds one.",
      '`App.vue` shows `<h1>Three counters</h1>` and then three `Counter` components inside a `<div class="counters">`. Each counter has its own count: clicking one must not change the others.',
    ],
    example: ["Click the second +1", "The second counter says Count: 1; the others say Count: 0"],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <h1>Three counters</h1>\n    <div class="counters">\n      <!-- Three counters here. -->\n    </div>\n  </main>',
      ),
      "Counter.vue": sfc(
        '  <div class="counter">\n    <p>Count: 0</p>\n    <button>+1</button>\n  </div>',
      ),
    },
    visible: [
      scenario("There are three counters", [], [{ selector: ".counter", count: 3 }]),
      scenario(
        "The first counter counts",
        [{ click: ".counter:nth-of-type(1) button" }],
        [{ selector: ".counter:nth-of-type(1) p", text: "Count: 1" }],
      ),
    ],
    hidden: [
      scenario(
        "Counters are independent",
        [
          { click: ".counter:nth-of-type(2) button" },
          { click: ".counter:nth-of-type(2) button" },
          { click: ".counter:nth-of-type(3) button" },
        ],
        [
          { selector: ".counter:nth-of-type(1) p", text: "Count: 0" },
          { selector: ".counter:nth-of-type(2) p", text: "Count: 2" },
          { selector: ".counter:nth-of-type(3) p", text: "Count: 1" },
        ],
      ),
      scenario("The heading stays", [], [{ selector: "h1", text: "Three counters" }]),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <h1>Three counters</h1>\n    <div class="counters">\n      <Counter />\n      <Counter />\n      <Counter />\n    </div>\n  </main>',
        'import Counter from "./Counter.vue";',
      ),
      "Counter.vue": sfc(
        '  <div class="counter">\n    <p>Count: {{ count }}</p>\n    <button @click="count++">+1</button>\n  </div>',
        'import { ref } from "vue";\nconst count = ref(0);',
      ),
    },
    hints: [
      "The count must live inside Counter.vue, so each use gets its own.",
      "In Counter.vue make `const count = ref(0)` and show it with {{ count }}. Give the button @click.",
      "In App.vue import Counter and write <Counter /> three times.",
    ],
    mistakes: [
      "Keeping the count in App.vue, so all three counters change together",
      "Forgetting `.value` when changing a ref in a function (the template does not need it)",
    ],
  },

  /* ---------------------------------------------------------- 2: props and events */
  {
    id: "vue-2-easy",
    module: "vue-2",
    difficulty: "easy",
    title: "A greeting with a prop",
    text: [
      '`Greeting.vue` has a prop `name` that defaults to `friend`. It shows `<p class="greeting">Hello, NAME</p>`.',
      'In `App.vue` show it twice: once as `<Greeting name="Asha" />` and once with no name.',
    ],
    example: ["App", "Hello, Asha and Hello, friend"],
    starter: {
      "App.vue": sfc("  <main>\n    <!-- Two greetings here. -->\n  </main>"),
      "Greeting.vue": sfc('  <p class="greeting">Hello</p>'),
    },
    visible: [
      scenario("There are two greetings", [], [{ selector: ".greeting", count: 2 }]),
      scenario(
        "The first uses the name",
        [],
        [{ selector: ".greeting:nth-of-type(1)", text: "Hello, Asha" }],
      ),
      scenario(
        "The second uses the default",
        [],
        [{ selector: ".greeting:nth-of-type(2)", text: "Hello, friend" }],
      ),
    ],
    hidden: [
      scenario(
        "Both exactly",
        [],
        [
          { selector: ".greeting:nth-of-type(1)", text: "Hello, Asha" },
          { selector: ".greeting:nth-of-type(2)", text: "Hello, friend" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <Greeting name="Asha" />\n    <Greeting />\n  </main>',
        'import Greeting from "./Greeting.vue";',
      ),
      "Greeting.vue": sfc(
        '  <p class="greeting">Hello, {{ name }}</p>',
        'defineProps({\n  name: { type: String, default: "friend" },\n});',
      ),
    },
    hints: [
      "A prop is declared with defineProps in <script setup>.",
      'defineProps({ name: { type: String, default: "friend" } }) gives a prop with a default.',
      "In the template write {{ name }} after Hello, . In App.vue use the component twice.",
    ],
    mistakes: [
      "Hard-coding Asha inside Greeting.vue",
      "Forgetting the default, so the second greeting says `Hello, `",
    ],
  },
  {
    id: "vue-2-medium",
    module: "vue-2",
    difficulty: "medium",
    title: "Tell the parent",
    text: [
      "`AddButton.vue` shows `<button>Add</button>`. When it is clicked it emits an event called `add`.",
      '`App.vue` shows `<p id="total">Total: 0</p>` and an `AddButton`. Each time the button emits `add`, the total goes up by 10.',
    ],
    example: ["Click Add twice", "Total: 20"],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <p id="total">Total: 0</p>\n    <AddButton />\n  </main>',
        'import AddButton from "./AddButton.vue";',
      ),
      "AddButton.vue": sfc("  <button>Add</button>"),
    },
    visible: [
      scenario("The total starts at 0", [], [{ selector: "#total", text: "Total: 0" }]),
      scenario(
        "One click adds 10",
        [{ click: "button" }],
        [{ selector: "#total", text: "Total: 10" }],
      ),
    ],
    hidden: [
      scenario(
        "Three clicks",
        [{ click: "button" }, { click: "button" }, { click: "button" }],
        [{ selector: "#total", text: "Total: 30" }],
      ),
      scenario("There is one button", [], [{ selector: "button", count: 1 }]),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <p id="total">Total: {{ total }}</p>\n    <AddButton @add="total += 10" />\n  </main>',
        'import { ref } from "vue";\nimport AddButton from "./AddButton.vue";\nconst total = ref(0);',
      ),
      "AddButton.vue": sfc(
        "  <button @click=\"emit('add')\">Add</button>",
        'const emit = defineEmits(["add"]);',
      ),
    },
    hints: [
      "The child cannot change the parent's data. It sends an event instead.",
      'In AddButton.vue: const emit = defineEmits(["add"]), then @click="emit(\'add\')".',
      'In App.vue keep total in a ref and listen with @add="total += 10".',
    ],
    mistakes: [
      "Changing the total inside the child, which has no access to it",
      "Calling emit without declaring the event with defineEmits",
    ],
  },
  {
    id: "vue-2-hard",
    module: "vue-2",
    difficulty: "hard",
    title: "A star rating",
    text: [
      "`StarRating.vue` shows five buttons with the class `star`, written in a row. A star is `★` when its number is at most the rating, otherwise `☆`.",
      "It takes the rating as a prop `modelValue`, and when a star is clicked it emits `update:modelValue` with that star's number (1 to 5).",
      '`App.vue` uses `<StarRating v-model="rating" />` and shows `<p id="rating">You rated N</p>`, starting at 0.',
    ],
    example: ["Click the 4th star", "You rated 4, and four stars are filled"],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <StarRating />\n    <p id="rating">You rated 0</p>\n  </main>',
        'import StarRating from "./StarRating.vue";',
      ),
      "StarRating.vue": sfc(
        '  <div>\n    <button class="star">☆</button>\n    <button class="star">☆</button>\n    <button class="star">☆</button>\n    <button class="star">☆</button>\n    <button class="star">☆</button>\n  </div>',
      ),
    },
    visible: [
      scenario(
        "Five empty stars",
        [],
        [
          { selector: ".star", count: 5 },
          { selector: ".star", text: "☆" },
        ],
      ),
      scenario(
        "Clicking the fourth star rates 4",
        [{ click: ".star:nth-of-type(4)" }],
        [
          { selector: "#rating", text: "You rated 4" },
          { selector: ".star:nth-of-type(4)", text: "★" },
          { selector: ".star:nth-of-type(5)", text: "☆" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "A new click changes the rating",
        [{ click: ".star:nth-of-type(5)" }, { click: ".star:nth-of-type(2)" }],
        [
          { selector: "#rating", text: "You rated 2" },
          { selector: ".star:nth-of-type(1)", text: "★" },
          { selector: ".star:nth-of-type(2)", text: "★" },
          { selector: ".star:nth-of-type(3)", text: "☆" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <StarRating v-model="rating" />\n    <p id="rating">You rated {{ rating }}</p>\n  </main>',
        'import { ref } from "vue";\nimport StarRating from "./StarRating.vue";\nconst rating = ref(0);',
      ),
      "StarRating.vue": sfc(
        '  <div>\n    <button v-for="n in 5" :key="n" class="star" @click="emit(\'update:modelValue\', n)">\n      {{ n <= modelValue ? "★" : "☆" }}\n    </button>\n  </div>',
        'defineProps({ modelValue: { type: Number, default: 0 } });\nconst emit = defineEmits(["update:modelValue"]);',
      ),
    },
    hints: [
      "v-model on a component is a prop named modelValue plus an event named update:modelValue.",
      'Loop with v-for="n in 5". Show ★ when n <= modelValue. On click emit("update:modelValue", n).',
      "In App.vue keep the rating in a ref, pass it with v-model, and show it in the paragraph.",
    ],
    mistakes: [
      "Changing the prop inside the child instead of emitting an event",
      "Naming the prop `value` or the event `change`, which v-model does not use",
    ],
  },

  /* ------------------------------------------------------- 3: lists and conditions */
  {
    id: "vue-3-easy",
    module: "vue-3",
    difficulty: "easy",
    title: "List the courses",
    text: [
      'Given `const courses = ["HTML", "CSS", "Vue"];` in the script, show them as a `<ul>` with one `<li>` each, made with `v-for`. Give each item a `:key`.',
    ],
    example: ["App", "A list of three courses"],
    starter: {
      "App.vue": sfc(
        "  <main>\n    <!-- Your list goes here. -->\n  </main>",
        'const courses = ["HTML", "CSS", "Vue"];',
      ),
    },
    visible: [
      scenario("Three items", [], [{ selector: "ul li", count: 3 }]),
      scenario("The first is HTML", [], [{ selector: "ul li", text: "HTML" }]),
    ],
    hidden: [
      scenario("The last is Vue", [], [{ selector: "ul li:nth-of-type(3)", text: "Vue" }]),
      scenario("One list only", [], [{ selector: "ul", count: 1 }]),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <ul>\n      <li v-for="course in courses" :key="course">{{ course }}</li>\n    </ul>\n  </main>',
        'const courses = ["HTML", "CSS", "Vue"];',
      ),
    },
    hints: [
      "v-for repeats an element once for each item of an array.",
      'On the li write v-for="course in courses" and :key="course".',
      "Show the name inside the li with {{ course }}.",
    ],
    mistakes: ["Putting v-for on the ul, which makes three lists", "Leaving out the key"],
  },
  {
    id: "vue-3-medium",
    module: "vue-3",
    difficulty: "medium",
    title: "Unfinished tasks",
    text: [
      "`tasks` holds four tasks, each with an `id`, a `text` and `done`. Show them as `<li>` items.",
      'Add a checkbox `<input id="hide" type="checkbox">` with a label `Hide finished`. When it is ticked only the unfinished tasks are shown.',
      'Always show `<p id="left">N left</p>`, where N is the number of unfinished tasks.',
    ],
    example: ["Tick Hide finished", "Two items, and 2 left"],
    starter: {
      "App.vue": sfc(
        "  <main>\n    <!-- The checkbox, the list and the count go here. -->\n  </main>",
        'import { ref } from "vue";\n\nconst tasks = ref([\n  { id: 1, text: "Read", done: true },\n  { id: 2, text: "Write", done: false },\n  { id: 3, text: "Test", done: false },\n  { id: 4, text: "Ship", done: true },\n]);',
      ),
    },
    visible: [
      scenario(
        "All four show at first",
        [],
        [
          { selector: "li", count: 4 },
          { selector: "#left", text: "2 left" },
        ],
      ),
      scenario(
        "Hiding finished leaves two",
        [{ click: "#hide" }],
        [
          { selector: "li", count: 2 },
          { selector: "#left", text: "2 left" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Unticking brings them back",
        [{ click: "#hide" }, { click: "#hide" }],
        [{ selector: "li", count: 4 }],
      ),
      scenario(
        "The right ones stay",
        [{ click: "#hide" }],
        [
          { selector: "li:nth-of-type(1)", text: "Write" },
          { selector: "li:nth-of-type(2)", text: "Test" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <label><input id="hide" type="checkbox" v-model="hide" /> Hide finished</label>\n    <ul>\n      <li v-for="t in shown" :key="t.id">{{ t.text }}</li>\n    </ul>\n    <p id="left">{{ open.length }} left</p>\n  </main>',
        'import { ref, computed } from "vue";\n\nconst tasks = ref([\n  { id: 1, text: "Read", done: true },\n  { id: 2, text: "Write", done: false },\n  { id: 3, text: "Test", done: false },\n  { id: 4, text: "Ship", done: true },\n]);\nconst hide = ref(false);\nconst open = computed(() => tasks.value.filter((t) => !t.done));\nconst shown = computed(() => (hide.value ? open.value : tasks.value));',
      ),
    },
    hints: [
      "Keep whether to hide in a ref, joined to the checkbox with v-model.",
      "Make a computed list of the unfinished tasks, and another that is either all tasks or only those.",
      "Loop over the second list. The left count is the length of the unfinished list.",
    ],
    mistakes: [
      "Deleting finished tasks from the array, so they cannot come back",
      "Counting the shown tasks, so the count changes when the box is ticked",
    ],
  },
  {
    id: "vue-3-hard",
    module: "vue-3",
    difficulty: "hard",
    title: "A to-do list",
    text: [
      'Build a to-do list. An input `<input id="new">` and a button `<button id="add">Add</button>`. Adding puts the trimmed text in the list and clears the input. Text that is empty after trimming is ignored.',
      'Each item is an `<li>` holding its text and a `<button class="remove">Remove</button>` that removes that item.',
      'When the list is empty show `<p id="empty">Nothing to do</p>`; otherwise do not show it.',
    ],
    example: ["Type Read, click Add", "One item: Read"],
    starter: {
      "App.vue": sfc(
        '  <main>\n    <input id="new" />\n    <button id="add">Add</button>\n    <ul></ul>\n  </main>',
        'import { ref } from "vue";',
      ),
    },
    visible: [
      scenario(
        "It starts empty",
        [],
        [
          { selector: "#empty", text: "Nothing to do" },
          { selector: "li", count: 0 },
        ],
      ),
      scenario(
        "Adding an item",
        [{ type: "#new", text: "Read" }, { click: "#add" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", includes: "Read" },
          { selector: "#empty", exists: false },
          { selector: "#new", value: "" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Removing one leaves the other",
        [
          { type: "#new", text: "Read" },
          { click: "#add" },
          { type: "#new", text: "Write" },
          { click: "#add" },
          { click: "li:nth-of-type(1) .remove" },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "li", includes: "Write" },
        ],
      ),
      scenario(
        "Spaces alone are ignored",
        [{ type: "#new", text: "   " }, { click: "#add" }],
        [
          { selector: "li", count: 0 },
          { selector: "#empty", exists: true },
        ],
      ),
      scenario(
        "Removing the last brings the message back",
        [{ type: "#new", text: "Only" }, { click: "#add" }, { click: ".remove" }],
        [{ selector: "#empty", text: "Nothing to do" }],
      ),
      scenario(
        "The text is trimmed",
        [{ type: "#new", text: "  Spaced  " }, { click: "#add" }],
        [{ selector: "li span", text: "Spaced" }],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <input id="new" v-model="text" />\n    <button id="add" @click="add">Add</button>\n    <p v-if="items.length === 0" id="empty">Nothing to do</p>\n    <ul>\n      <li v-for="item in items" :key="item.id">\n        <span>{{ item.text }}</span>\n        <button class="remove" @click="remove(item.id)">Remove</button>\n      </li>\n    </ul>\n  </main>',
        'import { ref } from "vue";\n\nconst text = ref("");\nconst items = ref([]);\nlet next = 1;\n\nfunction add() {\n  const clean = text.value.trim();\n  if (!clean) return;\n  items.value.push({ id: next++, text: clean });\n  text.value = "";\n}\n\nfunction remove(id) {\n  items.value = items.value.filter((item) => item.id !== id);\n}',
      ),
    },
    hints: [
      "You need two pieces of state: the text in the box, and the list of items.",
      "Give each item a unique id so v-for has a key, and remove by id rather than by position.",
      "Show the empty message with v-if when the list has length 0.",
    ],
    mistakes: [
      "Using the index as the key, so removing an item mixes up the rows",
      "Forgetting to clear the input after adding",
    ],
  },

  /* ------------------------------------------------------------------ level test */
  {
    id: "vue-ft-1",
    module: "vue-test",
    difficulty: "easy",
    title: "A welcome page with a footer",
    text: [
      "`Footer.vue` shows `<footer><p>Made by Witness</p></footer>`. `App.vue` shows `<h1>Welcome</h1>` and then the `Footer`, inside a `<div>`.",
    ],
    starter: { "App.vue": "", "Footer.vue": "" },
    visible: [
      scenario("The heading is there", [], [{ selector: "h1", text: "Welcome" }]),
      scenario(
        "The footer comes after it",
        [],
        [{ selector: "h1 + footer p", text: "Made by Witness" }],
      ),
    ],
    hidden: [scenario("One footer", [], [{ selector: "footer", count: 1 }])],
    solution: {
      "App.vue": sfc(
        "  <div>\n    <h1>Welcome</h1>\n    <Footer />\n  </div>",
        'import Footer from "./Footer.vue";',
      ),
      "Footer.vue": sfc("  <footer><p>Made by Witness</p></footer>"),
    },
    hints: NONE,
    mistakes: ["Writing the footer inside App.vue rather than in its own file"],
  },
  {
    id: "vue-ft-2",
    module: "vue-test",
    difficulty: "easy",
    title: "Show and hide details",
    text: [
      'Show a button `<button id="toggle">` that says `Show details`. Clicking it shows `<p id="details">Details here</p>` and changes the button to `Hide details`; clicking again hides it.',
    ],
    starter: { "App.vue": "" },
    visible: [
      scenario(
        "Details start hidden",
        [],
        [
          { selector: "#details", exists: false },
          { selector: "#toggle", text: "Show details" },
        ],
      ),
      scenario(
        "Clicking shows them",
        [{ click: "#toggle" }],
        [
          { selector: "#details", text: "Details here" },
          { selector: "#toggle", text: "Hide details" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Clicking twice hides them again",
        [{ click: "#toggle" }, { click: "#toggle" }],
        [
          { selector: "#details", exists: false },
          { selector: "#toggle", text: "Show details" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <button id="toggle" @click="open = !open">{{ open ? "Hide details" : "Show details" }}</button>\n    <p v-if="open" id="details">Details here</p>\n  </main>',
        'import { ref } from "vue";\nconst open = ref(false);',
      ),
    },
    hints: NONE,
    mistakes: ["Using `v-show`, which keeps the paragraph in the page when it should be gone"],
  },
  {
    id: "vue-ft-3",
    module: "vue-test",
    difficulty: "medium",
    title: "A quantity and its total",
    text: [
      'Show `<span id="qty">1</span>` and `<span id="total">Total: 120</span>`, with buttons `<button id="more">+</button>` and `<button id="less">-</button>`. Each unit costs 120. The quantity never goes below 1.',
    ],
    starter: { "App.vue": "" },
    visible: [
      scenario(
        "It starts at one",
        [],
        [
          { selector: "#qty", text: "1" },
          { selector: "#total", text: "Total: 120" },
        ],
      ),
      scenario(
        "Plus twice",
        [{ click: "#more" }, { click: "#more" }],
        [
          { selector: "#qty", text: "3" },
          { selector: "#total", text: "Total: 360" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Minus does not go below one",
        [{ click: "#less" }, { click: "#less" }],
        [{ selector: "#qty", text: "1" }],
      ),
      scenario(
        "Up and down",
        [{ click: "#more" }, { click: "#more" }, { click: "#less" }],
        [
          { selector: "#qty", text: "2" },
          { selector: "#total", text: "Total: 240" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <span id="qty">{{ qty }}</span>\n    <span id="total">Total: {{ total }}</span>\n    <button id="more" @click="qty++">+</button>\n    <button id="less" @click="qty = Math.max(1, qty - 1)">-</button>\n  </main>',
        'import { ref, computed } from "vue";\nconst qty = ref(1);\nconst total = computed(() => qty.value * 120);',
      ),
    },
    hints: NONE,
    mistakes: ["Letting the quantity reach 0 or go negative"],
  },
  {
    id: "vue-ft-4",
    module: "vue-test",
    difficulty: "medium",
    title: "A shopping list",
    text: [
      '`items` holds `Pen`, `Book` and `Bag`. Show each as an `<li>` with its name and a `<button class="remove">x</button>` that removes it. When the list is empty show `<p id="empty">Nothing to buy</p>`.',
    ],
    starter: {
      "App.vue": sfc(
        "  <main>\n    <!-- Your list goes here. -->\n  </main>",
        'import { ref } from "vue";\nconst items = ref(["Pen", "Book", "Bag"]);',
      ),
    },
    visible: [
      scenario(
        "Three items",
        [],
        [
          { selector: "li", count: 3 },
          { selector: "#empty", exists: false },
        ],
      ),
      scenario(
        "Removing the first",
        [{ click: "li:nth-of-type(1) .remove" }],
        [
          { selector: "li", count: 2 },
          { selector: "li", includes: "Book" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Remove everything",
        [{ click: ".remove" }, { click: ".remove" }, { click: ".remove" }],
        [
          { selector: "li", count: 0 },
          { selector: "#empty", text: "Nothing to buy" },
        ],
      ),
      scenario(
        "Removing the middle keeps order",
        [{ click: "li:nth-of-type(2) .remove" }],
        [
          { selector: "li:nth-of-type(1)", includes: "Pen" },
          { selector: "li:nth-of-type(2)", includes: "Bag" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <p v-if="items.length === 0" id="empty">Nothing to buy</p>\n    <ul>\n      <li v-for="item in items" :key="item">\n        {{ item }}\n        <button class="remove" @click="items = items.filter((i) => i !== item)">x</button>\n      </li>\n    </ul>\n  </main>',
        'import { ref } from "vue";\nconst items = ref(["Pen", "Book", "Bag"]);',
      ),
    },
    hints: NONE,
    mistakes: ["Removing by position after the list has changed", "Forgetting the empty message"],
  },
  {
    id: "vue-ft-5",
    module: "vue-test",
    difficulty: "medium",
    title: "Tabs",
    text: [
      'Show three buttons `<button class="tab">` with the text `One`, `Two` and `Three`, and below them `<p id="panel">`. The panel says `Showing One` at first and `Showing X` for the tab that was clicked last. The tab that is showing also has the class `active`.',
    ],
    starter: { "App.vue": "" },
    visible: [
      scenario(
        "The first tab is showing",
        [],
        [
          { selector: "#panel", text: "Showing One" },
          { selector: ".tab:nth-of-type(1)", hasClass: "active" },
        ],
      ),
      scenario(
        "Clicking Three",
        [{ click: ".tab:nth-of-type(3)" }],
        [
          { selector: "#panel", text: "Showing Three" },
          { selector: ".tab:nth-of-type(3)", hasClass: "active" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Only one tab is active",
        [{ click: ".tab:nth-of-type(2)" }],
        [
          { selector: ".active", count: 1 },
          { selector: ".tab:nth-of-type(2)", hasClass: "active" },
        ],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <button v-for="name in names" :key="name" class="tab" :class="{ active: name === current }" @click="current = name">{{ name }}</button>\n    <p id="panel">Showing {{ current }}</p>\n  </main>',
        'import { ref } from "vue";\nconst names = ["One", "Two", "Three"];\nconst current = ref("One");',
      ),
    },
    hints: NONE,
    mistakes: ["Leaving the `active` class on the old tab"],
  },
  {
    id: "vue-ft-6",
    module: "vue-test",
    difficulty: "hard",
    title: "A name badge",
    text: [
      '`Badge.vue` takes props `name` and `role` (default `Student`) and shows `<div class="badge">NAME (ROLE)</div>`. It also emits `pick` with the name when the badge is clicked.',
      '`App.vue` shows `Asha` (role `Mentor`) and `Ravi` (no role), each as a Badge, and `<p id="picked">Picked: NAME</p>` once one is clicked (before any click it says `Picked: nobody`).',
    ],
    starter: { "App.vue": "", "Badge.vue": "" },
    visible: [
      scenario(
        "Two badges",
        [],
        [
          { selector: ".badge", count: 2 },
          { selector: ".badge:nth-of-type(1)", text: "Asha (Mentor)" },
          { selector: ".badge:nth-of-type(2)", text: "Ravi (Student)" },
        ],
      ),
      scenario("Nobody is picked at first", [], [{ selector: "#picked", text: "Picked: nobody" }]),
    ],
    hidden: [
      scenario(
        "Clicking picks",
        [{ click: ".badge:nth-of-type(2)" }],
        [{ selector: "#picked", text: "Picked: Ravi" }],
      ),
      scenario(
        "Clicking another changes it",
        [{ click: ".badge:nth-of-type(2)" }, { click: ".badge:nth-of-type(1)" }],
        [{ selector: "#picked", text: "Picked: Asha" }],
      ),
    ],
    solution: {
      "App.vue": sfc(
        '  <main>\n    <Badge name="Asha" role="Mentor" @pick="picked = $event" />\n    <Badge name="Ravi" @pick="picked = $event" />\n    <p id="picked">Picked: {{ picked }}</p>\n  </main>',
        'import { ref } from "vue";\nimport Badge from "./Badge.vue";\nconst picked = ref("nobody");',
      ),
      "Badge.vue": sfc(
        '  <div class="badge" @click="emit(\'pick\', name)">{{ name }} ({{ role }})</div>',
        'const props = defineProps({\n  name: { type: String, required: true },\n  role: { type: String, default: "Student" },\n});\nconst emit = defineEmits(["pick"]);',
      ),
    },
    hints: NONE,
    mistakes: ["Forgetting the role default", "Mutating a prop in the child"],
  },
];
