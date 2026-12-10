import type { Check } from "@witness/shared";
import { LESSONS, getTask } from "@witness/content";
import { TASKS_PRIVATE } from "@witness/content/private";
import { describe, expect, it } from "vitest";
import { quickjsGrader } from "./grader.js";

const files = {
  "app/layout.jsx": `export const metadata = { title: { template: "%s | Witness", default: "Witness" } };
export default function RootLayout({ children }) {
  return (<html lang="en"><body className="app"><nav><a id="home" href="/">Home</a></nav>{children}</body></html>);
}`,
  "app/page.jsx": `import Link from "next/link";
import Counter from "../components/Counter";
export const metadata = { title: "Home" };
export default function Page() {
  return (<main><h1>Home</h1><Link id="about" href="/about">About</Link><Link id="s1" href="/students/2">Ravi</Link><Counter /></main>);
}`,
  "components/Counter.jsx": `"use client";
import { useState } from "react";
export default function Counter() {
  const [n, setN] = useState(0);
  return <button id="c" onClick={() => setN(n + 1)}>Count {n}</button>;
}`,
  "app/about/page.jsx": `export default function About() { return <h1>About</h1>; }`,
  "app/students/[id]/page.jsx": `export default async function Student({ params }) {
  const { id } = await params;
  const res = await fetch("/api/students/" + id);
  if (!res.ok) { const { notFound } = require("next/navigation"); notFound(); }
  const s = await res.json();
  return <h1 id="name">{s.name}</h1>;
}`,
  "app/students/[id]/loading.jsx": `export default function Loading() { return <p id="loading">Loading...</p>; }`,
  "app/api/students/[id]/route.js": `const S = { 1: "Asha", 2: "Ravi" };
export async function GET(request, { params }) {
  const { id } = await params;
  if (!S[id]) return Response.json({ error: "no" }, { status: 404 });
  return Response.json({ id, name: S[id] });
}`,
  "app/not-found.jsx": `export default function NF() { return <p id="nf">Nothing here</p>; }`,
};

describe("the Next.js engine", () => {
  it("routes, layouts, metadata, client components, links, loading, not found", async () => {
    const r = await quickjsGrader.grade(
      files,
      [
        {
          kind: "scenario",
          label: "home",
          steps: [],
          expect: [
            { selector: "h1", text: "Home" },
            { selector: "nav a", count: 1 },
            { selector: "#root html", exists: false },
            { selector: "title", text: "Home | Witness" },
          ],
        },
        {
          kind: "scenario",
          label: "client",
          steps: [{ click: "#c" }, { click: "#c" }],
          expect: [{ selector: "#c", text: "Count 2" }],
        },
        {
          kind: "scenario",
          label: "nav",
          steps: [{ click: "#about" }],
          expect: [{ selector: "h1", text: "About" }],
        },
        {
          kind: "scenario",
          label: "dynamic",
          steps: [
            { click: "#s1" },
            { expect: [{ selector: "#loading", exists: true }] },
            { respond: true },
          ],
          expect: [{ selector: "#name", text: "Ravi" }],
        },
        {
          kind: "scenario",
          label: "notfound page",
          steps: [],
          expect: [{ selector: "#nf", text: "Nothing here" }],
          at: "/nope",
        },
        {
          kind: "scenario",
          label: "notfound param",
          steps: [{ respond: true }],
          expect: [{ selector: "#nf", text: "Nothing here" }],
          at: "/students/9",
        },
      ] as Check[],
      "nextjs",
    );
    expect(r.filter((x) => !x.passed)).toEqual([]);
  });
  it("says when a server component uses a hook", async () => {
    const r = await quickjsGrader.grade(
      {
        "app/page.jsx": `import { useState } from "react";\nexport default function P(){ const [a]=useState(1); return <h1>{a}</h1>; }`,
      },
      [
        { kind: "scenario", label: "x", steps: [], expect: [{ selector: "h1", exists: true }] },
      ] as Check[],
      "nextjs",
    );
    expect(JSON.stringify(r)).toContain("use client");
  });

  const nextIds = Object.keys(TASKS_PRIVATE).filter((id) => id.startsWith("next-"));

  it("has 18 lessons and 45 tasks", () => {
    expect(nextIds).toHaveLength(45);
  });

  it.each(nextIds)(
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
    lesson.id.startsWith("next-")
      ? lesson.blocks.flatMap((block) =>
          block.type === "tryit" && block.language === "nextjs"
            ? [[lesson.id, block.code] as const]
            : [],
        )
      : [],
  );

  it("has a runnable example in each of the 18 lessons", () => {
    expect(tryits).toHaveLength(18);
  });

  it.each(tryits)(
    "lesson %s: the example page renders",
    async (_id, code) => {
      const results = await quickjsGrader.grade(
        { "app/page.jsx": code },
        [
          {
            kind: "scenario",
            label: "renders",
            steps: [],
            expect: [{ selector: "body *", exists: true }],
          },
        ],
        "nextjs",
      );
      expect(results.filter((r) => !r.passed)).toEqual([]);
    },
    30_000,
  );
});
