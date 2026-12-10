import { scenario, scenarioWith } from "../helpers.js";
import { cmp, type NgSpec } from "./kit.js";

const NONE: [string, string, string] = ["", "", ""];

const STUDENTS = [
  { id: 1, name: "Asha" },
  { id: 2, name: "Ravi" },
  { id: 3, name: "Bina" },
];

const HTTP_CONFIG =
  'import { ApplicationConfig } from "@angular/core";\nimport { provideHttpClient } from "@angular/common/http";\n\nexport const appConfig: ApplicationConfig = {\n  providers: [provideHttpClient()],\n};\n';

const ROUTER_CONFIG =
  'import { ApplicationConfig } from "@angular/core";\nimport { provideRouter, withComponentInputBinding } from "@angular/router";\nimport { routes } from "./app.routes";\n\nexport const appConfig: ApplicationConfig = {\n  providers: [provideRouter(routes, withComponentInputBinding())],\n};\n';

const stub = (name: string, selector: string, html: string, body = "") =>
  cmp({ name, selector, template: html, body });

/** Angular Intermediate: forms, fetching data, routing; and the level test. */
export const intermediateSpecs: NgSpec[] = [
  /* ---------------------------------------------------------------------------- 4: forms */
  {
    id: "ng-4-easy",
    module: "ng-4",
    difficulty: "easy",
    title: "Two-way binding with ngModel",
    text: [
      'Connect the input `#name` to the field `name` with `[(ngModel)]`, so that `<p id="hello">` says `Hello, NAME` as the student types, and `Hello, friend` while the box is empty.',
      "`ngModel` comes from `FormsModule`: it has to be in the component's `imports`.",
    ],
    starter: {
      "app.component.ts": cmp({
        body: '  name = "";',
        template:
          '    <input id="name" placeholder="Your name" />\n    <p id="hello">Hello, friend</p>',
      }),
    },
    visible: [
      scenario("Empty", [], [{ selector: "#hello", text: "Hello, friend" }]),
      scenario(
        "Typing",
        [{ type: "#name", text: "Ravi" }],
        [{ selector: "#hello", text: "Hello, Ravi" }],
      ),
    ],
    hidden: [
      scenario(
        "Typing again",
        [
          { type: "#name", text: "Ravi" },
          { type: "#name", text: "Bina" },
        ],
        [{ selector: "#hello", text: "Hello, Bina" }],
      ),
      scenario(
        "Cleared",
        [
          { type: "#name", text: "Ravi" },
          { type: "#name", text: "" },
        ],
        [{ selector: "#hello", text: "Hello, friend" }],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        lines: ['import { FormsModule } from "@angular/forms";'],
        imports: ["FormsModule"],
        body: '  name = "";',
        template:
          '    <input id="name" placeholder="Your name" [(ngModel)]="name" />\n    <p id="hello">Hello, {{ name || "friend" }}</p>',
      }),
    },
    hints: [
      '[(ngModel)]="name" is a property binding and an event binding in one: the banana in a box.',
      "Add FormsModule to the imports of the component, or the compiler refuses ngModel.",
      "{{ name || 'friend' }} shows friend while the name is empty.",
    ],
    mistakes: [
      "Forgetting FormsModule",
      "Writing (ngModel) or [ngModel] when two-way binding is needed",
    ],
  },
  {
    id: "ng-4-medium",
    module: "ng-4",
    difficulty: "medium",
    title: "A sign-up form that checks itself",
    text: [
      'A template-driven form. Both inputs use `[(ngModel)]`: `#email` (field `email`, `name="email"`, `required`) and `#password` (`password`, `required`, `minlength="6"`). Give the form a reference, `#f="ngForm"`, and disable the button `#join` while `f.invalid`.',
      'When the form is sent (`(ngSubmit)`), show `<p id="done">Welcome, EMAIL</p>`.',
    ],
    starter: {
      "app.component.ts": cmp({
        body: '  email = "";\n  password = "";\n  done = false;\n\n  send() {\n    this.done = true;\n  }',
        template:
          '    <form id="signup">\n      <input id="email" type="email" />\n      <input id="password" type="password" />\n      <button id="join">Join</button>\n    </form>\n    @if (done) {\n      <p id="done">Welcome, {{ email }}</p>\n    }',
      }),
    },
    visible: [
      scenario("The button waits", [], [{ selector: "#join", disabled: true }]),
      scenario(
        "A good form",
        [
          { type: "#email", text: "asha@mail.in" },
          { type: "#password", text: "secret1" },
        ],
        [{ selector: "#join", disabled: false }],
      ),
    ],
    hidden: [
      scenario(
        "A short password",
        [
          { type: "#email", text: "asha@mail.in" },
          { type: "#password", text: "abc" },
        ],
        [{ selector: "#join", disabled: true }],
      ),
      scenario(
        "No email",
        [{ type: "#password", text: "secret1" }],
        [{ selector: "#join", disabled: true }],
      ),
      scenario(
        "Sending",
        [
          { type: "#email", text: "asha@mail.in" },
          { type: "#password", text: "secret1" },
          { submit: "#signup" },
        ],
        [{ selector: "#done", text: "Welcome, asha@mail.in" }],
      ),
      scenario("Nothing is sent early", [], [{ selector: "#done", exists: false }]),
    ],
    solution: {
      "app.component.ts": cmp({
        lines: ['import { FormsModule } from "@angular/forms";'],
        imports: ["FormsModule"],
        body: '  email = "";\n  password = "";\n  done = false;\n\n  send() {\n    this.done = true;\n  }',
        template:
          '    <form id="signup" #f="ngForm" (ngSubmit)="send()">\n      <input id="email" name="email" type="email" required [(ngModel)]="email" />\n      <input id="password" name="password" type="password" required minlength="6" [(ngModel)]="password" />\n      <button id="join" [disabled]="f.invalid">Join</button>\n    </form>\n    @if (done) {\n      <p id="done">Welcome, {{ email }}</p>\n    }',
      }),
    },
    hints: [
      "Every ngModel inside a form needs a name attribute. required and minlength are plain attributes.",
      '<form #f="ngForm" (ngSubmit)="send()"> gives you f, the whole form, to ask f.invalid.',
      '<button [disabled]="f.invalid">',
    ],
    mistakes: ["Leaving out the name attribute", "Using (submit) and letting the page reload"],
  },
  {
    id: "ng-4-hard",
    module: "ng-4",
    difficulty: "hard",
    title: "A reactive form with messages",
    text: [
      "Build the form with `FormBuilder`: `name` (required) and `age` (required, at least 18). Connect it with `[formGroup]`, `formControlName` and `(ngSubmit)`.",
      'Show `<p id="name-error">Name is required</p>` and `<p id="age-error">You must be 18 or older</p>` **only after** the field was touched (blurred) and is wrong. The button `#save` is disabled while the form is invalid. Sending adds the name to the `<li>` list.',
    ],
    starter: {
      "app.component.ts": cmp({
        body: "  names: string[] = [];\n\n  save() {}",
        template:
          '    <form id="form">\n      <input id="name" />\n      <input id="age" type="number" />\n      <button id="save">Save</button>\n    </form>\n    <ul>\n      @for (n of names; track n) {\n        <li>{{ n }}</li>\n      }\n    </ul>',
      }),
    },
    visible: [
      scenario(
        "The start",
        [],
        [
          { selector: "#save", disabled: true },
          { selector: "#name-error", exists: false },
          { selector: "#age-error", exists: false },
        ],
      ),
      scenario(
        "A good form",
        [
          { type: "#name", text: "Asha" },
          { type: "#age", text: "20" },
        ],
        [{ selector: "#save", disabled: false }],
      ),
    ],
    hidden: [
      scenario(
        "Too young",
        [
          { type: "#name", text: "Asha" },
          { type: "#age", text: "15" },
        ],
        [{ selector: "#save", disabled: true }],
      ),
      scenario(
        "Sending",
        [{ type: "#name", text: "Asha" }, { type: "#age", text: "20" }, { submit: "#form" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Asha" },
        ],
      ),
      scenario(
        "Sending twice",
        [
          { type: "#name", text: "Asha" },
          { type: "#age", text: "20" },
          { submit: "#form" },
          { type: "#name", text: "Ravi" },
          { submit: "#form" },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(2)", text: "Ravi" },
        ],
      ),
    ],
    solution: {
      "app.component.ts": cmp({
        core: ["inject"],
        lines: ['import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";'],
        imports: ["ReactiveFormsModule"],
        body: '  private fb = inject(FormBuilder);\n  form = this.fb.group({\n    name: ["", Validators.required],\n    age: [null as number | null, [Validators.required, Validators.min(18)]],\n  });\n  names: string[] = [];\n\n  save() {\n    this.names.push(String(this.form.value.name));\n  }',
        template:
          '    <form id="form" [formGroup]="form" (ngSubmit)="save()">\n      <input id="name" formControlName="name" />\n      @if (form.controls.name.invalid && form.controls.name.touched) {\n        <p id="name-error">Name is required</p>\n      }\n      <input id="age" type="number" formControlName="age" />\n      @if (form.controls.age.invalid && form.controls.age.touched) {\n        <p id="age-error">You must be 18 or older</p>\n      }\n      <button id="save" [disabled]="form.invalid">Save</button>\n    </form>\n    <ul>\n      @for (n of names; track n) {\n        <li>{{ n }}</li>\n      }\n    </ul>',
      }),
    },
    hints: [
      "form = this.fb.group({ name: ['', Validators.required], age: [null, [Validators.required, Validators.min(18)]] }).",
      'Import ReactiveFormsModule. Then: <form [formGroup]="form" (ngSubmit)="save()"> and formControlName="name" on the inputs.',
      "The messages: @if (form.controls.name.invalid && form.controls.name.touched).",
    ],
    mistakes: [
      "Showing the errors before the student has touched the field",
      "Using ngModel and formControlName together",
    ],
  },

  /* ---------------------------------------------------------------------- 5: fetching data */
  {
    id: "ng-5-easy",
    module: "ng-5",
    difficulty: "easy",
    title: "Load a list from the server",
    text: [
      "`app.config.ts` already provides `HttpClient`. In the component, **inject** it and `get` the students from `/api/students` in the constructor, then `subscribe` and store the answer in the `students` signal.",
      'While waiting, show `<p id="status">Loading...</p>`; when the answer comes, hide it and draw one `<li>` for each student.',
    ],
    starter: {
      "app.config.ts": HTTP_CONFIG,
      "app.component.ts": cmp({
        core: ["signal"],
        body: "  students = signal<{ id: number; name: string }[]>([]);\n  loading = signal(true);",
        template:
          '    <p id="status">Loading...</p>\n    <ul>\n      @for (s of students(); track s.id) {\n        <li>{{ s.name }}</li>\n      }\n    </ul>',
      }),
    },
    visible: [
      scenarioWith(
        "Loading",
        [],
        [
          { selector: "#status", text: "Loading..." },
          { selector: "li", count: 0 },
        ],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
      scenarioWith(
        "The list",
        [{ respond: true }],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(2)", text: "Ravi" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "Another answer",
        [{ respond: true }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Meera" },
        ],
        { api: { "GET /api/students": { body: [{ id: 9, name: "Meera" }] } } },
      ),
      scenarioWith("Asked once", [{ respond: true }], [{ selector: "li", count: 3 }], {
        api: { "GET /api/students": { body: STUDENTS } },
        sent: [{ method: "GET", url: "/api/students" }],
      }),
    ],
    solution: {
      "app.config.ts": HTTP_CONFIG,
      "app.component.ts": cmp({
        core: ["signal", "inject"],
        lines: ['import { HttpClient } from "@angular/common/http";'],
        body: '  private http = inject(HttpClient);\n  students = signal<{ id: number; name: string }[]>([]);\n  loading = signal(true);\n\n  constructor() {\n    this.http.get<{ id: number; name: string }[]>("/api/students").subscribe((list) => {\n      this.students.set(list);\n      this.loading.set(false);\n    });\n  }',
        template:
          '    @if (loading()) {\n      <p id="status">Loading...</p>\n    }\n    <ul>\n      @for (s of students(); track s.id) {\n        <li>{{ s.name }}</li>\n      }\n    </ul>',
      }),
    },
    hints: [
      "private http = inject(HttpClient); and the import from @angular/common/http.",
      "this.http.get<Student[]>('/api/students').subscribe((list) => { ... }): nothing is sent until you subscribe.",
      "Inside, students.set(list) and loading.set(false); in the template, @if (loading()) { ... }.",
    ],
    mistakes: [
      "Calling get() without subscribe(), so nothing is sent",
      "Setting loading to false before the answer",
    ],
  },
  {
    id: "ng-5-medium",
    module: "ng-5",
    difficulty: "medium",
    title: "An error and a retry",
    text: [
      'A `CoursesComponent` loads `/api/courses` through the `load()` method. Finish it: on success show the `<li>` items (or `<p id="empty">No courses yet</p>` for an empty answer); on failure show `<p id="error">Could not load courses</p>` and a button `#retry`; `#retry` calls `load()` again, and the loading text `<p id="status">Loading...</p>` shows again.',
    ],
    starter: {
      "app.config.ts": HTTP_CONFIG,
      "app.component.ts": cmp({
        core: ["signal", "inject"],
        lines: ['import { HttpClient } from "@angular/common/http";'],
        body: '  private http = inject(HttpClient);\n  courses = signal<string[]>([]);\n  state = signal<"loading" | "ready" | "error">("loading");\n\n  constructor() {\n    this.load();\n  }\n\n  load() {\n    // set the state, then ask the server\n  }',
        template: "    <!-- show what the state says -->",
      }),
    },
    visible: [
      scenarioWith("Loading", [], [{ selector: "#status", text: "Loading..." }], {
        api: { "GET /api/courses": { body: ["Python", "Go"] } },
      }),
      scenarioWith(
        "The list",
        [{ respond: true }],
        [
          { selector: "li", count: 2 },
          { selector: "#status", exists: false },
          { selector: "#error", exists: false },
        ],
        { api: { "GET /api/courses": { body: ["Python", "Go"] } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "The server fails",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load courses" },
          { selector: "#retry", exists: true },
          { selector: "#status", exists: false },
          { selector: "li", count: 0 },
        ],
        { api: { "GET /api/courses": { status: 500, body: {} } } },
      ),
      scenarioWith(
        "An empty list",
        [{ respond: true }],
        [
          { selector: "#empty", text: "No courses yet" },
          { selector: "#error", exists: false },
        ],
        { api: { "GET /api/courses": { body: [] } } },
      ),
      scenarioWith(
        "Retrying",
        [{ respond: true }, { click: "#retry" }],
        [
          { selector: "#status", text: "Loading..." },
          { selector: "#error", exists: false },
        ],
        { api: { "GET /api/courses": { status: 500, body: {} } } },
      ),
    ],
    solution: {
      "app.config.ts": HTTP_CONFIG,
      "app.component.ts": cmp({
        core: ["signal", "inject"],
        lines: ['import { HttpClient } from "@angular/common/http";'],
        body: '  private http = inject(HttpClient);\n  courses = signal<string[]>([]);\n  state = signal<"loading" | "ready" | "error">("loading");\n\n  constructor() {\n    this.load();\n  }\n\n  load() {\n    this.state.set("loading");\n    this.http.get<string[]>("/api/courses").subscribe({\n      next: (list) => {\n        this.courses.set(list);\n        this.state.set("ready");\n      },\n      error: () => this.state.set("error"),\n    });\n  }',
        template:
          '    @switch (state()) {\n      @case ("loading") {\n        <p id="status">Loading...</p>\n      }\n      @case ("error") {\n        <p id="error">Could not load courses</p>\n        <button id="retry" (click)="load()">Try again</button>\n      }\n      @default {\n        <ul>\n          @for (c of courses(); track c) {\n            <li>{{ c }}</li>\n          } @empty {\n            <p id="empty">No courses yet</p>\n          }\n        </ul>\n      }\n    }',
      }),
    },
    hints: [
      "subscribe({ next: ..., error: ... }) lets you handle both outcomes.",
      "load() starts with state.set('loading'), so a retry shows the loading text again.",
      "@switch (state()) { @case ('loading') { ... } @case ('error') { ... } @default { ... } }",
    ],
    mistakes: ["Not resetting the state at the start of load()", "Handling only the success case"],
  },
  {
    id: "ng-5-hard",
    module: "ng-5",
    difficulty: "hard",
    title: "Search, delete, and tell the server",
    text: [
      'Students come from `GET /api/students`. Write the component: `<li>` items with the name and a button `.remove`; the box `#search` filters by name as the student types (a `computed` called `shown`, not case-sensitive), and `<p id="none">No matches</p>` shows when nothing is left.',
      "`.remove` sends `DELETE /api/students/ID` and, when the server answers, takes the student off the list.",
    ],
    starter: {
      "app.config.ts": HTTP_CONFIG,
      "app.component.ts": cmp({
        core: ["signal", "inject"],
        lines: [
          'import { HttpClient } from "@angular/common/http";',
          'import { FormsModule } from "@angular/forms";',
        ],
        imports: ["FormsModule"],
        body: '  private http = inject(HttpClient);\n  students = signal<{ id: number; name: string }[]>([]);\n  query = "";\n\n  constructor() {\n    this.http.get<{ id: number; name: string }[]>("/api/students").subscribe((l) => this.students.set(l));\n  }',
        template:
          '    <input id="search" [(ngModel)]="query" />\n    <!-- the matching students, each with a remove button, and the empty message -->',
      }),
    },
    visible: [
      scenarioWith("All of them", [{ respond: true }], [{ selector: "li", count: 3 }], {
        api: { "GET /api/students": { body: STUDENTS } },
      }),
      scenarioWith(
        "Searching",
        [{ respond: true }, { type: "#search", text: "AS" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Asha Remove" },
        ],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "No matches",
        [{ respond: true }, { type: "#search", text: "zzz" }],
        [
          { selector: "li", count: 0 },
          { selector: "#none", text: "No matches" },
        ],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
      scenarioWith(
        "Deleting",
        [{ respond: true }, { click: "li:nth-of-type(2) .remove" }, { respond: true }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(2)", text: "Bina Remove" },
        ],
        {
          api: { "GET /api/students": { body: STUDENTS }, "DELETE /api/students/2": { body: {} } },
          sent: [{ method: "DELETE", url: "/api/students/2" }],
        },
      ),
      scenarioWith(
        "A failed delete keeps the student",
        [{ respond: true }, { click: ".remove" }, { respond: true }],
        [{ selector: "li", count: 3 }],
        {
          api: {
            "GET /api/students": { body: STUDENTS },
            "DELETE /api/students/1": { status: 500, body: {} },
          },
        },
      ),
    ],
    solution: {
      "app.config.ts": HTTP_CONFIG,
      "app.component.ts": cmp({
        core: ["signal", "inject", "computed"],
        lines: [
          'import { HttpClient } from "@angular/common/http";',
          'import { FormsModule } from "@angular/forms";',
        ],
        imports: ["FormsModule"],
        body: '  private http = inject(HttpClient);\n  students = signal<{ id: number; name: string }[]>([]);\n  term = signal("");\n  shown = computed(() => this.students().filter((s) => s.name.toLowerCase().includes(this.term().toLowerCase())));\n\n  constructor() {\n    this.http.get<{ id: number; name: string }[]>("/api/students").subscribe((l) => this.students.set(l));\n  }\n\n  get query() {\n    return this.term();\n  }\n  set query(value: string) {\n    this.term.set(value);\n  }\n\n  remove(id: number) {\n    this.http.delete(`/api/students/${id}`).subscribe({\n      next: () => this.students.update((l) => l.filter((s) => s.id !== id)),\n      error: () => {},\n    });\n  }',
        template:
          '    <input id="search" [(ngModel)]="query" />\n    <ul>\n      @for (s of shown(); track s.id) {\n        <li>{{ s.name }} <button class="remove" (click)="remove(s.id)">Remove</button></li>\n      }\n    </ul>\n    @if (shown().length === 0) {\n      <p id="none">No matches</p>\n    }',
      }),
    },
    hints: [
      "shown = computed(() => this.students().filter(...)) must read a signal, so keep the search text in a signal too.",
      "To use a signal with [(ngModel)], give the class a getter and a setter that read and write the signal (or use a plain field and a method).",
      "this.http.delete(`/api/students/${id}`).subscribe({ next: () => this.students.update(...) }).",
    ],
    mistakes: [
      "Removing the student before the server has answered",
      "A computed that reads a plain field (it never updates)",
    ],
  },

  /* ------------------------------------------------------------------------- 6: routing */
  {
    id: "ng-6-easy",
    module: "ng-6",
    difficulty: "easy",
    title: "Two pages and a menu",
    text: [
      '`app.routes.ts` is empty. Add the routes: `` (the home page, `HomeComponent`) and `about` (`AboutComponent`). In `app.component.ts`, add the menu `<a id="home" routerLink="/">` and `<a id="about" routerLink="/about">`, and the `<router-outlet />` where the page appears.',
    ],
    starter: {
      "app.config.ts": ROUTER_CONFIG,
      "app.routes.ts":
        'import { Routes } from "@angular/router";\n\nexport const routes: Routes = [];\n',
      "home.component.ts": stub("HomeComponent", "app-home", "    <h1>Home</h1>"),
      "about.component.ts": stub("AboutComponent", "app-about", "    <h1>About</h1>"),
      "app.component.ts": cmp({ template: "    <nav></nav>\n    <main></main>" }),
    },
    visible: [
      scenario(
        "The home page",
        [],
        [
          { selector: "h1", text: "Home" },
          { selector: "nav a", count: 2 },
        ],
      ),
      scenario("Going to About", [{ click: "#about" }], [{ selector: "h1", text: "About" }]),
    ],
    hidden: [
      scenario(
        "And back",
        [{ click: "#about" }, { click: "#home" }],
        [{ selector: "h1", text: "Home" }],
      ),
      scenarioWith(
        "Opening on /about",
        [],
        [
          { selector: "h1", text: "About" },
          { selector: "h1", count: 1 },
        ],
        { at: "/about" },
      ),
    ],
    solution: {
      "app.config.ts": ROUTER_CONFIG,
      "app.routes.ts":
        'import { Routes } from "@angular/router";\nimport { HomeComponent } from "./home.component";\nimport { AboutComponent } from "./about.component";\n\nexport const routes: Routes = [\n  { path: "", component: HomeComponent },\n  { path: "about", component: AboutComponent },\n];\n',
      "home.component.ts": stub("HomeComponent", "app-home", "    <h1>Home</h1>"),
      "about.component.ts": stub("AboutComponent", "app-about", "    <h1>About</h1>"),
      "app.component.ts": cmp({
        lines: ['import { RouterLink, RouterOutlet } from "@angular/router";'],
        imports: ["RouterLink", "RouterOutlet"],
        template:
          '    <nav>\n      <a id="home" routerLink="/">Home</a>\n      <a id="about" routerLink="/about">About</a>\n    </nav>\n    <main>\n      <router-outlet />\n    </main>',
      }),
    },
    hints: [
      "A route is { path: 'about', component: AboutComponent }. The home page has the empty path ''.",
      "routerLink makes a link that does not reload the page; it needs RouterLink in imports.",
      "<router-outlet /> is the hole where the page of the current route is drawn (RouterOutlet in imports).",
    ],
    mistakes: ["Using href, which reloads the whole page", "Forgetting RouterOutlet in imports"],
  },
  {
    id: "ng-6-medium",
    module: "ng-6",
    difficulty: "medium",
    title: "A page for each student",
    text: [
      'Add the route `students/:id` (`StudentComponent`) and use the **route parameter** as a component input: `withComponentInputBinding()` is already on, so `id = input.required<string>()` receives it. The page shows `<h1 id="who">Student ID</h1>`.',
      "The list on the home page links each student to their page with `[routerLink]=\"['/students', s.id]\"`. Add a `**` route that shows `NotFoundComponent` (`<h1>Not found</h1>`).",
    ],
    starter: {
      "app.config.ts": ROUTER_CONFIG,
      "app.routes.ts":
        'import { Routes } from "@angular/router";\nimport { HomeComponent } from "./home.component";\n\nexport const routes: Routes = [{ path: "", component: HomeComponent }];\n',
      "home.component.ts": cmp({
        name: "HomeComponent",
        selector: "app-home",
        lines: ['import { RouterLink } from "@angular/router";'],
        imports: ["RouterLink"],
        body: '  students = [\n    { id: 1, name: "Asha" },\n    { id: 2, name: "Ravi" },\n  ];',
        template:
          "    <h1>Home</h1>\n    <ul>\n      @for (s of students; track s.id) {\n        <li>{{ s.name }}</li>\n      }\n    </ul>",
      }),
      "student.component.ts": stub(
        "StudentComponent",
        "app-student",
        '    <h1 id="who">Student</h1>',
      ),
      "not-found.component.ts": stub(
        "NotFoundComponent",
        "app-not-found",
        "    <h1>Not found</h1>",
      ),
      "app.component.ts": cmp({
        lines: ['import { RouterOutlet } from "@angular/router";'],
        imports: ["RouterOutlet"],
        template: "    <router-outlet />",
      }),
    },
    visible: [
      scenario("The links", [], [{ selector: "li a", count: 2 }]),
      scenario(
        "Opening a student",
        [{ click: "li:nth-of-type(2) a" }],
        [{ selector: "#who", text: "Student 2" }],
      ),
    ],
    hidden: [
      scenarioWith(
        "Opening on a student's address",
        [],
        [{ selector: "#who", text: "Student 7" }],
        { at: "/students/7" },
      ),
      scenarioWith("An address that does not exist", [], [{ selector: "h1", text: "Not found" }], {
        at: "/nowhere/at/all",
      }),
      scenario(
        "The first student",
        [{ click: "li:nth-of-type(1) a" }],
        [{ selector: "#who", text: "Student 1" }],
      ),
    ],
    solution: {
      "app.config.ts": ROUTER_CONFIG,
      "app.routes.ts":
        'import { Routes } from "@angular/router";\nimport { HomeComponent } from "./home.component";\nimport { StudentComponent } from "./student.component";\nimport { NotFoundComponent } from "./not-found.component";\n\nexport const routes: Routes = [\n  { path: "", component: HomeComponent },\n  { path: "students/:id", component: StudentComponent },\n  { path: "**", component: NotFoundComponent },\n];\n',
      "home.component.ts": cmp({
        name: "HomeComponent",
        selector: "app-home",
        lines: ['import { RouterLink } from "@angular/router";'],
        imports: ["RouterLink"],
        body: '  students = [\n    { id: 1, name: "Asha" },\n    { id: 2, name: "Ravi" },\n  ];',
        template:
          "    <h1>Home</h1>\n    <ul>\n      @for (s of students; track s.id) {\n        <li><a [routerLink]=\"['/students', s.id]\">{{ s.name }}</a></li>\n      }\n    </ul>",
      }),
      "student.component.ts": cmp({
        name: "StudentComponent",
        selector: "app-student",
        core: ["input"],
        body: "  id = input.required<string>();",
        template: '    <h1 id="who">Student {{ id() }}</h1>',
      }),
      "not-found.component.ts": stub(
        "NotFoundComponent",
        "app-not-found",
        "    <h1>Not found</h1>",
      ),
      "app.component.ts": cmp({
        lines: ['import { RouterOutlet } from "@angular/router";'],
        imports: ["RouterOutlet"],
        template: "    <router-outlet />",
      }),
    },
    hints: [
      "{ path: 'students/:id', component: StudentComponent }: the :id is a parameter.",
      "With withComponentInputBinding(), a parameter named id arrives in an input named id.",
      "The path '**' matches anything; put it last, because the first match wins.",
    ],
    mistakes: [
      "Putting ** before the other routes",
      "Reading the parameter from a plain field instead of an input",
    ],
  },
  {
    id: "ng-6-hard",
    module: "ng-6",
    difficulty: "hard",
    title: "A guarded page and a redirect",
    text: [
      'The `AuthService` (given) has `loggedIn` (a signal) and `login()`. Write the routes: `` redirects to `courses` (`pathMatch: "full"`); `courses` shows `CoursesComponent`; `admin` shows `AdminComponent` but is protected by a **guard** (`canActivate`): when nobody is logged in, the guard sends the student to `login` with `router.parseUrl("/login")`; `login` shows `LoginComponent` (a button `#login` that calls `login()` and navigates to `/admin`).',
      'The menu in `app.component.ts` marks the current link with `routerLinkActive="on"`.',
    ],
    starter: {
      "app.config.ts": ROUTER_CONFIG,
      "auth.service.ts":
        'import { Injectable, signal } from "@angular/core";\n\n@Injectable({ providedIn: "root" })\nexport class AuthService {\n  loggedIn = signal(false);\n  login() {\n    this.loggedIn.set(true);\n  }\n}\n',
      "courses.component.ts": stub("CoursesComponent", "app-courses", "    <h1>Courses</h1>"),
      "admin.component.ts": stub("AdminComponent", "app-admin", "    <h1>Admin</h1>"),
      "login.component.ts": cmp({
        name: "LoginComponent",
        selector: "app-login",
        core: ["inject"],
        lines: [
          'import { Router } from "@angular/router";',
          'import { AuthService } from "./auth.service";',
        ],
        body: '  private auth = inject(AuthService);\n  private router = inject(Router);\n\n  login() {\n    this.auth.login();\n    this.router.navigateByUrl("/admin");\n  }',
        template: '    <h1>Log in</h1>\n    <button id="login" (click)="login()">Log in</button>',
      }),
      "app.routes.ts":
        'import { Routes } from "@angular/router";\n\nexport const routes: Routes = [];\n',
      "app.component.ts": cmp({
        lines: ['import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";'],
        imports: ["RouterLink", "RouterLinkActive", "RouterOutlet"],
        template:
          '    <nav>\n      <a id="courses" routerLink="/courses">Courses</a>\n      <a id="admin" routerLink="/admin">Admin</a>\n    </nav>\n    <router-outlet />',
      }),
    },
    visible: [
      scenario("The redirect", [], [{ selector: "h1", text: "Courses" }]),
      scenario("A closed door", [{ click: "#admin" }], [{ selector: "h1", text: "Log in" }]),
    ],
    hidden: [
      scenario(
        "Logging in",
        [{ click: "#admin" }, { click: "#login" }],
        [{ selector: "h1", text: "Admin" }],
      ),
      scenarioWith("Straight to the admin page", [], [{ selector: "h1", text: "Log in" }], {
        at: "/admin",
      }),
      scenario(
        "The active link",
        [],
        [
          { selector: "#courses", hasClass: "on" },
          { selector: ".on", count: 1 },
        ],
      ),
      scenario(
        "Open after logging in",
        [{ click: "#admin" }, { click: "#login" }, { click: "#courses" }, { click: "#admin" }],
        [{ selector: "h1", text: "Admin" }],
      ),
    ],
    solution: {
      "app.config.ts": ROUTER_CONFIG,
      "auth.service.ts":
        'import { Injectable, signal } from "@angular/core";\n\n@Injectable({ providedIn: "root" })\nexport class AuthService {\n  loggedIn = signal(false);\n  login() {\n    this.loggedIn.set(true);\n  }\n}\n',
      "courses.component.ts": stub("CoursesComponent", "app-courses", "    <h1>Courses</h1>"),
      "admin.component.ts": stub("AdminComponent", "app-admin", "    <h1>Admin</h1>"),
      "login.component.ts": cmp({
        name: "LoginComponent",
        selector: "app-login",
        core: ["inject"],
        lines: [
          'import { Router } from "@angular/router";',
          'import { AuthService } from "./auth.service";',
        ],
        body: '  private auth = inject(AuthService);\n  private router = inject(Router);\n\n  login() {\n    this.auth.login();\n    this.router.navigateByUrl("/admin");\n  }',
        template: '    <h1>Log in</h1>\n    <button id="login" (click)="login()">Log in</button>',
      }),
      "app.routes.ts":
        'import { inject } from "@angular/core";\nimport { CanActivateFn, Router, Routes } from "@angular/router";\nimport { AuthService } from "./auth.service";\nimport { CoursesComponent } from "./courses.component";\nimport { AdminComponent } from "./admin.component";\nimport { LoginComponent } from "./login.component";\n\nconst loggedInGuard: CanActivateFn = () => {\n  const auth = inject(AuthService);\n  const router = inject(Router);\n  return auth.loggedIn() ? true : router.parseUrl("/login");\n};\n\nexport const routes: Routes = [\n  { path: "", redirectTo: "courses", pathMatch: "full" },\n  { path: "courses", component: CoursesComponent },\n  { path: "admin", component: AdminComponent, canActivate: [loggedInGuard] },\n  { path: "login", component: LoginComponent },\n];\n',
      "app.component.ts": cmp({
        lines: ['import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";'],
        imports: ["RouterLink", "RouterLinkActive", "RouterOutlet"],
        template:
          '    <nav>\n      <a id="courses" routerLink="/courses" routerLinkActive="on">Courses</a>\n      <a id="admin" routerLink="/admin" routerLinkActive="on">Admin</a>\n    </nav>\n    <router-outlet />',
      }),
    },
    hints: [
      "A guard is a function: const guard: CanActivateFn = () => { ... }. It can call inject() inside.",
      "Return true to let the student in, or router.parseUrl('/login') to send them elsewhere.",
      "{ path: '', redirectTo: 'courses', pathMatch: 'full' }, and canActivate: [guard] on the admin route.",
    ],
    mistakes: [
      "Returning false (the page stays blank instead of going to login)",
      "A redirect without pathMatch: 'full'",
    ],
  },

  /* ------------------------------------------------------------------------ level test */
  ...intermediateTest(),
];

function intermediateTest(): NgSpec[] {
  const nameBox = (extra = "") =>
    cmp({
      lines: ['import { FormsModule } from "@angular/forms";'],
      imports: ["FormsModule"],
      body: '  text = "";',
      template: `    <input id="text" [(ngModel)]="text" />\n${extra}`,
    });
  return [
    {
      id: "ng-it-1",
      module: "ng-test",
      difficulty: "easy",
      title: "Count the letters",
      text: [
        'Connect `#text` with `[(ngModel)]`, and show `<p id="count">N letters</p>` (the length of the text).',
      ],
      starter: {
        "app.component.ts": cmp({
          body: '  text = "";',
          template: '    <input id="text" />\n    <p id="count">0 letters</p>',
        }),
      },
      visible: [
        scenario("Empty", [], [{ selector: "#count", text: "0 letters" }]),
        scenario(
          "Typing",
          [{ type: "#text", text: "angular" }],
          [{ selector: "#count", text: "7 letters" }],
        ),
      ],
      hidden: [
        scenario(
          "Changing",
          [
            { type: "#text", text: "ab" },
            { type: "#text", text: "abcd" },
          ],
          [{ selector: "#count", text: "4 letters" }],
        ),
      ],
      solution: { "app.component.ts": nameBox('    <p id="count">{{ text.length }} letters</p>') },
      hints: NONE,
      mistakes: ["Forgetting FormsModule"],
    },
    {
      id: "ng-it-2",
      module: "ng-test",
      difficulty: "easy",
      title: "Agree to the terms",
      text: [
        'A checkbox `#agree` connected with `[(ngModel)]` to `agreed`. The button `#go` is disabled until it is checked. When checked, `<p id="ok">Thank you</p>` shows.',
      ],
      starter: {
        "app.component.ts": cmp({
          body: "  agreed = false;",
          template: '    <input id="agree" type="checkbox" />\n    <button id="go">Go</button>',
        }),
      },
      visible: [
        scenario(
          "Not yet",
          [],
          [
            { selector: "#go", disabled: true },
            { selector: "#ok", exists: false },
          ],
        ),
      ],
      hidden: [
        scenario(
          "Checked",
          [{ click: "#agree" }],
          [
            { selector: "#go", disabled: false },
            { selector: "#ok", text: "Thank you" },
          ],
        ),
        scenario(
          "Unchecked again",
          [{ click: "#agree" }, { click: "#agree" }],
          [{ selector: "#go", disabled: true }],
        ),
      ],
      solution: {
        "app.component.ts": cmp({
          lines: ['import { FormsModule } from "@angular/forms";'],
          imports: ["FormsModule"],
          body: "  agreed = false;",
          template:
            '    <input id="agree" type="checkbox" [(ngModel)]="agreed" />\n    <button id="go" [disabled]="!agreed">Go</button>\n    @if (agreed) {\n      <p id="ok">Thank you</p>\n    }',
        }),
      },
      hints: NONE,
      mistakes: ["Using [checked] only"],
    },
    {
      id: "ng-it-3",
      module: "ng-test",
      difficulty: "medium",
      title: "Pick a level",
      text: [
        'A `<select id="level">` with the options `beginner`, `intermediate` and `advanced`, connected to `level` with `[(ngModel)]` (it starts as `beginner`). `<p id="pick">You chose LEVEL</p>` follows it.',
      ],
      starter: {
        "app.component.ts": cmp({
          body: '  level = "beginner";',
          template:
            '    <select id="level">\n      <option value="beginner">beginner</option>\n      <option value="intermediate">intermediate</option>\n      <option value="advanced">advanced</option>\n    </select>\n    <p id="pick">You chose beginner</p>',
        }),
      },
      visible: [scenario("The start", [], [{ selector: "#pick", text: "You chose beginner" }])],
      hidden: [
        scenario(
          "Choosing",
          [{ select: "#level", value: "advanced" }],
          [{ selector: "#pick", text: "You chose advanced" }],
        ),
      ],
      solution: {
        "app.component.ts": cmp({
          lines: ['import { FormsModule } from "@angular/forms";'],
          imports: ["FormsModule"],
          body: '  level = "beginner";',
          template:
            '    <select id="level" [(ngModel)]="level">\n      <option value="beginner">beginner</option>\n      <option value="intermediate">intermediate</option>\n      <option value="advanced">advanced</option>\n    </select>\n    <p id="pick">You chose {{ level }}</p>',
        }),
      },
      hints: NONE,
      mistakes: ["Forgetting FormsModule"],
    },
    {
      id: "ng-it-4",
      module: "ng-test",
      difficulty: "medium",
      title: "The first course",
      text: [
        'Get `/api/courses` (a list of titles) with `HttpClient`. Show `<h1 id="first">First: TITLE</h1>` for the first title, and `<p id="total">N courses</p>`. While loading, `<p id="status">Loading...</p>`; if it fails, `<p id="error">Could not load</p>`.',
      ],
      starter: {
        "app.config.ts": HTTP_CONFIG,
        "app.component.ts": cmp({
          core: ["signal", "inject"],
          lines: ['import { HttpClient } from "@angular/common/http";'],
          body: '  private http = inject(HttpClient);\n  titles = signal<string[]>([]);\n  state = signal<"loading" | "ready" | "error">("loading");',
          template: '    <p id="status">Loading...</p>',
        }),
      },
      visible: [
        scenarioWith("Loading", [], [{ selector: "#status", text: "Loading..." }], {
          api: { "GET /api/courses": { body: ["Python", "Go"] } },
        }),
        scenarioWith(
          "Loaded",
          [{ respond: true }],
          [
            { selector: "#first", text: "First: Python" },
            { selector: "#total", text: "2 courses" },
            { selector: "#status", exists: false },
          ],
          { api: { "GET /api/courses": { body: ["Python", "Go"] } } },
        ),
      ],
      hidden: [
        scenarioWith(
          "Failing",
          [{ respond: true }],
          [
            { selector: "#error", text: "Could not load" },
            { selector: "#status", exists: false },
            { selector: "#first", exists: false },
          ],
          { api: { "GET /api/courses": { status: 500, body: {} } } },
        ),
        scenarioWith(
          "One course",
          [{ respond: true }],
          [
            { selector: "#first", text: "First: Java" },
            { selector: "#total", text: "1 courses" },
          ],
          { api: { "GET /api/courses": { body: ["Java"] } } },
        ),
      ],
      solution: {
        "app.config.ts": HTTP_CONFIG,
        "app.component.ts": cmp({
          core: ["signal", "inject"],
          lines: ['import { HttpClient } from "@angular/common/http";'],
          body: '  private http = inject(HttpClient);\n  titles = signal<string[]>([]);\n  state = signal<"loading" | "ready" | "error">("loading");\n\n  constructor() {\n    this.http.get<string[]>("/api/courses").subscribe({\n      next: (list) => {\n        this.titles.set(list);\n        this.state.set("ready");\n      },\n      error: () => this.state.set("error"),\n    });\n  }',
          template:
            '    @if (state() === "loading") {\n      <p id="status">Loading...</p>\n    } @else if (state() === "error") {\n      <p id="error">Could not load</p>\n    } @else {\n      <h1 id="first">First: {{ titles()[0] }}</h1>\n      <p id="total">{{ titles().length }} courses</p>\n    }',
        }),
      },
      hints: NONE,
      mistakes: ["Not handling the error"],
    },
    {
      id: "ng-it-5",
      module: "ng-test",
      difficulty: "medium",
      title: "A page with a parameter",
      text: [
        'Routes: `` shows `HomeComponent`; `course/:slug` shows `CourseComponent`, which shows `<h1 id="slug">Course SLUG</h1>` (the parameter arrives as an input). The home page has a link `#go` to `/course/angular`.',
      ],
      starter: {
        "app.config.ts": ROUTER_CONFIG,
        "app.routes.ts":
          'import { Routes } from "@angular/router";\nimport { HomeComponent } from "./home.component";\n\nexport const routes: Routes = [{ path: "", component: HomeComponent }];\n',
        "home.component.ts": stub(
          "HomeComponent",
          "app-home",
          '    <h1>Home</h1>\n    <a id="go">Open Angular</a>',
        ),
        "course.component.ts": stub(
          "CourseComponent",
          "app-course",
          '    <h1 id="slug">Course</h1>',
        ),
        "app.component.ts": cmp({
          lines: ['import { RouterOutlet } from "@angular/router";'],
          imports: ["RouterOutlet"],
          template: "    <router-outlet />",
        }),
      },
      visible: [
        scenario("The link", [{ click: "#go" }], [{ selector: "#slug", text: "Course angular" }]),
      ],
      hidden: [
        scenarioWith("Another course", [], [{ selector: "#slug", text: "Course python" }], {
          at: "/course/python",
        }),
      ],
      solution: {
        "app.config.ts": ROUTER_CONFIG,
        "app.routes.ts":
          'import { Routes } from "@angular/router";\nimport { HomeComponent } from "./home.component";\nimport { CourseComponent } from "./course.component";\n\nexport const routes: Routes = [\n  { path: "", component: HomeComponent },\n  { path: "course/:slug", component: CourseComponent },\n];\n',
        "home.component.ts": cmp({
          name: "HomeComponent",
          selector: "app-home",
          lines: ['import { RouterLink } from "@angular/router";'],
          imports: ["RouterLink"],
          template:
            '    <h1>Home</h1>\n    <a id="go" routerLink="/course/angular">Open Angular</a>',
        }),
        "course.component.ts": cmp({
          name: "CourseComponent",
          selector: "app-course",
          core: ["input"],
          body: "  slug = input.required<string>();",
          template: '    <h1 id="slug">Course {{ slug() }}</h1>',
        }),
        "app.component.ts": cmp({
          lines: ['import { RouterOutlet } from "@angular/router";'],
          imports: ["RouterOutlet"],
          template: "    <router-outlet />",
        }),
      },
      hints: NONE,
      mistakes: ["Naming the parameter and the input differently"],
    },
    {
      id: "ng-it-6",
      module: "ng-test",
      difficulty: "hard",
      title: "A contact form",
      text: [
        'A reactive form with `email` (required, valid email) and `message` (required, at least 10 characters). The button `#send` is disabled while the form is invalid. Sending shows `<p id="sent">Sent to EMAIL</p>` and **resets** the form (the button is disabled again).',
      ],
      starter: {
        "app.component.ts": cmp({
          body: '  sent = "";',
          template:
            '    <form id="form">\n      <input id="email" />\n      <textarea id="message"></textarea>\n      <button id="send">Send</button>\n    </form>\n    <p id="sent">{{ sent }}</p>',
        }),
      },
      visible: [
        scenario("Waiting", [], [{ selector: "#send", disabled: true }]),
        scenario(
          "Ready",
          [
            { type: "#email", text: "a@b.in" },
            { type: "#message", text: "Hello there, friends" },
          ],
          [{ selector: "#send", disabled: false }],
        ),
      ],
      hidden: [
        scenario(
          "Short message",
          [
            { type: "#email", text: "a@b.in" },
            { type: "#message", text: "Hi" },
          ],
          [{ selector: "#send", disabled: true }],
        ),
        scenario(
          "Bad email",
          [
            { type: "#email", text: "nope" },
            { type: "#message", text: "Hello there, friends" },
          ],
          [{ selector: "#send", disabled: true }],
        ),
        scenario(
          "Sending",
          [
            { type: "#email", text: "a@b.in" },
            { type: "#message", text: "Hello there, friends" },
            { submit: "#form" },
          ],
          [
            { selector: "#sent", text: "Sent to a@b.in" },
            { selector: "#send", disabled: true },
            { selector: "#email", value: "" },
          ],
        ),
      ],
      solution: {
        "app.component.ts": cmp({
          core: ["inject"],
          lines: ['import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";'],
          imports: ["ReactiveFormsModule"],
          body: '  private fb = inject(FormBuilder);\n  form = this.fb.group({\n    email: ["", [Validators.required, Validators.email]],\n    message: ["", [Validators.required, Validators.minLength(10)]],\n  });\n  sent = "";\n\n  send() {\n    this.sent = `Sent to ${this.form.value.email}`;\n    this.form.reset();\n  }',
          template:
            '    <form id="form" [formGroup]="form" (ngSubmit)="send()">\n      <input id="email" formControlName="email" />\n      <textarea id="message" formControlName="message"></textarea>\n      <button id="send" [disabled]="form.invalid">Send</button>\n    </form>\n    <p id="sent">{{ sent }}</p>',
        }),
      },
      hints: NONE,
      mistakes: ["Reading the email after reset()"],
    },
  ];
}
