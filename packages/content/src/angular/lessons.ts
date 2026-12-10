import type { Lesson } from "@witness/shared";
import { list, p, tip, warn } from "../helpers.js";
import { cmp, file, lesson, tpl, ts } from "./kit.js";

/** Angular: nine modules, two lessons each. Every lesson ends with a component to run and two questions. */
export const angularLessons: Lesson[] = [
  /* ------------------------------------------------------- 1: components and templates */
  lesson(
    "ng-1-1",
    "A component is a class and a template",
    10,
    [
      p(
        "**Angular** builds a page from **components**. A component is a TypeScript class that holds the data, plus a **template**: the HTML that shows it. A decorator, `@Component`, ties the two together and gives the component a name to use in HTML, its `selector`.",
      ),
      file(
        "app.component.ts",
        `import { Component } from "@angular/core";

@Component({
  selector: "app-root",
  template: \`
    <h1>Hello, {{ name }}</h1>
  \`,
})
export class AppComponent {
  name = "Asha";
}`,
      ),
      p(
        "The double curly braces are **interpolation**: Angular reads the field from the class and puts its value in the page. Whenever the field changes, the page follows.",
      ),
      list([
        "`selector` is the HTML tag of the component (`<app-root>`). Teams start every selector with a prefix such as `app-`.",
        "`template` is the HTML. For longer ones, `templateUrl` points to an `.html` file.",
        "The class `export`s its name so that other files can import it.",
      ]),
      tip(
        "Between the braces you can write small expressions: `{{ price * 2 }}` or `{{ name.toUpperCase() }}`.",
      ),
    ],
    {
      code: cmp({
        body: '  name = "Asha";\n  course = "Angular";',
        template: "    <h1>Hello, {{ name }}</h1>\n    <p>You are learning {{ course }}.</p>",
      }),
      prompt:
        "Change the two fields in the class and watch the page follow. Then add a third field.",
    },
    [
      [
        "What does `{{ name }}` do in a template?",
        [
          "Declares a variable",
          "Shows the value of the field `name` of the class",
          "Starts a loop",
          "Calls a server",
        ],
        1,
        "Interpolation reads the class field and shows it.",
      ],
      [
        "What does the `selector` of a component say?",
        [
          "The file name",
          "The HTML tag that uses the component",
          "The CSS colour",
          "The route address",
        ],
        1,
        "`app-root` means you write <app-root> to use it.",
      ],
    ],
  ),
  lesson(
    "ng-1-2",
    "Bindings: properties, events and classes",
    12,
    [
      p(
        "A template talks to its class in two directions. Data goes **out** to the page with square brackets, and events come **in** from the page with round brackets.",
      ),
      tpl(`<img [src]="photo" [alt]="name" />
<button (click)="more()" [disabled]="level >= 100">More</button>
<div [class.full]="level === 100" [style.width.%]="level"></div>
<p [attr.aria-label]="name">{{ name }}</p>`),
      list([
        '`[prop]="expr"` sets a **property** of the element from an expression.',
        '`(event)="statement"` runs code when the event happens. `$event` is the event itself.',
        '`[class.name]="condition"` adds one class only while the condition is true, and keeps the others.',
        "`[attr.name]` sets an HTML **attribute** (for the ones with no property, such as `aria-*`).",
      ]),
      warn('`(click)="more"` only names the method. Call it: `(click)="more()"`.'),
    ],
    {
      code: cmp({
        body: "  level = 40;\n  more() {\n    this.level = Math.min(100, this.level + 10);\n  }\n  less() {\n    this.level = Math.max(0, this.level - 10);\n  }",
        template:
          '    <p>Level: {{ level }}%</p>\n    <div class="bar" [style.width.%]="level" [class.full]="level === 100"></div>\n    <button (click)="less()" [disabled]="level === 0">Less</button>\n    <button (click)="more()" [disabled]="level === 100">More</button>',
      }),
      prompt: "Click until the bar is full. Which button is then disabled, and why?",
    },
    [
      [
        "Which binding sets the `disabled` property of a button from a condition?",
        ['(disabled)="x"', '[disabled]="x"', 'disabled="{{x}}"', "{disabled}"],
        1,
        "Square brackets send a value to the element.",
      ],
      [
        "How do you run `save()` when a button is clicked?",
        ['[click]="save()"', 'onclick="save()"', '(click)="save()"', '{click}="save"'],
        2,
        "Round brackets listen to events.",
      ],
    ],
  ),

  /* ------------------------------------------------------- 2: inputs, outputs and signals */
  lesson(
    "ng-2-1",
    "Signals: values that tell the page",
    12,
    [
      p(
        "A plain field works, but Angular has to check the whole page to learn that it changed. A **signal** is a value that **announces** its changes, so only what reads it is updated. It is the modern way to hold state in Angular.",
      ),
      ts(`import { signal, computed } from "@angular/core";

count = signal(0);                          // create
double = computed(() => this.count() * 2);  // follows count by itself

this.count.set(5);                          // replace
this.count.update((n) => n + 1);            // from the old value`),
      list([
        "**Read** a signal by calling it: `count()`, in the class and in the template (`{{ count() }}`).",
        "**Write** with `set(value)` or `update(fn)`. Never `count = 5`: that throws the signal away.",
        "`computed(() => ...)` is read only, is worked out when it is first asked, and remembers the result until a signal it read changes.",
        "`effect(() => ...)` runs code each time the signals it read change, for side effects such as logging.",
      ]),
      tip("Change arrays and objects by making a new one: `update((list) => [...list, item])`."),
    ],
    {
      code: cmp({
        core: ["signal", "computed"],
        body: "  count = signal(0);\n  double = computed(() => this.count() * 2);\n\n  up() {\n    this.count.update((n) => n + 1);\n  }",
        template:
          '    <p>Count: {{ count() }}</p>\n    <p>Double: {{ double() }}</p>\n    <button (click)="up()">Add one</button>',
      }),
      prompt: "Add a computed called `isEven` that is true when the count is even, and show it.",
    },
    [
      [
        "How do you read the signal `count` in a template?",
        ["{{ count }}", "{{ count() }}", "{{ count.value }}", "{{ get(count) }}"],
        1,
        "A signal is a function: you call it to read it.",
      ],
      [
        "What is a `computed`?",
        [
          "A signal you write with `set`",
          "A value worked out from other signals that stays up to date",
          "A pipe",
          "A service",
        ],
        1,
        "It follows the signals it reads.",
      ],
    ],
  ),
  lesson(
    "ng-2-2",
    "Inputs and outputs: talking between components",
    12,
    [
      p(
        "Components are used inside other components. The parent gives data to the child through **inputs**, and the child tells the parent what happened through **outputs**.",
      ),
      file(
        "price-tag.component.ts",
        `import { Component, input, output } from "@angular/core";

@Component({
  selector: "app-price-tag",
  template: \`
    <span>Rs. {{ amount() }}</span>
    <button (click)="picked.emit(amount())">Pick</button>
  \`,
})
export class PriceTagComponent {
  amount = input.required<number>();   // the parent must give it
  label = input("Price");              // optional, with a default
  picked = output<number>();           // an event
}`,
      ),
      tpl(`<app-price-tag [amount]="250" label="Fee" (picked)="chosen = $event" />`),
      list([
        "An input is read like a signal: `amount()`. It is read only inside the child.",
        "`input.required<T>()` fails the build if the parent forgets it; `input(default)` is optional.",
        "`output<T>()` makes an event; `emit(value)` sends it, and the parent receives it as `$event`.",
        "To use a component, add its class to the `imports` of the component that uses it.",
      ]),
    ],
    {
      code: cmp({
        core: ["signal"],
        body: "  total = signal(0);",
        template:
          '    <p>Total: {{ total() }}</p>\n    <button (click)="total.update((n) => n + 10)">Add ten</button>',
      }),
      prompt:
        "A single file here, so no child yet: add a second button that subtracts ten, but never below 0.",
    },
    [
      [
        "How does a parent give a child the value 5 for the input `n`?",
        ['<app-x (n)="5" />', '<app-x [n]="5" />', "<app-x n=5 />", "<app-x #n=5 />"],
        1,
        "Square brackets bind an expression to an input.",
      ],
      [
        "How does a child tell its parent that something happened?",
        [
          "By changing an input",
          "With an `output` and `emit`",
          "With a signal in the parent",
          "It cannot",
        ],
        1,
        "Outputs are the events of a component.",
      ],
    ],
  ),

  /* --------------------------------------------------------------------- 3: control flow */
  lesson(
    "ng-3-1",
    "@if and @else: showing things sometimes",
    10,
    [
      p(
        "Angular's template has its own **control flow**, written with `@`. `@if` puts a part of the page in only when its condition is true. When it is false the elements **do not exist** at all, which is different from hiding them with CSS.",
      ),
      tpl(`@if (user) {
  <p>Welcome, {{ user.name }}</p>
} @else if (loading) {
  <p>Loading...</p>
} @else {
  <button (click)="login()">Log in</button>
}`),
      tpl(`@switch (status) {
  @case ("paid") { <p>Thank you</p> }
  @case ("late") { <p>Please pay</p> }
  @default { <p>Unknown</p> }
}`),
      tip(
        "`@if (items(); as list) { ... }` also saves the value in `list`, which is handy with the `async` pipe.",
      ),
      p(
        "Older code uses `*ngIf` and `*ngSwitch`. They still work, and you will meet them, but new code uses `@if` and `@switch`.",
      ),
    ],
    {
      code: cmp({
        core: ["signal"],
        body: "  loggedIn = signal(false);",
        template:
          '    @if (loggedIn()) {\n      <p>Welcome back</p>\n      <button (click)="loggedIn.set(false)">Log out</button>\n    } @else {\n      <p>Please log in</p>\n      <button (click)="loggedIn.set(true)">Log in</button>\n    }',
      }),
      prompt: "Add a third state: a `@switch` over a `status` signal with three cases.",
    },
    [
      [
        "What happens to the elements of an `@if` block whose condition is false?",
        [
          "They are hidden with CSS",
          "They are not created at all",
          "They are greyed out",
          "They stay but are empty",
        ],
        1,
        "The block is not in the page.",
      ],
      [
        "Which block shows the last choice when no `@case` matches?",
        ["@else", "@empty", "@default", "@other"],
        2,
        "@default ends a @switch.",
      ],
    ],
  ),
  lesson(
    "ng-3-2",
    "@for: lists, and why `track` matters",
    12,
    [
      p(
        "`@for` repeats a part of the template for each item of a list. It has two things plain loops do not: a required `track` and an `@empty` block.",
      ),
      tpl(`<ul>
  @for (course of courses(); track course.id; let i = $index) {
    <li>{{ i + 1 }}. {{ course.title }}</li>
  } @empty {
    <li>No courses yet</li>
  }
</ul>`),
      list([
        "`track course.id` tells Angular **which item is which**. When the list changes it moves existing elements instead of building them all again, so typed text and focus stay where they were.",
        "Track a **unique, stable** value, such as an id. `track $index` is fine only for lists that never reorder.",
        "`@empty { ... }` shows when the list has no items.",
        "Inside the loop you also have `$index`, `$first`, `$last`, `$even`, `$odd` and `$count`.",
      ]),
      warn(
        "`@for` without `track` is a compile error (NG5002). It is a feature: it stops slow, flickering lists.",
      ),
    ],
    {
      code: cmp({
        core: ["signal"],
        body: '  courses = signal([\n    { id: 1, title: "Python" },\n    { id: 2, title: "Go" },\n    { id: 3, title: "Angular" },\n  ]);\n\n  remove(id: number) {\n    this.courses.update((list) => list.filter((c) => c.id !== id));\n  }',
        template:
          '    <ul>\n      @for (c of courses(); track c.id; let i = $index) {\n        <li>{{ i + 1 }}. {{ c.title }} <button (click)="remove(c.id)">x</button></li>\n      } @empty {\n        <li>Nothing left</li>\n      }\n    </ul>',
      }),
      prompt:
        "Remove all three courses to see @empty. Then show `$count` as a total above the list.",
    },
    [
      [
        "What does `track` do in `@for`?",
        [
          "Sorts the list",
          "Tells Angular which item is which, so it can reuse elements",
          "Counts the items",
          "Filters the list",
        ],
        1,
        "A stable track value avoids rebuilding the page.",
      ],
      [
        "Where does `@empty` go?",
        [
          "Before the loop",
          "After the `@for` block, as part of it",
          "Inside every item",
          "In the class",
        ],
        1,
        "It follows the closing brace of the @for block.",
      ],
    ],
  ),

  /* --------------------------------------------------------------------------- 4: forms */
  lesson(
    "ng-4-1",
    "Template-driven forms and ngModel",
    12,
    [
      p(
        "The quickest form uses `ngModel` from `FormsModule`. The **banana in a box** `[(ngModel)]` is a property and an event binding in one: the field and the input always agree.",
      ),
      file(
        "app.component.ts",
        `import { Component } from "@angular/core";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "app-root",
  imports: [FormsModule],
  template: \`
    <form #f="ngForm" (ngSubmit)="send()">
      <input name="email" type="email" required [(ngModel)]="email" />
      <input name="password" type="password" required minlength="6" [(ngModel)]="password" />
      <button [disabled]="f.invalid">Join</button>
    </form>
  \`,
})
export class AppComponent {
  email = "";
  password = "";
  send() { /* ... */ }
}`,
      ),
      list([
        "Add `FormsModule` to `imports`, or the compiler stops at `ngModel`.",
        "Inside a `<form>`, each `ngModel` needs a `name`.",
        "`required`, `minlength`, `email` and others are normal attributes that Angular turns into validators.",
        '`#f="ngForm"` gives the template the whole form: `f.invalid`, `f.value`.',
        "`(ngSubmit)` runs when the form is sent, and Angular stops the page from reloading.",
      ]),
    ],
    {
      code: cmp({
        lines: ['import { FormsModule } from "@angular/forms";'],
        imports: ["FormsModule"],
        body: '  name = "";',
        template:
          '    <input placeholder="Your name" [(ngModel)]="name" />\n    <p>Hello, {{ name || "friend" }}</p>\n    <p>{{ name.length }} letters</p>',
      }),
      prompt: "Type in the box. Then add `required` and a message that shows when it is empty.",
    },
    [
      [
        "What do you add to `imports` to use `ngModel`?",
        ["CommonModule", "FormsModule", "HttpClient", "RouterModule"],
        1,
        "ngModel lives in FormsModule.",
      ],
      [
        'What does `[(ngModel)]="name"` do?',
        [
          "Only shows `name`",
          "Keeps the field `name` and the input in sync both ways",
          "Validates `name`",
          "Submits the form",
        ],
        1,
        "Two-way binding.",
      ],
    ],
  ),
  lesson(
    "ng-4-2",
    "Reactive forms and validators",
    14,
    [
      p(
        "For bigger forms, build the form **in the class** and connect it to the template. This is a **reactive form**: it is easier to test, to reuse and to change at run time.",
      ),
      ts(`import { inject } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";

private fb = inject(FormBuilder);
form = this.fb.group({
  name: ["", Validators.required],
  age: [null as number | null, [Validators.required, Validators.min(18)]],
});

save() {
  console.log(this.form.value);   // { name: "Asha", age: 20 }
  this.form.reset();
}`),
      tpl(`<form [formGroup]="form" (ngSubmit)="save()">
  <input formControlName="name" />
  @if (form.controls.name.invalid && form.controls.name.touched) {
    <p>Name is required</p>
  }
  <button [disabled]="form.invalid">Save</button>
</form>`),
      list([
        "A control is **touched** after the student leaves it, **dirty** after they change it, and **invalid** when a validator fails.",
        "Show an error only when the control is invalid **and touched**, so a fresh form does not shout.",
        "`form.value` is the data, `form.valid` / `form.invalid` the state, `form.reset()` empties it.",
      ]),
    ],
    {
      code: cmp({
        core: ["inject"],
        lines: ['import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";'],
        imports: ["ReactiveFormsModule"],
        body: '  private fb = inject(FormBuilder);\n  form = this.fb.group({ email: ["", [Validators.required, Validators.email]] });\n  saved = "";\n\n  save() {\n    this.saved = "Saved " + this.form.value.email;\n  }',
        template:
          '    <form [formGroup]="form" (ngSubmit)="save()">\n      <input formControlName="email" placeholder="Email" />\n      @if (form.controls.email.invalid && form.controls.email.touched) {\n        <p>Please enter a valid email</p>\n      }\n      <button [disabled]="form.invalid">Save</button>\n    </form>\n    <p>{{ saved }}</p>',
      }),
      prompt:
        "Type a bad email, click outside the box, and read the message. Then fix it and save.",
    },
    [
      [
        "Which validator checks that a number is at least 18?",
        [
          "Validators.required",
          "Validators.min(18)",
          "Validators.max(18)",
          "Validators.length(18)",
        ],
        1,
        "min(18) fails for smaller numbers.",
      ],
      [
        "Why show errors only when the control is also `touched`?",
        [
          "Angular requires it",
          "A fresh, untouched form should not show errors yet",
          "touched makes it valid",
          "It is faster",
        ],
        1,
        "Otherwise the form is red before anyone typed.",
      ],
    ],
  ),

  /* ------------------------------------------------------------------ 5: fetching data */
  lesson(
    "ng-5-1",
    "HttpClient and observables",
    14,
    [
      p(
        "Angular's `HttpClient` talks to a server. It returns an **observable**: a stream of values over time. Nothing is sent until someone **subscribes**.",
      ),
      file(
        "app.config.ts",
        `import { ApplicationConfig } from "@angular/core";
import { provideHttpClient } from "@angular/common/http";

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient()],
};`,
      ),
      ts(`private http = inject(HttpClient);
students = signal<Student[]>([]);

constructor() {
  this.http.get<Student[]>("/api/students").subscribe((list) => {
    this.students.set(list);
  });
}`),
      list([
        "`provideHttpClient()` goes in `app.config.ts`; then `inject(HttpClient)` works anywhere.",
        "`get`, `post`, `put`, `patch` and `delete` each return an observable of the answer. The type in `<Student[]>` is a promise to the compiler, not a check.",
        "`subscribe({ next, error })` handles the answer and the failure. A status such as 404 or 500 arrives in `error`.",
        "A request with no `subscribe` (and no `async` pipe) is never sent: a classic bug.",
      ]),
    ],
    {
      code: cmp({
        core: ["signal"],
        lines: ['import { of, delay } from "rxjs";'],
        body: '  names = signal<string[]>([]);\n  loading = signal(true);\n\n  constructor() {\n    // a stand-in for http.get(...): an answer after one second\n    of(["Asha", "Ravi", "Bina"]).pipe(delay(1000)).subscribe((list) => {\n      this.names.set(list);\n      this.loading.set(false);\n    });\n  }',
        template:
          "    @if (loading()) {\n      <p>Loading...</p>\n    }\n    <ul>\n      @for (n of names(); track n) {\n        <li>{{ n }}</li>\n      }\n    </ul>",
      }),
      prompt:
        "Here `of(...).pipe(delay(1000))` plays the server. Change the delay, and add a second signal for an error.",
    },
    [
      [
        "When is the request of `http.get(...)` sent?",
        [
          "As soon as `get` is called",
          "When something subscribes to it",
          "When the page loads, always",
          "Never",
        ],
        1,
        "Observables from HttpClient are lazy.",
      ],
      [
        "Where does a 500 answer from the server arrive?",
        ["In `next`", "In `error`", "In `complete`", "Nowhere"],
        1,
        "Failed requests go to the error callback.",
      ],
    ],
  ),
  lesson(
    "ng-5-2",
    "Loading, error and empty states",
    12,
    [
      p(
        "A page that fetches data is in one of **four states**, and a good page shows each of them: **loading**, **error**, **empty** and **ready**. Keep them in one signal so that only one is true at a time.",
      ),
      ts(`state = signal<"loading" | "ready" | "error">("loading");

load() {
  this.state.set("loading");
  this.http.get<Course[]>("/api/courses").subscribe({
    next: (list) => { this.courses.set(list); this.state.set("ready"); },
    error: () => this.state.set("error"),
  });
}`),
      tpl(`@switch (state()) {
  @case ("loading") { <p>Loading...</p> }
  @case ("error") {
    <p>Could not load courses</p>
    <button (click)="load()">Try again</button>
  }
  @default {
    @for (c of courses(); track c.id) { <li>{{ c.title }}</li> }
    @empty { <p>No courses yet</p> }
  }
}`),
      list([
        "Start `load()` by setting `loading`, so a retry shows the spinner again.",
        "Say **what to do** in an error: a button to try again is better than a red message.",
        "The `async` pipe subscribes for you and unsubscribes when the page is left: `@if (courses$ | async; as list)`.",
      ]),
    ],
    {
      code: cmp({
        core: ["signal"],
        lines: ['import { throwError, of, delay, mergeMap } from "rxjs";'],
        body: '  tries = 0;\n  state = signal<"loading" | "ready" | "error">("loading");\n  items = signal<string[]>([]);\n\n  constructor() {\n    this.load();\n  }\n\n  load() {\n    this.state.set("loading");\n    this.tries++;\n    // the first try fails, the second works\n    const answer = this.tries === 1 ? throwError(() => new Error("down")) : of(["Python", "Go"]);\n    of(null).pipe(delay(800), mergeMap(() => answer)).subscribe({\n      next: (list) => {\n        this.items.set(list);\n        this.state.set("ready");\n      },\n      error: () => this.state.set("error"),\n    });\n  }',
        template:
          '    @switch (state()) {\n      @case ("loading") {\n        <p>Loading...</p>\n      }\n      @case ("error") {\n        <p>Could not load</p>\n        <button (click)="load()">Try again</button>\n      }\n      @default {\n        <ul>\n          @for (i of items(); track i) {\n            <li>{{ i }}</li>\n          }\n        </ul>\n      }\n    }',
      }),
      prompt: "The first try fails. Click “Try again”. What does the page show in between?",
    },
    [
      [
        "What are the four states of a page that loads data?",
        [
          "Start, stop, pause, play",
          "Loading, error, empty, ready",
          "Get, post, put, delete",
          "Cached, fresh, old, new",
        ],
        1,
        "Each one needs something on the screen.",
      ],
      [
        "Why should `load()` set the state to `loading` at its start?",
        [
          "To make the request faster",
          "So that a retry shows the loading text again",
          "Angular requires it",
          "To clear the cache",
        ],
        1,
        "Otherwise the old error stays on screen.",
      ],
    ],
  ),

  /* ----------------------------------------------------------------------- 6: routing */
  lesson(
    "ng-6-1",
    "Routes, links and the outlet",
    12,
    [
      p(
        "A single-page app changes what is on screen without loading a new page. The **router** maps an address to a component. You write a list of routes; `<router-outlet />` is where the matching component appears.",
      ),
      file(
        "app.routes.ts",
        `import { Routes } from "@angular/router";

export const routes: Routes = [
  { path: "", component: HomeComponent },
  { path: "courses", component: CoursesComponent },
  { path: "old-courses", redirectTo: "courses", pathMatch: "full" },
  { path: "**", component: NotFoundComponent },
];`,
      ),
      file("app.config.ts", `providers: [provideRouter(routes)]`),
      tpl(`<nav>
  <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a>
  <a routerLink="/courses" routerLinkActive="active">Courses</a>
</nav>
<router-outlet />`),
      list([
        "The **first** matching route wins, so `**` (anything) goes last.",
        "`routerLink` changes the address without reloading; a plain `href` would reload the whole app.",
        "`routerLinkActive` adds a class to the link of the current page. `exact: true` stops Home from always matching.",
      ]),
    ],
    {
      code: cmp({
        core: ["signal"],
        body: '  page = signal<"home" | "courses">("home");',
        template:
          '    <nav>\n      <a (click)="page.set(\'home\')" [class.active]="page() === \'home\'">Home</a>\n      <a (click)="page.set(\'courses\')" [class.active]="page() === \'courses\'">Courses</a>\n    </nav>\n    @switch (page()) {\n      @case ("home") {\n        <h1>Home</h1>\n      }\n      @case ("courses") {\n        <h1>Courses</h1>\n      }\n    }',
      }),
      prompt:
        "This is the idea of a router in one file: an address chooses what is shown. In the tasks, the real router does it.",
    },
    [
      [
        "Where does the component of the current route appear?",
        [
          "Where `<router-outlet />` is",
          "At the top of the page",
          "In `app.routes.ts`",
          "In the head",
        ],
        0,
        "The outlet is the hole it fills.",
      ],
      [
        "Why does `**` go last in the list of routes?",
        [
          "It is faster",
          "The first matching route wins, and `**` matches everything",
          "Angular sorts them",
          "It is a rule of HTML",
        ],
        1,
        "Anything after it could never be reached.",
      ],
    ],
  ),
  lesson(
    "ng-6-2",
    "Parameters, guards and redirects",
    14,
    [
      p(
        "A route can have **parameters**: `students/:id` matches `/students/7`. With `withComponentInputBinding()` in `provideRouter`, the parameter simply arrives as an **input** of the page component.",
      ),
      ts(`{ path: "students/:id", component: StudentComponent }

export class StudentComponent {
  id = input.required<string>();     // "7"
}`),
      p(
        "A **guard** is a function that decides if a route may open. It can let the student in (`true`), or send them elsewhere with a `UrlTree`.",
      ),
      ts(`const loggedInGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.loggedIn() ? true : router.parseUrl("/login");
};

{ path: "admin", component: AdminComponent, canActivate: [loggedInGuard] }`),
      list([
        "Parameters are always **strings**: convert them (`Number(id())`) when you need a number.",
        "Guards are for the experience, not for security: the server must check permissions too.",
        "`router.navigateByUrl('/admin')` moves to a page from code, for instance after a login.",
        "`children` makes **nested routes**: the parent has its own `<router-outlet />` for them.",
      ]),
    ],
    {
      code: cmp({
        core: ["signal", "computed"],
        body: '  id = signal("7");\n  next = computed(() => Number(this.id()) + 1);',
        template:
          '    <h1>Student {{ id() }}</h1>\n    <p>The next one is {{ next() }}</p>\n    <button (click)="id.set(next().toString())">Next student</button>',
      }),
      prompt:
        'A route parameter is a string. See what `Number(...)` does, and what happens with `"7" + 1`.',
    },
    [
      [
        "What type is a route parameter?",
        ["number", "string", "boolean", "It depends on the route"],
        1,
        "Everything in an address is text.",
      ],
      [
        "What does a `canActivate` guard return to send the student to `/login`?",
        ["false", "router.parseUrl('/login')", "null", "'/login'"],
        1,
        "A UrlTree redirects; false only blocks.",
      ],
    ],
  ),

  /* ------------------------------------------------------------- 7: services and state */
  lesson(
    "ng-7-1",
    "Services and dependency injection",
    12,
    [
      p(
        "Components should show data, not own the logic of the whole app. A **service** is a plain class that holds data or does work, and that many components can **share**. Angular builds it once and **injects** it where it is asked for.",
      ),
      file(
        "cart.service.ts",
        `import { Injectable, signal, computed } from "@angular/core";

@Injectable({ providedIn: "root" })
export class CartService {
  items = signal<string[]>([]);
  count = computed(() => this.items().length);

  add(name: string) {
    this.items.update((list) => [...list, name]);
  }
}`,
      ),
      ts(`export class HeaderComponent {
  cart = inject(CartService);     // the same instance everywhere
}`),
      list([
        '`providedIn: "root"` makes one instance for the whole app (a **singleton**).',
        "`inject(Service)` asks Angular for it. It works in field initializers and constructors.",
        "Because they share one instance, the header and the shop always agree on the cart.",
        "Services are easy to test and replace: a component that gets its service from outside never knows how it works.",
      ]),
    ],
    {
      code: cmp({
        core: ["signal", "computed", "inject", "Injectable"],
        before:
          '@Injectable({ providedIn: "root" })\nclass CartService {\n  items = signal<string[]>([]);\n  count = computed(() => this.items().length);\n  add(name: string) {\n    this.items.update((list) => [...list, name]);\n  }\n}',
        body: "  cart = inject(CartService);",
        template:
          "    <p>In the cart: {{ cart.count() }}</p>\n    <button (click)=\"cart.add('pen')\">Add a pen</button>\n    <ul>\n      @for (i of cart.items(); track $index) {\n        <li>{{ i }}</li>\n      }\n    </ul>",
      }),
      prompt:
        "The service is in the same file here to keep the lesson short. Add a `clear()` method and a button for it.",
    },
    [
      [
        'What does `providedIn: "root"` do?',
        [
          "Makes the class a component",
          "Makes one shared instance for the whole app",
          "Hides the class",
          "Loads it later",
        ],
        1,
        "A single, app-wide instance.",
      ],
      [
        "How does a component get a service?",
        ["new CartService()", "inject(CartService)", "import and call it", "extends CartService"],
        1,
        "Let Angular build and share it.",
      ],
    ],
  ),
  lesson(
    "ng-7-2",
    "State with signals, and RxJS when you need it",
    14,
    [
      p(
        "Put the **state** of a feature in a service (a small **store**) with private writable signals and public read-only values. Components read; only the store changes the data.",
      ),
      ts(`@Injectable({ providedIn: "root" })
export class TodoStore {
  private items = signal<Todo[]>([]);
  readonly todos = this.items.asReadonly();
  readonly remaining = computed(() => this.items().filter((t) => !t.done).length);

  toggle(id: number) {
    this.items.update((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }
}`),
      p(
        "Signals hold a value. **RxJS** observables describe values over **time**: clicks, typing, answers from a server. `BehaviorSubject` is a stream that remembers its latest value.",
      ),
      ts(`private subject = new BehaviorSubject<string>("");
message$ = this.subject.asObservable();     // others can listen, not send
show(text: string) { this.subject.next(text); }`),
      list([
        "In a template, `message$ | async` subscribes and unsubscribes for you.",
        "`toSignal(observable)` turns a stream into a signal; `toObservable(signal)` the other way.",
        "Use signals for **state**; use RxJS for **events over time** (debounce, retry, combine requests).",
      ]),
    ],
    {
      code: cmp({
        core: ["signal", "computed"],
        body: '  private items = signal<{ id: number; text: string; done: boolean }[]>([\n    { id: 1, text: "Read", done: false },\n    { id: 2, text: "Write", done: true },\n  ]);\n  todos = this.items.asReadonly();\n  remaining = computed(() => this.items().filter((t) => !t.done).length);\n\n  toggle(id: number) {\n    this.items.update((l) => l.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));\n  }',
        template:
          '    <ul>\n      @for (t of todos(); track t.id) {\n        <li (click)="toggle(t.id)" [class.done]="t.done">{{ t.text }}</li>\n      }\n    </ul>\n    <p>{{ remaining() }} left</p>',
      }),
      prompt: "Click the items. Add a third todo to the starting list.",
    },
    [
      [
        "What does `asReadonly()` give?",
        [
          "A copy of the data",
          "A signal that can be read but not set from outside",
          "A computed value",
          "An observable",
        ],
        1,
        "It protects the store's state.",
      ],
      [
        "Which is the best fit for RxJS?",
        ["A counter", "Debouncing the typing in a search box", "A flag", "A constant"],
        1,
        "Time-based events are what streams are for.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 8: pipes and performance */
  lesson(
    "ng-8-1",
    "Pipes: formatting in the template",
    10,
    [
      p(
        "A **pipe** changes a value for display, without changing the value itself. You write it after a bar, with arguments after colons.",
      ),
      tpl(`{{ title | uppercase }}
{{ name | titlecase }}
{{ price | number: "1.2-2" }}
{{ born | date: "dd MMM yyyy" }}
{{ tags | slice: 0 : 3 }}
{{ data | json }}
{{ courses$ | async }}`),
      p("Your own pipe is a class with a `transform` method:"),
      ts(`@Pipe({ name: "initials" })
export class InitialsPipe implements PipeTransform {
  transform(value: string): string {
    return value.split(" ").filter(Boolean).map((w) => w[0].toUpperCase()).join("");
  }
}`),
      list([
        "Pipes are used like components: add the pipe class to `imports`.",
        "A pipe is **pure** by default: it runs again only when its input changes. That is why it is cheap.",
        "Format in a pipe, and keep the value in the class clean.",
      ]),
    ],
    {
      code: cmp({
        lines: ['import { DecimalPipe, TitleCasePipe, UpperCasePipe } from "@angular/common";'],
        imports: ["DecimalPipe", "TitleCasePipe", "UpperCasePipe"],
        body: '  title = "angular basics";\n  name = "ravi kumar";\n  price = 1250.5;',
        template:
          "    <h1>{{ title | uppercase }}</h1>\n    <p>{{ name | titlecase }}</p>\n    <p>Rs. {{ price | number: '1.2-2' }}</p>",
      }),
      prompt: "Change `price` to 99. What does `number:'1.2-2'` do to it?",
    },
    [
      [
        "How do you give a pipe an argument?",
        [
          "{{ x | slice(0, 3) }}",
          "{{ x | slice: 0 : 3 }}",
          "{{ x | slice[0,3] }}",
          "{{ slice(x, 0, 3) }}",
        ],
        1,
        "Arguments follow colons.",
      ],
      [
        "What must you do to use a pipe in a template?",
        [
          "Nothing",
          "Add its class to `imports`",
          "Register it in the router",
          "Call it in the class",
        ],
        1,
        "Standalone components import what they use.",
      ],
    ],
  ),
  lesson(
    "ng-8-2",
    "Rendering less: computed, track and defer",
    12,
    [
      p("Angular is fast when it has little to do. Three habits keep an app quick."),
      list([
        "**`computed` for derived data.** Filtering, sorting and paging in `computed` run once and are remembered, instead of on every check of the page.",
        "**`track` with a stable id** in `@for`, so a changed list moves elements instead of rebuilding them.",
        "**`@defer`** loads part of the page later: when it scrolls into view, on a click, or after a delay. Its code is not downloaded until then.",
      ]),
      ts(`visible = computed(() =>
  this.ordered().slice(this.page() * 5, (this.page() + 1) * 5),
);`),
      tpl(`@defer (on viewport) {
  <app-comments />
} @placeholder {
  <p>Comments appear here</p>
} @loading {
  <p>Loading comments...</p>
}`),
      warn(
        "Never call a slow function in a template, such as `{{ sortAll() }}`: it runs again each time the page is checked. Make it a `computed`.",
      ),
      tip("Sort a **copy**: `[...list].sort(...)`. `sort` changes the original array in place."),
    ],
    {
      code: cmp({
        core: ["signal", "computed"],
        body: "  numbers = [42, 7, 19, 3, 88, 51, 12, 66];\n  sortedUp = signal(false);\n  ordered = computed(() => (this.sortedUp() ? [...this.numbers].sort((a, b) => a - b) : this.numbers));",
        template:
          '    <button (click)="sortedUp.update((v) => !v)">{{ sortedUp() ? "Original order" : "Sort" }}</button>\n    <ul>\n      @for (n of ordered(); track n) {\n        <li>{{ n }}</li>\n      }\n    </ul>',
      }),
      prompt: "Add a second computed that holds the biggest number, and show it.",
    },
    [
      [
        "Why is `computed` better than a method for sorting in a template?",
        [
          "It is shorter",
          "It is remembered until its signals change, a method runs on every check",
          "Methods are not allowed",
          "It sorts faster",
        ],
        1,
        "Remembering is the whole point.",
      ],
      [
        "What does `@defer (on viewport)` do?",
        [
          "Hides the block",
          "Loads the block when it scrolls into view",
          "Deletes the block",
          "Runs the block twice",
        ],
        1,
        "The code arrives when it is needed.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 9: a complete project */
  lesson(
    "ng-9-1",
    "Planning an app: the files",
    12,
    [
      p(
        "Before you write code, decide **where each thing lives**. A small Angular app has a clear shape, and each file has one job.",
      ),
      list([
        "`app.config.ts`: the providers (router, HttpClient).",
        "`app.routes.ts`: which address shows which page.",
        "`app.component.ts`: the **shell**: header, menu, `<router-outlet />`, footer.",
        "`*.component.ts`: the pages and the pieces. A page gets its data from a service.",
        "`*.service.ts`: the work: talking to the server and keeping state.",
        "`*.pipe.ts`: small formatting helpers.",
      ]),
      p("Build from the outside in:"),
      list([
        "**Shell and routes first**, with placeholder pages. The links must work before anything is real.",
        "**A service for each kind of data**, with the types of what the server returns.",
        "**Pages that call the service**, each with its loading, error and empty states.",
        "**Forms last**, because they change data and need the rest to be solid.",
      ]),
      tip(
        "Keep the page components thin. If a component grows past a screen of code, move the work into a service.",
      ),
    ],
    {
      code: cmp({
        body: '  pages = ["Home", "Courses", "About"];',
        template:
          "    <header>\n      <h1>Witness</h1>\n      <nav>\n        @for (p of pages; track p) {\n          <a>{{ p }}</a>\n        }\n      </nav>\n    </header>\n    <main><p>The page appears here.</p></main>\n    <footer>Made in India</footer>",
      }),
      prompt: "This is the shell. Add a fourth page to the list.",
    },
    [
      [
        "Where should the code that talks to the server live?",
        ["In the template", "In a service", "In app.routes.ts", "In a pipe"],
        1,
        "Services do the work; components show it.",
      ],
      [
        "What should you build first?",
        ["The forms", "The shell and routes with placeholder pages", "The tests", "The styles"],
        1,
        "Navigation first, then the pages that fill it.",
      ],
    ],
  ),
  lesson(
    "ng-9-2",
    "Putting it together and shipping",
    14,
    [
      p("A real app is the pieces you have already met, joined. A task manager, for example:"),
      list([
        "`TaskService` wraps `HttpClient`: `list()`, `create(title)`, `setDone(id, done)`.",
        "The page keeps the tasks in a signal and loads them in the constructor, with a loading state.",
        "**The server's answer is the truth**: after `create`, add the task that **came back** (it has the real id), not your own guess.",
        "The summary `2 of 5 done` is a `computed` of the list.",
      ]),
      ts(`add() {
  const title = this.title.trim();
  if (!title) return;                         // a blank title sends nothing
  this.service.create(title).subscribe((task) => {
    this.tasks.update((list) => [...list, task]);
    this.title = "";
  });
}`),
      p("Before you ship:"),
      list([
        "Every page has its **loading**, **error** and **empty** state.",
        "Every form is **validated**, and the button is disabled while it is wrong.",
        "Unknown addresses go to a **not found** page.",
        "Run `ng build`: it produces a folder of static files, ready to host on any web server, with unused code removed.",
        "Try the app on a phone-sized screen and with the keyboard only.",
      ]),
    ],
    {
      code: cmp({
        core: ["signal", "computed"],
        body: '  tasks = signal([\n    { id: 1, title: "Read", done: true },\n    { id: 2, title: "Write", done: false },\n  ]);\n  done = computed(() => this.tasks().filter((t) => t.done).length);\n\n  toggle(id: number) {\n    this.tasks.update((l) => l.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));\n  }',
        template:
          '    <ul>\n      @for (t of tasks(); track t.id) {\n        <li>\n          <input type="checkbox" [checked]="t.done" (change)="toggle(t.id)" /> {{ t.title }}\n        </li>\n      }\n    </ul>\n    <p>{{ done() }} of {{ tasks().length }} done</p>',
      }),
      prompt:
        "Add a form that adds a task, as you did in the exercises. This version has no server, so the new task needs an id: use the length plus one.",
    },
    [
      [
        "After `create`, which task should you add to the list?",
        ["The one you built yourself", "The one the server sent back", "Neither", "Both"],
        1,
        "The server decides the id and the final data.",
      ],
      [
        "What does `ng build` produce?",
        [
          "A running server",
          "A folder of static files ready to host",
          "A database",
          "A test report",
        ],
        1,
        "The built app is just files.",
      ],
    ],
  ),
];
