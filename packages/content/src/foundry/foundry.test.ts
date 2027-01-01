import type { DeskCourseId } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { answer, casesOf, publicRow, secretOf } from "./build.js";
import { FAMILIES } from "./families/index.js";
import { courseKey, foundryId, readFoundryId } from "./public.js";
import { drawSheet, SHEET_PLANS } from "./sheets.js";

const ALL = FAMILIES.flatMap(({ course, pattern, make }) =>
  make().map((problem) => ({
    id: foundryId(course, problem.slug),
    course,
    pattern,
    problem,
    title: problem.title,
    difficulty: problem.level,
    tags: problem.tags,
  })),
);
const few = (all: readonly unknown[]) => all.slice(0, 5);

describe("the foundry", () => {
  it("has at least 5,500 problems on data structures and algorithms", () => {
    expect(ALL.filter(({ course }) => course.startsWith("dsa_")).length).toBeGreaterThanOrEqual(
      5500,
    );
  });

  it("gives every problem an id and a title of its own", () => {
    expect(new Set(ALL.map(({ id }) => id)).size).toBe(ALL.length);
    const seen = new Map<string, string>();
    const twins = ALL.flatMap(({ id, course, title }) => {
      const key = `${course} ${title}`;
      const other = seen.get(key);
      seen.set(key, id);
      return other ? [`${title}: ${other}, ${id}`] : [];
    });
    expect(few(twins)).toEqual([]);
  });

  it("names nothing with a word that one of the languages keeps for itself", () => {
    const kept =
      /^(and|as|assert|async|await|auto|bool|boolean|break|byte|case|catch|char|class|const|continue|def|default|del|delete|do|double|elif|else|enum|except|extends|extern|false|final|finally|float|for|friend|from|function|global|goto|if|import|in|inline|int|interface|is|lambda|let|long|namespace|native|new|nonlocal|not|null|operator|or|package|pass|private|protected|public|raise|register|return|short|signed|static|struct|super|switch|template|this|throw|throws|true|try|typedef|typeof|union|unsigned|using|var|virtual|void|volatile|while|with|xor|yield)$/;
    const wrong = ALL.flatMap(({ id, problem }) =>
      [problem.name ?? "solve", ...problem.params.map(([name]) => name)]
        .filter((name) => kept.test(name))
        .map((name) => `${id}: ${name}`),
    );
    expect(few(wrong)).toEqual([]);
  });

  it("writes ids that addresses and the database accept, and reads them back", () => {
    for (const { id, course, problem } of ALL) {
      expect(id).toMatch(/^[a-z0-9][a-z0-9-]{0,63}$/);
      expect(readFoundryId(id)).toEqual({ course, slug: problem.slug });
    }
    expect(courseKey("ml_design")).toBe("ml-design");
    expect(readFoundryId("pf-ml-design-queue")?.course).toBe("ml_design");
    expect(readFoundryId("pf-nowhere-queue")).toBeNull();
  });

  // Every fifth problem, a different fifth of each family: all of them take a minute.
  const some = ALL.filter((_, i) => i % 5 === 2);
  it("makes the same tests every time, enough of them, and no answer the reference can't give", () => {
    const wrong: string[] = [];
    for (const { id, problem } of some) {
      const first = casesOf(problem);
      const again = casesOf(problem);
      if (JSON.stringify(first) !== JSON.stringify(again)) wrong.push(`${id}: not the same twice`);
      if (first.shown.length < 2 || first.hidden.length < 2) wrong.push(`${id}: too few tests`);
      const text = JSON.stringify(publicRow(problem));
      if (/undefined|NaN|\[object/.test(text)) wrong.push(`${id}: a hole in its text`);
      if (problem.returns === "int")
        for (const { expected } of [...first.shown, ...first.hidden])
          if (!Number.isInteger(expected) || Math.abs(Number(expected)) > 2 ** 31)
            wrong.push(`${id}: ${JSON.stringify(expected)} is no int`);
    }
    expect(few(wrong)).toEqual([]);
  }, 120_000);

  it("agrees with a slow, obvious answer wherever one is written", () => {
    const wrong: string[] = [];
    const checked = ALL.filter(({ problem }) => problem.slow);
    for (const { id, problem } of checked) {
      const { slow, ...rest } = problem;
      const { shown, hidden } = casesOf(problem);
      for (const { args, expected } of [...shown, ...hidden]) {
        if (!slow || JSON.stringify(args).length > 300) continue;
        if (JSON.stringify(answer({ ...rest, solve: slow }, args)) !== JSON.stringify(expected))
          wrong.push(`${id}: ${JSON.stringify(args).slice(0, 80)}`);
      }
    }
    expect(checked.length).toBeGreaterThan(40);
    expect(few(wrong)).toEqual([]);
  }, 120_000);

  it("keeps hidden tests out of what a browser may read", () => {
    const { problem } = ALL[10] as (typeof ALL)[number];
    const row = JSON.stringify(publicRow(problem));
    for (const { args } of secretOf(problem).hiddenCases ?? [])
      expect(row).not.toContain(`"args":${JSON.stringify(args)}`);
  });
});

describe("the practice sheets", () => {
  const cardsOf = (course: DeskCourseId) => ALL.filter((card) => card.course === course);
  it.each(SHEET_PLANS.map((plan) => [plan.id, plan] as const))(
    "%s has its size, no problem twice, and many ideas",
    (_, plan) => {
      const ids = drawSheet(plan, cardsOf);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeGreaterThanOrEqual(plan.size * 0.9);
      const byId = new Map(ALL.map((card) => [card.id, card]));
      expect(new Set(ids.map((id) => byId.get(id)?.pattern)).size).toBeGreaterThan(plan.size / 4);
    },
  );
  it("covers five levels, seven product companies, five banks, five service companies and two more", () => {
    const count = (group: string) => SHEET_PLANS.filter((plan) => plan.group === group).length;
    expect(["level", "product", "bank", "service", "extra"].map(count)).toEqual([5, 7, 5, 5, 2]);
  });
});
