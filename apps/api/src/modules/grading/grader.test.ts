import { getTask } from "@witness/content";
import { isNativeLanguage } from "@witness/shared";
import { TASKS_PRIVATE } from "@witness/content/private";
import { getPracticeTask } from "@witness/content/practice";
import { PRACTICE_PRIVATE } from "@witness/content/practice/private";
import type { Check, JsonValue } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { quickjsGrader } from "./grader.js";
import { sqlWarm } from "./sql-runner.js";

const call = (fn: string, args: JsonValue[], expected: JsonValue): Check => ({
  kind: "call",
  fn,
  args,
  expected,
  label: fn,
});

describe("grading on the server", () => {
  // One test per task, so each has its own time limit and a failure names its task.
  const quick = Object.keys(TASKS_PRIVATE).filter((id) => {
    const task = getTask(id);
    return !task || !isNativeLanguage(task.language);
  });
  it.each(quick)(
    "course task %s: the reference answer passes every check",
    async (id) => {
      const secret = TASKS_PRIVATE[id];
      const task = getTask(id);
      if (!task || !secret) throw new Error(id);
      const results = await quickjsGrader.grade(
        secret.solution,
        [...task.visibleChecks, ...secret.hiddenChecks],
        task.language,
      );
      expect(results.filter((result) => !result.passed)).toEqual([]);
    },
    30_000,
  );

  // A repo round's starter must fail a check the student can run, so Run shows the ticket's work.
  it.each(quick.filter((id) => id.startsWith("r-")))(
    "repo round %s: the starter fails a visible check",
    async (id) => {
      const task = getTask(id);
      if (!task) throw new Error(id);
      const results = await quickjsGrader.grade(task.starter, task.visibleChecks, task.language);
      expect(results.some((result) => !result.passed)).toBe(true);
    },
    30_000,
  );

  // One test per problem, so each has its own time limit and a failure names its problem.
  // The programs in Go, Java, C# and Python are built and run by `native/lang-practice.test.ts`.
  const quickPractice = Object.keys(PRACTICE_PRIVATE).filter((id) => {
    const task = getPracticeTask(id);
    return !task || !isNativeLanguage(task.language);
  });
  it.each(quickPractice)(
    "practice %s: the reference answer passes and the starter fails",
    async (id) => {
      const secret = PRACTICE_PRIVATE[id];
      const task = getPracticeTask(id);
      if (!task || !secret) throw new Error(id);
      const checks = [...task.visibleChecks, ...secret.hiddenChecks];
      const solved = await quickjsGrader.grade(secret.solution, checks, task.language);
      expect(solved.filter((result) => !result.passed)).toEqual([]);
      const started = await quickjsGrader.grade(task.starter, checks, task.language);
      expect(started.some((result) => !result.passed)).toBe(true);
    },
    30_000,
  );

  it.each(quick)(
    "course task %s: the starter fails, so nothing is solved before the student starts",
    async (id) => {
      const secret = TASKS_PRIVATE[id];
      const task = getTask(id);
      if (!task || !secret) throw new Error(id);
      const results = await quickjsGrader.grade(
        task.starter,
        [...task.visibleChecks, ...secret.hiddenChecks],
        task.language,
      );
      expect(results.some((result) => !result.passed)).toBe(true);
    },
    30_000,
  );

  it("runs a page's scripts after the page is built, then uses the page like a person", async () => {
    const page = (placement: "head" | "body") =>
      `<!DOCTYPE html><html><head>${placement === "head" ? '<script src="script.js"></script>' : ""}</head><body><button id="add">Add</button><p id="count">0</p>${placement === "body" ? '<script src="script.js"></script>' : ""}</body></html>`;
    const script =
      'let n = 0;\nconst count = document.querySelector("#count");\ndocument.querySelector("#add").addEventListener("click", () => {\n  n += 1;\n  count.textContent = String(n);\n});\n';
    const checks = [
      {
        kind: "scenario" as const,
        label: "Counts the clicks",
        steps: [{ click: "#add" }, { click: "#add" }],
        expect: [{ selector: "#count", text: "2" }],
      },
    ];
    for (const placement of ["body", "head"] as const) {
      const results = await quickjsGrader.grade(
        { "index.html": page(placement), "script.js": script },
        checks,
        "html",
      );
      expect(
        results.map((result) => result.passed),
        placement,
      ).toEqual([true]);
    }
    const idle = await quickjsGrader.grade(
      { "index.html": page("body"), "script.js": "// nothing yet\n" },
      checks,
      "html",
    );
    expect(idle[0]?.passed).toBe(false);
    // Each scenario gets the page as built: the two clicks of the first don't carry into the second.
    const twice = await quickjsGrader.grade(
      { "index.html": page("body"), "script.js": script },
      [...checks, { ...checks[0], label: "Counts again" } as (typeof checks)[number]],
      "html",
    );
    expect(twice.map((result) => result.passed)).toEqual([true, true]);
    const loaded = await quickjsGrader.grade(
      {
        "index.html": page("head"),
        "script.js":
          'document.addEventListener("DOMContentLoaded", () => {\n  document.querySelector("#count").textContent = "ready";\n});\n',
      },
      [
        {
          kind: "scenario" as const,
          label: "Says ready",
          steps: [],
          expect: [{ selector: "#count", text: "ready" }],
        },
      ],
      "html",
    );
    expect(loaded[0]?.passed).toBe(true);
  }, 60_000);

  it("answers a page's fetch from the task's pretend server, held until the check lets it through", async () => {
    const files = {
      "index.html":
        '<!DOCTYPE html><html><body><p id="state">Loading...</p><ul id="list"></ul><script src="script.js"></script></body></html>',
      "script.js":
        'const state = document.querySelector("#state");\nfetch("/api/students")\n  .then((reply) => {\n    if (!reply.ok) throw new Error("bad");\n    return reply.json();\n  })\n  .then((students) => {\n    state.textContent = "";\n    for (const student of students) {\n      const item = document.createElement("li");\n      item.textContent = student.name;\n      document.querySelector("#list").append(item);\n    }\n  })\n  .catch(() => {\n    state.textContent = "Could not load";\n  });\n',
    };
    const api = { "GET /api/students": { body: [{ name: "Asha" }, { name: "Ravi" }] } };
    const results = await quickjsGrader.grade(
      files,
      [
        {
          kind: "scenario" as const,
          label: "Loading shows first",
          steps: [],
          expect: [
            { selector: "#state", text: "Loading..." },
            { selector: "#list li", count: 0 },
          ],
          api,
        },
        {
          kind: "scenario" as const,
          label: "Then the students",
          steps: [{ respond: true as const }],
          expect: [{ selector: "#list li", count: 2 }],
          api,
          sent: [{ method: "GET", url: "/api/students" }],
        },
        {
          kind: "scenario" as const,
          label: "A failure says so",
          steps: [{ respond: true as const }],
          expect: [{ selector: "#state", text: "Could not load" }],
          api: { "GET /api/students": { error: true } },
        },
        {
          kind: "scenario" as const,
          label: "A server error says so",
          steps: [{ respond: true as const }],
          expect: [{ selector: "#state", text: "Could not load" }],
          api: { "GET /api/students": { status: 500, body: {} } },
        },
      ],
      "html",
    );
    expect(results.map((result) => result.passed)).toEqual([true, true, true, true]);
  }, 60_000);

  it("runs JavaScript written as modules, and calls what the entry file exports", async () => {
    const files = {
      "script.js":
        'import { double } from "./math.js";\nexport function quad(n) {\n  return double(double(n));\n}\nfunction hidden() {\n  return 1;\n}\nexport const name = "quad";\nconsole.log("loaded");\n',
      "math.js": "export function double(n) {\n  return n * 2;\n}\n",
    };
    const results = await quickjsGrader.grade(
      files,
      [
        call("quad", [3], 12),
        { kind: "output" as const, label: "It printed", expected: ["loaded"] },
        call("hidden", [], 1),
      ],
      "javascript",
    );
    expect(results.map((result) => result.passed)).toEqual([true, true, false]);
    const broken = await quickjsGrader.grade(
      { "script.js": 'import { nothing } from "./missing.js";\nexport const x = 1;\n' },
      [call("x", [], 1)],
      "javascript",
    );
    expect(broken[0]?.passed).toBe(false);
    expect(broken[0]?.got).toContain("Cannot find module");
  }, 60_000);

  it("calls functions however they were declared, and compares values sensibly", async () => {
    const files = {
      "script.js":
        "const add = (a, b) => a + b;\nfunction pair(a) { return [a, { a }]; }\nlet nothing = () => {};",
    };
    const results = await quickjsGrader.grade(files, [
      call("add", [0.1, 0.2], 0.3),
      call("pair", [1], [1, { a: 1 }]),
      call("nothing", [], null),
      call("missing", [], 1),
    ]);
    expect(results.map((result) => result.passed)).toEqual([true, true, false, false]);
    expect(results[2]?.got).toBe("undefined");
    expect(results[3]?.got).toMatch(/missing is not a function/);
  });

  it("stops code that never ends, and runaway recursion", async () => {
    const started = Date.now();
    const loop = await quickjsGrader.grade({ "script.js": "while (true) {}" }, [call("x", [], 1)]);
    expect(loop[0]?.got).toMatch(/too long/);
    expect(Date.now() - started).toBeLessThan(5_000);
    const later = await quickjsGrader.grade({ "script.js": "function f() { while (true) {} }" }, [
      call("f", [], 1),
    ]);
    expect(later[0]?.got).toMatch(/too long/);
    const stack = await quickjsGrader.grade({ "script.js": "function f() { return f(); }" }, [
      call("f", [], 1),
    ]);
    expect(stack[0]?.passed).toBe(false);
  }, 30_000);

  it("has nothing of the server to reach (its timers are only pretend)", async () => {
    const results = await quickjsGrader.grade(
      {
        "script.js":
          "function probe() { return [typeof require, typeof process, typeof fetch, typeof setTimeout, typeof globalThis.Deno].join(); }",
      },
      [call("probe", [], "undefined,undefined,undefined,function,undefined")],
    );
    expect(results[0]?.passed).toBe(true);
  });

  it("checks what's printed, and reports a crash as the output", async () => {
    const check: Check = { kind: "output", label: "prints", expected: ["1", "two"] };
    expect(
      (
        await quickjsGrader.grade({ "script.js": 'console.log(1);\nconsole.log("two");' }, [check])
      )[0]?.passed,
    ).toBe(true);
    const crashed = await quickjsGrader.grade({ "script.js": "console.log(1);\nnope();" }, [check]);
    expect(crashed[0]?.got).toMatch(/nope/);
  });

  it("reads pages with scripts off", async () => {
    const results = await quickjsGrader.grade(
      {
        "index.html":
          "<!DOCTYPE html><h1>Hi</h1><script>document.body.innerHTML = '<h2>changed</h2>'</script>",
      },
      [
        { kind: "doctype", label: "doctype" },
        { kind: "exists", selector: "h1", label: "h1" },
        { kind: "count", selector: "h2", label: "no h2", max: 0 },
      ],
    );
    expect(results.map((result) => result.passed)).toEqual([true, true, true]);
  });
});

