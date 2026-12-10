import type { Check, Files } from "@witness/shared";
import { LESSONS, getTask } from "@witness/content";
import { TASKS_PRIVATE } from "@witness/content/private";
import { describe, expect, it } from "vitest";
import { quickjsGrader } from "./grader.js";

const scenario = (
  label: string,
  steps: Extract<Check, { kind: "scenario" }>["steps"],
  expectations: Extract<Check, { kind: "scenario" }>["expect"],
  extra: Partial<Extract<Check, { kind: "scenario" }>> = {},
): Check => ({ kind: "scenario", label, steps, expect: expectations, ...extra });

const grade = (files: Files, checks: Check[]) => quickjsGrader.grade(files, checks, "angular");

describe("the Angular engine", () => {
  it("runs signals, control flow, inputs and outputs, ngModel and a service", async () => {
    const files: Files = {
      "app.component.ts": `import { Component, signal, computed, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { CardComponent } from "./card.component";
import { TodoService } from "./todo.service";

@Component({
  selector: "app-root",
  imports: [FormsModule, CommonModule, CardComponent],
  template: \`
    <h1>{{ title }}</h1>
    <button id="inc" (click)="count.set(count() + 1)">Count {{ count() }}</button>
    <p id="double">{{ double() }}</p>
    <input id="name" [(ngModel)]="name" />
    <p id="hello">Hello, {{ name | uppercase }}</p>
    @if (count() > 1) { <p id="big">big</p> } @else { <p id="small">small</p> }
    <ul>
      @for (t of todos.items(); track t.id) { <li>{{ t.text }}</li> } @empty { <li>none</li> }
    </ul>
    <button id="add" (click)="todos.add('x' + count())">Add</button>
    <app-card title="Hi" [n]="count()" (picked)="last = $event"><b>inner</b></app-card>
    <p id="last">{{ last }}</p>
    <p *ngIf="count() === 3" id="three">three</p>
  \`,
})
export class AppComponent {
  title = "Demo";
  count = signal(0);
  double = computed(() => this.count() * 2);
  name = "asha";
  last = "";
  todos = inject(TodoService);
}
`,
      "todo.service.ts": `import { Injectable, signal } from "@angular/core";
@Injectable({ providedIn: "root" })
export class TodoService {
  items = signal<{ id: number; text: string }[]>([]);
  private next = 1;
  add(text: string) { this.items.update((l) => [...l, { id: this.next++, text }]); }
}
`,
      "card.component.ts": `import { Component, input, output } from "@angular/core";
@Component({
  selector: "app-card",
  template: \`<section><h2>{{ title() }}</h2><ng-content /><button class="pick" (click)="picked.emit('n' + n())">Pick</button></section>\`,
})
export class CardComponent {
  title = input("");
  n = input(0);
  picked = output<string>();
}
`,
    };
    const results = await grade(files, [
      scenario(
        "start",
        [],
        [
          { selector: "h1", text: "Demo" },
          { selector: "#inc", text: "Count 0" },
          { selector: "#double", text: "0" },
          { selector: "#hello", text: "Hello, ASHA" },
          { selector: "#small", exists: true },
          { selector: "li", text: "none" },
          { selector: "app-card h2", text: "Hi" },
          { selector: "app-card b", text: "inner" },
        ],
      ),
      scenario(
        "click",
        [{ click: "#inc" }, { click: "#inc" }],
        [
          { selector: "#inc", text: "Count 2" },
          { selector: "#double", text: "4" },
          { selector: "#big", exists: true },
          { selector: "#small", exists: false },
        ],
      ),
      scenario(
        "ngIf",
        [{ click: "#inc" }, { click: "#inc" }, { click: "#inc" }],
        [{ selector: "#three", exists: true }],
      ),
      scenario(
        "typing",
        [{ type: "#name", text: "ravi" }],
        [{ selector: "#hello", text: "Hello, RAVI" }],
      ),
      scenario(
        "service",
        [{ click: "#inc" }, { click: "#add" }, { click: "#add" }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1)", text: "x1" },
        ],
      ),
      scenario("output", [{ click: ".pick" }], [{ selector: "#last", text: "n0" }]),
    ]);
    expect(results.filter((r) => !r.passed)).toEqual([]);
  });

  it("runs the router, HttpClient and reactive forms", async () => {
    const files: Files = {
      "main.ts": `import { bootstrapApplication } from "@angular/platform-browser";
import { appConfig } from "./app.config";
import { AppComponent } from "./app.component";
bootstrapApplication(AppComponent, appConfig);`,
      "app.config.ts": `import { ApplicationConfig } from "@angular/core";
import { provideRouter, withComponentInputBinding } from "@angular/router";
import { provideHttpClient } from "@angular/common/http";
import { routes } from "./app.routes";
export const appConfig: ApplicationConfig = { providers: [provideRouter(routes, withComponentInputBinding()), provideHttpClient()] };`,
      "app.routes.ts": `import { Routes } from "@angular/router";
import { HomeComponent } from "./home.component";
import { StudentComponent } from "./student.component";
import { FormComponent } from "./form.component";
export const routes: Routes = [
  { path: "", component: HomeComponent, title: "Home" },
  { path: "students/:id", component: StudentComponent },
  { path: "form", component: FormComponent },
  { path: "old", redirectTo: "", pathMatch: "full" },
  { path: "**", component: HomeComponent },
];`,
      "app.component.ts": `import { Component } from "@angular/core";
import { RouterOutlet, RouterLink, RouterLinkActive } from "@angular/router";
@Component({
  selector: "app-root",
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: \`<nav><a id="home" routerLink="/" routerLinkActive="on">Home</a> <a id="form" routerLink="/form" routerLinkActive="on">Form</a></nav><router-outlet />\`,
})
export class AppComponent {}`,
      "home.component.ts": `import { Component, inject, signal } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { RouterLink } from "@angular/router";
import { AsyncPipe } from "@angular/common";
import { catchError, of } from "rxjs";
@Component({
  selector: "app-home",
  imports: [RouterLink, AsyncPipe],
  template: \`<h1>Home</h1>
    @if (loading()) { <p id="loading">Loading...</p> }
    @if (error()) { <p id="error">{{ error() }}</p> }
    <ul>@for (s of students(); track s.id) { <li><a [routerLink]="['/students', s.id]">{{ s.name }}</a></li> }</ul>
    <p id="async">{{ (names$ | async)?.length }}</p>\`,
})
export class HomeComponent {
  private http = inject(HttpClient);
  students = signal<{ id: number; name: string }[]>([]);
  loading = signal(true);
  error = signal("");
  names$ = this.http.get<{ id: number; name: string }[]>("/api/students").pipe(catchError(() => of([])));
  constructor() {
    this.http.get<{ id: number; name: string }[]>("/api/students").subscribe({
      next: (list) => { this.students.set(list); this.loading.set(false); },
      error: (e) => { this.error.set("Could not load: " + e.status); this.loading.set(false); },
    });
  }
}`,
      "student.component.ts": `import { Component, input } from "@angular/core";
@Component({ selector: "app-student", template: \`<h1 id="who">Student {{ id() }}</h1>\` })
export class StudentComponent { id = input.required<string>(); }`,
      "form.component.ts": `import { Component } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { inject } from "@angular/core";
@Component({
  selector: "app-form",
  imports: [ReactiveFormsModule],
  template: \`<form [formGroup]="form" (ngSubmit)="save()" id="f">
    <input id="email" formControlName="email" />
    @if (form.get('email')?.invalid && form.get('email')?.touched) { <p id="err">Bad email</p> }
    <button id="go" [disabled]="form.invalid">Save</button>
  </form><p id="saved">{{ saved }}</p>\`,
})
export class FormComponent {
  fb = inject(FormBuilder);
  form = this.fb.group({ email: ["", [Validators.required, Validators.email]] });
  saved = "";
  save() { this.saved = "Saved " + this.form.value.email; }
}`,
    };
    const api = {
      "GET /api/students": {
        body: [
          { id: 1, name: "Asha" },
          { id: 2, name: "Ravi" },
        ],
      },
    };
    const results = await grade(files, [
      scenario("loading then list", [], [{ selector: "#loading", text: "Loading..." }], { api }),
      scenario(
        "list",
        [{ respond: true }],
        [
          { selector: "li", count: 2 },
          { selector: "#loading", exists: false },
          { selector: "#home", hasClass: "on" },
          { selector: "#async", text: "2" },
        ],
        { api },
      ),
      scenario(
        "an error",
        [{ respond: true }],
        [{ selector: "#error", text: "Could not load: 500" }],
        { api: { "GET /api/students": { status: 500, body: {} } } },
      ),
      scenario(
        "navigate",
        [{ respond: true }, { click: "li:nth-of-type(2) a" }],
        [{ selector: "#who", text: "Student 2" }],
        { api },
      ),
      scenario("start at a route", [], [{ selector: "#who", text: "Student 7" }], {
        at: "/students/7",
      }),
      scenario("wildcard", [{ respond: true }], [{ selector: "h1", text: "Home" }], {
        at: "/nope",
        api,
      }),
      scenario("redirect", [{ respond: true }], [{ selector: "h1", text: "Home" }], {
        at: "/old",
        api,
      }),
      scenario(
        "form",
        [
          { type: "#email", text: "bad" },
          { expect: [{ selector: "#go", disabled: true }] },
          { type: "#email", text: "a@b.in" },
          { submit: "#f" },
        ],
        [
          { selector: "#saved", text: "Saved a@b.in" },
          { selector: "#go", disabled: false },
        ],
        { at: "/form" },
      ),
      scenario(
        "form error",
        [{ type: "#email", text: "bad" }, { submit: "#f" }],
        [{ selector: "#err", text: "Bad email" }],
        { at: "/form" },
      ),
    ]);
    expect(results.filter((r) => !r.passed)).toEqual([]);
  });
  const ngIds = Object.keys(TASKS_PRIVATE).filter((id) => id.startsWith("ng-"));

  it("has 18 lessons and 45 tasks", () => {
    expect(ngIds).toHaveLength(45);
  });

  it.each(ngIds)(
    "task %s: the starter does not pass every check",
    async (id) => {
      const task = getTask(id);
      const secret = TASKS_PRIVATE[id];
      if (!task || !secret) throw new Error(id);
      const results = await quickjsGrader.grade(
        task.starter,
        [...task.visibleChecks, ...secret.hiddenChecks],
        task.language,
      );
      expect(results.some((r) => !r.passed)).toBe(true);
    },
    30_000,
  );

  const tryits = LESSONS.flatMap((lesson) =>
    lesson.id.startsWith("ng-")
      ? lesson.blocks.flatMap((block) =>
          block.type === "tryit" && block.language === "angular"
            ? [[lesson.id, block.code] as const]
            : [],
        )
      : [],
  );

  it("has a runnable example in each of the 18 lessons", () => {
    expect(tryits).toHaveLength(18);
  });

  it.each(tryits)(
    "lesson %s: the example component renders",
    async (_id, code) => {
      const results = await quickjsGrader.grade(
        { "app.component.ts": code },
        [
          {
            kind: "scenario",
            label: "renders",
            steps: [],
            expect: [{ selector: "app-root *", exists: true }],
          },
        ],
        "angular",
      );
      expect(results.filter((r) => !r.passed)).toEqual([]);
    },
    30_000,
  );
});
