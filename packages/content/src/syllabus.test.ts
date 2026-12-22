import { readCustomRoadmap } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { analyseSyllabus, coursesIn, headingOf, isModuleId, splitSyllabus } from "./syllabus.js";

const LAB = `Full Stack Development Lab
Unit 1: Introduction to HTML5, semantic tags, forms and tables; CSS3 box model, flexbox, media queries
Unit 2 - JavaScript: variables, loops, functions, arrays, DOM manipulation, event handling
Unit III: Node.js and Express: routing, REST API, middleware, error handling, JWT authentication
Week 4: MongoDB: CRUD operations, aggregation, indexing
Experiment 6: Kubernetes basics, microservices`;

describe("syllabus reading", () => {
  it("splits a syllabus into its units, skipping its title line", () => {
    const units = splitSyllabus(LAB);
    expect(units.map((unit) => unit.title)).toEqual([
      "Unit 1: Introduction to HTML5",
      "Unit 2: JavaScript",
      "Unit III: Node.js and Express",
      "Week 4: MongoDB",
      "Experiment 6: Kubernetes basics",
    ]);
    expect(units[1]!.topics).toContain("loops");
  });

  it("finds the courses a syllabus is about", () => {
    expect(coursesIn(LAB)).toEqual(
      expect.arrayContaining(["html", "css", "javascript", "node_express", "mongodb"]),
    );
    expect(coursesIn("Java programming with JDBC and servlets")).toEqual(["spring_boot"]);
  });

  it("matches topics to the module of the unit's own course", () => {
    const { roadmap, matched, topics } = analyseSyllabus(LAB);
    const [html, js, node, mongo, kube] = roadmap.steps;
    expect(html!.moduleIds).toEqual(expect.arrayContaining(["html-6", "css-3", "css-5", "css-7"]));
    expect(js!.moduleIds).toEqual(expect.arrayContaining(["js-3", "js-4", "js-5", "js-7", "js-8"]));
    expect(node!.moduleIds).toEqual(expect.arrayContaining(["node-1", "node-3", "node-5"]));
    expect(mongo!.moduleIds).toEqual(expect.arrayContaining(["mongo-3", "mongo-5"]));
    expect(kube!.moduleIds).toEqual([]);
    expect(kube!.missing).toEqual(["Kubernetes basics", "microservices"]);
    expect(matched).toBeLessThan(topics);
    expect(roadmap.steps.flatMap((step) => step.moduleIds).every(isModuleId)).toBe(true);
  });

  it("makes a roadmap the API accepts", () => {
    const { roadmap } = analyseSyllabus(LAB, undefined, "FSD lab");
    const read = readCustomRoadmap(roadmap, isModuleId);
    expect(read.ok).toBe(true);
    expect(read.ok && read.roadmap.title).toBe("FSD lab");
  });

  it("falls back to the student's stack when the syllabus names no course", () => {
    const { courses } = analyseSyllabus("1. Loops and arrays\n2. Login with sessions", {
      frontend: "react",
      backend: "django",
      database: "mysql",
    });
    expect(courses.slice(0, 3)).toEqual(["react", "django", "mysql"]);
  });

  it("rejects bad roadmaps", () => {
    expect(readCustomRoadmap({ source: "x", title: "t", steps: [] }).ok).toBe(false);
    expect(
      readCustomRoadmap(
        { source: "manual", title: "t", steps: [{ title: "a", moduleIds: ["nope-1"] }] },
        isModuleId,
      ).ok,
    ).toBe(false);
    expect(
      readCustomRoadmap({ source: "manual", title: "t", steps: [{ title: "a", moduleIds: [] }] })
        .ok,
    ).toBe(false);
  });
});

describe("headingOf", () => {
  it("takes the first line as the name when it reads like a title", () => {
    expect(headingOf("Web Technologies (CS-501)\nUnit 1: HTML forms")).toBe(
      "Web Technologies (CS-501)",
    );
    expect(headingOf("Unit 1: HTML forms\nUnit 2: CSS")).toBeNull();
    expect(headingOf("html, css, js, react\nUnit 1: x")).toBeNull();
    expect(headingOf("\n\n  Full Stack Lab:  \nUnit 1")).toBe("Full Stack Lab");
  });
});
