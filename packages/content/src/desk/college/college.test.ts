import { markWritten } from "@witness/shared";
import { describe, expect, it } from "vitest";
import {
  allExperiments,
  bandOf,
  completeLab,
  experimentFor,
  findTopic,
  labOf,
  labViva,
  questionsFromNotes,
  questionsOn,
  readSheet,
  topicsIn,
} from "./index.js";

describe("lab sheets", () => {
  it("cuts a list of programs into experiments and knows the classic ones", () => {
    const sheet = readSheet(
      "Operating System Lab\nList of Experiments\n1. Write a program to implement FCFS scheduling\n2. Implement Banker's algorithm\n3) Implement page replacement using LRU",
    );
    expect(sheet.map((entry) => experimentFor(entry.title)?.id)).toEqual([
      "fcfs",
      "bankers",
      "page-replacement",
    ]);
  });
  it("keeps the sheet's own parts and fills in what's missing", () => {
    const [raw] = readSheet(
      "Student Name: A. Student  UID: 1\nExperiment No. 3\nAim: To implement binary search in C++.\nSoftware Required: Dev C++\nTheory: Binary search is a searching algorithm for sorted data. It compares the middle element with the key and discards one half each time. The search goes on until the element is found or nothing is left of it.\nOutput:\nExperiment 4: Quick sort",
    );
    const lab = completeLab(raw ?? { title: "", parts: {} });
    expect(lab.aim).toBe("To implement binary search in C++.");
    expect(lab.language).toBe("cpp");
    expect(lab.software).toEqual(["Dev C++"]);
    expect(lab.origin).toMatchObject({ aim: "sheet", theory: "sheet", steps: "witness" });
    expect(lab.tries.length).toBeGreaterThan(0);
  });
  it("says so when it doesn't know an experiment", () => {
    const lab = completeLab({ title: "Design a chat application with sockets", parts: {} });
    expect(lab.origin.theory).toBe("guide");
    expect(lab.tries).toEqual([]);
    expect(lab.code).toBe("");
  });
  it.each(allExperiments().map((entry) => [entry.id, entry] as const))(
    "%s: a viva whose own answers pass",
    (_, experiment) => {
      const lab = labOf(experiment);
      expect(lab.steps.length).toBeGreaterThan(2);
      if (lab.language !== "sql") expect(lab.tries.length).toBeGreaterThan(0);
      expect(lab.learn.length).toBeGreaterThan(1);
      for (const question of labViva(lab, [], { real: true })) {
        expect(question.points.length, question.text).toBeGreaterThan(0);
        const mark = markWritten(question.model, question.points);
        expect(mark.score / mark.max, `${question.text} ${question.model}`).toBeGreaterThanOrEqual(
          0.5,
        );
      }
    },
  );
});

describe("questions by marks", () => {
  it("finds a syllabus's topics", () => {
    expect(
      topicsIn(
        "UNIT I: Processes: states, PCB; Threads. (8 hours)\nUnit-2 Deadlocks: prevention, Banker's algorithm.",
      ),
    ).toEqual(expect.arrayContaining(["Threads", "Deadlocks: prevention", "Banker's algorithm"]));
  });
  it("answers at the length the marks ask for", async () => {
    for (const topic of ["deadlock", "quick sort", "normalisation"]) {
      const found = await questionsOn(topic, ["short", "medium", "long", "essay"], 3);
      expect(found.length, topic).toBeGreaterThan(2);
      for (const item of found) {
        expect(item.words, item.question).toBeLessThanOrEqual(bandOf(item.band).to * 1.4);
        expect(item.answer.length).toBeGreaterThan(0);
      }
    }
  });
  it("makes nothing up", async () => {
    expect(findTopic("photosynthesis in green plants")).toEqual([]);
    expect(await questionsOn("photosynthesis in green plants", ["short", "long"], 3)).toEqual([]);
  });
  it("uses the student's own notes for the rest", () => {
    const notes = `Photosynthesis\n${"Plants make sugar from light, water and carbon dioxide in their leaves. The green pigment takes up the light. ".repeat(8)}`;
    const [first] = questionsFromNotes(notes, ["medium"], 2, "photosynthesis");
    expect(first?.question).toBe("Explain photosynthesis.");
    expect(first?.words).toBeGreaterThan(80);
  });
});