describe("grading Node and Express tasks", () => {
  const server = (code: string) => ({ "server.js": code });
  const request = (
    method: string,
    url: string,
    expected: JsonValue,
    body: JsonValue = null,
  ): Check => ({
    kind: "call",
    fn: "__req",
    args: [method, url, body],
    expected,
    label: `${method} ${url}`,
  });

  it("runs routes, params, queries, bodies, 404s and error handlers", async () => {
    const files = server(`
      const express = require("express");
      const app = express();
      app.use(express.json());
      const users = [{ id: 1, name: "Asha" }];
      app.get("/", (req, res) => res.send("hello"));
      app.get("/users/:id", (req, res) => {
        const user = users.find((u) => u.id === Number(req.params.id));
        if (!user) return res.status(404).json({ error: "not found" });
        res.json(user);
      });
      app.get("/search", (req, res) => res.json({ q: req.query.q, tags: req.query.tag }));
      app.post("/users", (req, res) => {
        if (!req.body.name) return res.status(400).json({ error: "name needed" });
        const user = { id: users.length + 1, name: req.body.name };
        users.push(user);
        res.status(201).json(user);
      });
      app.get("/boom", () => { throw new Error("kaboom"); });
      app.get("/later", async (req, res) => {
        await new Promise((resolve) => setTimeout(resolve, 5000));
        res.json({ done: true });
      });
      app.use((err, req, res, next) => res.status(500).json({ message: err.message }));
      app.listen(3000, () => console.log("listening on 3000"));
    `);
    const results = await quickjsGrader.grade(
      files,
      [
        request("GET", "/", { status: 200, body: "hello" }),
        request("GET", "/users/1", { status: 200, body: { id: 1, name: "Asha" } }),
        request("GET", "/users/9", { status: 404, body: { error: "not found" } }),
        request("GET", "/search?q=a+b&tag=x&tag=y", {
          status: 200,
          body: { q: "a b", tags: ["x", "y"] },
        }),
        request("POST", "/users", { status: 201, body: { id: 2, name: "Ravi" } }, { name: "Ravi" }),
        request("POST", "/users", { status: 400, body: { error: "name needed" } }, {}),
        request("GET", "/boom", { status: 500, body: { message: "kaboom" } }),
        request("GET", "/later", { status: 200, body: { done: true } }),
        request("GET", "/nope", { status: 404, body: "Cannot GET /nope" }),
        { kind: "output", label: "listens", expected: ["listening on 3000"] },
      ],
      "node",
    );
    expect(results.filter((result) => !result.passed)).toEqual([]);
  });

  it("mounts routers, and splits a server into files", async () => {
    const results = await quickjsGrader.grade(
      {
        "server.js": `const express = require("express");
          const app = express();
          app.use("/api/todos", require("./routes/todos"));
          module.exports = app;`,
        "routes/todos.js": `const { Router } = require("express");
          const router = Router();
          router.get("/", (req, res) => res.json([]));
          router.get("/:id", (req, res) => res.json({ id: req.params.id, base: req.baseUrl }));
          module.exports = router;`,
      },
      [
        request("GET", "/api/todos", { status: 200, body: [] }),
        request("GET", "/api/todos/7", { status: 200, body: { id: "7", base: "/api/todos" } }),
        request("GET", "/todos", { status: 404, body: "Cannot GET /todos" }),
      ],
      "node",
    );
    expect(results.filter((result) => !result.passed)).toEqual([]);
  });

  it("explains a missing server.js, a bad require and a throw at start-up", async () => {
    const check = [request("GET", "/", { status: 200, body: "x" })];
    const missing = await quickjsGrader.grade({ "other.js": "" }, check, "node");
    expect(missing[0]?.got).toMatch(/no server\.js/i);
    const bad = await quickjsGrader.grade(server('require("lodash")'), check, "node");
    expect(bad[0]?.got).toMatch(/Cannot find module 'lodash'/);
    const thrown = await quickjsGrader.grade(server("\n\nthrow new Error('oops')"), check, "node");
    expect(thrown[0]?.got).toMatch(/oops \(server\.js, line 3\)/);
  });

  it("stops a server that never answers, and one that loops", async () => {
    const hang = server(`const app = require("express")();
      app.get("/", (req, res) => {});
      app.get("/spin", () => { while (true) {} });`);
    const results = await quickjsGrader.grade(
      hang,
      [
        request("GET", "/", { status: 200, body: "x" }),
        request("GET", "/spin", { status: 200, body: "x" }),
      ],
      "node",
    );
    expect(results[0]?.got).toMatch(/never finished/i);
    expect(results[1]?.got).toMatch(/too long/i);
  }, 20_000);

  it("runs timers in order, and without waiting", async () => {
    const results = await quickjsGrader.grade(
      {
        "script.js":
          'setTimeout(() => console.log("b"), 50); setTimeout(() => console.log("a"), 10); console.log("0");',
      },
      [{ kind: "output", label: "order", expected: ["0", "a", "b"] }],
    );
    expect(results[0]?.passed).toBe(true);
  });
});

