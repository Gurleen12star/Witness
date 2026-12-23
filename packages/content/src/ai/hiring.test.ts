import { AI_COURSE_IDS, SIM_ROLES } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { checkCompany, companyPlan, PLAN_DAYS, SKILLS } from "./company-check.js";
import { INTERVIEW_TOPICS } from "./interview.js";
import { labCard } from "./labs/index.js";
import { MEANWHILE } from "./meanwhile.js";
import { AI_COURSES } from "./index.js";
import { LAB_CARDS, LAB_NEWER } from "./labs/index.js";
import { ROLE_PATHS } from "./role-paths.js";
import { SIM_CARDS } from "../sim/index.js";

const topicIds = new Set(INTERVIEW_TOPICS.map((topic) => topic.id));
const courseIds = new Set<string>(AI_COURSE_IDS);

describe("the role paths", () => {
  it("has one for each role, and names only things that exist", () => {
    for (const role of SIM_ROLES) {
      const path = ROLE_PATHS[role.id];
      expect(path.role).toBe(role.id);
      expect(path.day.length).toBeGreaterThanOrEqual(3);
      expect(path.steps.length).toBeGreaterThanOrEqual(5);
      expect(path.rounds.length).toBeGreaterThanOrEqual(4);
      expect(path.projects.length).toBeGreaterThanOrEqual(2);
      expect(path.final).toHaveLength(3);
      expect(SIM_CARDS.filter((card) => card.role === role.id).length).toBeGreaterThanOrEqual(3);
      for (const step of path.steps) {
        for (const id of step.courses) expect(courseIds, id).toContain(id);
        for (const id of step.labs) expect(labCard(id), `${role.id}: ${id}`).toBeDefined();
        for (const id of step.topics) expect(topicIds, id).toContain(id);
      }
    }
  });
});

const ADVERT = `Machine Learning Engineer. We build credit scoring for small lenders. You have 2+ years with Python,
SQL and scikit-learn or XGBoost, you know statistics, and you have deployed models with Docker. You care about fraud
and risk. Nice to have: PyTorch, Airflow, experience with LLMs.`;

describe("the company check", () => {
  it("finds the role, the kind of employer, the skills and the years", () => {
    const check = checkCompany({ company: "Acme Credit", advert: ADVERT });
    expect(check.role).toBe("ml_engineer");
    expect(check.kind).toBe("fintech");
    expect(check.kindBecause).toMatch(/credit/);
    expect(check.years).toBe(2);
    const must = check.skills.filter((s) => s.must).map((s) => s.id);
    expect(must).toEqual(expect.arrayContaining(["python", "sql", "ml", "stats", "cloud"]));
    expect(check.skills.find((s) => s.id === "dl")?.must).toBe(false);
    expect(check.sheetId).toBeNull();
  });
  it("uses the sheet of a company it knows, and the student's own choice above all", () => {
    expect(checkCompany({ company: "flipkart", advert: "" })).toMatchObject({
      sheetId: "flipkart",
      kind: "product_india",
    });
    expect(
      checkCompany({ company: "flipkart", advert: ADVERT, kind: "services", role: "data_analyst" }),
    ).toMatchObject({ kind: "services", role: "data_analyst" });
  });
  it("matches whole words only", () => {
    const ids = checkCompany({
      company: "",
      advert: "We html things and storage. Trust fragments.",
    }).skills.map((s) => s.id);
    expect(ids).toEqual([]);
  });
  it("warns about money, bonds and impossible lists", () => {
    expect(
      checkCompany({ company: "", advert: "Pay a registration fee. Two year bond." }).flags,
    ).toHaveLength(2);
    const all = SKILLS.map((s) => s.words[0]).join(", ");
    expect(checkCompany({ company: "", advert: all }).flags.join(" ")).toMatch(/different skills/);
  });
  it("says when it's only guessing", () => {
    const check = checkCompany({ company: "", advert: "" });
    expect(check.kindBecause).toMatch(/guess/);
    expect(check.company).toBe("This company");
  });
  it("makes a plan for each length that covers every day and ends in rehearsal", () => {
    for (const role of SIM_ROLES)
      for (const days of PLAN_DAYS) {
        const check = checkCompany({ company: "X", advert: ADVERT, role: role.id });
        const rounds = SIM_CARDS.filter((card) => card.role === role.id);
        const plan = companyPlan(
          check,
          days,
          rounds,
          (id) => id,
          (id) => id,
        );
        expect(plan[0]?.from).toBe(1);
        expect(plan.at(-1)?.to).toBe(days);
        plan.forEach((block, i) => {
          if (i) expect(block.from).toBe((plan[i - 1]?.to ?? 0) + 1);
          expect(block.tasks.length, `${role.id} ${days} ${block.title}`).toBeGreaterThan(0);
          for (const task of block.tasks)
            if (task.to.kind === "lab") expect(labCard(task.to.id)).toBeDefined();
        });
      }
  });
});

describe("what stands in for unwritten modules", () => {
  const modules = new Map(
    AI_COURSES.flatMap((c) => c.levels.flatMap((l) => l.modules.map((m) => [m.id, m] as const))),
  );
  it("names real modules, labs and rounds, and never a module that's ready", () => {
    for (const [id, found] of Object.entries(MEANWHILE)) {
      expect(modules.get(id), id).toBeDefined();
      expect(modules.get(id)?.ready, `${id} is written: take it off the list`).toBe(false);
      expect(found.labs.length + found.rounds.length, id).toBeGreaterThan(0);
      for (const lab of found.labs) expect(labCard(lab), lab).toBeDefined();
      for (const round of found.rounds)
        expect(
          SIM_CARDS.some((card) => card.id === round),
          round,
        ).toBe(true);
    }
  });
  it("lists newer ideas that are in the Lab", () => {
    for (const entry of LAB_NEWER)
      expect(
        LAB_CARDS.some((c) => c.id === entry.id),
        entry.id,
      ).toBe(true);
  });
});
