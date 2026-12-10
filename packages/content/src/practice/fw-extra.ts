import type { Check, Difficulty, Files, Task, TaskPrivate } from "@witness/shared";
import { p, scenario } from "../helpers.js";
import { practiceId, practiceModule } from "./build.js";

/**
 * The practice problems that need more than one file or something the framework does its own way:
 * child components, slots, events up, shared values, effects and refs. Each is written once for
 * Vue and once for Angular, with the same idea and the same kind of checks.
 */
type Fw = "vue" | "ng";

type Extra = {
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  text: string[];
  result: string;
  /** Checks that are the same for both frameworks, then the ones that are not. */
  checks: Check[] | ((fw: Fw) => Check[]);
  hidden: Check[] | ((fw: Fw) => Check[]);
  mistakes: string[];
  hints: Record<Fw, [string, string, string]>;
  vue: { starter: Files; solution: Files };
  ng: { starter: Files; solution: Files };
};

const pick = (checks: Check[] | ((fw: Fw) => Check[]), fw: Fw) =>
  typeof checks === "function" ? checks(fw) : checks;

const click = (selector: string) => ({ click: selector });
const type = (selector: string, text: string) => ({ type: selector, text });

/** A Vue file. */
const vue = (script: string, template: string) =>
  `${script ? `<script setup>\n${script}\n</script>\n\n` : ""}<template>\n${template}\n</template>\n`;

/** An Angular component file. */
const ng = (opts: {
  name: string;
  selector: string;
  core?: string[];
  lines?: string[];
  imports?: string[];
  template: string;
  body?: string;
  before?: string;
}) => {
  const core = ["Component", ...(opts.core ?? [])].join(", ");
  const head = [`import { ${core} } from "@angular/core";`, ...(opts.lines ?? [])].join("\n");
  const imports = opts.imports?.length ? `  imports: [${opts.imports.join(", ")}],\n` : "";
  const before = opts.before ? `\n${opts.before}\n` : "";
  return `${head}\n${before}\n@Component({\n  selector: "${opts.selector}",\n${imports}  template: \`\n${opts.template}\n  \`,\n})\nexport class ${opts.name} {\n${opts.body ? `${opts.body}\n` : ""}}\n`;
};