describe("grading PostgreSQL tasks", () => {
  const sql = (script: string) => ({ "answer.sql": script });
  const setup = `create table students (id serial primary key, name text not null, marks int, joined date);
    insert into students (name, marks, joined) values ('Asha', 91, '2026-01-05'), ('Ravi', 78, '2026-02-10'), ('Meena', 91, '2026-03-01');`;

  it("runs a real PostgreSQL: selects, aggregates, joins and the last statement's rows", async () => {
    const results = await quickjsGrader.grade(
      sql("select name, marks from students where marks > 80 order by name;"),
      [
        {
          kind: "sql",
          label: "top students",
          setup,
          rows: [
            ["Asha", 91],
            ["Meena", 91],
          ],
          ordered: true,
        },
        {
          kind: "sql",
          label: "any order is fine when the task doesn't ask for one",
          setup,
          rows: [
            ["Meena", 91],
            ["Asha", 91],
          ],
        },
        { kind: "sql", label: "wrong rows fail", setup, rows: [["Ravi", 78]] },
        {
          kind: "sql",
          label: "a query after the script (the table the student made)",
          setup: "",
          query: "select count(*)::int, avg(x)::float from t",
          rows: [[3, 2]],
        },
      ],
      "sql",
    );
    expect(results.map((result) => result.passed)).toEqual([true, true, false, false]);
    expect(results[3]?.got).toMatch(/does not exist/);
  }, 30_000);

  it("shows PostgreSQL's own message for a mistake, and handles dates, numerics and bigints", async () => {
    const results = await quickjsGrader.grade(
      sql("selct * from students"),
      [{ kind: "sql", label: "typo", setup, rows: [[1]] }],
      "sql",
    );
    expect(results[0]?.got).toMatch(/syntax error at or near "selct"/i);
    const kinds = await quickjsGrader.grade(
      sql("create table t (x numeric(5,2), at date); insert into t values (1.50, '2026-01-05');"),
      [
        {
          kind: "sql",
          label: "cells",
          query: "select x, at::text, count(*) from t group by x, at",
          rows: [[1.5, "2026-01-05", 1]],
        },
      ],
      "sql",
    );
    expect(kinds[0]?.passed).toBe(true);
  }, 30_000);

  it("stops a query that never ends, and fails only what hadn't answered", async () => {
    const started = Date.now();
    const results = await quickjsGrader.grade(
      sql("select count(*) from generate_series(1, 2000000000)"),
      [{ kind: "sql", label: "forever", rows: [[1]] }],
      "sql",
    );
    expect(results[0]?.got).toMatch(/too long|too much memory/i);
    expect(Date.now() - started).toBeLessThan(15_000);
  }, 30_000);

  it("answers the first query after a quiet hour, though the waiting process has gone", async () => {
    const one: Check[] = [{ kind: "sql", label: "one", rows: [[1]] }];
    await quickjsGrader.grade(sql("select 1"), one, "sql");
    const waiting = sqlWarm();
    if (!waiting) throw new Error("no process was kept warm");
    const gone = new Promise((resolve) => waiting.once("exit", resolve));
    waiting.kill("SIGKILL");
    await gone;
    const results = await quickjsGrader.grade(sql("select 1"), one, "sql");
    expect(results[0]).toMatchObject({ passed: true });
  }, 30_000);

  it("keeps one submission's tables away from the next", async () => {
    await quickjsGrader.grade(
      sql("create table secret (v int); insert into secret values (42);"),
      [{ kind: "sql", label: "make", rows: [] }],
      "sql",
    );
    const next = await quickjsGrader.grade(
      sql("select * from secret"),
      [{ kind: "sql", label: "peek", rows: [[42]] }],
      "sql",
    );
    expect(next[0]?.passed).toBe(false);
    expect(next[0]?.got).toMatch(/does not exist/);
  }, 30_000);
});

