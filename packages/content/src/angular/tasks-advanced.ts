import { scenario, scenarioWith } from "../helpers.js";
import { cmp, type NgSpec } from "./kit.js";

const NONE: [string, string, string] = ["", "", ""];

const HTTP_CONFIG =
  'import { ApplicationConfig } from "@angular/core";\nimport { provideHttpClient } from "@angular/common/http";\n\nexport const appConfig: ApplicationConfig = {\n  providers: [provideHttpClient()],\n};\n';
const BOTH_CONFIG =
  'import { ApplicationConfig } from "@angular/core";\nimport { provideHttpClient } from "@angular/common/http";\nimport { provideRouter, withComponentInputBinding } from "@angular/router";\nimport { routes } from "./app.routes";\n\nexport const appConfig: ApplicationConfig = {\n  providers: [provideRouter(routes, withComponentInputBinding()), provideHttpClient()],\n};\n';

const stub = (name: string, selector: string, html: string) =>
  cmp({ name, selector, template: html });

const SERVICE_HEAD = 'import { Injectable, signal, computed } from "@angular/core";\n';

/** Angular Advanced: services and state, pipes and performance, a complete project; and the level test. */
export const advancedSpecs: NgSpec[] = [
  /* ------------------------------------------------------------ 7: services and state */
  {
    id: "ng-7-easy",
    module: "ng-7",
    difficulty: "easy",
    title: "A cart that two components share",
    text: [
      "`HeaderComponent` shows `Cart: N` and `ShopComponent` has the buttons `#add-pen` and `#add-book`. Both are written: they `inject(CartService)`, the shop calls `cart.add(name)` and the header reads `cart.count()`.",
      'Write the **service**: `items` (a signal list of names), `count` (a computed: how many items) and `add(name)`. Make it `providedIn: "root"` so there is one cart for the whole app.',
    ],
    starter: {
      "cart.service.ts":
        SERVICE_HEAD +
        '\n@Injectable({ providedIn: "root" })\nexport class CartService {\n  // items, count and add()\n}\n',
      "header.component.ts": cmp({
        name: "HeaderComponent",
        selector: "app-header",
        core: ["inject"],
        lines: ['import { CartService } from "./cart.service";'],
        body: "  cart = inject(CartService);",
        template: '    <p id="count">Cart: {{ cart.count() }}</p>',
      }),
      "shop.component.ts": cmp({
        name: "ShopComponent",
        selector: "app-shop",
        core: ["inject"],
        lines: ['import { CartService } from "./cart.service";'],
        body: "  cart = inject(CartService);",
        template:
          '    <button id="add-pen" (click)="cart.add(\'pen\')">Add pen</button>\n    <button id="add-book" (click)="cart.add(\'book\')">Add book</button>',
      }),
      "app.component.ts": cmp({
        lines: [
          'import { HeaderComponent } from "./header.component";',
          'import { ShopComponent } from "./shop.component";',
        ],
        imports: ["HeaderComponent", "ShopComponent"],
        template: "    <app-header />\n    <app-shop />",
      }),
    },
    visible: [
      scenario("An empty cart", [], [{ selector: "#count", text: "Cart: 0" }]),
      scenario(
        "Adding",
        [{ click: "#add-pen" }, { click: "#add-book" }],
        [{ selector: "#count", text: "Cart: 2" }],
      ),
    ],
    hidden: [
      scenario(
        "Adding the same twice",
        [{ click: "#add-pen" }, { click: "#add-pen" }, { click: "#add-pen" }],
        [{ selector: "#count", text: "Cart: 3" }],
      ),
    ],
    solution: {
      "cart.service.ts":
        SERVICE_HEAD +
        '\n@Injectable({ providedIn: "root" })\nexport class CartService {\n  items = signal<string[]>([]);\n  count = computed(() => this.items().length);\n\n  add(name: string) {\n    this.items.update((list) => [...list, name]);\n  }\n}\n',
      "header.component.ts": cmp({
        name: "HeaderComponent",
        selector: "app-header",
        core: ["inject"],
        lines: ['import { CartService } from "./cart.service";'],
        body: "  cart = inject(CartService);",
        template: '    <p id="count">Cart: {{ cart.count() }}</p>',
      }),
      "shop.component.ts": cmp({
        name: "ShopComponent",
        selector: "app-shop",
        core: ["inject"],
        lines: ['import { CartService } from "./cart.service";'],
        body: "  cart = inject(CartService);",
        template:
          '    <button id="add-pen" (click)="cart.add(\'pen\')">Add pen</button>\n    <button id="add-book" (click)="cart.add(\'book\')">Add book</button>',
      }),
      "app.component.ts": cmp({
        lines: [
          'import { HeaderComponent } from "./header.component";',
          'import { ShopComponent } from "./shop.component";',
        ],
        imports: ["HeaderComponent", "ShopComponent"],
        template: "    <app-header />\n    <app-shop />",
      }),
    },
    hints: [
      "items = signal<string[]>([]) and count = computed(() => this.items().length).",
      "add(name) { this.items.update((list) => [...list, name]); }: make a new array, do not push.",
      '@Injectable({ providedIn: "root" }) makes one shared instance.',
    ],
    mistakes: [
      "Pushing into the array inside the signal, so nothing updates",
      "Forgetting providedIn: 'root'",
    ],
  },
  {
    id: "ng-7-medium",
    module: "ng-7",
    difficulty: "medium",
    title: "A message service with RxJS",
    text: [
      '`ToastComponent` (given) shows `<p id="toast">TEXT</p>` with the `async` pipe on `toasts.message$`, and `ButtonsComponent` calls `toasts.show(text)` and `toasts.clear()`.',
      "Write `ToastService`: `message$` is a **BehaviorSubject** of `string` (it starts with an empty text), `show(text)` sends the text and `clear()` sends an empty text again.",
    ],
    starter: {
      "toast.service.ts":
        'import { Injectable } from "@angular/core";\nimport { BehaviorSubject } from "rxjs";\n\n@Injectable({ providedIn: "root" })\nexport class ToastService {\n  // message$, show() and clear()\n}\n',
      "toast.component.ts": cmp({
        name: "ToastComponent",
        selector: "app-toast",
        core: ["inject"],
        lines: [
          'import { AsyncPipe } from "@angular/common";',
          'import { ToastService } from "./toast.service";',
        ],
        imports: ["AsyncPipe"],
        body: "  toasts = inject(ToastService);",
        template:
          '    @if (toasts.message$ | async; as text) {\n      <p id="toast">{{ text }}</p>\n    }',
      }),
      "app.component.ts": cmp({
        core: ["inject"],
        lines: [
          'import { ToastComponent } from "./toast.component";',
          'import { ToastService } from "./toast.service";',
        ],
        imports: ["ToastComponent"],
        body: "  toasts = inject(ToastService);",
        template:
          '    <app-toast />\n    <button id="saved" (click)="toasts.show(\'Saved\')">Save</button>\n    <button id="deleted" (click)="toasts.show(\'Deleted\')">Delete</button>\n    <button id="clear" (click)="toasts.clear()">Clear</button>',
      }),
    },
    visible: [
      scenario("No toast at first", [], [{ selector: "#toast", exists: false }]),
      scenario("Saving", [{ click: "#saved" }], [{ selector: "#toast", text: "Saved" }]),
    ],
    hidden: [
      scenario(
        "The latest message wins",
        [{ click: "#saved" }, { click: "#deleted" }],
        [
          { selector: "#toast", text: "Deleted" },
          { selector: "#toast", count: 1 },
        ],
      ),
      scenario(
        "Clearing",
        [{ click: "#saved" }, { click: "#clear" }],
        [{ selector: "#toast", exists: false }],
      ),
    ],
    solution: {
      "toast.service.ts":
        'import { Injectable } from "@angular/core";\nimport { BehaviorSubject } from "rxjs";\n\n@Injectable({ providedIn: "root" })\nexport class ToastService {\n  private subject = new BehaviorSubject<string>("");\n  message$ = this.subject.asObservable();\n\n  show(text: string) {\n    this.subject.next(text);\n  }\n  clear() {\n    this.subject.next("");\n  }\n}\n',
      "toast.component.ts": cmp({
        name: "ToastComponent",
        selector: "app-toast",
        core: ["inject"],
        lines: [
          'import { AsyncPipe } from "@angular/common";',
          'import { ToastService } from "./toast.service";',
        ],
        imports: ["AsyncPipe"],
        body: "  toasts = inject(ToastService);",
        template:
          '    @if (toasts.message$ | async; as text) {\n      <p id="toast">{{ text }}</p>\n    }',
      }),
      "app.component.ts": cmp({
        core: ["inject"],
        lines: [
          'import { ToastComponent } from "./toast.component";',
          'import { ToastService } from "./toast.service";',
        ],
        imports: ["ToastComponent"],
        body: "  toasts = inject(ToastService);",
        template:
          '    <app-toast />\n    <button id="saved" (click)="toasts.show(\'Saved\')">Save</button>\n    <button id="deleted" (click)="toasts.show(\'Deleted\')">Delete</button>\n    <button id="clear" (click)="toasts.clear()">Clear</button>',
      }),
    },
    hints: [
      'private subject = new BehaviorSubject<string>(""); it remembers the latest value for whoever subscribes.',
      "message$ = this.subject.asObservable(); lets others listen but not send.",
      "show(text) { this.subject.next(text); } and clear() sends the empty text.",
    ],
    mistakes: [
      "Using a Subject, which has no value for a late subscriber",
      "Exposing the subject so any component can send",
    ],
  },
  {
    id: "ng-7-hard",
    module: "ng-7",
    difficulty: "hard",
    title: "A to-do store with undo",
    text: [
      "The page (given) uses `TodoStore`. Write it with signals: `todos`; `remaining` (a computed: how many are not done); `add(text)` (the text is trimmed; empty text is ignored; ids count from 1); `toggle(id)`; `remove(id)`; and `undo()`, which puts the **last removed** todo back in its old place (and does nothing when nothing was removed). `canUndo` is a computed boolean.",
    ],
    starter: {
      "todo.store.ts":
        SERVICE_HEAD +
        '\nexport interface Todo {\n  id: number;\n  text: string;\n  done: boolean;\n}\n\n@Injectable({ providedIn: "root" })\nexport class TodoStore {\n  // todos, remaining, canUndo, add, toggle, remove, undo\n}\n',
      "app.component.ts": cmp({
        core: ["inject"],
        lines: [
          'import { FormsModule } from "@angular/forms";',
          'import { TodoStore } from "./todo.store";',
        ],
        imports: ["FormsModule"],
        body: '  store = inject(TodoStore);\n  text = "";\n\n  add() {\n    this.store.add(this.text);\n    this.text = "";\n  }',
        template:
          '    <input id="text" [(ngModel)]="text" />\n    <button id="add" (click)="add()">Add</button>\n    <button id="undo" [disabled]="!store.canUndo()" (click)="store.undo()">Undo</button>\n    <ul>\n      @for (t of store.todos(); track t.id) {\n        <li [class.done]="t.done">\n          <span class="text" (click)="store.toggle(t.id)">{{ t.text }}</span>\n          <button class="remove" (click)="store.remove(t.id)">x</button>\n        </li>\n      }\n    </ul>\n    <p id="left">{{ store.remaining() }} left</p>',
      }),
    },
    visible: [
      scenario(
        "Adding",
        [
          { type: "#text", text: "Read" },
          { click: "#add" },
          { type: "#text", text: "Write" },
          { click: "#add" },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "#left", text: "2 left" },
          { selector: "#text", value: "" },
        ],
      ),
      scenario(
        "Blank text is ignored",
        [{ type: "#text", text: "   " }, { click: "#add" }],
        [{ selector: "li", count: 0 }],
      ),
    ],
    hidden: [
      scenario(
        "Finishing one",
        [
          { type: "#text", text: "Read" },
          { click: "#add" },
          { type: "#text", text: "Write" },
          { click: "#add" },
          { click: "li:nth-of-type(1) .text" },
        ],
        [
          { selector: "#left", text: "1 left" },
          { selector: "li:nth-of-type(1)", hasClass: "done" },
        ],
      ),
      scenario(
        "Removing",
        [
          { type: "#text", text: "Read" },
          { click: "#add" },
          { type: "#text", text: "Write" },
          { click: "#add" },
          { click: "li:nth-of-type(1) .remove" },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "li .text", text: "Write" },
          { selector: "#undo", disabled: false },
        ],
      ),
      scenario(
        "Undo puts it back in its place",
        [
          { type: "#text", text: "Read" },
          { click: "#add" },
          { type: "#text", text: "Write" },
          { click: "#add" },
          { type: "#text", text: "Test" },
          { click: "#add" },
          { click: "li:nth-of-type(2) .remove" },
          { click: "#undo" },
        ],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(2) .text", text: "Write" },
          { selector: "#undo", disabled: true },
        ],
      ),
      scenario("Nothing to undo", [], [{ selector: "#undo", disabled: true }]),
      scenario(
        "Spaces are trimmed",
        [{ type: "#text", text: "  Read  " }, { click: "#add" }],
        [{ selector: "li .text", text: "Read" }],
      ),
    ],
    solution: {
      "todo.store.ts":
        SERVICE_HEAD +
        '\nexport interface Todo {\n  id: number;\n  text: string;\n  done: boolean;\n}\n\n@Injectable({ providedIn: "root" })\nexport class TodoStore {\n  todos = signal<Todo[]>([]);\n  private removed = signal<{ todo: Todo; index: number } | null>(null);\n  private nextId = 1;\n  remaining = computed(() => this.todos().filter((t) => !t.done).length);\n  canUndo = computed(() => this.removed() !== null);\n\n  add(text: string) {\n    const clean = text.trim();\n    if (!clean) return;\n    this.todos.update((list) => [...list, { id: this.nextId++, text: clean, done: false }]);\n  }\n  toggle(id: number) {\n    this.todos.update((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));\n  }\n  remove(id: number) {\n    const index = this.todos().findIndex((t) => t.id === id);\n    if (index < 0) return;\n    this.removed.set({ todo: this.todos()[index] as Todo, index });\n    this.todos.update((list) => list.filter((t) => t.id !== id));\n  }\n  undo() {\n    const last = this.removed();\n    if (!last) return;\n    this.todos.update((list) => [...list.slice(0, last.index), last.todo, ...list.slice(last.index)]);\n    this.removed.set(null);\n  }\n}\n',
      "app.component.ts": cmp({
        core: ["inject"],
        lines: [
          'import { FormsModule } from "@angular/forms";',
          'import { TodoStore } from "./todo.store";',
        ],
        imports: ["FormsModule"],
        body: '  store = inject(TodoStore);\n  text = "";\n\n  add() {\n    this.store.add(this.text);\n    this.text = "";\n  }',
        template:
          '    <input id="text" [(ngModel)]="text" />\n    <button id="add" (click)="add()">Add</button>\n    <button id="undo" [disabled]="!store.canUndo()" (click)="store.undo()">Undo</button>\n    <ul>\n      @for (t of store.todos(); track t.id) {\n        <li [class.done]="t.done">\n          <span class="text" (click)="store.toggle(t.id)">{{ t.text }}</span>\n          <button class="remove" (click)="store.remove(t.id)">x</button>\n        </li>\n      }\n    </ul>\n    <p id="left">{{ store.remaining() }} left</p>',
      }),
    },
    hints: [
      "Keep the todos in a signal and always make a new array: update((list) => [...list, item]).",
      "When removing, remember { todo, index } in a second signal; undo() inserts it back with slice.",
      "canUndo = computed(() => this.removed() !== null).",
    ],
    mistakes: [
      "Putting the todo at the end when undoing",
      "Not trimming the text before the empty check",
    ],
  },

  /* ------------------------------------------------------------ 8: pipes and performance */
  {
    id: "ng-8-easy",
    module: "ng-8",
    difficulty: "easy",
    title: "Format with built-in pipes",
    text: [
      "Use pipes in the template (`UpperCasePipe`, `TitleCasePipe`, `DecimalPipe`, `SlicePipe` from `@angular/common`, in `imports`): `#title` shows the title in capitals; `#name` in title case; `#price` as `1,250.50` (`number:'1.2-2'`); and the list shows only the **first 3** tags (`slice:0:3`).",
    ],
    starter: {
      "app.component.ts": cmp({
        body: '  title = "angular basics";\n  name = "ravi kumar";\n  price = 1250.5;\n  tags = ["web", "typescript", "signals", "routing", "forms"];',
        template:
          '    <h1 id="title">{{ title }}</h1>\n    <p id="name">{{ name }}</p>\n    <p id="price">{{ price }}</p>\n    <ul>\n      @for (t of tags; track t) {\n        <li>{{ t }}</li>\n      }\n    </ul>',
      }),
    },
    visible: [
      scenario(
        "The title",
        [],
        [
          { selector: "#title", text: "ANGULAR BASICS" },
          { selector: "#name", text: "Ravi Kumar" },
        ],
      ),
    ],
    hidden: [
      scenario("The price", [], [{ selector: "#price", text: "1,250.50" }]),
      scenario(
        "Three tags",
        [],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(3)", text: "signals" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        lines: [
          'import { DecimalPipe, SlicePipe, TitleCasePipe, UpperCasePipe } from "@angular/common";',
        ],
        imports: ["DecimalPipe", "SlicePipe", "TitleCasePipe", "UpperCasePipe"],
        body: '  title = "angular basics";\n  name = "ravi kumar";\n  price = 1250.5;\n  tags = ["web", "typescript", "signals", "routing", "forms"];',
        template:
          '    <h1 id="title">{{ title | uppercase }}</h1>\n    <p id="name">{{ name | titlecase }}</p>\n    <p id="price">{{ price | number: "1.2-2" }}</p>\n    <ul>\n      @for (t of tags | slice: 0 : 3; track t) {\n        <li>{{ t }}</li>\n      }\n    </ul>',
      }),
    },
    hints: [
      "A pipe goes after a bar: {{ title | uppercase }}. Arguments follow colons: slice:0:3.",
      "{{ price | number:'1.2-2' }} means at least 1 integer digit and exactly 2 decimals.",
      "A pipe is used like a component: put its class (UpperCasePipe...) in imports, or the compiler cannot find it.",
    ],
    mistakes: ["Forgetting to import the pipes", "Slicing with the wrong arguments"],
  },
  {
    id: "ng-8-medium",
    module: "ng-8",
    difficulty: "medium",
    title: "Your own pipe",
    text: [
      'Write `InitialsPipe` (`@Pipe({ name: "initials" })`, a class with `transform(value: string)`) in `initials.pipe.ts`: `"Asha Rao"` becomes `AR`, `"ravi kumar singh"` becomes `RKS`, and an empty text stays empty. Use it in the list: `{{ s.name | initials }}` inside `<span class="badge">`.',
    ],
    starter: {
      "initials.pipe.ts":
        'import { Pipe, PipeTransform } from "@angular/core";\n\n// write InitialsPipe here\n',
      "app.component.ts": cmp({
        body: '  names = ["Asha Rao", "ravi kumar singh", ""];',
        template:
          '    <ul>\n      @for (n of names; track $index) {\n        <li><span class="badge">{{ n }}</span></li>\n      }\n    </ul>',
      }),
    },
    visible: [
      scenario("The first badge", [], [{ selector: "li:nth-of-type(1) .badge", text: "AR" }]),
    ],
    hidden: [
      scenario(
        "Three words, in capitals",
        [],
        [{ selector: "li:nth-of-type(2) .badge", text: "RKS" }],
      ),
      scenario(
        "An empty name",
        [],
        [
          { selector: "li:nth-of-type(3) .badge", text: "" },
          { selector: "li", count: 3 },
        ],
      ),
    ],
    solution: {
      "initials.pipe.ts":
        'import { Pipe, PipeTransform } from "@angular/core";\n\n@Pipe({ name: "initials" })\nexport class InitialsPipe implements PipeTransform {\n  transform(value: string): string {\n    return value\n      .split(" ")\n      .filter((word) => word.length > 0)\n      .map((word) => word[0]?.toUpperCase() ?? "")\n      .join("");\n  }\n}\n',
      "app.component.ts": cmp({
        lines: ['import { InitialsPipe } from "./initials.pipe";'],
        imports: ["InitialsPipe"],
        body: '  names = ["Asha Rao", "ravi kumar singh", ""];',
        template:
          '    <ul>\n      @for (n of names; track $index) {\n        <li><span class="badge">{{ n | initials }}</span></li>\n      }\n    </ul>',
      }),
    },
    hints: [
      '@Pipe({ name: "initials" }) export class InitialsPipe implements PipeTransform { transform(value: string) { ... } }',
      "Split on spaces, drop empty words, take the first letter of each in capitals, and join with ''.",
      "Add InitialsPipe to the imports of the component, then {{ n | initials }}.",
    ],
    mistakes: ["Forgetting to import the pipe in the component", "Crashing on an empty text"],
  },
  {
    id: "ng-8-hard",
    module: "ng-8",
    difficulty: "hard",
    title: "Sorted pages with computed",
    text: [
      "`numbers` holds twelve numbers. Make `sortedUp` (a signal, `false` at first) and `page` (a signal, `0`). Write the computed values `ordered` (ascending when `sortedUp`, otherwise as they are), `pages` (how many pages, **5** to a page), and `visible` (the numbers of the current page).",
      '`#sort` flips the order and goes back to the first page; `#next` and `#prev` move between pages and are disabled at the ends; `<p id="where">Page N of M</p>`; the numbers are `<li>` items.',
    ],
    starter: {
      "app.component.ts": cmp({
        core: ["signal", "computed"],
        body: "  numbers = [42, 7, 19, 3, 88, 51, 12, 66, 5, 30, 24, 71];\n  // sortedUp, page, ordered, pages, visible",
        template:
          '    <button id="sort">Sort</button>\n    <button id="prev">Previous</button>\n    <button id="next">Next</button>\n    <p id="where">Page 1 of 3</p>\n    <ul></ul>',
      }),
    },
    visible: [
      scenario(
        "The first page",
        [],
        [
          { selector: "li", count: 5 },
          { selector: "li:nth-of-type(1)", text: "42" },
          { selector: "#where", text: "Page 1 of 3" },
          { selector: "#prev", disabled: true },
        ],
      ),
    ],
    hidden: [
      scenario(
        "The last page",
        [{ click: "#next" }, { click: "#next" }],
        [
          { selector: "li", count: 2 },
          { selector: "#where", text: "Page 3 of 3" },
          { selector: "#next", disabled: true },
          { selector: "li:nth-of-type(2)", text: "71" },
        ],
      ),
      scenario(
        "Sorting",
        [{ click: "#sort" }],
        [
          { selector: "li:nth-of-type(1)", text: "3" },
          { selector: "li:nth-of-type(5)", text: "19" },
        ],
      ),
      scenario(
        "Sorting goes back to page 1",
        [{ click: "#next" }, { click: "#sort" }],
        [
          { selector: "#where", text: "Page 1 of 3" },
          { selector: "li:nth-of-type(1)", text: "3" },
        ],
      ),
      scenario(
        "The sorted second page",
        [{ click: "#sort" }, { click: "#next" }],
        [
          { selector: "li:nth-of-type(1)", text: "24" },
          { selector: "li:nth-of-type(5)", text: "66" },
        ],
      ),
      scenario(
        "Sorting twice goes back to the original order",
        [{ click: "#sort" }, { click: "#sort" }],
        [{ selector: "li:nth-of-type(1)", text: "42" }],
      ),
      scenario(
        "Going back",
        [{ click: "#next" }, { click: "#prev" }],
        [{ selector: "#where", text: "Page 1 of 3" }],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        core: ["signal", "computed"],
        body: "  numbers = [42, 7, 19, 3, 88, 51, 12, 66, 5, 30, 24, 71];\n  size = 5;\n  sortedUp = signal(false);\n  page = signal(0);\n  ordered = computed(() => (this.sortedUp() ? [...this.numbers].sort((a, b) => a - b) : this.numbers));\n  pages = computed(() => Math.ceil(this.ordered().length / this.size));\n  visible = computed(() => this.ordered().slice(this.page() * this.size, (this.page() + 1) * this.size));\n\n  sort() {\n    this.sortedUp.update((v) => !v);\n    this.page.set(0);\n  }",
        template:
          '    <button id="sort" (click)="sort()">Sort</button>\n    <button id="prev" [disabled]="page() === 0" (click)="page.set(page() - 1)">Previous</button>\n    <button id="next" [disabled]="page() >= pages() - 1" (click)="page.set(page() + 1)">Next</button>\n    <p id="where">Page {{ page() + 1 }} of {{ pages() }}</p>\n    <ul>\n      @for (n of visible(); track n) {\n        <li>{{ n }}</li>\n      }\n    </ul>',
      }),
    },
    hints: [
      "ordered = computed(() => this.sortedUp() ? [...this.numbers].sort((a, b) => a - b) : this.numbers): copy before sorting.",
      "pages = Math.ceil(length / 5), and visible = ordered().slice(page * 5, page * 5 + 5).",
      'The buttons: [disabled]="page() === 0" and [disabled]="page() >= pages() - 1".',
    ],
    mistakes: ["Sorting the original array in place", "Staying on page 3 after the order changes"],
  },

  /* ------------------------------------------------------------- 9: a complete project */
  {
    id: "ng-9-easy",
    module: "ng-9",
    difficulty: "easy",
    title: "The shell of the app",
    text: [
      'Put the app together. `app.routes.ts` has the three pages (`HomeComponent`, `CoursesComponent`, `AboutComponent`) but no routes; `app.component.ts` is empty. Add: the routes `` (home), `courses` and `about`, and a `**` route to `NotFoundComponent`; the **shell** with `<header><h1>Witness</h1></header>`, a menu of three `routerLink`s (`#home`, `#courses`, `#about`) with `routerLinkActive="active"`, the `<router-outlet />` inside `<main>`, and `<footer>Made in India</footer>`.',
    ],
    starter: {
      "app.config.ts":
        'import { ApplicationConfig } from "@angular/core";\nimport { provideRouter } from "@angular/router";\nimport { routes } from "./app.routes";\n\nexport const appConfig: ApplicationConfig = {\n  providers: [provideRouter(routes)],\n};\n',
      "app.routes.ts":
        'import { Routes } from "@angular/router";\n\nexport const routes: Routes = [];\n',
      "home.component.ts": stub("HomeComponent", "app-home", "    <h2>Home</h2>"),
      "courses.component.ts": stub("CoursesComponent", "app-courses", "    <h2>Courses</h2>"),
      "about.component.ts": stub("AboutComponent", "app-about", "    <h2>About</h2>"),
      "not-found.component.ts": stub(
        "NotFoundComponent",
        "app-not-found",
        "    <h2>Not found</h2>",
      ),
      "app.component.ts": cmp({ template: "    <p>Starting...</p>" }),
    },
    visible: [
      scenario(
        "The frame",
        [],
        [
          { selector: "h1", text: "Witness" },
          { selector: "nav a", count: 3 },
          { selector: "footer", text: "Made in India" },
          { selector: "main h2", text: "Home" },
        ],
      ),
      scenario(
        "Courses",
        [{ click: "#courses" }],
        [
          { selector: "main h2", text: "Courses" },
          { selector: "#courses", hasClass: "active" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "About, and the active link moves",
        [{ click: "#courses" }, { click: "#about" }],
        [
          { selector: "main h2", text: "About" },
          { selector: "#about", hasClass: "active" },
          { selector: ".active", count: 1 },
        ],
      ),
      scenarioWith(
        "A missing page",
        [],
        [
          { selector: "main h2", text: "Not found" },
          { selector: "h1", text: "Witness" },
        ],
        { at: "/missing" },
      ),
    ],
    solution: {
      "app.config.ts":
        'import { ApplicationConfig } from "@angular/core";\nimport { provideRouter } from "@angular/router";\nimport { routes } from "./app.routes";\n\nexport const appConfig: ApplicationConfig = {\n  providers: [provideRouter(routes)],\n};\n',
      "app.routes.ts":
        'import { Routes } from "@angular/router";\nimport { HomeComponent } from "./home.component";\nimport { CoursesComponent } from "./courses.component";\nimport { AboutComponent } from "./about.component";\nimport { NotFoundComponent } from "./not-found.component";\n\nexport const routes: Routes = [\n  { path: "", component: HomeComponent },\n  { path: "courses", component: CoursesComponent },\n  { path: "about", component: AboutComponent },\n  { path: "**", component: NotFoundComponent },\n];\n',
      "home.component.ts": stub("HomeComponent", "app-home", "    <h2>Home</h2>"),
      "courses.component.ts": stub("CoursesComponent", "app-courses", "    <h2>Courses</h2>"),
      "about.component.ts": stub("AboutComponent", "app-about", "    <h2>About</h2>"),
      "not-found.component.ts": stub(
        "NotFoundComponent",
        "app-not-found",
        "    <h2>Not found</h2>",
      ),
      "app.component.ts": cmp({
        lines: ['import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";'],
        imports: ["RouterLink", "RouterLinkActive", "RouterOutlet"],
        template:
          '    <header>\n      <h1>Witness</h1>\n      <nav>\n        <a id="home" routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a>\n        <a id="courses" routerLink="/courses" routerLinkActive="active">Courses</a>\n        <a id="about" routerLink="/about" routerLinkActive="active">About</a>\n      </nav>\n    </header>\n    <main>\n      <router-outlet />\n    </main>\n    <footer>Made in India</footer>',
      }),
    },
    hints: [
      "Each route is { path, component }; the home path is an empty text and the wildcard '**' goes last.",
      "The shell is just HTML around <router-outlet />, plus RouterLink, RouterLinkActive and RouterOutlet in imports.",
      'The home link would be active on every page: [routerLinkActiveOptions]="{ exact: true }" fixes that.',
    ],
    mistakes: ["Forgetting exact: true, so Home is always active", "Putting ** first"],
  },
  {
    id: "ng-9-medium",
    module: "ng-9",
    difficulty: "medium",
    title: "A catalog and a detail page",
    text: [
      '`CourseService` (given) has `list()` and `one(id)` (they use `HttpClient`). The list page `/` is written. Write `CourseDetailComponent` for the route `courses/:id`: the route parameter arrives as the input `id`; call `service.one(id)` in an **effect-free** way (in `ngOnInit`) and show `<h1 id="title">TITLE</h1>` and `<p id="about">DESCRIPTION</p>`; while waiting `<p id="status">Loading...</p>`; on failure `<p id="error">Course not found</p>`. Add the route.',
    ],
    starter: {
      "app.config.ts": BOTH_CONFIG,
      "course.service.ts":
        'import { Injectable, inject } from "@angular/core";\nimport { HttpClient } from "@angular/common/http";\n\nexport interface Course {\n  id: number;\n  title: string;\n  about: string;\n}\n\n@Injectable({ providedIn: "root" })\nexport class CourseService {\n  private http = inject(HttpClient);\n  list() {\n    return this.http.get<Course[]>("/api/courses");\n  }\n  one(id: string) {\n    return this.http.get<Course>(`/api/courses/${id}`);\n  }\n}\n',
      "course-list.component.ts": cmp({
        name: "CourseListComponent",
        selector: "app-course-list",
        core: ["inject", "signal"],
        lines: [
          'import { RouterLink } from "@angular/router";',
          'import { Course, CourseService } from "./course.service";',
        ],
        imports: ["RouterLink"],
        body: "  courses = signal<Course[]>([]);\n\n  constructor() {\n    inject(CourseService)\n      .list()\n      .subscribe((list) => this.courses.set(list));\n  }",
        template:
          "    <ul>\n      @for (c of courses(); track c.id) {\n        <li><a [routerLink]=\"['/courses', c.id]\">{{ c.title }}</a></li>\n      }\n    </ul>",
      }),
      "course-detail.component.ts": cmp({
        name: "CourseDetailComponent",
        selector: "app-course-detail",
        template: "    <!-- the course -->",
      }),
      "app.routes.ts":
        'import { Routes } from "@angular/router";\nimport { CourseListComponent } from "./course-list.component";\n\nexport const routes: Routes = [{ path: "", component: CourseListComponent }];\n',
      "app.component.ts": cmp({
        lines: ['import { RouterOutlet } from "@angular/router";'],
        imports: ["RouterOutlet"],
        template: "    <router-outlet />",
      }),
    },
    visible: [
      scenarioWith("The catalog", [{ respond: true }], [{ selector: "li", count: 2 }], {
        api: {
          "GET /api/courses": {
            body: [
              { id: 1, title: "Angular", about: "Components" },
              { id: 2, title: "Go", about: "Servers" },
            ],
          },
        },
      }),
    ],
    hidden: [
      scenarioWith(
        "Opening a course",
        [
          { respond: true },
          { click: "li:nth-of-type(2) a" },
          { expect: [{ selector: "#status", text: "Loading..." }] },
          { respond: true },
        ],
        [
          { selector: "#title", text: "Go" },
          { selector: "#about", text: "Servers" },
          { selector: "#status", exists: false },
        ],
        {
          api: {
            "GET /api/courses": {
              body: [
                { id: 1, title: "Angular", about: "Components" },
                { id: 2, title: "Go", about: "Servers" },
              ],
            },
            "GET /api/courses/2": { body: { id: 2, title: "Go", about: "Servers" } },
          },
        },
      ),
      scenarioWith(
        "Opening on the address",
        [{ respond: true }],
        [{ selector: "#title", text: "Java" }],
        {
          at: "/courses/5",
          api: { "GET /api/courses/5": { body: { id: 5, title: "Java", about: "Objects" } } },
        },
      ),
      scenarioWith(
        "A course that is not there",
        [{ respond: true }],
        [
          { selector: "#error", text: "Course not found" },
          { selector: "#title", exists: false },
        ],
        { at: "/courses/99", api: { "GET /api/courses/99": { status: 404, body: {} } } },
      ),
    ],
    solution: {
      "app.config.ts": BOTH_CONFIG,
      "course.service.ts":
        'import { Injectable, inject } from "@angular/core";\nimport { HttpClient } from "@angular/common/http";\n\nexport interface Course {\n  id: number;\n  title: string;\n  about: string;\n}\n\n@Injectable({ providedIn: "root" })\nexport class CourseService {\n  private http = inject(HttpClient);\n  list() {\n    return this.http.get<Course[]>("/api/courses");\n  }\n  one(id: string) {\n    return this.http.get<Course>(`/api/courses/${id}`);\n  }\n}\n',
      "course-list.component.ts": cmp({
        name: "CourseListComponent",
        selector: "app-course-list",
        core: ["inject", "signal"],
        lines: [
          'import { RouterLink } from "@angular/router";',
          'import { Course, CourseService } from "./course.service";',
        ],
        imports: ["RouterLink"],
        body: "  courses = signal<Course[]>([]);\n\n  constructor() {\n    inject(CourseService)\n      .list()\n      .subscribe((list) => this.courses.set(list));\n  }",
        template:
          "    <ul>\n      @for (c of courses(); track c.id) {\n        <li><a [routerLink]=\"['/courses', c.id]\">{{ c.title }}</a></li>\n      }\n    </ul>",
      }),
      "course-detail.component.ts": cmp({
        name: "CourseDetailComponent",
        selector: "app-course-detail",
        core: ["inject", "input", "signal", "OnInit"],
        lines: ['import { Course, CourseService } from "./course.service";'],
        body: '  id = input.required<string>();\n  private service = inject(CourseService);\n  course = signal<Course | null>(null);\n  state = signal<"loading" | "ready" | "error">("loading");\n\n  ngOnInit() {\n    this.service.one(this.id()).subscribe({\n      next: (c) => {\n        this.course.set(c);\n        this.state.set("ready");\n      },\n      error: () => this.state.set("error"),\n    });\n  }',
        template:
          '    @if (state() === "loading") {\n      <p id="status">Loading...</p>\n    } @else if (state() === "error") {\n      <p id="error">Course not found</p>\n    } @else {\n      <h1 id="title">{{ course()?.title }}</h1>\n      <p id="about">{{ course()?.about }}</p>\n    }',
      }).replace(
        "export class CourseDetailComponent {",
        "export class CourseDetailComponent implements OnInit {",
      ),
      "app.routes.ts":
        'import { Routes } from "@angular/router";\nimport { CourseListComponent } from "./course-list.component";\nimport { CourseDetailComponent } from "./course-detail.component";\n\nexport const routes: Routes = [\n  { path: "", component: CourseListComponent },\n  { path: "courses/:id", component: CourseDetailComponent },\n];\n',
      "app.component.ts": cmp({
        lines: ['import { RouterOutlet } from "@angular/router";'],
        imports: ["RouterOutlet"],
        template: "    <router-outlet />",
      }),
    },
    hints: [
      "The route is { path: 'courses/:id', component: CourseDetailComponent }, and id = input.required<string>().",
      "ngOnInit() runs after the inputs are set, so this.id() has the value there (the constructor is too early).",
      "subscribe({ next, error }) with a state signal: 'loading', 'ready' or 'error'.",
    ],
    mistakes: [
      "Reading the input in the constructor, where it is not set yet",
      "No error branch for a missing course",
    ],
  },
  {
    id: "ng-9-hard",
    module: "ng-9",
    difficulty: "hard",
    title: "A task manager that talks to a server",
    text: [
      "The whole stack. `TaskService` (given) has `list()`, `create(title)` (`POST /api/tasks` with `{ title }`) and `setDone(id, done)` (`PATCH /api/tasks/ID` with `{ done }`). Write `app.component.ts`:",
      'the tasks load when the page opens (`<p id="status">Loading...</p>` until then); the form `#form` has the input `#title` and adds a task: it sends `create` and, when the server answers, appends the **answer** to the list and clears the input (a blank title sends nothing); each `<li>` has a checkbox `.done` that calls `setDone` and updates the task when the server answers; `<p id="summary">` says `D of T done`.',
    ],
    starter: {
      "app.config.ts": HTTP_CONFIG,
      "task.service.ts":
        'import { Injectable, inject } from "@angular/core";\nimport { HttpClient } from "@angular/common/http";\n\nexport interface Task {\n  id: number;\n  title: string;\n  done: boolean;\n}\n\n@Injectable({ providedIn: "root" })\nexport class TaskService {\n  private http = inject(HttpClient);\n  list() {\n    return this.http.get<Task[]>("/api/tasks");\n  }\n  create(title: string) {\n    return this.http.post<Task>("/api/tasks", { title });\n  }\n  setDone(id: number, done: boolean) {\n    return this.http.patch<Task>(`/api/tasks/${id}`, { done });\n  }\n}\n',
      "app.component.ts": cmp({
        lines: ['import { FormsModule } from "@angular/forms";'],
        imports: ["FormsModule"],
        body: '  title = "";',
        template: '    <p id="status">Loading...</p>',
      }),
    },
    visible: [
      scenarioWith("Loading", [], [{ selector: "#status", text: "Loading..." }], {
        api: {
          "GET /api/tasks": {
            body: [
              { id: 1, title: "Read", done: true },
              { id: 2, title: "Write", done: false },
            ],
          },
        },
      }),
      scenarioWith(
        "The tasks",
        [{ respond: true }],
        [
          { selector: "li", count: 2 },
          { selector: "#summary", text: "1 of 2 done" },
          { selector: "#status", exists: false },
          { selector: "li:nth-of-type(1) .done", checked: true },
        ],
        {
          api: {
            "GET /api/tasks": {
              body: [
                { id: 1, title: "Read", done: true },
                { id: 2, title: "Write", done: false },
              ],
            },
          },
        },
      ),
    ],
    hidden: [
      scenarioWith(
        "Adding",
        [
          { respond: true },
          { type: "#title", text: "Test" },
          { submit: "#form" },
          { respond: true },
        ],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(3)", text: "Test" },
          { selector: "#title", value: "" },
          { selector: "#summary", text: "1 of 3 done" },
        ],
        {
          api: {
            "GET /api/tasks": {
              body: [
                { id: 1, title: "Read", done: true },
                { id: 2, title: "Write", done: false },
              ],
            },
            "POST /api/tasks": { body: { id: 3, title: "Test", done: false } },
          },
          sent: [{ method: "POST", url: "/api/tasks", body: { title: "Test" } }],
        },
      ),
      scenarioWith(
        "Finishing one",
        [{ respond: true }, { click: "li:nth-of-type(2) .done" }, { respond: true }],
        [
          { selector: "#summary", text: "2 of 2 done" },
          { selector: "li:nth-of-type(2) .done", checked: true },
        ],
        {
          api: {
            "GET /api/tasks": {
              body: [
                { id: 1, title: "Read", done: true },
                { id: 2, title: "Write", done: false },
              ],
            },
            "PATCH /api/tasks/2": { body: { id: 2, title: "Write", done: true } },
          },
          sent: [{ method: "PATCH", url: "/api/tasks/2", body: { done: true } }],
        },
      ),
      scenarioWith(
        "A blank title sends nothing",
        [
          { respond: true },
          { type: "#title", text: "   " },
          { submit: "#form" },
          { respond: true },
        ],
        [{ selector: "li", count: 2 }],
        {
          api: {
            "GET /api/tasks": {
              body: [
                { id: 1, title: "Read", done: true },
                { id: 2, title: "Write", done: false },
              ],
            },
          },
        },
      ),
      scenarioWith(
        "Unchecking",
        [{ respond: true }, { click: "li:nth-of-type(1) .done" }, { respond: true }],
        [{ selector: "#summary", text: "0 of 2 done" }],
        {
          api: {
            "GET /api/tasks": {
              body: [
                { id: 1, title: "Read", done: true },
                { id: 2, title: "Write", done: false },
              ],
            },
            "PATCH /api/tasks/1": { body: { id: 1, title: "Read", done: false } },
          },
        },
      ),
    ],
    solution: {
      "app.config.ts": HTTP_CONFIG,
      "task.service.ts":
        'import { Injectable, inject } from "@angular/core";\nimport { HttpClient } from "@angular/common/http";\n\nexport interface Task {\n  id: number;\n  title: string;\n  done: boolean;\n}\n\n@Injectable({ providedIn: "root" })\nexport class TaskService {\n  private http = inject(HttpClient);\n  list() {\n    return this.http.get<Task[]>("/api/tasks");\n  }\n  create(title: string) {\n    return this.http.post<Task>("/api/tasks", { title });\n  }\n  setDone(id: number, done: boolean) {\n    return this.http.patch<Task>(`/api/tasks/${id}`, { done });\n  }\n}\n',
      "app.component.ts": cmp({
        core: ["inject", "signal", "computed"],
        lines: [
          'import { FormsModule } from "@angular/forms";',
          'import { Task, TaskService } from "./task.service";',
        ],
        imports: ["FormsModule"],
        body: '  private service = inject(TaskService);\n  title = "";\n  tasks = signal<Task[]>([]);\n  loading = signal(true);\n  doneCount = computed(() => this.tasks().filter((t) => t.done).length);\n\n  constructor() {\n    this.service.list().subscribe((list) => {\n      this.tasks.set(list);\n      this.loading.set(false);\n    });\n  }\n\n  add() {\n    const title = this.title.trim();\n    if (!title) return;\n    this.service.create(title).subscribe((task) => {\n      this.tasks.update((list) => [...list, task]);\n      this.title = "";\n    });\n  }\n\n  toggle(task: Task) {\n    this.service.setDone(task.id, !task.done).subscribe((saved) => {\n      this.tasks.update((list) => list.map((t) => (t.id === saved.id ? saved : t)));\n    });\n  }',
        template:
          '    @if (loading()) {\n      <p id="status">Loading...</p>\n    }\n    <form id="form" (ngSubmit)="add()">\n      <input id="title" name="title" [(ngModel)]="title" />\n      <button>Add</button>\n    </form>\n    <ul>\n      @for (t of tasks(); track t.id) {\n        <li>\n          <input class="done" type="checkbox" [checked]="t.done" (change)="toggle(t)" />\n          {{ t.title }}\n        </li>\n      }\n    </ul>\n    <p id="summary">{{ doneCount() }} of {{ tasks().length }} done</p>',
      }),
    },
    hints: [
      "Load in the constructor with list().subscribe(...). Keep the tasks in a signal and loading in another.",
      "Create and setDone only change the page when the server answers: use the task that comes back, not your own copy.",
      '<input type="checkbox" [checked]="t.done" (change)="toggle(t)" />, and doneCount = computed(...).',
    ],
    mistakes: ["Updating the list before the server answers", "Sending a blank title"],
  },

  /* ------------------------------------------------------------------------ level test */
  {
    id: "ng-at-1",
    module: "ng-test",
    difficulty: "easy",
    title: "A shared counter",
    text: [
      "`UpComponent` and `ShowComponent` (given) use `CounterService`: `counter.count()` and `counter.up()`. Write the service (providedIn root, `count` is a signal from 0).",
    ],
    starter: {
      "counter.service.ts":
        'import { Injectable } from "@angular/core";\n\n@Injectable({ providedIn: "root" })\nexport class CounterService {}\n',
      "up.component.ts": cmp({
        name: "UpComponent",
        selector: "app-up",
        core: ["inject"],
        lines: ['import { CounterService } from "./counter.service";'],
        body: "  counter = inject(CounterService);",
        template: '    <button id="up" (click)="counter.up()">Up</button>',
      }),
      "show.component.ts": cmp({
        name: "ShowComponent",
        selector: "app-show",
        core: ["inject"],
        lines: ['import { CounterService } from "./counter.service";'],
        body: "  counter = inject(CounterService);",
        template: '    <p id="n">{{ counter.count() }}</p>',
      }),
      "app.component.ts": cmp({
        lines: [
          'import { UpComponent } from "./up.component";',
          'import { ShowComponent } from "./show.component";',
        ],
        imports: ["UpComponent", "ShowComponent"],
        template: "    <app-up />\n    <app-show />",
      }),
    },
    visible: [scenario("Zero", [], [{ selector: "#n", text: "0" }])],
    hidden: [scenario("Up", [{ click: "#up" }, { click: "#up" }], [{ selector: "#n", text: "2" }])],
    solution: {
      "counter.service.ts":
        'import { Injectable, signal } from "@angular/core";\n\n@Injectable({ providedIn: "root" })\nexport class CounterService {\n  count = signal(0);\n  up() {\n    this.count.update((n) => n + 1);\n  }\n}\n',
      "up.component.ts": cmp({
        name: "UpComponent",
        selector: "app-up",
        core: ["inject"],
        lines: ['import { CounterService } from "./counter.service";'],
        body: "  counter = inject(CounterService);",
        template: '    <button id="up" (click)="counter.up()">Up</button>',
      }),
      "show.component.ts": cmp({
        name: "ShowComponent",
        selector: "app-show",
        core: ["inject"],
        lines: ['import { CounterService } from "./counter.service";'],
        body: "  counter = inject(CounterService);",
        template: '    <p id="n">{{ counter.count() }}</p>',
      }),
      "app.component.ts": cmp({
        lines: [
          'import { UpComponent } from "./up.component";',
          'import { ShowComponent } from "./show.component";',
        ],
        imports: ["UpComponent", "ShowComponent"],
        template: "    <app-up />\n    <app-show />",
      }),
    },
    hints: NONE,
    mistakes: ["Calling count() without a value in the service"],
  },
  {
    id: "ng-at-2",
    module: "ng-test",
    difficulty: "easy",
    title: "Pipes at work",
    text: [
      "Show `{{ word }}` in capitals in `#shout`, in lower case in `#whisper`, and the first 4 letters in `#start` (`slice:0:4`).",
    ],
    starter: {
      "app.component.ts": cmp({
        body: '  word = "Angular";',
        template:
          '    <p id="shout">{{ word }}</p>\n    <p id="whisper">{{ word }}</p>\n    <p id="start">{{ word }}</p>',
      }),
    },
    visible: [scenario("Shouting", [], [{ selector: "#shout", text: "ANGULAR" }])],
    hidden: [
      scenario(
        "Whispering and slicing",
        [],
        [
          { selector: "#whisper", text: "angular" },
          { selector: "#start", text: "Angu" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        lines: ['import { LowerCasePipe, SlicePipe, UpperCasePipe } from "@angular/common";'],
        imports: ["LowerCasePipe", "SlicePipe", "UpperCasePipe"],
        body: '  word = "Angular";',
        template:
          '    <p id="shout">{{ word | uppercase }}</p>\n    <p id="whisper">{{ word | lowercase }}</p>\n    <p id="start">{{ word | slice: 0 : 4 }}</p>',
      }),
    },
    hints: NONE,
    mistakes: ["Forgetting the imports"],
  },
  {
    id: "ng-at-3",
    module: "ng-test",
    difficulty: "medium",
    title: "A truncate pipe",
    text: [
      'Write `TruncatePipe` (`name: "truncate"`) in `truncate.pipe.ts`: `transform(value: string, max = 10)` returns the text as it is when it fits in `max` letters, and otherwise its first `max` letters followed by `...`. Use `{{ text | truncate: 8 }}` in `#short` and `{{ text | truncate }}` in `#normal`.',
    ],
    starter: {
      "truncate.pipe.ts":
        'import { Pipe, PipeTransform } from "@angular/core";\n\n// write TruncatePipe here\n',
      "app.component.ts": cmp({
        body: '  text = "Learning Angular is fun";',
        template: '    <p id="short">{{ text }}</p>\n    <p id="normal">{{ text }}</p>',
      }),
    },
    visible: [scenario("Eight letters", [], [{ selector: "#short", text: "Learning..." }])],
    hidden: [scenario("The default", [], [{ selector: "#normal", text: "Learning A..." }])],
    solution: {
      "truncate.pipe.ts":
        'import { Pipe, PipeTransform } from "@angular/core";\n\n@Pipe({ name: "truncate" })\nexport class TruncatePipe implements PipeTransform {\n  transform(value: string, max = 10): string {\n    return value.length <= max ? value : value.slice(0, max) + "...";\n  }\n}\n',
      "app.component.ts": cmp({
        lines: ['import { TruncatePipe } from "./truncate.pipe";'],
        imports: ["TruncatePipe"],
        body: '  text = "Learning Angular is fun";',
        template:
          '    <p id="short">{{ text | truncate: 8 }}</p>\n    <p id="normal">{{ text | truncate }}</p>',
      }),
    },
    hints: NONE,
    mistakes: ["Adding the dots when the text already fits"],
  },
  {
    id: "ng-at-4",
    module: "ng-test",
    difficulty: "medium",
    title: "A theme service",
    text: [
      'Write `ThemeService`: `theme$` is a BehaviorSubject (`"light"` at first) and `toggle()` switches between `light` and `dark`. The page (given) shows it with the `async` pipe and sets the class `dark` on `<main>` when it is dark.',
    ],
    starter: {
      "theme.service.ts":
        'import { Injectable } from "@angular/core";\nimport { BehaviorSubject } from "rxjs";\n\n@Injectable({ providedIn: "root" })\nexport class ThemeService {}\n',
      "app.component.ts": cmp({
        core: ["inject"],
        lines: [
          'import { AsyncPipe } from "@angular/common";',
          'import { ThemeService } from "./theme.service";',
        ],
        imports: ["AsyncPipe"],
        body: "  themes = inject(ThemeService);",
        template:
          '    <main [class.dark]="(themes.theme$ | async) === \'dark\'">\n      <p id="name">{{ themes.theme$ | async }}</p>\n      <button id="toggle" (click)="themes.toggle()">Toggle</button>\n    </main>',
      }),
    },
    visible: [
      scenario(
        "Light",
        [],
        [
          { selector: "#name", text: "light" },
          { selector: ".dark", count: 0 },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Dark",
        [{ click: "#toggle" }],
        [
          { selector: "#name", text: "dark" },
          { selector: "main", hasClass: "dark" },
        ],
      ),
      scenario(
        "Light again",
        [{ click: "#toggle" }, { click: "#toggle" }],
        [
          { selector: "#name", text: "light" },
          { selector: ".dark", count: 0 },
        ],
      ),
    ],
    solution: {
      "theme.service.ts":
        'import { Injectable } from "@angular/core";\nimport { BehaviorSubject } from "rxjs";\n\n@Injectable({ providedIn: "root" })\nexport class ThemeService {\n  private subject = new BehaviorSubject<"light" | "dark">("light");\n  theme$ = this.subject.asObservable();\n\n  toggle() {\n    this.subject.next(this.subject.value === "light" ? "dark" : "light");\n  }\n}\n',
      "app.component.ts": cmp({
        core: ["inject"],
        lines: [
          'import { AsyncPipe } from "@angular/common";',
          'import { ThemeService } from "./theme.service";',
        ],
        imports: ["AsyncPipe"],
        body: "  themes = inject(ThemeService);",
        template:
          '    <main [class.dark]="(themes.theme$ | async) === \'dark\'">\n      <p id="name">{{ themes.theme$ | async }}</p>\n      <button id="toggle" (click)="themes.toggle()">Toggle</button>\n    </main>',
      }),
    },
    hints: NONE,
    mistakes: ["Using .value of an observable"],
  },
  {
    id: "ng-at-5",
    module: "ng-test",
    difficulty: "medium",
    title: "Subscribe to the newsletter",
    text: [
      'The button `#join` sends `POST /api/subscribe` with `{ email }` (the field `email`, given). While waiting show `<p id="status">Sending...</p>`; on success `<p id="status">Subscribed</p>`; on failure `<p id="status">Failed, try again</p>`. The button is disabled while sending.',
    ],
    starter: {
      "app.config.ts": HTTP_CONFIG,
      "app.component.ts": cmp({
        core: ["signal", "inject"],
        lines: ['import { HttpClient } from "@angular/common/http";'],
        body: '  private http = inject(HttpClient);\n  email = "asha@mail.in";\n  status = signal("");\n  busy = signal(false);\n\n  join() {}',
        template:
          '    <button id="join" (click)="join()">Join</button>\n    <p id="status">{{ status() }}</p>',
      }),
    },
    visible: [
      scenarioWith(
        "Sending",
        [{ click: "#join" }],
        [
          { selector: "#status", text: "Sending..." },
          { selector: "#join", disabled: true },
        ],
        { api: { "POST /api/subscribe": { body: {} } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "Subscribed",
        [{ click: "#join" }, { respond: true }],
        [
          { selector: "#status", text: "Subscribed" },
          { selector: "#join", disabled: false },
        ],
        {
          api: { "POST /api/subscribe": { body: {} } },
          sent: [{ method: "POST", url: "/api/subscribe", body: { email: "asha@mail.in" } }],
        },
      ),
      scenarioWith(
        "Failed",
        [{ click: "#join" }, { respond: true }],
        [
          { selector: "#status", text: "Failed, try again" },
          { selector: "#join", disabled: false },
        ],
        { api: { "POST /api/subscribe": { status: 500, body: {} } } },
      ),
    ],
    solution: {
      "app.config.ts": HTTP_CONFIG,
      "app.component.ts": cmp({
        core: ["signal", "inject"],
        lines: ['import { HttpClient } from "@angular/common/http";'],
        body: '  private http = inject(HttpClient);\n  email = "asha@mail.in";\n  status = signal("");\n  busy = signal(false);\n\n  join() {\n    this.busy.set(true);\n    this.status.set("Sending...");\n    this.http.post("/api/subscribe", { email: this.email }).subscribe({\n      next: () => {\n        this.status.set("Subscribed");\n        this.busy.set(false);\n      },\n      error: () => {\n        this.status.set("Failed, try again");\n        this.busy.set(false);\n      },\n    });\n  }',
        template:
          '    <button id="join" [disabled]="busy()" (click)="join()">Join</button>\n    <p id="status">{{ status() }}</p>',
      }),
    },
    hints: NONE,
    mistakes: ["Not enabling the button again after an error"],
  },
  {
    id: "ng-at-6",
    module: "ng-test",
    difficulty: "hard",
    title: "Nested routes",
    text: [
      'Routes: `account` shows `AccountComponent` (a title `<h1>Account</h1>`, the links `#profile` and `#settings` with `routerLinkActive="on"`, and its own `<router-outlet />`) with the **children** `profile` (`ProfileComponent`, `<h2>Profile</h2>`), `settings` (`SettingsComponent`, `<h2>Settings</h2>`) and an empty path that redirects to `profile`. The path `` redirects to `account`.',
    ],
    starter: {
      "app.config.ts":
        'import { ApplicationConfig } from "@angular/core";\nimport { provideRouter } from "@angular/router";\nimport { routes } from "./app.routes";\n\nexport const appConfig: ApplicationConfig = {\n  providers: [provideRouter(routes)],\n};\n',
      "app.routes.ts":
        'import { Routes } from "@angular/router";\n\nexport const routes: Routes = [];\n',
      "account.component.ts": cmp({
        name: "AccountComponent",
        selector: "app-account",
        template: "    <h1>Account</h1>",
      }),
      "profile.component.ts": stub("ProfileComponent", "app-profile", "    <h2>Profile</h2>"),
      "settings.component.ts": stub("SettingsComponent", "app-settings", "    <h2>Settings</h2>"),
      "app.component.ts": cmp({
        lines: ['import { RouterOutlet } from "@angular/router";'],
        imports: ["RouterOutlet"],
        template: "    <router-outlet />",
      }),
    },
    visible: [
      scenario(
        "The redirects",
        [],
        [
          { selector: "h1", text: "Account" },
          { selector: "h2", text: "Profile" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Settings",
        [{ click: "#settings" }],
        [
          { selector: "h2", text: "Settings" },
          { selector: "h1", count: 1 },
          { selector: "#settings", hasClass: "on" },
        ],
      ),
      scenarioWith(
        "Opening on the settings address",
        [],
        [
          { selector: "h2", text: "Settings" },
          { selector: "h1", text: "Account" },
        ],
        { at: "/account/settings" },
      ),
      scenario(
        "Back to profile",
        [{ click: "#settings" }, { click: "#profile" }],
        [
          { selector: "h2", text: "Profile" },
          { selector: "#profile", hasClass: "on" },
          { selector: ".on", count: 1 },
        ],
      ),
    ],
    solution: {
      "app.config.ts":
        'import { ApplicationConfig } from "@angular/core";\nimport { provideRouter } from "@angular/router";\nimport { routes } from "./app.routes";\n\nexport const appConfig: ApplicationConfig = {\n  providers: [provideRouter(routes)],\n};\n',
      "app.routes.ts":
        'import { Routes } from "@angular/router";\nimport { AccountComponent } from "./account.component";\nimport { ProfileComponent } from "./profile.component";\nimport { SettingsComponent } from "./settings.component";\n\nexport const routes: Routes = [\n  { path: "", redirectTo: "account", pathMatch: "full" },\n  {\n    path: "account",\n    component: AccountComponent,\n    children: [\n      { path: "", redirectTo: "profile", pathMatch: "full" },\n      { path: "profile", component: ProfileComponent },\n      { path: "settings", component: SettingsComponent },\n    ],\n  },\n];\n',
      "account.component.ts": cmp({
        name: "AccountComponent",
        selector: "app-account",
        lines: ['import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";'],
        imports: ["RouterLink", "RouterLinkActive", "RouterOutlet"],
        template:
          '    <h1>Account</h1>\n    <nav>\n      <a id="profile" routerLink="profile" routerLinkActive="on">Profile</a>\n      <a id="settings" routerLink="settings" routerLinkActive="on">Settings</a>\n    </nav>\n    <router-outlet />',
      }),
      "profile.component.ts": stub("ProfileComponent", "app-profile", "    <h2>Profile</h2>"),
      "settings.component.ts": stub("SettingsComponent", "app-settings", "    <h2>Settings</h2>"),
      "app.component.ts": cmp({
        lines: ['import { RouterOutlet } from "@angular/router";'],
        imports: ["RouterOutlet"],
        template: "    <router-outlet />",
      }),
    },
    hints: NONE,
    mistakes: ["Putting the children as separate top-level routes"],
  },
];