export const EXTRAS: Extra[] = [
  {
    slug: "greeting-component",
    title: "A component with a prop",
    difficulty: "easy",
    tags: ["components", "props"],
    text: [
      'Finish the component `Greeting` (in its own file). It takes a `name` and shows `<p class="hi">Hello, NAME!</p>`. In App, use it three times, for `Asha`, `Ravi` and `Meena`.',
    ],
    result: "Three greetings, one for each name",
    checks: [
      scenario(
        "Three greetings",
        [],
        [
          { selector: ".hi", count: 3 },
          { selector: ".hi", text: "Hello, Asha!" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "The other names",
        [],
        [
          { selector: "main", includes: "Hello, Ravi!" },
          { selector: "main", includes: "Hello, Meena!" },
        ],
      ),
    ],
    mistakes: ["Writing the same name in the component instead of reading the prop"],
    hints: {
      vue: [
        "A child declares what it takes with `defineProps`.",
        "`defineProps({ name: String })`, then use `{{ name }}` in its template.",
        'In App: import it, then `<Greeting name="Asha" />`.',
      ],
      ng: [
        "A child declares what it takes with `input()`.",
        "`name = input.required<string>()`, then use `{{ name() }}` in its template.",
        'In App: add the class to `imports`, then `<app-greeting name="Asha" />`.',
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import Greeting from "./Greeting.vue";',
          "  <main>\n    <!-- Use Greeting three times -->\n  </main>",
        ),
        "Greeting.vue": vue("", '  <p class="hi">Hello!</p>'),
      },
      solution: {
        "App.vue": vue(
          'import Greeting from "./Greeting.vue";',
          '  <main>\n    <Greeting name="Asha" />\n    <Greeting name="Ravi" />\n    <Greeting name="Meena" />\n  </main>',
        ),
        "Greeting.vue": vue(
          "defineProps({ name: String });",
          '  <p class="hi">Hello, {{ name }}!</p>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { GreetingComponent } from "./greeting.component";'],
          imports: ["GreetingComponent"],
          template: "    <main>\n      <!-- Use app-greeting three times -->\n    </main>",
        }),
        "greeting.component.ts": ng({
          name: "GreetingComponent",
          selector: "app-greeting",
          template: '    <p class="hi">Hello!</p>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { GreetingComponent } from "./greeting.component";'],
          imports: ["GreetingComponent"],
          template:
            '    <main>\n      <app-greeting name="Asha" />\n      <app-greeting name="Ravi" />\n      <app-greeting name="Meena" />\n    </main>',
        }),
        "greeting.component.ts": ng({
          name: "GreetingComponent",
          selector: "app-greeting",
          core: ["input"],
          body: "  name = input.required<string>();",
          template: '    <p class="hi">Hello, {{ name() }}!</p>',
        }),
      },
    },
  },
  {
    slug: "card-children",
    title: "A card with a slot",
    difficulty: "medium",
    tags: ["components", "props"],
    text: [
      'Finish the component `Card`: it wraps whatever is put inside it in `<div class="card">`. In App, show a Card with `<h2>Witty</h2><p>Your coach</p>` inside, and a second Card with `<p>Second</p>`.',
    ],
    result: "Two cards with their own content",
    checks: [
      scenario(
        "Two cards",
        [],
        [
          { selector: ".card", count: 2 },
          { selector: ".card h2", text: "Witty" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "The content of each",
        [],
        [
          { selector: ".card p", text: "Your coach" },
          { selector: "main", includes: "Second" },
        ],
      ),
    ],
    mistakes: ["Writing the content inside the Card component itself"],
    hints: {
      vue: [
        "Content between the tags of a component goes where the child puts a `<slot />`.",
        'In Card.vue: `<div class="card"><slot /></div>`.',
        "In App: `<Card><h2>Witty</h2><p>Your coach</p></Card>`.",
      ],
      ng: [
        "Content between the tags of a component goes where the child puts `<ng-content />`.",
        'In the Card template: `<div class="card"><ng-content /></div>`.',
        "In App: `<app-card><h2>Witty</h2><p>Your coach</p></app-card>`.",
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import Card from "./Card.vue";',
          "  <main>\n    <!-- Two cards -->\n  </main>",
        ),
        "Card.vue": vue("", '  <div class="card"></div>'),
      },
      solution: {
        "App.vue": vue(
          'import Card from "./Card.vue";',
          "  <main>\n    <Card>\n      <h2>Witty</h2>\n      <p>Your coach</p>\n    </Card>\n    <Card>\n      <p>Second</p>\n    </Card>\n  </main>",
        ),
        "Card.vue": vue("", '  <div class="card"><slot /></div>'),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { CardComponent } from "./card.component";'],
          imports: ["CardComponent"],
          template: "    <main>\n      <!-- Two cards -->\n    </main>",
        }),
        "card.component.ts": ng({
          name: "CardComponent",
          selector: "app-card",
          template: '    <div class="card"></div>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { CardComponent } from "./card.component";'],
          imports: ["CardComponent"],
          template:
            "    <main>\n      <app-card>\n        <h2>Witty</h2>\n        <p>Your coach</p>\n      </app-card>\n      <app-card>\n        <p>Second</p>\n      </app-card>\n    </main>",
        }),
        "card.component.ts": ng({
          name: "CardComponent",
          selector: "app-card",
          template: '    <div class="card"><ng-content /></div>',
        }),
      },
    },
  },
  {
    slug: "badge-default",
    title: "A prop with a default",
    difficulty: "medium",
    tags: ["components", "props"],
    text: [
      'Finish `Badge`: it shows `<span class="badge">LABEL</span>` and uses `New` when no label is given. In App show `Badge` with no label and then with the label `Hot`.',
    ],
    result: "A New badge and a Hot badge",
    checks: [
      scenario(
        "Two badges",
        [],
        [
          { selector: ".badge", count: 2 },
          { selector: ".badge", text: "New" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "The second one",
        [],
        [
          { selector: "main", includes: "Hot" },
          { selector: ".badge", count: 2 },
        ],
      ),
    ],
    mistakes: ["Leaving the first badge empty"],
    hints: {
      vue: [
        "A prop can have a default value.",
        '`defineProps({ label: { type: String, default: "New" } })`.',
        'In App: `<Badge />` and `<Badge label="Hot" />`.',
      ],
      ng: [
        "An input can have a default value.",
        '`label = input("New")`: the value in the brackets is the default.',
        'In App: `<app-badge />` and `<app-badge label="Hot" />`.',
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import Badge from "./Badge.vue";',
          "  <main>\n    <!-- Two badges -->\n  </main>",
        ),
        "Badge.vue": vue("", '  <span class="badge">?</span>'),
      },
      solution: {
        "App.vue": vue(
          'import Badge from "./Badge.vue";',
          '  <main>\n    <Badge />\n    <Badge label="Hot" />\n  </main>',
        ),
        "Badge.vue": vue(
          'defineProps({ label: { type: String, default: "New" } });',
          '  <span class="badge">{{ label }}</span>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { BadgeComponent } from "./badge.component";'],
          imports: ["BadgeComponent"],
          template: "    <main>\n      <!-- Two badges -->\n    </main>",
        }),
        "badge.component.ts": ng({
          name: "BadgeComponent",
          selector: "app-badge",
          template: '    <span class="badge">?</span>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { BadgeComponent } from "./badge.component";'],
          imports: ["BadgeComponent"],
          template: '    <main>\n      <app-badge />\n      <app-badge label="Hot" />\n    </main>',
        }),
        "badge.component.ts": ng({
          name: "BadgeComponent",
          selector: "app-badge",
          core: ["input"],
          body: '  label = input("New");',
          template: '    <span class="badge">{{ label() }}</span>',
        }),
      },
    },
  },
  {
    slug: "child-callback",
    title: "A child that tells its parent",
    difficulty: "hard",
    tags: ["components", "props", "state"],
    text: [
      'Finish `AddButton`: it shows `<button class="add">Add</button>` and tells its parent when it is clicked. In App keep a count, show `<p id="n">0</p>`, and use two AddButtons: each one adds one to the count.',
    ],
    result: "A count that two buttons add to",
    checks: (fw) => [
      scenario(
        "Starts at 0",
        [],
        [
          { selector: "#n", text: "0" },
          { selector: ".add", count: 2 },
        ],
      ),
      scenario("The first button", [click(".add")], [{ selector: "#n", text: "1" }]),
      scenario(
        "The second button",
        [click(fw === "vue" ? ".add:nth-of-type(2)" : "app-add-button:nth-of-type(2) .add")],
        [{ selector: "#n", text: "1" }],
      ),
    ],
    hidden: (fw) => [
      scenario(
        "Both buttons",
        [
          click(".add"),
          click(fw === "vue" ? ".add:nth-of-type(2)" : "app-add-button:nth-of-type(2) .add"),
          click(".add"),
        ],
        [{ selector: "#n", text: "3" }],
      ),
    ],
    mistakes: ["Giving the child its own count instead of telling the parent"],
    hints: {
      vue: [
        "The count lives in the parent; the child only says that it was clicked.",
        'A child sends an event with `emit`: `const emit = defineEmits(["add"])`, then `@click="emit(\'add\')"`.',
        'In App: `<AddButton @add="n = n + 1" />`.',
      ],
      ng: [
        "The count lives in the parent; the child only says that it was clicked.",
        'A child sends an event with an output: `added = output<void>()`, then `(click)="added.emit()"`.',
        'In App: `<app-add-button (added)="n = n + 1" />`.',
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import { ref } from "vue";\nimport AddButton from "./AddButton.vue";\n\nconst n = ref(0);',
          '  <main>\n    <p id="n">{{ n }}</p>\n    <!-- Two AddButtons -->\n  </main>',
        ),
        "AddButton.vue": vue("", '  <button class="add">Add</button>'),
      },
      solution: {
        "App.vue": vue(
          'import { ref } from "vue";\nimport AddButton from "./AddButton.vue";\n\nconst n = ref(0);',
          '  <main>\n    <p id="n">{{ n }}</p>\n    <AddButton @add="n = n + 1" />\n    <AddButton @add="n = n + 1" />\n  </main>',
        ),
        "AddButton.vue": vue(
          'const emit = defineEmits(["add"]);',
          '  <button class="add" @click="emit(\'add\')">Add</button>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { AddButtonComponent } from "./add-button.component";'],
          imports: ["AddButtonComponent"],
          body: "  n = 0;",
          template:
            '    <main>\n      <p id="n">{{ n }}</p>\n      <!-- Two add buttons -->\n    </main>',
        }),
        "add-button.component.ts": ng({
          name: "AddButtonComponent",
          selector: "app-add-button",
          template: '    <button class="add">Add</button>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { AddButtonComponent } from "./add-button.component";'],
          imports: ["AddButtonComponent"],
          body: "  n = 0;",
          template:
            '    <main>\n      <p id="n">{{ n }}</p>\n      <app-add-button (added)="n = n + 1" />\n      <app-add-button (added)="n = n + 1" />\n    </main>',
        }),
        "add-button.component.ts": ng({
          name: "AddButtonComponent",
          selector: "app-add-button",
          core: ["output"],
          body: "  added = output<void>();",
          template: '    <button class="add" (click)="added.emit()">Add</button>',
        }),
      },
    },
  },
  {
    slug: "lifted-state",
    title: "Two components, one number",
    difficulty: "hard",
    tags: ["components", "state"],
    text: [
      '`Display` shows a number and `Controls` has the buttons `+` and `-`; both are written. In App keep the number (starting at 5), pass it to `Display` and connect `Controls`, so that the buttons change the number shown in `<p id="n">`.',
    ],
    result: "Buttons in one component that change a number shown in another",
    checks: [
      scenario("Starts at 5", [], [{ selector: "#n", text: "5" }]),
      scenario("Up", [click("#up")], [{ selector: "#n", text: "6" }]),
    ],
    hidden: [
      scenario("Down twice", [click("#down"), click("#down")], [{ selector: "#n", text: "3" }]),
    ],
    mistakes: ["Putting a separate number inside each component"],
    hints: {
      vue: [
        "When two components need the same value, keep it in their parent.",
        "Pass it down as a prop and listen to the events of `Controls`.",
        '`<Display :n="n" />` and `<Controls @up="n++" @down="n--" />`.',
      ],
      ng: [
        "When two components need the same value, keep it in their parent.",
        "Pass it down as an input and listen to the outputs of `Controls`.",
        '`<app-display [n]="n" />` and `<app-controls (up)="n = n + 1" (down)="n = n - 1" />`.',
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import { ref } from "vue";\nimport Display from "./Display.vue";\nimport Controls from "./Controls.vue";\n\nconst n = ref(5);',
          "  <main>\n    <!-- Display and Controls -->\n  </main>",
        ),
        "Display.vue": vue("defineProps({ n: Number });", '  <p id="n">{{ n }}</p>'),
        "Controls.vue": vue(
          'const emit = defineEmits(["up", "down"]);',
          '  <div>\n    <button id="up" @click="emit(\'up\')">+</button>\n    <button id="down" @click="emit(\'down\')">-</button>\n  </div>',
        ),
      },
      solution: {
        "App.vue": vue(
          'import { ref } from "vue";\nimport Display from "./Display.vue";\nimport Controls from "./Controls.vue";\n\nconst n = ref(5);',
          '  <main>\n    <Display :n="n" />\n    <Controls @up="n = n + 1" @down="n = n - 1" />\n  </main>',
        ),
        "Display.vue": vue("defineProps({ n: Number });", '  <p id="n">{{ n }}</p>'),
        "Controls.vue": vue(
          'const emit = defineEmits(["up", "down"]);',
          '  <div>\n    <button id="up" @click="emit(\'up\')">+</button>\n    <button id="down" @click="emit(\'down\')">-</button>\n  </div>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: [
            'import { DisplayComponent } from "./display.component";',
            'import { ControlsComponent } from "./controls.component";',
          ],
          imports: ["DisplayComponent", "ControlsComponent"],
          body: "  n = 5;",
          template: "    <main>\n      <!-- Display and Controls -->\n    </main>",
        }),
        "display.component.ts": ng({
          name: "DisplayComponent",
          selector: "app-display",
          core: ["input"],
          body: "  n = input.required<number>();",
          template: '    <p id="n">{{ n() }}</p>',
        }),
        "controls.component.ts": ng({
          name: "ControlsComponent",
          selector: "app-controls",
          core: ["output"],
          body: "  up = output<void>();\n  down = output<void>();",
          template:
            '    <div>\n      <button id="up" (click)="up.emit()">+</button>\n      <button id="down" (click)="down.emit()">-</button>\n    </div>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: [
            'import { DisplayComponent } from "./display.component";',
            'import { ControlsComponent } from "./controls.component";',
          ],
          imports: ["DisplayComponent", "ControlsComponent"],
          body: "  n = 5;",
          template:
            '    <main>\n      <app-display [n]="n" />\n      <app-controls (up)="n = n + 1" (down)="n = n - 1" />\n    </main>',
        }),
        "display.component.ts": ng({
          name: "DisplayComponent",
          selector: "app-display",
          core: ["input"],
          body: "  n = input.required<number>();",
          template: '    <p id="n">{{ n() }}</p>',
        }),
        "controls.component.ts": ng({
          name: "ControlsComponent",
          selector: "app-controls",
          core: ["output"],
          body: "  up = output<void>();\n  down = output<void>();",
          template:
            '    <div>\n      <button id="up" (click)="up.emit()">+</button>\n      <button id="down" (click)="down.emit()">-</button>\n    </div>',
        }),
      },
    },
  },
  {
    slug: "own-state-each",
    title: "Counters that do not share",
    difficulty: "medium",
    tags: ["components", "state"],
    text: [
      'Finish `Counter`: it has its own number and shows `<span class="c">0</span>` and `<button class="b">+</button>`. Show three Counters in App. Clicking one must not change the others.',
    ],
    result: "Three counters that count on their own",
    checks: [
      scenario("Three counters", [], [{ selector: ".c", count: 3 }]),
      scenario("The first goes up", [click(".b")], [{ selector: ".c", text: "1" }]),
    ],
    hidden: (fw) => [
      scenario(
        "The last one is still 0",
        [click(".b")],
        [
          {
            selector: fw === "vue" ? "main > div:last-child .c" : "app-counter:last-child .c",
            text: "0",
          },
        ],
      ),
      scenario("Two clicks", [click(".b"), click(".b")], [{ selector: ".c", text: "2" }]),
    ],
    mistakes: ["Keeping one number in App and sharing it"],
    hints: {
      vue: [
        "State inside a component belongs to each copy of it.",
        "Put the `ref` inside Counter.vue, not in App.",
        '`const n = ref(0)` and `@click="n++"`.',
      ],
      ng: [
        "A field inside a component belongs to each copy of it.",
        "Put the field inside the Counter class, not in App.",
        '`n = 0;` and `(click)="n = n + 1"`.',
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import Counter from "./Counter.vue";',
          "  <main>\n    <!-- Three counters -->\n  </main>",
        ),
        "Counter.vue": vue(
          "",
          '  <div>\n    <span class="c">0</span>\n    <button class="b">+</button>\n  </div>',
        ),
      },
      solution: {
        "App.vue": vue(
          'import Counter from "./Counter.vue";',
          "  <main>\n    <Counter />\n    <Counter />\n    <Counter />\n  </main>",
        ),
        "Counter.vue": vue(
          'import { ref } from "vue";\n\nconst n = ref(0);',
          '  <div>\n    <span class="c">{{ n }}</span>\n    <button class="b" @click="n = n + 1">+</button>\n  </div>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { CounterComponent } from "./counter.component";'],
          imports: ["CounterComponent"],
          template: "    <main>\n      <!-- Three counters -->\n    </main>",
        }),
        "counter.component.ts": ng({
          name: "CounterComponent",
          selector: "app-counter",
          template:
            '    <div>\n      <span class="c">0</span>\n      <button class="b">+</button>\n    </div>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { CounterComponent } from "./counter.component";'],
          imports: ["CounterComponent"],
          template:
            "    <main>\n      <app-counter />\n      <app-counter />\n      <app-counter />\n    </main>",
        }),
        "counter.component.ts": ng({
          name: "CounterComponent",
          selector: "app-counter",
          body: "  n = 0;",
          template:
            '    <div>\n      <span class="c">{{ n }}</span>\n      <button class="b" (click)="n = n + 1">+</button>\n    </div>',
        }),
      },
    },
  },
  {
    slug: "todo-item-prop",
    title: "An item with a flag",
    difficulty: "medium",
    tags: ["components", "props"],
    text: [
      'Finish `TodoItem`: it takes `text` and `done` and shows `<span class="todo">TEXT</span>`, which also has the class `done` when `done` is true. In App, show one `<li>` with a TodoItem for each of `TODOS`.',
    ],
    result: "Three todos, the finished one marked",
    checks: [
      scenario(
        "Three items",
        [],
        [
          { selector: ".todo", count: 3 },
          { selector: ".todo", text: "Read" },
        ],
      ),
      scenario("One is done", [], [{ selector: ".todo.done", count: 1 }]),
    ],
    hidden: [
      scenario(
        "Which one",
        [],
        [
          { selector: ".todo.done", text: "Code" },
          { selector: "li", count: 3 },
        ],
      ),
    ],
    mistakes: ["Putting the class done on every item"],
    hints: {
      vue: [
        "A prop can be a boolean as well as text.",
        '`:class="{ done }"` adds the class only when `done` is true.',
        'In App: `<li v-for="t in TODOS" :key="t.text"><TodoItem :text="t.text" :done="t.done" /></li>`.',
      ],
      ng: [
        "An input can be a boolean as well as text.",
        '`[class.done]="done()"` adds the class only when `done()` is true.',
        'In App: `@for (t of todos; track t.text) { <li><app-todo-item [text]="t.text" [done]="t.done" /></li> }`.',
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import TodoItem from "./TodoItem.vue";\n\nconst TODOS = [\n  { text: "Read", done: false },\n  { text: "Code", done: true },\n  { text: "Rest", done: false },\n];',
          "  <main>\n    <ul>\n      <!-- One li with a TodoItem for each todo -->\n    </ul>\n  </main>",
        ),
        "TodoItem.vue": vue("", '  <span class="todo">?</span>'),
      },
      solution: {
        "App.vue": vue(
          'import TodoItem from "./TodoItem.vue";\n\nconst TODOS = [\n  { text: "Read", done: false },\n  { text: "Code", done: true },\n  { text: "Rest", done: false },\n];',
          '  <main>\n    <ul>\n      <li v-for="t in TODOS" :key="t.text">\n        <TodoItem :text="t.text" :done="t.done" />\n      </li>\n    </ul>\n  </main>',
        ),
        "TodoItem.vue": vue(
          "defineProps({ text: String, done: Boolean });",
          '  <span class="todo" :class="{ done }">{{ text }}</span>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { TodoItemComponent } from "./todo-item.component";'],
          imports: ["TodoItemComponent"],
          body: '  todos = [\n    { text: "Read", done: false },\n    { text: "Code", done: true },\n    { text: "Rest", done: false },\n  ];',
          template:
            "    <main>\n      <ul>\n        <!-- One li with a todo item for each todo -->\n      </ul>\n    </main>",
        }),
        "todo-item.component.ts": ng({
          name: "TodoItemComponent",
          selector: "app-todo-item",
          template: '    <span class="todo">?</span>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { TodoItemComponent } from "./todo-item.component";'],
          imports: ["TodoItemComponent"],
          body: '  todos = [\n    { text: "Read", done: false },\n    { text: "Code", done: true },\n    { text: "Rest", done: false },\n  ];',
          template:
            '    <main>\n      <ul>\n        @for (t of todos; track t.text) {\n          <li><app-todo-item [text]="t.text" [done]="t.done" /></li>\n        }\n      </ul>\n    </main>',
        }),
        "todo-item.component.ts": ng({
          name: "TodoItemComponent",
          selector: "app-todo-item",
          core: ["input"],
          body: "  text = input.required<string>();\n  done = input(false);",
          template: '    <span class="todo" [class.done]="done()">{{ text() }}</span>',
        }),
      },
    },
  },
  {
    slug: "accordion-each",
    title: "Panels that open on their own",
    difficulty: "hard",
    tags: ["components", "state"],
    text: [
      'Finish `Panel`: it takes a `title`, shows `<button class="head">TITLE</button>` and, only while it is open, `<div class="body">` with whatever was put inside the Panel. It starts closed; clicking the head opens and closes it. In App show two Panels (`One` and `Two`) that work independently.',
    ],
    result: "Two panels that open and close on their own",
    checks: [
      scenario(
        "All closed",
        [],
        [
          { selector: ".body", exists: false },
          { selector: ".head", count: 2 },
        ],
      ),
      scenario("Open the first", [click(".head")], [{ selector: ".body", count: 1 }]),
    ],
    hidden: (fw) => {
      const second = fw === "vue" ? "section:last-child .head" : "app-panel:last-child .head";
      const first = fw === "vue" ? "section:first-child .head" : "app-panel:first-child .head";
      return [
        scenario("Open both", [click(first), click(second)], [{ selector: ".body", count: 2 }]),
        scenario(
          "Close again",
          [click(first), click(first)],
          [{ selector: ".body", exists: false }],
        ),
        scenario(
          "The second alone",
          [click(second)],
          [
            { selector: ".body", count: 1 },
            { selector: ".body", includes: "Second text" },
          ],
        ),
      ];
    },
    mistakes: ["Sharing one open flag between both panels"],
    hints: {
      vue: [
        "Each Panel owns its own open flag.",
        'Show the body with `v-if="open"` and put `<slot />` inside it.',
        '`<button class="head" @click="open = !open">{{ title }}</button>`.',
      ],
      ng: [
        "Each Panel owns its own open flag.",
        "Show the body with `@if (open) { ... }` and put `<ng-content />` inside it.",
        '`<button class="head" (click)="open = !open">{{ title() }}</button>`.',
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import Panel from "./Panel.vue";',
          "  <main>\n    <!-- Two panels -->\n  </main>",
        ),
        "Panel.vue": vue(
          "defineProps({ title: String });",
          '  <section>\n    <button class="head">{{ title }}</button>\n  </section>',
        ),
      },
      solution: {
        "App.vue": vue(
          'import Panel from "./Panel.vue";',
          '  <main>\n    <Panel title="One">First text</Panel>\n    <Panel title="Two">Second text</Panel>\n  </main>',
        ),
        "Panel.vue": vue(
          'import { ref } from "vue";\n\ndefineProps({ title: String });\nconst open = ref(false);',
          '  <section>\n    <button class="head" @click="open = !open">{{ title }}</button>\n    <div v-if="open" class="body"><slot /></div>\n  </section>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { PanelComponent } from "./panel.component";'],
          imports: ["PanelComponent"],
          template: "    <main>\n      <!-- Two panels -->\n    </main>",
        }),
        "panel.component.ts": ng({
          name: "PanelComponent",
          selector: "app-panel",
          core: ["input"],
          body: "  title = input.required<string>();",
          template:
            '    <section>\n      <button class="head">{{ title() }}</button>\n    </section>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          lines: ['import { PanelComponent } from "./panel.component";'],
          imports: ["PanelComponent"],
          template:
            '    <main>\n      <app-panel title="One">First text</app-panel>\n      <app-panel title="Two">Second text</app-panel>\n    </main>',
        }),
        "panel.component.ts": ng({
          name: "PanelComponent",
          selector: "app-panel",
          core: ["input"],
          body: "  title = input.required<string>();\n  open = false;",
          template:
            '    <section>\n      <button class="head" (click)="open = !open">{{ title() }}</button>\n      @if (open) {\n        <div class="body"><ng-content /></div>\n      }\n    </section>',
        }),
      },
    },
  },
  {
    slug: "context-theme",
    title: "A value many components can reach",
    difficulty: "hard",
    tags: ["hooks", "context"],
    text: [
      '`Label` (given) shows the current theme in `<p id="theme">`, taking it from the app instead of from props. Make that value available and change it: the theme starts as `light`, and a button `<button id="flip">Flip</button>` in App switches between `light` and `dark`.',
    ],
    result: "A theme that a button changes and a label shows",
    checks: [
      scenario("Starts light", [], [{ selector: "#theme", text: "light" }]),
      scenario("Flip", [click("#flip")], [{ selector: "#theme", text: "dark" }]),
    ],
    hidden: [
      scenario(
        "Flip twice",
        [click("#flip"), click("#flip")],
        [{ selector: "#theme", text: "light" }],
      ),
    ],
    mistakes: ["Passing the theme down as a prop through every level"],
    hints: {
      vue: [
        "`provide` makes a value available to every component below; `inject` reads it.",
        'Provide a `ref`, so that the label follows when it changes: `provide("theme", theme)`.',
        '`const theme = ref("light")`, `provide("theme", theme)`, and a button that flips it.',
      ],
      ng: [
        "A service that is injected anywhere is one shared place for a value.",
        'Write `ThemeService` with a `theme` field and a `flip()` method, `providedIn: "root"`.',
        'In App: `inject(ThemeService)` and `(click)="theme.flip()"`; `Label` reads `theme.theme`.',
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import Label from "./Label.vue";',
          "  <main>\n    <Label />\n    <!-- A button that flips the theme -->\n  </main>",
        ),
        "Label.vue": vue(
          'import { inject } from "vue";\n\nconst theme = inject("theme");',
          '  <p id="theme">{{ theme }}</p>',
        ),
      },
      solution: {
        "App.vue": vue(
          'import { provide, ref } from "vue";\nimport Label from "./Label.vue";\n\nconst theme = ref("light");\nprovide("theme", theme);',
          "  <main>\n    <Label />\n    <button id=\"flip\" @click=\"theme = theme === 'light' ? 'dark' : 'light'\">Flip</button>\n  </main>",
        ),
        "Label.vue": vue(
          'import { inject } from "vue";\n\nconst theme = inject("theme");',
          '  <p id="theme">{{ theme }}</p>',
        ),
      },
    },
    ng: {
      starter: {
        "theme.service.ts":
          'import { Injectable } from "@angular/core";\n\n@Injectable({ providedIn: "root" })\nexport class ThemeService {\n  // the current theme, and flip()\n}\n',
        "label.component.ts": ng({
          name: "LabelComponent",
          selector: "app-label",
          core: ["inject"],
          lines: ['import { ThemeService } from "./theme.service";'],
          body: "  theme = inject(ThemeService);",
          template: '    <p id="theme">{{ theme.current }}</p>',
        }),
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          core: ["inject"],
          lines: [
            'import { LabelComponent } from "./label.component";',
            'import { ThemeService } from "./theme.service";',
          ],
          imports: ["LabelComponent"],
          body: "  theme = inject(ThemeService);",
          template:
            "    <main>\n      <app-label />\n      <!-- A button that flips the theme -->\n    </main>",
        }),
      },
      solution: {
        "theme.service.ts":
          'import { Injectable } from "@angular/core";\n\n@Injectable({ providedIn: "root" })\nexport class ThemeService {\n  current = "light";\n\n  flip() {\n    this.current = this.current === "light" ? "dark" : "light";\n  }\n}\n',
        "label.component.ts": ng({
          name: "LabelComponent",
          selector: "app-label",
          core: ["inject"],
          lines: ['import { ThemeService } from "./theme.service";'],
          body: "  theme = inject(ThemeService);",
          template: '    <p id="theme">{{ theme.current }}</p>',
        }),
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          core: ["inject"],
          lines: [
            'import { LabelComponent } from "./label.component";',
            'import { ThemeService } from "./theme.service";',
          ],
          imports: ["LabelComponent"],
          body: "  theme = inject(ThemeService);",
          template:
            '    <main>\n      <app-label />\n      <button id="flip" (click)="theme.flip()">Flip</button>\n    </main>',
        }),
      },
    },
  },
  {
    slug: "effect-sync",
    title: "Run code when a value changes",
    difficulty: "hard",
    tags: ["hooks"],
    text: [
      'Show `<input id="t">` and `<p id="len">Length: 0</p>`. Keep the text, and a second value `len` that is set to the text\'s length **by a watcher** whenever the text changes. (You would not need a watcher for this in a real app: here you practise running code after a change.)',
    ],
    result: "A length that follows the text, set by a watcher",
    checks: [
      scenario("Starts at 0", [], [{ selector: "#len", text: "Length: 0" }]),
      scenario("Type four", [type("#t", "abcd")], [{ selector: "#len", text: "Length: 4" }]),
    ],
    hidden: [
      scenario(
        "Type then change",
        [type("#t", "abcdef"), type("#t", "ab")],
        [{ selector: "#len", text: "Length: 2" }],
      ),
    ],
    mistakes: ["Setting the length only once, when the page starts"],
    hints: {
      vue: [
        "A watcher runs code after a value changes.",
        "`watch(text, (value) => { len.value = value.length; })`.",
        'Import `watch` from "vue" and keep `text` and `len` as refs.',
      ],
      ng: [
        "An effect runs code after the signals it reads change.",
        "`effect(() => this.len.set(this.text().length))`, in the constructor.",
        "Keep `text` and `len` as signals; write the input with `[value]` and `(input)`.",
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import { ref, watch } from "vue";\n\nconst text = ref("");\nconst len = ref(0);',
          '  <main>\n    <input id="t" v-model="text" />\n    <p id="len">Length: {{ len }}</p>\n  </main>',
        ),
      },
      solution: {
        "App.vue": vue(
          'import { ref, watch } from "vue";\n\nconst text = ref("");\nconst len = ref(0);\n\nwatch(text, (value) => {\n  len.value = value.length;\n});',
          '  <main>\n    <input id="t" v-model="text" />\n    <p id="len">Length: {{ len }}</p>\n  </main>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          core: ["signal", "effect"],
          body: '  text = signal("");\n  len = signal(0);\n\n  constructor() {\n    // set len when the text changes\n  }',
          template:
            '    <main>\n      <input id="t" [value]="text()" (input)="text.set($any($event.target).value)" />\n      <p id="len">Length: {{ len() }}</p>\n    </main>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          core: ["signal", "effect"],
          body: '  text = signal("");\n  len = signal(0);\n\n  constructor() {\n    effect(() => {\n      this.len.set(this.text().length);\n    });\n  }',
          template:
            '    <main>\n      <input id="t" [value]="text()" (input)="text.set($any($event.target).value)" />\n      <p id="len">Length: {{ len() }}</p>\n    </main>',
        }),
      },
    },
  },
  {
    slug: "ref-counter",
    title: "A count the page does not show",
    difficulty: "hard",
    tags: ["hooks"],
    text: [
      'Count clicks on `<button id="hit">Hit</button>` in a **plain variable**, not in reactive state. A second button `<button id="show">Show</button>` writes the count into `<p id="out">`. Hitting alone changes nothing on screen.',
    ],
    result: "A hidden count that Show copies to the page",
    checks: [
      scenario("Nothing shown at first", [], [{ selector: "#out", text: "" }]),
      scenario(
        "Hit three times then show",
        [click("#hit"), click("#hit"), click("#hit"), click("#show")],
        [{ selector: "#out", text: "3" }],
      ),
    ],
    hidden: [
      scenario(
        "Hitting alone changes nothing",
        [click("#hit"), click("#hit"), click("#hit"), click("#hit")],
        [{ selector: "#out", text: "" }],
      ),
      scenario(
        "Show again later",
        [
          click("#hit"),
          click("#hit"),
          click("#show"),
          click("#hit"),
          click("#hit"),
          click("#show"),
        ],
        [{ selector: "#out", text: "4" }],
      ),
    ],
    mistakes: ["Showing the count straight in the page, so it changes on every hit"],
    hints: {
      vue: [
        "A plain `let` is not tracked: changing it does not update the page.",
        "`let hits = 0;` and `hits++` in the Hit handler.",
        "Show copies it: `out = String(hits)` with `out` a `ref`.",
      ],
      ng: [
        "A field is only shown where the template reads it; keep the count in a field the template does not show.",
        "`private hits = 0;` and `hits++` in the Hit handler.",
        "Show copies it: `out = String(this.hits)` into a field the template shows.",
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import { ref } from "vue";\n\nconst out = ref("");',
          '  <main>\n    <button id="hit">Hit</button>\n    <button id="show">Show</button>\n    <p id="out">{{ out }}</p>\n  </main>',
        ),
      },
      solution: {
        "App.vue": vue(
          'import { ref } from "vue";\n\nlet hits = 0;\nconst out = ref("");',
          '  <main>\n    <button id="hit" @click="hits++">Hit</button>\n    <button id="show" @click="out = String(hits)">Show</button>\n    <p id="out">{{ out }}</p>\n  </main>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          body: '  out = "";',
          template:
            '    <main>\n      <button id="hit">Hit</button>\n      <button id="show">Show</button>\n      <p id="out">{{ out }}</p>\n    </main>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          body: '  private hits = 0;\n  out = "";\n\n  hit() {\n    this.hits++;\n  }\n  show() {\n    this.out = String(this.hits);\n  }',
          template:
            '    <main>\n      <button id="hit" (click)="hit()">Hit</button>\n      <button id="show" (click)="show()">Show</button>\n      <p id="out">{{ out }}</p>\n    </main>',
        }),
      },
    },
  },
  {
    slug: "reducer-counter",
    title: "A reducer",
    difficulty: "hard",
    tags: ["hooks"],
    text: [
      'Write a **reducer** for a counter: a function that takes the current number and an action (`"inc"`, `"dec"` or `"reset"`) and returns the next number. Show `<p id="n">0</p>` and the buttons `<button id="inc">`, `<button id="dec">` and `<button id="reset">`; each button sends its action through a `dispatch` function that applies the reducer.',
    ],
    result: "A counter whose changes all go through one function",
    checks: [
      scenario("Starts at 0", [], [{ selector: "#n", text: "0" }]),
      scenario("Up twice", [click("#inc"), click("#inc")], [{ selector: "#n", text: "2" }]),
    ],
    hidden: [
      scenario("Down once", [click("#dec")], [{ selector: "#n", text: "-1" }]),
      scenario(
        "Reset",
        [click("#inc"), click("#inc"), click("#inc"), click("#reset")],
        [{ selector: "#n", text: "0" }],
      ),
    ],
    mistakes: ["Changing the number directly in each button instead of through the reducer"],
    hints: {
      vue: [
        "A reducer takes the old state and an action and returns the new state.",
        '`function reducer(state, action) { if (action === "inc") return state + 1; ... }`.',
        "`function dispatch(action) { n.value = reducer(n.value, action); }`.",
      ],
      ng: [
        "A reducer takes the old state and an action and returns the new state.",
        '`reducer(state: number, action: string) { if (action === "inc") return state + 1; ... }`.',
        "`dispatch(action: string) { this.n = this.reducer(this.n, action); }`.",
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import { ref } from "vue";\n\nconst n = ref(0);\n\n// the reducer and dispatch',
          '  <main>\n    <p id="n">{{ n }}</p>\n    <button id="inc">+</button>\n    <button id="dec">-</button>\n    <button id="reset">Reset</button>\n  </main>',
        ),
      },
      solution: {
        "App.vue": vue(
          'import { ref } from "vue";\n\nconst n = ref(0);\n\nfunction reducer(state, action) {\n  if (action === "inc") return state + 1;\n  if (action === "dec") return state - 1;\n  if (action === "reset") return 0;\n  return state;\n}\n\nfunction dispatch(action) {\n  n.value = reducer(n.value, action);\n}',
          '  <main>\n    <p id="n">{{ n }}</p>\n    <button id="inc" @click="dispatch(\'inc\')">+</button>\n    <button id="dec" @click="dispatch(\'dec\')">-</button>\n    <button id="reset" @click="dispatch(\'reset\')">Reset</button>\n  </main>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          body: "  n = 0;\n\n  // the reducer and dispatch",
          template:
            '    <main>\n      <p id="n">{{ n }}</p>\n      <button id="inc">+</button>\n      <button id="dec">-</button>\n      <button id="reset">Reset</button>\n    </main>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          body: '  n = 0;\n\n  reducer(state: number, action: string) {\n    if (action === "inc") return state + 1;\n    if (action === "dec") return state - 1;\n    if (action === "reset") return 0;\n    return state;\n  }\n\n  dispatch(action: string) {\n    this.n = this.reducer(this.n, action);\n  }',
          template:
            '    <main>\n      <p id="n">{{ n }}</p>\n      <button id="inc" (click)="dispatch(\'inc\')">+</button>\n      <button id="dec" (click)="dispatch(\'dec\')">-</button>\n      <button id="reset" (click)="dispatch(\'reset\')">Reset</button>\n    </main>',
        }),
      },
    },
  },
  {
    slug: "custom-hook",
    title: "Reuse logic",
    difficulty: "hard",
    tags: ["hooks"],
    text: [
      'A reusable piece of logic for a switch is given. Use it **twice** in App for two independent switches: `<button id="a">` and `<button id="b">`, each saying `Off` or `On`. Clicking one must not change the other.',
    ],
    result: "Two independent switches that share one piece of code",
    checks: [
      scenario(
        "Both off",
        [],
        [
          { selector: "#a", text: "Off" },
          { selector: "#b", text: "Off" },
        ],
      ),
      scenario(
        "A on",
        [click("#a")],
        [
          { selector: "#a", text: "On" },
          { selector: "#b", text: "Off" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Both on, then A off",
        [click("#a"), click("#b"), click("#a")],
        [
          { selector: "#a", text: "Off" },
          { selector: "#b", text: "On" },
        ],
      ),
    ],
    mistakes: ["Sharing one switch between both buttons"],
    hints: {
      vue: [
        "Each call of a composable creates its own state.",
        "`const [a, toggleA] = useToggle();` and the same for b.",
        "`<button id=\"a\" @click=\"toggleA\">{{ a ? 'On' : 'Off' }}</button>`.",
      ],
      ng: [
        "Each `new` object has its own state.",
        "`a = new Toggle();` and `b = new Toggle();`.",
        "`<button id=\"a\" (click)=\"a.toggle()\">{{ a.on ? 'On' : 'Off' }}</button>`.",
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import { ref } from "vue";\n\nfunction useToggle() {\n  const on = ref(false);\n  return [on, () => (on.value = !on.value)];\n}',
          "  <main>\n    <!-- Two switches -->\n  </main>",
        ),
      },
      solution: {
        "App.vue": vue(
          'import { ref } from "vue";\n\nfunction useToggle() {\n  const on = ref(false);\n  return [on, () => (on.value = !on.value)];\n}\n\nconst [a, toggleA] = useToggle();\nconst [b, toggleB] = useToggle();',
          "  <main>\n    <button id=\"a\" @click=\"toggleA\">{{ a ? 'On' : 'Off' }}</button>\n    <button id=\"b\" @click=\"toggleB\">{{ b ? 'On' : 'Off' }}</button>\n  </main>",
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          before: "class Toggle {\n  on = false;\n  toggle() {\n    this.on = !this.on;\n  }\n}",
          template: "    <main>\n      <!-- Two switches -->\n    </main>",
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          before: "class Toggle {\n  on = false;\n  toggle() {\n    this.on = !this.on;\n  }\n}",
          body: "  a = new Toggle();\n  b = new Toggle();",
          template:
            '    <main>\n      <button id="a" (click)="a.toggle()">{{ a.on ? "On" : "Off" }}</button>\n      <button id="b" (click)="b.toggle()">{{ b.on ? "On" : "Off" }}</button>\n    </main>',
        }),
      },
    },
  },
  {
    slug: "uncontrolled-ref",
    title: "Read it when you need it",
    difficulty: "hard",
    tags: ["hooks", "forms"],
    text: [
      'Read an input **only when asked**. Show `<input id="name">`, `<button id="read">Read</button>` and `<p id="out">`. Clicking the button copies the input\'s current text into the paragraph. Typing alone changes nothing: do not bind the input to a value.',
    ],
    result: "A paragraph that shows what the box held when Read was clicked",
    checks: [
      scenario("Empty at first", [], [{ selector: "#out", text: "" }]),
      scenario(
        "Read after typing",
        [type("#name", "Asha"), click("#read")],
        [{ selector: "#out", text: "Asha" }],
      ),
    ],
    hidden: [
      scenario(
        "Typing alone does nothing",
        [type("#name", "Ravi")],
        [{ selector: "#out", text: "" }],
      ),
      scenario(
        "Read twice",
        [type("#name", "A"), click("#read"), type("#name", "B"), click("#read")],
        [{ selector: "#out", text: "B" }],
      ),
    ],
    mistakes: ["Binding the input to a value, so the paragraph changes while typing"],
    hints: {
      vue: [
        "A template ref points at the real element.",
        '`const field = ref(null)` and `<input ref="field" />`.',
        "Read `field.value.value` only inside the click handler.",
      ],
      ng: [
        "A template reference variable points at the real element.",
        'Write `#name` on the input: `<input #name id="name" />`.',
        'Read it in the click handler: `(click)="out = name.value"`.',
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import { ref } from "vue";\n\nconst out = ref("");',
          '  <main>\n    <input id="name" />\n    <button id="read">Read</button>\n    <p id="out">{{ out }}</p>\n  </main>',
        ),
      },
      solution: {
        "App.vue": vue(
          'import { ref } from "vue";\n\nconst field = ref(null);\nconst out = ref("");\n\nfunction read() {\n  out.value = field.value.value;\n}',
          '  <main>\n    <input id="name" ref="field" />\n    <button id="read" @click="read">Read</button>\n    <p id="out">{{ out }}</p>\n  </main>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          body: '  out = "";',
          template:
            '    <main>\n      <input id="name" />\n      <button id="read">Read</button>\n      <p id="out">{{ out }}</p>\n    </main>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          body: '  out = "";',
          template:
            '    <main>\n      <input #name id="name" />\n      <button id="read" (click)="out = name.value">Read</button>\n      <p id="out">{{ out }}</p>\n    </main>',
        }),
      },
    },
  },
  {
    slug: "tip-buttons",
    title: "A tip",
    difficulty: "medium",
    tags: ["state", "derived values"],
    text: [
      'Show `<input id="bill" type="number">`, three buttons `<button id="t10">10%</button>`, `<button id="t15">15%</button>`, `<button id="t20">20%</button>` and `<p id="total">Total: 0.00</p>`. 10% is chosen at first; the chosen button has the class `on`. The total is the bill plus the tip, to two decimals.',
    ],
    result: "A bill, three tip buttons and the total",
    checks: [
      scenario(
        "Starts at 10%",
        [],
        [
          { selector: "#t10", hasClass: "on" },
          { selector: "#total", text: "Total: 0.00" },
        ],
      ),
      scenario(
        "A 200 bill",
        [type("#bill", "200")],
        [{ selector: "#total", text: "Total: 220.00" }],
      ),
    ],
    hidden: [
      scenario(
        "20 percent",
        [type("#bill", "200"), click("#t20")],
        [
          { selector: "#total", text: "Total: 240.00" },
          { selector: "#t10.on", exists: false },
          { selector: "#t20", hasClass: "on" },
        ],
      ),
      scenario(
        "15 percent",
        [type("#bill", "99"), click("#t15")],
        [{ selector: "#total", text: "Total: 113.85" }],
      ),
    ],
    mistakes: ["Storing the total as well, so it can disagree with the bill and the tip"],
    hints: {
      vue: [
        "Keep the bill and the chosen percentage; work the total out.",
        "`computed(() => Number(bill.value) * (1 + tip.value / 100))`, shown with `toFixed(2)`.",
        '`:class="{ on: tip === 15 }"` and `@click="tip = 15"` on each button.',
      ],
      ng: [
        "Keep the bill and the chosen percentage; work the total out.",
        "`get total() { return Number(this.bill) * (1 + this.tip / 100); }`, shown with `toFixed(2)`.",
        '`[class.on]="tip === 15"` and `(click)="tip = 15"` on each button.',
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import { ref } from "vue";\n\nconst bill = ref("");\nconst tip = ref(10);',
          '  <main>\n    <input id="bill" type="number" v-model="bill" />\n    <button id="t10">10%</button>\n    <button id="t15">15%</button>\n    <button id="t20">20%</button>\n    <p id="total">Total: 0.00</p>\n  </main>',
        ),
      },
      solution: {
        "App.vue": vue(
          'import { ref, computed } from "vue";\n\nconst bill = ref("");\nconst tip = ref(10);\nconst total = computed(() => Number(bill.value) * (1 + tip.value / 100));',
          '  <main>\n    <input id="bill" type="number" v-model="bill" />\n    <button id="t10" :class="{ on: tip === 10 }" @click="tip = 10">10%</button>\n    <button id="t15" :class="{ on: tip === 15 }" @click="tip = 15">15%</button>\n    <button id="t20" :class="{ on: tip === 20 }" @click="tip = 20">20%</button>\n    <p id="total">Total: {{ total.toFixed(2) }}</p>\n  </main>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          body: '  bill = "";\n  tip = 10;',
          template:
            '    <main>\n      <input id="bill" type="number" [value]="bill" (input)="bill = $any($event.target).value" />\n      <button id="t10">10%</button>\n      <button id="t15">15%</button>\n      <button id="t20">20%</button>\n      <p id="total">Total: 0.00</p>\n    </main>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          body: '  bill = "";\n  tip = 10;\n\n  get total() {\n    return Number(this.bill) * (1 + this.tip / 100);\n  }',
          template:
            '    <main>\n      <input id="bill" type="number" [value]="bill" (input)="bill = $any($event.target).value" />\n      <button id="t10" [class.on]="tip === 10" (click)="tip = 10">10%</button>\n      <button id="t15" [class.on]="tip === 15" (click)="tip = 15">15%</button>\n      <button id="t20" [class.on]="tip === 20" (click)="tip = 20">20%</button>\n      <p id="total">Total: {{ total.toFixed(2) }}</p>\n    </main>',
        }),
      },
    },
  },
  {
    slug: "chips-filter",
    title: "Filter chips",
    difficulty: "hard",
    tags: ["state", "lists"],
    text: [
      'Show `ITEMS` as `<li>` in `<ul id="list">` and three chips `<button id="fruit">`, `<button id="veg">`, `<button id="grain">`. Clicking a chip turns it on or off (class `on`). The list shows the items whose kind is switched on. With no chip on, it shows everything.',
    ],
    result: "A list filtered by chips that switch on and off",
    checks: [
      scenario("All four", [], [{ selector: "#list li", count: 4 }]),
      scenario(
        "Fruit only",
        [click("#fruit")],
        [
          { selector: "#list li", count: 2 },
          { selector: "#fruit", hasClass: "on" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Fruit and veg",
        [click("#fruit"), click("#veg")],
        [{ selector: "#list li", count: 3 }],
      ),
      scenario(
        "All off again",
        [click("#fruit"), click("#fruit")],
        [
          { selector: "#list li", count: 4 },
          { selector: "#fruit.on", exists: false },
        ],
      ),
      scenario(
        "Grain only",
        [click("#grain")],
        [
          { selector: "#list li", count: 1 },
          { selector: "#list li", text: "Rice" },
        ],
      ),
    ],
    mistakes: ["Showing an empty list when no chip is on"],
    hints: {
      vue: [
        "Keep the list of kinds that are switched on.",
        "No chips on means show all: `on.length === 0 ? ITEMS : ITEMS.filter(...)`.",
        "A `computed` for the shown items, and `:class=\"{ on: on.includes('fruit') }\"` on each chip.",
      ],
      ng: [
        "Keep the list of kinds that are switched on.",
        "No chips on means show all: `on.length === 0 ? ITEMS : ITEMS.filter(...)`, in a getter.",
        "`[class.on]=\"on.includes('fruit')\"` on each chip, and `@for` over the getter.",
      ],
    },
    vue: {
      starter: {
        "App.vue": vue(
          'import { ref } from "vue";\n\nconst ITEMS = [\n  { name: "Mango", kind: "fruit" },\n  { name: "Okra", kind: "veg" },\n  { name: "Guava", kind: "fruit" },\n  { name: "Rice", kind: "grain" },\n];\n\nconst on = ref([]);',
          '  <main>\n    <button id="fruit">fruit</button>\n    <button id="veg">veg</button>\n    <button id="grain">grain</button>\n    <ul id="list">\n      <!-- the items that are shown -->\n    </ul>\n  </main>',
        ),
      },
      solution: {
        "App.vue": vue(
          'import { ref, computed } from "vue";\n\nconst ITEMS = [\n  { name: "Mango", kind: "fruit" },\n  { name: "Okra", kind: "veg" },\n  { name: "Guava", kind: "fruit" },\n  { name: "Rice", kind: "grain" },\n];\n\nconst on = ref([]);\n\nfunction flip(kind) {\n  on.value = on.value.includes(kind) ? on.value.filter((k) => k !== kind) : [...on.value, kind];\n}\n\nconst shown = computed(() => (on.value.length === 0 ? ITEMS : ITEMS.filter((item) => on.value.includes(item.kind))));',
          '  <main>\n    <button id="fruit" :class="{ on: on.includes(\'fruit\') }" @click="flip(\'fruit\')">fruit</button>\n    <button id="veg" :class="{ on: on.includes(\'veg\') }" @click="flip(\'veg\')">veg</button>\n    <button id="grain" :class="{ on: on.includes(\'grain\') }" @click="flip(\'grain\')">grain</button>\n    <ul id="list">\n      <li v-for="item in shown" :key="item.name">{{ item.name }}</li>\n    </ul>\n  </main>',
        ),
      },
    },
    ng: {
      starter: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          body: '  items = [\n    { name: "Mango", kind: "fruit" },\n    { name: "Okra", kind: "veg" },\n    { name: "Guava", kind: "fruit" },\n    { name: "Rice", kind: "grain" },\n  ];\n  on: string[] = [];',
          template:
            '    <main>\n      <button id="fruit">fruit</button>\n      <button id="veg">veg</button>\n      <button id="grain">grain</button>\n      <ul id="list">\n        <!-- the items that are shown -->\n      </ul>\n    </main>',
        }),
      },
      solution: {
        "app.component.ts": ng({
          name: "AppComponent",
          selector: "app-root",
          body: '  items = [\n    { name: "Mango", kind: "fruit" },\n    { name: "Okra", kind: "veg" },\n    { name: "Guava", kind: "fruit" },\n    { name: "Rice", kind: "grain" },\n  ];\n  on: string[] = [];\n\n  flip(kind: string) {\n    this.on = this.on.includes(kind) ? this.on.filter((k) => k !== kind) : [...this.on, kind];\n  }\n\n  get shown() {\n    return this.on.length === 0 ? this.items : this.items.filter((item) => this.on.includes(item.kind));\n  }',
          template:
            '    <main>\n      <button id="fruit" [class.on]="on.includes(\'fruit\')" (click)="flip(\'fruit\')">fruit</button>\n      <button id="veg" [class.on]="on.includes(\'veg\')" (click)="flip(\'veg\')">veg</button>\n      <button id="grain" [class.on]="on.includes(\'grain\')" (click)="flip(\'grain\')">grain</button>\n      <ul id="list">\n        @for (item of shown; track item.name) {\n          <li>{{ item.name }}</li>\n        }\n      </ul>\n    </main>',
        }),
      },
    },
  },
];

const FILE = { vue: "vue", ng: "angular" } as const;

/** The extra problems as tasks. */
export function extraTasks(fw: Fw): Task[] {
  const courseId = FILE[fw];
  return EXTRAS.map((extra) => ({
    id: practiceId(courseId, extra.slug),
    moduleId: practiceModule(courseId),
    difficulty: extra.difficulty,
    title: extra.title,
    language: courseId,
    statement: extra.text.map(p),
    examples: [{ input: "Your page", output: extra.result }],
    starter: extra[fw].starter,
    visibleChecks: pick(extra.checks, fw),
    hints: extra.hints[fw],
    flowchartRequired: false,
    tags: extra.tags,
  }));
}

export function extraPrivate(fw: Fw): Record<string, TaskPrivate> {
  const courseId = FILE[fw];
  return Object.fromEntries(
    EXTRAS.map((extra) => [
      practiceId(courseId, extra.slug),
      {
        hiddenChecks: pick(extra.hidden, fw),
        solution: extra[fw].solution,
        commonMistakes: extra.mistakes,
      },
    ]),
  );
}
