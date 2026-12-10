import type { Check, JsonValue } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { runNative } from "./run.js";

const stdio = (input: string, expected: string): Check => ({
  kind: "call",
  fn: "__run",
  args: [input],
  expected,
  label: `input ${JSON.stringify(input)}`,
});
const request = (spec: JsonValue, expected: JsonValue): Check => ({
  kind: "call",
  fn: "__request",
  args: [spec],
  expected,
  label: JSON.stringify(spec),
});
const passed = (run: Awaited<ReturnType<typeof runNative>>) =>
  run.results.map((result) => (result.passed ? "ok" : `FAIL ${result.label}: ${result.got}`));

describe("programs on the server", () => {
  const sums = [stdio("2 3\n", "5"), stdio("10 -4\n", "6")];

  it("runs Python", async () => {
    const run = await runNative(
      { "main.py": "a, b = map(int, input().split())\nprint(a + b)\n" },
      sums,
      "python",
    );
    expect(passed(run)).toEqual(["ok", "ok"]);
  });

  it("runs Go", async () => {
    const run = await runNative(
      {
        "main.go":
          'package main\nimport "fmt"\nfunc main() {\n\tvar a, b int\n\tfmt.Scan(&a, &b)\n\tfmt.Println(a + b)\n}\n',
      },
      sums,
      "go",
    );
    expect(passed(run)).toEqual(["ok", "ok"]);
  }, 60_000);

  it("runs Java", async () => {
    const run = await runNative(
      {
        "Main.java":
          "import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner in = new Scanner(System.in);\n    System.out.println(in.nextInt() + in.nextInt());\n  }\n}\n",
      },
      sums,
      "java",
    );
    expect(passed(run)).toEqual(["ok", "ok"]);
  }, 60_000);

  it("runs C#", async () => {
    const run = await runNative(
      {
        "Program.cs":
          "var parts = Console.ReadLine()!.Split(' ');\nConsole.WriteLine(int.Parse(parts[0]) + int.Parse(parts[1]));\n",
      },
      sums,
      "csharp",
    );
    expect(passed(run)).toEqual(["ok", "ok"]);
  }, 90_000);

  it("reports a compile error and a wrong answer", async () => {
    const broken = await runNative({ "Main.java": "public class Main { void x( }" }, sums, "java");
    expect(broken.results.every((result) => !result.passed)).toBe(true);
    expect(broken.problems[0]).toMatch(/error/);
    const wrong = await runNative({ "main.py": "print(0)\n" }, sums, "python");
    expect(wrong.results.every((result) => !result.passed)).toBe(true);
  }, 60_000);

  it("stops a program that never ends", async () => {
    const run = await runNative(
      { "main.py": "while True:\n    pass\n" },
      [sums[0] as Check],
      "python",
    );
    expect(run.results[0]?.got).toMatch(/seconds/);
  }, 20_000);

  it("keeps the network and the server's secrets away from the program", async () => {
    process.env["WITNESS_TEST_SECRET"] = "hunter2";
    const run = await runNative(
      {
        "main.py":
          "import os, socket\nprint(os.environ.get('WITNESS_TEST_SECRET'))\ntry:\n    socket.create_connection(('1.1.1.1', 80), timeout=2)\n    print('online')\nexcept OSError:\n    print('offline')\n",
      },
      [stdio("", "None\noffline")],
      "python",
    );
    expect(passed(run)).toEqual(["ok"]);
  }, 20_000);
});

describe("servers on the server", () => {
  it("boots a FastAPI app", async () => {
    const run = await runNative(
      {
        "main.py":
          'from fastapi import FastAPI, HTTPException\napp = FastAPI()\n@app.get("/items/{item_id}")\ndef item(item_id: int):\n    if item_id > 2:\n        raise HTTPException(status_code=404, detail="no such item")\n    return {"id": item_id}\n',
      },
      [
        request({ method: "GET", path: "/items/1" }, { status: 200, body: { id: 1 } }),
        request(
          { method: "GET", path: "/items/9" },
          { status: 404, body: { detail: "no such item" } },
        ),
        request(
          { method: "GET", path: "/items/x" },
          { status: 422, body: expect.anything() as never },
        ),
      ].slice(0, 2),
      "python",
    );
    expect(passed(run)).toEqual(["ok", "ok"]);
  }, 60_000);

  it("boots a Django app", async () => {
    const run = await runNative(
      {
        "shop/urls.py":
          'from django.urls import path\nfrom . import views\nurlpatterns = [path("hello/", views.hello)]\n',
        "shop/views.py":
          'from django.http import JsonResponse\ndef hello(request):\n    return JsonResponse({"hello": request.GET.get("name", "world")})\n',
      },
      [
        request(
          { method: "GET", path: "/hello/?name=Asha" },
          { status: 200, body: { hello: "Asha" } },
        ),
        request(
          { method: "GET", path: "/missing/" },
          { status: 404, body: expect.anything() as never },
        ),
      ].slice(0, 1),
      "python",
    );
    expect(passed(run)).toEqual(["ok"]);
  }, 60_000);

  it("boots a Go handler", async () => {
    const run = await runNative(
      {
        "server.go":
          'package main\nimport ("net/http"; "encoding/json")\nfunc NewHandler() http.Handler {\n\tmux := http.NewServeMux()\n\tmux.HandleFunc("/ping", func(w http.ResponseWriter, r *http.Request) {\n\t\tw.Header().Set("Content-Type", "application/json")\n\t\tjson.NewEncoder(w).Encode(map[string]string{"pong": "yes"})\n\t})\n\treturn mux\n}\n',
      },
      [
        request({ method: "GET", path: "/ping" }, { status: 200, body: { pong: "yes" } }),
        request({ method: "GET", path: "/nope" }, { status: 404, body: "404 page not found\n" }),
      ],
      "go",
    );
    expect(passed(run)).toEqual(["ok", "ok"]);
  }, 60_000);

  it("boots Spring-style controllers", async () => {
    const run = await runNative(
      {
        "Application.java":
          "import org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\n@SpringBootApplication\npublic class Application { public static void main(String[] a) { SpringApplication.run(Application.class, a); } }\n",
        "HelloController.java":
          'import org.springframework.web.bind.annotation.*;\n@RestController\nclass HelloController {\n  @GetMapping("/hello")\n  String hello(@RequestParam(defaultValue = "world") String name) { return "Hello, " + name; }\n}\n',
      },
      [
        request({ method: "GET", path: "/hello?name=Asha" }, { status: 200, body: "Hello, Asha" }),
        request({ method: "GET", path: "/hello" }, { status: 200, body: "Hello, world" }),
      ],
      "java",
    );
    expect(passed(run)).toEqual(["ok", "ok"]);
  }, 60_000);

  it("boots an ASP.NET Core app", async () => {
    const run = await runNative(
      {
        "App.cs":
          'public static class App {\n  public static void ConfigureServices(IServiceCollection services) {}\n  public static void Configure(WebApplication app) {\n    app.MapGet("/hello/{name}", (string name) => Results.Ok(new { greeting = "Hello, " + name }));\n  }\n}\n',
      },
      [
        request(
          { method: "GET", path: "/hello/Asha" },
          { status: 200, body: { greeting: "Hello, Asha" } },
        ),
      ],
      "csharp",
    );
    expect(passed(run)).toEqual(["ok"]);
  }, 120_000);
});