describe("grading React tasks", () => {
  const app = `import { useState } from "react";
    export default function App() {
      const [count, setCount] = useState(0);
      const [name, setName] = useState("");
      const [todos, setTodos] = useState([]);
      return (
        <main>
          <h1>Count: {count}</h1>
          <button id="inc" onClick={() => setCount(count + 1)}>Add</button>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} />
          <p id="hello">{name ? "Hello, " + name : "Who are you?"}</p>
          <form id="add" onSubmit={(e) => { e.preventDefault(); setTodos([...todos, name]); setName(""); }}>
            <button type="submit">Save</button>
          </form>
          <ul>{todos.map((todo, i) => <li key={i}>{todo}</li>)}</ul>
        </main>
      );
    }`;
  const scenario = (
    label: string,
    steps: Extract<Check, { kind: "scenario" }>["steps"],
    expect: Extract<Check, { kind: "scenario" }>["expect"],
  ): Check => ({ kind: "scenario", label, steps, expect });

  it("renders, clicks, types and submits like a person would", async () => {
    const results = await quickjsGrader.grade(
      { "App.jsx": app },
      [
        scenario("shows the start", [], [{ selector: "h1", text: "Count: 0" }]),
        scenario(
          "counts clicks",
          [{ click: "#inc" }, { click: "#inc" }],
          [{ selector: "h1", text: "Count: 2" }],
        ),
        scenario("starts over for each scenario", [], [{ selector: "h1", text: "Count: 0" }]),
        scenario(
          "typing updates the page",
          [{ type: "#name", text: "Asha" }],
          [
            { selector: "#hello", text: "Hello, Asha" },
            { selector: "#name", value: "Asha" },
          ],
        ),
        scenario(
          "submit adds a list item and clears the box",
          [
            { type: "#name", text: "Tea" },
            { submit: "#add" },
            { type: "#name", text: "Chai" },
            { submit: "#add" },
          ],
          [
            { selector: "li", count: 2 },
            { selector: "li", text: "Tea" },
            { selector: "#name", value: "" },
          ],
        ),
        scenario(
          "a wrong expectation says what the page showed",
          [],
          [{ selector: "h1", text: "Count: 5" }],
        ),
        scenario("a missing element is named", [{ click: "#nope" }], []),
      ],
      "react",
    );
    expect(results.map((result) => result.passed)).toEqual([
      true,
      true,
      true,
      true,
      true,
      false,
      false,
    ]);
    expect(results[5]?.got).toBe('"Count: 0"');
    expect(results[6]?.got).toMatch(/no element matching #nope/);
  }, 180_000);

  it("pretends to be a server: holds answers until told, and shows loading, data and failure", async () => {
    const students = `import { useEffect, useState } from "react";
      export default function App() {
        const [state, setState] = useState({ status: "loading", items: [] });
        useEffect(() => {
          fetch("/api/students")
            .then((response) => {
              if (!response.ok) throw new Error("bad");
              return response.json();
            })
            .then((items) => setState({ status: "done", items }))
            .catch(() => setState({ status: "failed", items: [] }));
        }, []);
        if (state.status === "loading") return <p id="msg">Loading...</p>;
        if (state.status === "failed") return <p id="msg">Could not load</p>;
        if (state.items.length === 0) return <p id="msg">No students yet</p>;
        return <ul>{state.items.map((s) => <li key={s.id}>{s.name}</li>)}</ul>;
      }`;
    const ok = {
      "GET /api/students": {
        body: [
          { id: 1, name: "Asha" },
          { id: 2, name: "Ravi" },
        ],
      },
    };
    const results = await quickjsGrader.grade(
      { "App.jsx": students },
      [
        scenario("loading shows first", [], [{ selector: "#msg", text: "Loading..." }]),
        {
          kind: "scenario",
          label: "then the data",
          api: ok,
          steps: [{ expect: [{ selector: "#msg", text: "Loading..." }] }, { respond: true }],
          expect: [
            { selector: "li", count: 2 },
            { selector: "li", text: "Asha" },
          ],
          sent: [{ method: "GET", url: "/api/students" }],
        },
        {
          kind: "scenario",
          label: "a failure is explained",
          api: { "GET /api/students": { error: true } },
          steps: [{ respond: true }],
          expect: [{ selector: "#msg", text: "Could not load" }],
        },
        {
          kind: "scenario",
          label: "a server error is explained",
          api: { "GET /api/students": { status: 500, body: { error: "x" } } },
          steps: [{ respond: true }],
          expect: [{ selector: "#msg", text: "Could not load" }],
        },
        {
          kind: "scenario",
          label: "an empty list is its own state",
          api: { "GET /api/students": { body: [] } },
          steps: [{ respond: true }],
          expect: [{ selector: "#msg", text: "No students yet" }],
        },
        {
          kind: "scenario",
          label: "wrong: the app never asked for /api/people",
          api: ok,
          steps: [{ respond: true }],
          expect: [],
          sent: [{ method: "GET", url: "/api/people" }],
        },
      ],
      "react",
    );
    expect(results.map((result) => result.passed)).toEqual([true, true, true, true, true, false]);
    expect(results[5]?.got).toMatch(/GET \/api\/students/);
  }, 180_000);

  it("sends what a form posts, and says what it sent", async () => {
    const form = `import { useState } from "react";
      export default function App() {
        const [name, setName] = useState("");
        const [done, setDone] = useState(false);
        async function send(event) {
          event.preventDefault();
          const response = await fetch("/api/students", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
          });
          if (response.ok) setDone(true);
        }
        return (
          <form id="f" onSubmit={send}>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            {done && <p id="ok">Saved</p>}
          </form>
        );
      }`;
    const results = await quickjsGrader.grade(
      { "App.jsx": form },
      [
        {
          kind: "scenario",
          label: "posts the name",
          api: { "POST /api/students": { status: 201, body: { id: 1, name: "Asha" } } },
          steps: [{ type: "#name", text: "Asha" }, { submit: "#f" }, { respond: true }],
          expect: [{ selector: "#ok", text: "Saved" }],
          sent: [{ method: "POST", url: "/api/students", body: { name: "Asha" } }],
        },
        {
          kind: "scenario",
          label: "wrong body is noticed",
          api: { "POST /api/students": { status: 201, body: {} } },
          steps: [{ type: "#name", text: "Asha" }, { submit: "#f" }, { respond: true }],
          expect: [],
          sent: [{ method: "POST", url: "/api/students", body: { name: "Ravi" } }],
        },
      ],
      "react",
    );
    expect(results.map((result) => result.passed)).toEqual([true, false]);
    expect(results[1]?.got).toMatch(/Asha/);
  }, 180_000);

  it("drives checkboxes, radios and selects like a person would", async () => {
    const results = await quickjsGrader.grade(
      {
        "App.jsx": `import { useState } from "react";
          export default function App() {
            const [on, setOn] = useState(false);
            const [color, setColor] = useState("red");
            const [size, setSize] = useState("s");
            const [mid, setMid] = useState("s");
            return (
              <div>
                <input id="c" type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
                <p id="s">{on ? "on" : "off"}</p>
                <select id="sel" value={color} onChange={(e) => setColor(e.target.value)}>
                  <option value="red">Red</option>
                  <option value="blue">Blue</option>
                </select>
                <p id="col">{color}</p>
                <select id="mid" value={mid} onChange={(e) => setMid(e.target.value)}>
                  <option value="s">S</option>
                  <option value="m">M</option>
                  <option value="l">L</option>
                </select>
                <p id="midv">{mid}</p>
                <input id="rs" type="radio" name="z" checked={size === "s"} onChange={() => setSize("s")} />
                <input id="rl" type="radio" name="z" checked={size === "l"} onChange={() => setSize("l")} />
                <p id="size">{size}</p>
              </div>
            );
          }`,
      },
      [
        scenario(
          "check",
          [{ click: "#c" }],
          [
            { selector: "#s", text: "on" },
            { selector: "#c", checked: true },
          ],
        ),
        scenario(
          "check twice",
          [{ click: "#c" }, { click: "#c" }],
          [
            { selector: "#s", text: "off" },
            { selector: "#c", checked: false },
          ],
        ),
        scenario(
          "select",
          [{ select: "#sel", value: "blue" }],
          [{ selector: "#col", text: "blue" }],
        ),
        scenario(
          "select the middle of three",
          [{ select: "#mid", value: "m" }],
          [{ selector: "#midv", text: "m" }],
        ),
        scenario(
          "radio",
          [{ click: "#rl" }],
          [
            { selector: "#size", text: "l" },
            { selector: "#rl", checked: true },
          ],
        ),
      ],
      "react",
    );
    expect(results.filter((result) => !result.passed)).toEqual([]);
  }, 120_000);

  it("routes like React Router: links, params, layouts, active links, redirects and search", async () => {
    const files = {
      "App.jsx": `import { BrowserRouter, Routes, Route, Link, NavLink, Outlet, Navigate, useParams, useNavigate, useSearchParams } from "react-router-dom";
        const students = [{ id: 1, name: "Asha" }, { id: 2, name: "Ravi" }];
        function Layout() {
          return (
            <div>
              <nav>
                <NavLink id="home" to="/" end>Home</NavLink>
                <NavLink id="list" to="/students">Students</NavLink>
              </nav>
              <Outlet />
            </div>
          );
        }
        function Home() { return <h1 id="title">Home</h1>; }
        function List() {
          const [params, setParams] = useSearchParams();
          const q = params.get("q") || "";
          const shown = students.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()));
          return (
            <div>
              <h1 id="title">Students</h1>
              <input id="q" value={q} onChange={(e) => setParams({ q: e.target.value })} />
              <ul>{shown.map((s) => <li key={s.id}><Link to={"/students/" + s.id}>{s.name}</Link></li>)}</ul>
            </div>
          );
        }
        function Detail() {
          const { id } = useParams();
          const navigate = useNavigate();
          const student = students.find((s) => s.id === Number(id));
          if (!student) return <p id="title">No such student</p>;
          return (
            <div>
              <h1 id="title">{student.name}</h1>
              <button id="back" onClick={() => navigate(-1)}>Back</button>
              <button id="home-btn" onClick={() => navigate("/")}>Home</button>
            </div>
          );
        }
        export default function App() {
          return (
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="students" element={<List />} />
                  <Route path="students/:id" element={<Detail />} />
                  <Route path="old" element={<Navigate to="/students" replace />} />
                  <Route path="*" element={<p id="title">Not found</p>} />
                </Route>
              </Routes>
            </BrowserRouter>
          );
        }`,
    };
    const here = (
      label: string,
      steps: Parameters<typeof scenario>[1],
      expect: Parameters<typeof scenario>[2],
      at?: string,
    ): Check => ({
      ...scenario(label, steps, expect),
      ...(at ? { at } : {}),
    });
    const results = await quickjsGrader.grade(
      files,
      [
        here(
          "starts at home",
          [],
          [
            { selector: "#title", text: "Home" },
            { selector: "#home.active" },
            { selector: "#list.active", exists: false },
          ],
        ),
        here(
          "a link goes to the list",
          [{ click: "#list" }],
          [
            { selector: "#title", text: "Students" },
            { selector: "#list.active" },
            { selector: "#home.active", exists: false },
            { selector: "#list", attr: ["aria-current", "page"] },
          ],
        ),
        here(
          "a link with a parameter shows that student",
          [{ click: "#list" }, { click: "li:nth-of-type(2) a" }],
          [{ selector: "#title", text: "Ravi" }],
        ),
        here(
          "back goes back, and list is still active",
          [{ click: "#list" }, { click: "li:nth-of-type(1) a" }, { click: "#back" }],
          [{ selector: "#title", text: "Students" }],
        ),
        here(
          "navigate sends you home",
          [{ click: "#list" }, { click: "li:nth-of-type(1) a" }, { click: "#home-btn" }],
          [{ selector: "#title", text: "Home" }],
        ),
        here(
          "a deep link opens the right page",
          [],
          [{ selector: "#title", text: "Asha" }],
          "/students/1",
        ),
        here(
          "an unknown student is explained",
          [],
          [{ selector: "#title", text: "No such student" }],
          "/students/99",
        ),
        here(
          "an unknown address is not found",
          [],
          [{ selector: "#title", text: "Not found" }],
          "/nowhere/at/all",
        ),
        here("an old address redirects", [], [{ selector: "#title", text: "Students" }], "/old"),
        here(
          "search lives in the address",
          [{ click: "#list" }, { type: "#q", text: "rav" }],
          [
            { selector: "li", count: 1 },
            { selector: "li", text: "Ravi" },
            { selector: "#q", value: "rav" },
          ],
        ),
        here(
          "a search in the address is read on arrival",
          [],
          [
            { selector: "li", count: 1 },
            { selector: "li", text: "Asha" },
          ],
          "/students?q=as",
        ),
      ],
      "react",
    );
    expect(results.filter((result) => !result.passed)).toEqual([]);
  }, 180_000);

  it("splits an app into components and explains mistakes", async () => {
    const results = await quickjsGrader.grade(
      {
        "App.jsx": `import Card from "./components/Card";
          import "./App.css";
          export default function App() { return <div><Card title="Hi" /></div>; }`,
        "components/Card.jsx": `export default function Card({ title }) { return <h2 className="card">{title}</h2>; }`,
        "App.css": ".card { color: red }",
      },
      [scenario("card", [], [{ selector: "h2.card", text: "Hi" }])],
      "react",
    );
    expect(results[0]?.passed).toBe(true);
    const broken = await quickjsGrader.grade(
      { "App.jsx": "export default function App() { return <div>; }" },
      [scenario("x", [], [])],
      "react",
    );
    expect(broken[0]?.got).toMatch(/App\.jsx/);
    const noExport = await quickjsGrader.grade(
      { "App.jsx": "function App() { return <p>hi</p>; }" },
      [scenario("x", [], [])],
      "react",
    );
    expect(noExport[0]?.got).toMatch(/must export your component/);
    const crash = await quickjsGrader.grade(
      { "App.jsx": "export default function App() { const x = null; return <p>{x.name}</p>; }" },
      [scenario("x", [], [])],
      "react",
    );
    expect(crash[0]?.passed).toBe(false);
  }, 180_000);
});
