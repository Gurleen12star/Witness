import { describe, expect, it } from "vitest";
import { coachRule, mayWrite, type CoachContext } from "./coach.js";
import { offlineCoach } from "./offline-coach.js";

const base: CoachContext = {
  mode: "lesson",
  submitted: false,
  title: "A lesson",
  files: { "index.html": "<!DOCTYPE html>\n<html>\n  <body>\n  </body>\n</html>" },
  activeFile: "index.html",
  cursorLine: 1,
  run: null,
};

describe("Witty's rules", () => {
  it("writes in lessons, hints in tasks until submitted, and is off in tests", () => {
    expect(mayWrite({ mode: "lesson", submitted: false })).toBe(true);
    expect(mayWrite({ mode: "task", submitted: false })).toBe(false);
    expect(mayWrite({ mode: "task", submitted: true })).toBe(true);
    expect(mayWrite({ mode: "test", submitted: true })).toBe(false);
    expect(coachRule("test", false)).toMatch(/off/);
    expect(offlineCoach("fix my code", { ...base, mode: "test" }).edit).toBeNull();
  });

  it("refuses to write a task's code before it's submitted", () => {
    const answer = offlineCoach("write the code for me", {
      ...base,
      mode: "task",
      files: { "script.js": "" },
      activeFile: "script.js",
    });
    expect(answer.edit).toBeNull();
    expect(answer.text).toMatch(/can't write code for a task before you submit/);
  });
});

describe("Witty's built-in brain", () => {
  it("writes a small example into a lesson's page, inside the body, and says which lines", () => {
    const answer = offlineCoach("please add a numbered list", base);
    expect(answer.edit?.content).toContain("<ol>");
    expect(answer.edit?.content.indexOf("<ol>")).toBeLessThan(
      answer.edit?.content.indexOf("</body>") ?? 0,
    );
    expect(answer.edit?.lines).toEqual([4, 5, 6, 7]);
    expect(offlineCoach("heading likho", base).edit?.content).toContain("<h1>");
  });

  it("explains a misspelt name and fixes it where it may write", () => {
    const context: CoachContext = {
      ...base,
      files: { "script.js": "const total = 5;\nconsole.log(totl);" },
      activeFile: "script.js",
      run: {
        errors: [{ text: "ReferenceError: totl is not defined", file: "script.js", line: 2 }],
        failing: [],
        printed: [],
        passed: 0,
        total: 0,
      },
    };
    const lesson = offlineCoach("why the error?", context);
    expect(lesson.text).toMatch(/You declared `total`/);
    expect(lesson.edit?.content).toBe("const total = 5;\nconsole.log(total);");
    const task = offlineCoach("why the error?", { ...context, mode: "task" });
    expect(task.text).toMatch(/You declared `total`/);
    expect(task.edit).toBeNull();
  });

  it("points at the first failing test, and in tasks nudges without the answer", () => {
    const context: CoachContext = {
      ...base,
      mode: "task",
      files: { "script.js": "" },
      activeFile: "script.js",
      run: {
        errors: [],
        failing: [{ label: "area(4, 5) gives 20", expected: "20", got: "9" }],
        printed: [],
        passed: 1,
        total: 2,
      },
    };
    const answer = offlineCoach("I'm stuck, help", context);
    expect(answer.text).toMatch(/1 of 2 tests pass/);
    expect(answer.text).toMatch(/expected 20 but got 9/);
    expect(answer.edit).toBeNull();
  });

  it("explains words, in English or Hinglish", () => {
    expect(offlineCoach("what is href?", base).text).toMatch(/`href`/);
    expect(offlineCoach("alt kya hai", base).text).toMatch(/`alt`/);
    expect(offlineCoach("explain const", base).text).toMatch(/`const`/);
  });

  it("explains syntax errors and runaway loops plainly", () => {
    const error = (text: string) =>
      offlineCoach("why", {
        ...base,
        run: { errors: [{ text, line: 3 }], failing: [], printed: [], passed: 0, total: 0 },
      }).text;
    expect(error("SyntaxError: Unexpected token")).toMatch(/syntax error on line 3/);
    expect(error("Your code ran for too long, so it was stopped.")).toMatch(/never becomes false/);
  });

  it("adds a CSS rule to style.css in a CSS lesson, after what's there", () => {
    const files = { "index.html": "<h1>Hi</h1>", "style.css": "h1 {\n  color: navy;\n}\n" };
    const answer = offlineCoach("Make a centred column", {
      ...base,
      mode: "lesson",
      files,
      activeFile: "index.html",
    });
    expect(answer.edit?.file).toBe("style.css");
    expect(answer.edit?.content).toBe(
      "h1 {\n  color: navy;\n}\n\n.page {\n  max-width: 640px;\n  margin: 0 auto;\n}\n",
    );
    expect(answer.edit?.lines).toEqual([5, 6, 7, 8]);
    // Never in a task before it's submitted.
    expect(
      offlineCoach("Make a centred column", { ...base, mode: "task", submitted: false, files })
        .edit,
    ).toBeNull();
  });

  it("explains the student's own loop from its three parts", () => {
    const answer = offlineCoach("Explain my loop", {
      ...base,
      mode: "lesson",
      files: { "script.js": "for (let i = 5; i >= 1; i--) {\n  console.log(i);\n}" },
      activeFile: "script.js",
    });
    expect(answer.text).toContain("starts with i = 5");
    expect(answer.text).toContain("checks i >= 1");
    expect(answer.text).toContain("i-- changes i");
  });

  it("notices a stylesheet the page never links", () => {
    const files = { "index.html": "<h1>Hi</h1>", "style.css": "h1 { color: red; }" };
    const answer = offlineCoach("Why doesn't my style show?", { ...base, files });
    expect(answer.text).toContain('<link rel="stylesheet" href="style.css" />');
    const linked = {
      ...files,
      "index.html": '<link rel="stylesheet" href="style.css" />\n<h1>Hi</h1>',
    };
    expect(
      offlineCoach("Why doesn't my style show?", { ...base, files: linked }).text,
    ).not.toContain("never loads");
  });

  it("explains Git words in Git lessons", () => {
    expect(offlineCoach("What does git add do?", base).text).toContain("stages a change");
  });
});
