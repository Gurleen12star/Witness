import { scenario } from "../helpers.js";
import { cmp, type NgSpec } from "./kit.js";

const NONE: [string, string, string] = ["", "", ""];

const card = (body: string, template: string, core: string[] = []) =>
  cmp({ name: "ProfileCardComponent", selector: "app-profile-card", core, template, body });

/** Angular Foundation: components and templates, inputs, outputs and signals, control flow; and the level test. */
export const foundationSpecs: NgSpec[] = [
  /* ------------------------------------------------------------ 1: components and templates */
  {
    id: "ng-1-easy",
    module: "ng-1",
    difficulty: "easy",
    title: "Show the class in the template",
    text: [
      'The component has two fields, `student` and `course`. Change the template so the heading says `Welcome, Asha` and `<p id="course">` says `You are learning Angular`, using **interpolation** (`{{ }}`) to read the fields, not by typing the words.',
      "The button already changes `course`; the page must follow it.",
    ],
    starter: {
      "app.component.ts": cmp({
        body: '  student = "Asha";\n  course = "Angular";',
        template:
          '    <h1>Welcome, student</h1>\n    <p id="course">You are learning something</p>\n    <button id="switch" (click)="course = \'React\'">Switch course</button>',
      }),
    },
    visible: [
      scenario(
        "The welcome",
        [],
        [
          { selector: "h1", text: "Welcome, Asha" },
          { selector: "#course", text: "You are learning Angular" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "The course follows the field",
        [{ click: "#switch" }],
        [
          { selector: "#course", text: "You are learning React" },
          { selector: "h1", text: "Welcome, Asha" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        body: '  student = "Asha";\n  course = "Angular";',
        template:
          '    <h1>Welcome, {{ student }}</h1>\n    <p id="course">You are learning {{ course }}</p>\n    <button id="switch" (click)="course = \'React\'">Switch course</button>',
      }),
    },
    hints: [
      "A template can read the fields of its class: write the field's name between double curly braces.",
      "Welcome, {{ student }} inside the heading, and the same for course.",
      "Keep the words around the braces: You are learning {{ course }}.",
    ],
    mistakes: [
      "Typing the values into the template, so the button changes nothing",
      "Writing {student} with one pair of braces",
    ],
  },
  {
    id: "ng-1-medium",
    module: "ng-1",
    difficulty: "medium",
    title: "A click counter",
    text: [
      'The class has `count` and three methods: `increase()`, `decrease()` and `reset()`. Show `Count: N` in `<p id="count">` and connect the buttons `#inc`, `#dec` and `#reset` to the methods with **event bindings** `(click)="..."`.',
    ],
    starter: {
      "app.component.ts": cmp({
        body: "  count = 0;\n\n  increase() {\n    this.count++;\n  }\n  decrease() {\n    this.count--;\n  }\n  reset() {\n    this.count = 0;\n  }",
        template:
          '    <p id="count">Count: 0</p>\n    <button id="dec">-</button>\n    <button id="inc">+</button>\n    <button id="reset">Reset</button>',
      }),
    },
    visible: [
      scenario("It starts at zero", [], [{ selector: "#count", text: "Count: 0" }]),
      scenario(
        "Adding",
        [{ click: "#inc" }, { click: "#inc" }, { click: "#inc" }],
        [{ selector: "#count", text: "Count: 3" }],
      ),
    ],
    hidden: [
      scenario(
        "Taking away",
        [{ click: "#inc" }, { click: "#dec" }, { click: "#dec" }],
        [{ selector: "#count", text: "Count: -1" }],
      ),
      scenario(
        "Reset",
        [{ click: "#inc" }, { click: "#inc" }, { click: "#reset" }],
        [{ selector: "#count", text: "Count: 0" }],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        body: "  count = 0;\n\n  increase() {\n    this.count++;\n  }\n  decrease() {\n    this.count--;\n  }\n  reset() {\n    this.count = 0;\n  }",
        template:
          '    <p id="count">Count: {{ count }}</p>\n    <button id="dec" (click)="decrease()">-</button>\n    <button id="inc" (click)="increase()">+</button>\n    <button id="reset" (click)="reset()">Reset</button>',
      }),
    },
    hints: [
      '(click)="..." runs the code between the quotes when the button is clicked.',
      '<button id="inc" (click)="increase()">: call the method, with brackets.',
      "Show the number with {{ count }} in the paragraph.",
    ],
    mistakes: [
      'Writing (click)="increase" without the brackets',
      "Using onclick instead of (click)",
    ],
  },
  {
    id: "ng-1-hard",
    module: "ng-1",
    difficulty: "hard",
    title: "A level bar with bindings",
    text: [
      "The class has `level` (from 0 to 100, in steps of 10) and the methods `more()` and `less()`. Use **property, class and attribute bindings** so that the template follows the field:",
      '`<p id="level">` shows `Level: N%`; `<div id="bar">` has `[attr.aria-valuenow]="level"`, the class `full` when the level is 100 and the class `empty` when it is 0 (with `[class.full]` and `[class.empty]`). The button `#more` is `[disabled]` at 100, and `#less` at 0, and each calls its method.',
    ],
    starter: {
      "app.component.ts": cmp({
        body: "  level = 40;\n\n  more() {\n    this.level = Math.min(100, this.level + 10);\n  }\n  less() {\n    this.level = Math.max(0, this.level - 10);\n  }",
        template:
          '    <p id="level">Level: 40%</p>\n    <div id="bar" class="bar"></div>\n    <button id="less">Less</button>\n    <button id="more">More</button>',
      }),
    },
    visible: [
      scenario(
        "The start",
        [],
        [
          { selector: "#level", text: "Level: 40%" },
          { selector: "#bar", attr: ["aria-valuenow", "40"] },
          { selector: "#bar", hasClass: "bar" },
          { selector: "#more", disabled: false },
        ],
      ),
      scenario(
        "More",
        [{ click: "#more" }, { click: "#more" }],
        [
          { selector: "#level", text: "Level: 60%" },
          { selector: "#bar", attr: ["aria-valuenow", "60"] },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Full",
        Array.from({ length: 6 }, () => ({ click: "#more" })),
        [
          { selector: "#level", text: "Level: 100%" },
          { selector: "#bar", hasClass: "full" },
          { selector: "#more", disabled: true },
          { selector: "#bar", hasClass: "bar" },
        ],
      ),
      scenario(
        "Empty",
        Array.from({ length: 4 }, () => ({ click: "#less" })),
        [
          { selector: "#level", text: "Level: 0%" },
          { selector: "#bar", hasClass: "empty" },
          { selector: "#less", disabled: true },
          { selector: "#more", disabled: false },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        body: "  level = 40;\n\n  more() {\n    this.level = Math.min(100, this.level + 10);\n  }\n  less() {\n    this.level = Math.max(0, this.level - 10);\n  }",
        template:
          '    <p id="level">Level: {{ level }}%</p>\n    <div id="bar" class="bar" [attr.aria-valuenow]="level" [class.full]="level === 100" [class.empty]="level === 0"></div>\n    <button id="less" (click)="less()" [disabled]="level === 0">Less</button>\n    <button id="more" (click)="more()" [disabled]="level === 100">More</button>',
      }),
    },
    hints: [
      '[class.full]="level === 100" adds the class full only while the condition is true.',
      '[attr.aria-valuenow]="level" sets an HTML attribute; [disabled]="level === 0" sets the property.',
      'Keep class="bar" as it is: a [class.x] binding adds to it.',
    ],
    mistakes: [
      'Writing class="{{ ... }}" and losing the other classes',
      "Forgetting the (click) on the buttons",
    ],
  },

  /* ----------------------------------------------------------- 2: inputs, outputs and signals */
  {
    id: "ng-2-easy",
    module: "ng-2",
    difficulty: "easy",
    title: "A signal and a computed value",
    text: [
      'Make `count` a **signal** (starting at 0) and `double` a **computed** value (twice the count). `increase()` adds one with `update`, `decrease()` takes one away but never goes below 0, and `reset()` sets it to 0. The page shows `<p id="count">Count: N</p>` and `<p id="double">Double: N</p>`.',
      "Remember that a signal is read by calling it: `count()`.",
    ],
    starter: {
      "app.component.ts": cmp({
        body: "  count = 0;\n  double = 0;\n\n  increase() {}\n  decrease() {}\n  reset() {}",
        template:
          '    <p id="count">Count: {{ count }}</p>\n    <p id="double">Double: {{ double }}</p>\n    <button id="dec" (click)="decrease()">-</button>\n    <button id="inc" (click)="increase()">+</button>\n    <button id="reset" (click)="reset()">Reset</button>',
      }),
    },
    visible: [
      scenario(
        "The start",
        [],
        [
          { selector: "#count", text: "Count: 0" },
          { selector: "#double", text: "Double: 0" },
        ],
      ),
      scenario(
        "Adding",
        [{ click: "#inc" }, { click: "#inc" }, { click: "#inc" }],
        [
          { selector: "#count", text: "Count: 3" },
          { selector: "#double", text: "Double: 6" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Never below zero",
        [{ click: "#dec" }, { click: "#inc" }, { click: "#dec" }, { click: "#dec" }],
        [
          { selector: "#count", text: "Count: 0" },
          { selector: "#double", text: "Double: 0" },
        ],
      ),
      scenario(
        "Reset",
        [{ click: "#inc" }, { click: "#inc" }, { click: "#reset" }],
        [
          { selector: "#count", text: "Count: 0" },
          { selector: "#double", text: "Double: 0" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        core: ["signal", "computed"],
        body: "  count = signal(0);\n  double = computed(() => this.count() * 2);\n\n  increase() {\n    this.count.update((n) => n + 1);\n  }\n  decrease() {\n    this.count.update((n) => Math.max(0, n - 1));\n  }\n  reset() {\n    this.count.set(0);\n  }",
        template:
          '    <p id="count">Count: {{ count() }}</p>\n    <p id="double">Double: {{ double() }}</p>\n    <button id="dec" (click)="decrease()">-</button>\n    <button id="inc" (click)="increase()">+</button>\n    <button id="reset" (click)="reset()">Reset</button>',
      }),
    },
    hints: [
      "Import signal and computed from @angular/core. count = signal(0) holds the number.",
      "double = computed(() => this.count() * 2) follows count by itself.",
      "In the template, read both by calling them: {{ count() }} and {{ double() }}.",
    ],
    mistakes: [
      "Reading a signal without the brackets in the template",
      "Changing a signal with = instead of set or update",
    ],
  },
  {
    id: "ng-2-medium",
    module: "ng-2",
    difficulty: "medium",
    title: "A profile card with inputs",
    text: [
      '`ProfileCardComponent` is a child component. The parent (given) uses it twice: `<app-profile-card name="Asha" role="Mentor" />` and `<app-profile-card [name]="second" />`.',
      'Give the card two **inputs**: `name` (required) and `role` (it is `Student` when the parent does not say). Its template is `<article class="card"><h2>NAME</h2><p class="role">ROLE</p></article>`. Use the `input()` functions.',
    ],
    starter: {
      "app.component.ts": cmp({
        lines: ['import { ProfileCardComponent } from "./profile-card.component";'],
        imports: ["ProfileCardComponent"],
        body: '  second = "Ravi";',
        template:
          '    <app-profile-card name="Asha" role="Mentor" />\n    <app-profile-card [name]="second" />',
      }),
      "profile-card.component.ts": card(
        '  name = "";\n  role = "";',
        '    <article class="card">\n      <h2>{{ name }}</h2>\n      <p class="role">{{ role }}</p>\n    </article>',
      ),
    },
    visible: [
      scenario(
        "Two cards",
        [],
        [
          { selector: ".card", count: 2 },
          { selector: "h2", text: "Asha" },
        ],
      ),
      scenario(
        "The first card",
        [],
        [
          { selector: "app-profile-card:nth-of-type(1) h2", text: "Asha" },
          { selector: "app-profile-card:nth-of-type(1) .role", text: "Mentor" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "The second card, and the default role",
        [],
        [
          { selector: "app-profile-card:nth-of-type(2) h2", text: "Ravi" },
          { selector: "app-profile-card:nth-of-type(2) .role", text: "Student" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        lines: ['import { ProfileCardComponent } from "./profile-card.component";'],
        imports: ["ProfileCardComponent"],
        body: '  second = "Ravi";',
        template:
          '    <app-profile-card name="Asha" role="Mentor" />\n    <app-profile-card [name]="second" />',
      }),
      "profile-card.component.ts": card(
        '  name = input.required<string>();\n  role = input("Student");',
        '    <article class="card">\n      <h2>{{ name() }}</h2>\n      <p class="role">{{ role() }}</p>\n    </article>',
        ["input"],
      ),
    },
    hints: [
      'An input is declared with input(). input("Student") has a default; input.required<string>() has none.',
      "Import input from @angular/core, and read the inputs as functions in the template: {{ name() }}.",
      'Plain fields are not inputs: that is why the parent\'s name="Asha" is refused.',
    ],
    mistakes: [
      "Leaving name and role as plain fields",
      "Forgetting the brackets when reading an input",
    ],
  },
  {
    id: "ng-2-hard",
    module: "ng-2",
    difficulty: "hard",
    title: "Star rating: inputs in, an output out",
    text: [
      'Write `StarsComponent`. It has the inputs `value` (default 0) and `max` (default 5) and the **output** `rated`. It draws one `<button class="star">` for each number from 1 to `max`, with the class `on` for the numbers up to `value`. Clicking a star **emits** its number.',
      "The parent (given) keeps `rating` and shows `Rating: N`. Build the list of numbers with a `computed` and draw it with `@for (n of numbers(); track n)`.",
    ],
    starter: {
      "app.component.ts": cmp({
        lines: ['import { StarsComponent } from "./stars.component";'],
        imports: ["StarsComponent"],
        body: "  rating = 0;",
        template:
          '    <app-stars [value]="rating" [max]="5" (rated)="rating = $event" />\n    <p id="rating">Rating: {{ rating }}</p>',
      }),
      "stars.component.ts": cmp({
        name: "StarsComponent",
        selector: "app-stars",
        template: "    <!-- one button for each number from 1 to max -->",
      }),
    },
    visible: [
      scenario(
        "Five stars",
        [],
        [
          { selector: ".star", count: 5 },
          { selector: ".on", count: 0 },
          { selector: "#rating", text: "Rating: 0" },
        ],
      ),
      scenario(
        "Rating three",
        [{ click: ".star:nth-of-type(3)" }],
        [
          { selector: "#rating", text: "Rating: 3" },
          { selector: ".on", count: 3 },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Changing the rating",
        [{ click: ".star:nth-of-type(5)" }, { click: ".star:nth-of-type(2)" }],
        [
          { selector: "#rating", text: "Rating: 2" },
          { selector: ".on", count: 2 },
        ],
      ),
      scenario("The numbers are the labels", [], [{ selector: ".star:nth-of-type(4)", text: "4" }]),
    ],
    solution: {
      "app.component.ts": cmp({
        lines: ['import { StarsComponent } from "./stars.component";'],
        imports: ["StarsComponent"],
        body: "  rating = 0;",
        template:
          '    <app-stars [value]="rating" [max]="5" (rated)="rating = $event" />\n    <p id="rating">Rating: {{ rating }}</p>',
      }),
      "stars.component.ts": cmp({
        name: "StarsComponent",
        selector: "app-stars",
        core: ["input", "output", "computed"],
        body: "  value = input(0);\n  max = input(5);\n  rated = output<number>();\n  numbers = computed(() => Array.from({ length: this.max() }, (_, i) => i + 1));",
        template:
          '    @for (n of numbers(); track n) {\n      <button class="star" [class.on]="n <= value()" (click)="rated.emit(n)">{{ n }}</button>\n    }',
      }),
    },
    hints: [
      "Declare value = input(0), max = input(5) and rated = output<number>().",
      "numbers = computed(() => Array.from({ length: this.max() }, (_, i) => i + 1)) gives [1, 2, 3, 4, 5].",
      'In the button: [class.on]="n <= value()" and (click)="rated.emit(n)".',
    ],
    mistakes: [
      "Changing the input value inside the child (inputs are read only)",
      "Forgetting track in @for",
    ],
  },

  /* ------------------------------------------------------------------------ 3: control flow */
  {
    id: "ng-3-easy",
    module: "ng-3",
    difficulty: "easy",
    title: "Show one thing or the other",
    text: [
      'The class has `loggedIn`. Use `@if` and `@else` so that, when it is `false`, the page shows `<p id="guest">Please log in</p>` and `<button id="login">Log in</button>`; and when it is `true`, `<p id="welcome">Welcome back</p>` and `<button id="logout">Log out</button>`. The buttons change the field (already written as `(click)` handlers).',
    ],
    starter: {
      "app.component.ts": cmp({
        body: "  loggedIn = false;",
        template:
          '    <p id="guest">Please log in</p>\n    <p id="welcome">Welcome back</p>\n    <button id="login" (click)="loggedIn = true">Log in</button>\n    <button id="logout" (click)="loggedIn = false">Log out</button>',
      }),
    },
    visible: [
      scenario(
        "Logged out",
        [],
        [
          { selector: "#guest", exists: true },
          { selector: "#welcome", exists: false },
          { selector: "#login", exists: true },
          { selector: "#logout", exists: false },
        ],
      ),
      scenario(
        "Logging in",
        [{ click: "#login" }],
        [
          { selector: "#welcome", text: "Welcome back" },
          { selector: "#guest", exists: false },
          { selector: "#logout", exists: true },
          { selector: "#login", exists: false },
        ],
      ),
    ],
    hidden: [
      scenario(
        "And out again",
        [{ click: "#login" }, { click: "#logout" }],
        [
          { selector: "#guest", text: "Please log in" },
          { selector: "#welcome", exists: false },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        body: "  loggedIn = false;",
        template:
          '    @if (loggedIn) {\n      <p id="welcome">Welcome back</p>\n      <button id="logout" (click)="loggedIn = false">Log out</button>\n    } @else {\n      <p id="guest">Please log in</p>\n      <button id="login" (click)="loggedIn = true">Log in</button>\n    }',
      }),
    },
    hints: [
      "@if (condition) { ... } @else { ... } shows only one of the two blocks.",
      "The condition is the field: @if (loggedIn) { ... }.",
      "Put the paragraph and the button of each case together in its own block.",
    ],
    mistakes: [
      "Hiding with CSS instead of @if (the element should not exist)",
      "Writing the condition without brackets",
    ],
  },
  {
    id: "ng-3-medium",
    module: "ng-3",
    difficulty: "medium",
    title: "A list with an empty state",
    text: [
      'The class has `courses` (empty at first), `add()` (adds `Course 1`, `Course 2`... one at a time) and `clear()`. Draw the courses as `<li>` items with `@for` (track the `id`). When there are none, show `@empty` with `<p id="empty">No courses yet</p>`. `<p id="count">` says `N courses`.',
    ],
    starter: {
      "app.component.ts": cmp({
        body: "  courses: { id: number; title: string }[] = [];\n  private next = 1;\n\n  add() {\n    this.courses.push({ id: this.next, title: `Course ${this.next}` });\n    this.next++;\n  }\n  clear() {\n    this.courses = [];\n  }",
        template:
          '    <button id="add" (click)="add()">Add</button>\n    <button id="clear" (click)="clear()">Clear</button>\n    <p id="count">0 courses</p>\n    <ul></ul>',
      }),
    },
    visible: [
      scenario(
        "Empty at first",
        [],
        [
          { selector: "#empty", text: "No courses yet" },
          { selector: "li", count: 0 },
          { selector: "#count", text: "0 courses" },
        ],
      ),
      scenario(
        "Adding two",
        [{ click: "#add" }, { click: "#add" }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(2)", text: "Course 2" },
          { selector: "#empty", exists: false },
          { selector: "#count", text: "2 courses" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Clearing",
        [{ click: "#add" }, { click: "#clear" }],
        [
          { selector: "li", count: 0 },
          { selector: "#empty", exists: true },
          { selector: "#count", text: "0 courses" },
        ],
      ),
      scenario(
        "Adding again",
        [{ click: "#add" }, { click: "#clear" }, { click: "#add" }],
        [
          { selector: "li", text: "Course 2" },
          { selector: "li", count: 1 },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        body: "  courses: { id: number; title: string }[] = [];\n  private next = 1;\n\n  add() {\n    this.courses.push({ id: this.next, title: `Course ${this.next}` });\n    this.next++;\n  }\n  clear() {\n    this.courses = [];\n  }",
        template:
          '    <button id="add" (click)="add()">Add</button>\n    <button id="clear" (click)="clear()">Clear</button>\n    <p id="count">{{ courses.length }} courses</p>\n    <ul>\n      @for (c of courses; track c.id) {\n        <li>{{ c.title }}</li>\n      } @empty {\n        <p id="empty">No courses yet</p>\n      }\n    </ul>',
      }),
    },
    hints: [
      "@for (c of courses; track c.id) { <li>{{ c.title }}</li> } draws one li for each course.",
      "@empty { ... } goes right after the @for block and shows when the list has no items.",
      "{{ courses.length }} gives the number for the count paragraph.",
    ],
    mistakes: ["Leaving out track", "Putting @empty inside the @for block"],
  },
  {
    id: "ng-3-hard",
    module: "ng-3",
    difficulty: "hard",
    title: "A filtered to-do list",
    text: [
      "The class has `todos`, `filter` (`all`, `open` or `done`), `visible()` (the todos to show), `left()` (how many are not done) and `toggle(todo)`. Write the template:",
      'Three buttons `#all`, `#open` and `#done` set `filter`; the one that is chosen has the class `active`. The visible todos are `<li>` items (class `done` when finished; clicking one calls `toggle`). `<p id="left">` says `N left`. And `<p id="summary">` uses `@switch (filter)`: `Showing everything`, `Showing open items` or (the default) `Showing finished items`.',
    ],
    starter: {
      "app.component.ts": cmp({
        body: '  todos = [\n    { id: 1, text: "Read", done: true },\n    { id: 2, text: "Write", done: false },\n    { id: 3, text: "Test", done: false },\n  ];\n  filter: "all" | "open" | "done" = "all";\n\n  visible() {\n    if (this.filter === "open") return this.todos.filter((t) => !t.done);\n    if (this.filter === "done") return this.todos.filter((t) => t.done);\n    return this.todos;\n  }\n  left() {\n    return this.todos.filter((t) => !t.done).length;\n  }\n  toggle(todo: { done: boolean }) {\n    todo.done = !todo.done;\n  }',
        template: "    <!-- the buttons, the list, the count and the summary -->",
      }),
    },
    visible: [
      scenario(
        "Everything at first",
        [],
        [
          { selector: "li", count: 3 },
          { selector: "#all", hasClass: "active" },
          { selector: "#left", text: "2 left" },
          { selector: "#summary", text: "Showing everything" },
          { selector: "li:nth-of-type(1)", hasClass: "done" },
        ],
      ),
      scenario(
        "Open items",
        [{ click: "#open" }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1)", text: "Write" },
          { selector: "#open", hasClass: "active" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Finished items",
        [{ click: "#done" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Read" },
          { selector: "#summary", text: "Showing finished items" },
          { selector: ".active", count: 1 },
        ],
      ),
      scenario(
        "Open summary",
        [{ click: "#open" }],
        [{ selector: "#summary", text: "Showing open items" }],
      ),
      scenario(
        "Finishing one",
        [{ click: "li:nth-of-type(2)" }],
        [
          { selector: "#left", text: "1 left" },
          { selector: "li:nth-of-type(2)", hasClass: "done" },
        ],
      ),
      scenario(
        "The open list shrinks",
        [{ click: "#open" }, { click: "li:nth-of-type(1)" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Test" },
          { selector: "#left", text: "1 left" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        body: '  todos = [\n    { id: 1, text: "Read", done: true },\n    { id: 2, text: "Write", done: false },\n    { id: 3, text: "Test", done: false },\n  ];\n  filter: "all" | "open" | "done" = "all";\n\n  visible() {\n    if (this.filter === "open") return this.todos.filter((t) => !t.done);\n    if (this.filter === "done") return this.todos.filter((t) => t.done);\n    return this.todos;\n  }\n  left() {\n    return this.todos.filter((t) => !t.done).length;\n  }\n  toggle(todo: { done: boolean }) {\n    todo.done = !todo.done;\n  }',
        template:
          '    <button id="all" [class.active]="filter === \'all\'" (click)="filter = \'all\'">All</button>\n    <button id="open" [class.active]="filter === \'open\'" (click)="filter = \'open\'">Open</button>\n    <button id="done" [class.active]="filter === \'done\'" (click)="filter = \'done\'">Done</button>\n    <ul>\n      @for (t of visible(); track t.id) {\n        <li [class.done]="t.done" (click)="toggle(t)">{{ t.text }}</li>\n      }\n    </ul>\n    <p id="left">{{ left() }} left</p>\n    <p id="summary">\n      @switch (filter) {\n        @case (\'all\') { Showing everything }\n        @case (\'open\') { Showing open items }\n        @default { Showing finished items }\n      }\n    </p>',
      }),
    },
    hints: [
      "[class.active]=\"filter === 'all'\" and (click)=\"filter = 'all'\" on each button.",
      "@for (t of visible(); track t.id) { <li ...>{{ t.text }}</li> }: call the method to get the list.",
      "@switch (filter) { @case ('all') { ... } @case ('open') { ... } @default { ... } }.",
    ],
    mistakes: [
      "Forgetting the brackets when calling visible()",
      "Using the text as the track value (two todos can have the same text)",
    ],
  },

  /* ------------------------------------------------------------------------ level test */
  {
    id: "ng-ft-1",
    module: "ng-test",
    difficulty: "easy",
    title: "A name badge",
    text: [
      'The class has `first` and `last`. Show `<h1 id="name">FIRST LAST</h1>` and `<p id="letters">N letters</p>` (the number of letters in both names together), with interpolation. The button `#swap` (given) swaps the two names.',
    ],
    starter: {
      "app.component.ts": cmp({
        body: '  first = "Asha";\n  last = "Rao";\n  swap() {\n    [this.first, this.last] = [this.last, this.first];\n  }',
        template:
          '    <h1 id="name"></h1>\n    <p id="letters"></p>\n    <button id="swap" (click)="swap()">Swap</button>',
      }),
    },
    visible: [
      scenario(
        "The badge",
        [],
        [
          { selector: "#name", text: "Asha Rao" },
          { selector: "#letters", text: "7 letters" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Swapped",
        [{ click: "#swap" }],
        [
          { selector: "#name", text: "Rao Asha" },
          { selector: "#letters", text: "7 letters" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        body: '  first = "Asha";\n  last = "Rao";\n  swap() {\n    [this.first, this.last] = [this.last, this.first];\n  }',
        template:
          '    <h1 id="name">{{ first }} {{ last }}</h1>\n    <p id="letters">{{ (first + last).length }} letters</p>\n    <button id="swap" (click)="swap()">Swap</button>',
      }),
    },
    hints: NONE,
    mistakes: ["Counting the space"],
  },
  {
    id: "ng-ft-2",
    module: "ng-test",
    difficulty: "easy",
    title: "Even or odd",
    text: [
      'Make `n` a signal starting at 0. `#next` adds one. `<p id="n">N</p>` shows the number, and `<p id="kind">` says `even` or `odd` (use a `computed` called `kind`).',
    ],
    starter: {
      "app.component.ts": cmp({
        body: "  n = 0;\n  kind = 'even';\n  next() {}",
        template:
          '    <p id="n">{{ n }}</p>\n    <p id="kind">{{ kind }}</p>\n    <button id="next" (click)="next()">Next</button>',
      }),
    },
    visible: [
      scenario(
        "Zero",
        [],
        [
          { selector: "#n", text: "0" },
          { selector: "#kind", text: "even" },
        ],
      ),
      scenario(
        "One",
        [{ click: "#next" }],
        [
          { selector: "#n", text: "1" },
          { selector: "#kind", text: "odd" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Four",
        Array.from({ length: 4 }, () => ({ click: "#next" })),
        [
          { selector: "#n", text: "4" },
          { selector: "#kind", text: "even" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        core: ["signal", "computed"],
        body: "  n = signal(0);\n  kind = computed(() => (this.n() % 2 === 0 ? 'even' : 'odd'));\n  next() {\n    this.n.update((v) => v + 1);\n  }",
        template:
          '    <p id="n">{{ n() }}</p>\n    <p id="kind">{{ kind() }}</p>\n    <button id="next" (click)="next()">Next</button>',
      }),
    },
    hints: NONE,
    mistakes: ["Reading n without the brackets"],
  },
  {
    id: "ng-ft-3",
    module: "ng-test",
    difficulty: "medium",
    title: "A price tag",
    text: [
      'Write `PriceTagComponent` (selector `app-price-tag`) with the input `amount` (required). It shows `<span class="price">Rs. AMOUNT</span>`, and the span also has the class `high` when the amount is above 1000.',
    ],
    starter: {
      "app.component.ts": cmp({
        lines: ['import { PriceTagComponent } from "./price-tag.component";'],
        imports: ["PriceTagComponent"],
        template: '    <app-price-tag [amount]="250" />\n    <app-price-tag [amount]="1500" />',
      }),
      "price-tag.component.ts": cmp({
        name: "PriceTagComponent",
        selector: "app-price-tag",
        template: "",
      }),
    },
    visible: [
      scenario(
        "The prices",
        [],
        [
          { selector: ".price", count: 2 },
          { selector: "app-price-tag:nth-of-type(1) .price", text: "Rs. 250" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "The high one",
        [],
        [
          { selector: "app-price-tag:nth-of-type(2) .price", hasClass: "high" },
          { selector: "app-price-tag:nth-of-type(1) .price", text: "Rs. 250" },
          { selector: ".high", count: 1 },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        lines: ['import { PriceTagComponent } from "./price-tag.component";'],
        imports: ["PriceTagComponent"],
        template: '    <app-price-tag [amount]="250" />\n    <app-price-tag [amount]="1500" />',
      }),
      "price-tag.component.ts": cmp({
        name: "PriceTagComponent",
        selector: "app-price-tag",
        core: ["input"],
        body: "  amount = input.required<number>();",
        template:
          '    <span class="price" [class.high]="amount() > 1000">Rs. {{ amount() }}</span>',
      }),
    },
    hints: NONE,
    mistakes: ["A plain field instead of input()"],
  },
  {
    id: "ng-ft-4",
    module: "ng-test",
    difficulty: "medium",
    title: "A grade",
    text: [
      '`marks` is a signal (55). `#up` adds 10 and `#down` takes 10 away (between 0 and 100). `<p id="grade">` says `Distinction` (75 or more), `Pass` (35 or more) or `Fail`. Use `@if`, `@else if` and `@else`. `<p id="marks">` shows the marks.',
    ],
    starter: {
      "app.component.ts": cmp({
        core: ["signal"],
        body: "  marks = signal(55);\n  up() {\n    this.marks.update((m) => Math.min(100, m + 10));\n  }\n  down() {\n    this.marks.update((m) => Math.max(0, m - 10));\n  }",
        template:
          '    <p id="marks">{{ marks() }}</p>\n    <button id="up" (click)="up()">+10</button>\n    <button id="down" (click)="down()">-10</button>',
      }),
    },
    visible: [
      scenario(
        "A pass",
        [],
        [
          { selector: "#grade", text: "Pass" },
          { selector: "#marks", text: "55" },
        ],
      ),
      scenario(
        "A distinction",
        [{ click: "#up" }, { click: "#up" }],
        [{ selector: "#grade", text: "Distinction" }],
      ),
    ],
    hidden: [
      scenario(
        "A real fail",
        [{ click: "#down" }, { click: "#down" }, { click: "#down" }],
        [{ selector: "#grade", text: "Fail" }],
      ),
      scenario(
        "The edge of a distinction",
        [{ click: "#up" }],
        [
          { selector: "#grade", text: "Pass" },
          { selector: "#marks", text: "65" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        core: ["signal"],
        body: "  marks = signal(55);\n  up() {\n    this.marks.update((m) => Math.min(100, m + 10));\n  }\n  down() {\n    this.marks.update((m) => Math.max(0, m - 10));\n  }",
        template:
          '    <p id="marks">{{ marks() }}</p>\n    @if (marks() >= 75) {\n      <p id="grade">Distinction</p>\n    } @else if (marks() >= 35) {\n      <p id="grade">Pass</p>\n    } @else {\n      <p id="grade">Fail</p>\n    }\n    <button id="up" (click)="up()">+10</button>\n    <button id="down" (click)="down()">-10</button>',
      }),
    },
    hints: NONE,
    mistakes: ["Checking 35 before 75"],
  },
  {
    id: "ng-ft-5",
    module: "ng-test",
    difficulty: "medium",
    title: "A numbered list",
    text: [
      '`names` is a list (empty at first) and `#add` (given) adds the next name from a fixed list. Draw `<li>` items that say `1. NAME`, `2. NAME`... using `$index` (written `let i = $index` in the `@for`), and `<p id="none">No names</p>` in `@empty`.',
    ],
    starter: {
      "app.component.ts": cmp({
        body: '  all = ["Asha", "Ravi", "Bina"];\n  names: string[] = [];\n  add() {\n    if (this.names.length < this.all.length) this.names.push(this.all[this.names.length] as string);\n  }',
        template: '    <button id="add" (click)="add()">Add</button>\n    <ul></ul>',
      }),
    },
    visible: [
      scenario(
        "Empty",
        [],
        [
          { selector: "#none", text: "No names" },
          { selector: "li", count: 0 },
        ],
      ),
      scenario(
        "Two names",
        [{ click: "#add" }, { click: "#add" }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1)", text: "1. Asha" },
          { selector: "li:nth-of-type(2)", text: "2. Ravi" },
          { selector: "#none", exists: false },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Three names",
        [{ click: "#add" }, { click: "#add" }, { click: "#add" }, { click: "#add" }],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(3)", text: "3. Bina" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        body: '  all = ["Asha", "Ravi", "Bina"];\n  names: string[] = [];\n  add() {\n    if (this.names.length < this.all.length) this.names.push(this.all[this.names.length] as string);\n  }',
        template:
          '    <button id="add" (click)="add()">Add</button>\n    <ul>\n      @for (n of names; track n; let i = $index) {\n        <li>{{ i + 1 }}. {{ n }}</li>\n      } @empty {\n        <p id="none">No names</p>\n      }\n    </ul>',
      }),
    },
    hints: NONE,
    mistakes: ["Starting at 0"],
  },
  {
    id: "ng-ft-6",
    module: "ng-test",
    difficulty: "hard",
    title: "A switch that tells its parent",
    text: [
      'Write `SwitchComponent` (selector `app-switch`): one `<button class="switch">` that says `On` or `Off` (it starts off) and the class `on` while on. Each click flips it and **emits** the new state through the output `changed` (a boolean). The parent (given) counts the changes: `Changed N times`, and shows the last state `Last: on|off`.',
    ],
    starter: {
      "app.component.ts": cmp({
        lines: ['import { SwitchComponent } from "./switch.component";'],
        imports: ["SwitchComponent"],
        body: '  times = 0;\n  last = "none";\n  changed(state: boolean) {\n    this.times++;\n    this.last = state ? "on" : "off";\n  }',
        template:
          '    <app-switch (changed)="changed($event)" />\n    <p id="times">Changed {{ times }} times</p>\n    <p id="last">Last: {{ last }}</p>',
      }),
      "switch.component.ts": cmp({ name: "SwitchComponent", selector: "app-switch", template: "" }),
    },
    visible: [
      scenario(
        "Off",
        [],
        [
          { selector: ".switch", text: "Off" },
          { selector: "#times", text: "Changed 0 times" },
          { selector: "#last", text: "Last: none" },
        ],
      ),
      scenario(
        "On",
        [{ click: ".switch" }],
        [
          { selector: ".switch", text: "On" },
          { selector: ".switch", hasClass: "on" },
          { selector: "#times", text: "Changed 1 times" },
          { selector: "#last", text: "Last: on" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Off again",
        [{ click: ".switch" }, { click: ".switch" }],
        [
          { selector: ".switch", text: "Off" },
          { selector: ".on", count: 0 },
          { selector: "#last", text: "Last: off" },
          { selector: "#times", text: "Changed 2 times" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        lines: ['import { SwitchComponent } from "./switch.component";'],
        imports: ["SwitchComponent"],
        body: '  times = 0;\n  last = "none";\n  changed(state: boolean) {\n    this.times++;\n    this.last = state ? "on" : "off";\n  }',
        template:
          '    <app-switch (changed)="changed($event)" />\n    <p id="times">Changed {{ times }} times</p>\n    <p id="last">Last: {{ last }}</p>',
      }),
      "switch.component.ts": cmp({
        name: "SwitchComponent",
        selector: "app-switch",
        core: ["signal", "output"],
        body: "  on = signal(false);\n  changed = output<boolean>();\n  flip() {\n    this.on.update((v) => !v);\n    this.changed.emit(this.on());\n  }",
        template:
          '    <button class="switch" [class.on]="on()" (click)="flip()">{{ on() ? "On" : "Off" }}</button>',
      }),
    },
    hints: NONE,
    mistakes: ["Emitting the old state"],
  },
];
