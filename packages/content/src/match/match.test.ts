import { describe, expect, it } from "vitest";
import { getCourse } from "../all-courses.js";
import { checkResume, MATCH_SKILLS, matchResume, names, resumeLine } from "./index.js";

const ADVERT = `Frontend Developer Intern
About us
We make software for schools.
What you'll need
- Strong JavaScript and React
- Experience with REST APIs and Git
- Good communication skills
Nice to have
- Next.js
- Docker is a plus`;
const RESUME = `Asha Rao
asha@example.com | +91 98765 43210 | github.com/asha
Projects
- Built a timetable app with React for 120 students, cut loading time by 40%
- Responsible for the login page
Skills
JavaScript, HTML, CSS, Git, Python
Education
B.Tech CSE, 2028`;
const skillOf = (id: string) =>
  MATCH_SKILLS.find((skill) => skill.id === id) as (typeof MATCH_SKILLS)[number];

describe("the skills", () => {
  it("have their own ids, point at real courses, and at real neighbours", () => {
    const ids = MATCH_SKILLS.map((skill) => skill.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const skill of MATCH_SKILLS) {
      if (skill.course) expect(getCourse(skill.course), skill.id).toBeDefined();
      for (const near of skill.near ?? []) expect(ids, skill.id).toContain(near);
    }
  });
  it("are found as whole words only", () => {
    expect(names("JavaScript developer", skillOf("spring"))).toBe(0);
    expect(names("Core Java, Spring Boot", skillOf("spring"))).toBeGreaterThan(0);
    expect(names("C++ and C#", skillOf("cpp"))).toBe(1);
    expect(names("Let's go further", skillOf("go"))).toBe(0);
    expect(names("HTML5/CSS3", skillOf("css"))).toBe(1);
  });
});

describe("a resume against an advert", () => {
  const result = matchResume(RESUME, ADVERT);
  const state = Object.fromEntries(result.skills.map((entry) => [entry.skill.id, entry]));
  it("says what's shown, only named, close, or missing", () => {
    expect(result.title).toBe("Frontend Developer Intern");
    expect(state["react"]).toMatchObject({ state: "proven", must: true });
    expect(state["react"]?.line).toContain("120 students");
    expect(state["js"]).toMatchObject({ state: "named", must: true });
    expect(state["api"]).toMatchObject({ state: "missing", must: true });
    expect(state["next"]).toMatchObject({ state: "near", must: false, instead: "React" });
    expect(state["docker"]).toMatchObject({ must: false });
    expect(result.extra.map((skill) => skill.id)).toEqual(["html", "css", "python"]);
  });
  it("counts a must twice, and is never outside 0 and 100", () => {
    expect(result.score).toBeGreaterThan(30);
    expect(result.score).toBeLessThan(70);
    expect(matchResume("", ADVERT).score).toBe(0);
    expect(matchResume(RESUME, "We sell flowers.").skills).toEqual([]);
    const all = ADVERT.replace(/^- /gm, "- Built with ");
    expect(matchResume(`Projects\n${all}`, ADVERT).score).toBe(100);
  });
});

describe("a resume by itself", () => {
  const checks = (text: string) =>
    Object.fromEntries(checkResume(text).map((check) => [check.id, check]));
  it("finds weak lines, missing numbers and private things", () => {
    const found = checks(RESUME);
    expect(found["contact"]?.ok).toBe(true);
    expect(found["links"]?.ok).toBe(true);
    expect(found["verbs"]).toMatchObject({
      ok: false,
      lines: ["- Responsible for the login page"],
    });
    expect(found["length"]?.ok).toBe(false);
    expect(checks("Date of Birth: 1/1/2005\nFather's name: X")["private"]?.ok).toBe(false);
    expect(checks("")["numbers"]?.ok).toBe(false);
  });
  it("puts a line together from what the student wrote, and adds nothing", () => {
    expect(resumeLine("built a booking page.", "React", "Used by 300 students")).toBe(
      "Built a booking page with React, used by 300 students.",
    );
    expect(resumeLine("", "React", "x")).toBe("");
  });
});
