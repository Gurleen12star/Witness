import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { cascadedValue, normaliseCss, parseCss, specificity, type StyledElement } from "./css.js";
import type { Check } from "./curriculum.js";
import { judgeFiles, judgeHtml, linkedCss, type DocumentLike } from "./page-checks.js";

const pageOf = (body: string, head = '<link rel="stylesheet" href="style.css">') =>
  new JSDOM(`<!DOCTYPE html><html><head>${head}</head><body>${body}</body></html>`).window.document;

const valueOf = (body: string, css: string, selector: string, property: string) => {
  const element = pageOf(body).querySelector(selector) as unknown as StyledElement;
  return cascadedValue(element, property, parseCss(css));
};

describe("parsing CSS", () => {
  it("reads rules, skips comments and @media, and keeps what follows broken bits", () => {
    const rules = parseCss(`
      /* the title */
      h1 { color: red; font-size: 2rem }
      @import url("x.css");
      @media (max-width: 600px) { h1 { color: blue } }
      p, li { margin: 0 auto; }
      a { color: ; background: url("a;b.png") }
    `);
    expect(rules.map((rule) => rule.selector)).toEqual(["h1", "p, li", "a"]);
    expect(rules[0]?.declarations).toEqual([
      ["color", "red"],
      ["font-size", "2rem"],
    ]);
    expect(rules[2]?.declarations).toEqual([["background", 'url("a;b.png")']]);
  });

  it("works out specificity", () => {
    expect(specificity("h1")).toEqual([0, 0, 1]);
    expect(specificity("nav a:hover")).toEqual([0, 1, 2]);
    expect(specificity("#menu .item > a")).toEqual([1, 1, 1]);
    expect(specificity("input[type='email']")).toEqual([0, 1, 1]);
    expect(specificity("p::first-line")).toEqual([0, 0, 2]);
    expect(specificity(":where(.a) p")).toEqual([0, 0, 1]);
    expect(specificity(":is(#a, .b) p")).toEqual([1, 0, 1]);
  });
});

describe("tidying values", () => {
  it("writes every colour the same way", () => {
    for (const red of [
      "red",
      "RED",
      "#f00",
      "#FF0000",
      "rgb(255, 0, 0)",
      "rgb(255 0 0)",
      "rgba(255,0,0,1)",
      "#ff0000ff",
    ])
      expect(normaliseCss(red)).toBe("#ff0000");
    expect(normaliseCss("rgba(255, 0, 0, 0.5)")).toBe("rgba(255,0,0,0.5)");
    expect(normaliseCss("1px solid Black")).toBe("1px solid #000000");
  });

  it("drops units from zero and reads bold as 700", () => {
    expect(normaliseCss("0px auto")).toBe("0 auto");
    expect(normaliseCss("10px")).toBe("10px");
    expect(normaliseCss("bold")).toBe("700");
    expect(normaliseCss("  Arial,  sans-serif ")).toBe("arial,sans-serif");
  });
});

describe("the cascade", () => {
  it("lets the more specific rule win, and the later one break ties", () => {
    const body = '<p class="note" id="first">Hi</p>';
    expect(valueOf(body, "p { color: red } .note { color: blue }", "p", "color")).toBe("blue");
    expect(valueOf(body, ".note { color: blue } p { color: red }", "p", "color")).toBe("blue");
    expect(valueOf(body, "p { color: red } p { color: green }", "p", "color")).toBe("green");
    expect(valueOf(body, "#first { color: red } .note { color: blue }", "p", "color")).toBe("red");
  });

  it("puts !important and the style attribute on top", () => {
    expect(
      valueOf('<p class="a">x</p>', "p { color: red !important } .a { color: blue }", "p", "color"),
    ).toBe("red");
    expect(
      valueOf('<p class="a" style="color: green">x</p>', ".a { color: blue }", "p", "color"),
    ).toBe("green");
  });

  it("inherits text properties from the parent, but not boxes", () => {
    const body = "<main><p>Text</p></main>";
    expect(valueOf(body, "body { color: navy; margin: 0 }", "p", "color")).toBe("navy");
    expect(valueOf(body, "body { margin: 0 }", "p", "margin")).toBeNull();
    expect(valueOf(body, "main { color: navy } p { color: inherit }", "p", "color")).toBe("navy");
  });

  it("expands shorthands into the properties they set", () => {
    const body = '<div class="card">x</div>';
    expect(valueOf(body, ".card { margin: 0 auto }", ".card", "margin-left")).toBe("auto");
    expect(valueOf(body, ".card { margin: 0 auto }", ".card", "margin-top")).toBe("0");
    expect(valueOf(body, ".card { padding: 1px 2px 3px }", ".card", "padding-left")).toBe("2px");
    expect(valueOf(body, ".card { border: 2px solid #333 }", ".card", "border-top-style")).toBe(
      "solid",
    );
    expect(valueOf(body, ".card { border: 2px solid #333 }", ".card", "border-color")).toBe("#333");
    expect(
      valueOf(body, ".card { background: #eee url(x.png) }", ".card", "background-color"),
    ).toBe("#eee");
    expect(
      valueOf(body, ".card { margin: 0 } .card { margin-left: 4px }", ".card", "margin-left"),
    ).toBe("4px");
  });

  it("ignores selectors it can't match instead of failing", () => {
    expect(
      valueOf(
        "<p>x</p>",
        "p::before { color: red } p:unknown-thing { color: blue } p { color: green }",
        "p",
        "color",
      ),
    ).toBe("green");
  });
});

describe("style checks", () => {
  const check = (selector: string, property: string, equals?: string[]): Check => ({
    kind: "style",
    label: `${selector} ${property}`,
    selector,
    property,
    ...(equals ? { equals } : {}),
  });
  const page = (body: string) => pageOf(body) as unknown as DocumentLike;

  it("reads style.css and <style> tags, style.css last", () => {
    const doc = page("<style>h1 { color: red }</style><h1>Hi</h1>");
    expect(judgeHtml(check("h1", "color", ["red"]), doc).passed).toBe(true);
    const result = judgeHtml(check("h1", "color", ["red"]), doc, "h1 { color: #00f }");
    expect(result).toMatchObject({ passed: false, got: "color: #00f" });
  });

  it("accepts any of the listed values, written any way", () => {
    const doc = page("<h1>Hi</h1>");
    expect(
      judgeHtml(check("h1", "text-align", ["center"]), doc, "h1{text-align:CENTER}").passed,
    ).toBe(true);
    expect(
      judgeHtml(check("h1", "color", ["#c2410c"]), doc, "h1{color:rgb(194, 65, 12)}").passed,
    ).toBe(true);
    expect(judgeHtml(check("h1", "font-weight", ["700"]), doc, "h1{font-weight:bold}").passed).toBe(
      true,
    );
  });

  it("reads the stylesheets a page links, from its own folder, as a browser does", () => {
    const parse = (html: string) => new JSDOM(html).window.document as unknown as DocumentLike;
    const files = {
      "index.html": '<link rel="stylesheet" href="css/site.css"><h1>Home</h1>',
      "pages/about.html": '<link rel="stylesheet" href="../css/site.css"><h1>About</h1>',
      "pages/plain.html": "<h1>No styles</h1>",
      "css/site.css": "h1 { color: teal }",
    };
    const teal = (page?: string): Check => ({
      kind: "style",
      label: "teal",
      selector: "h1",
      property: "color",
      equals: ["teal"],
      ...(page ? { page } : {}),
    });
    const page = (path: string) => parse(files[path as keyof typeof files] ?? "");
    expect(judgeFiles(teal(), files, page).passed).toBe(true);
    expect(judgeFiles(teal("pages/about.html"), files, page).passed).toBe(true);
    expect(judgeFiles(teal("pages/plain.html"), files, page).passed).toBe(false);
    expect(judgeFiles(teal("pages/none.html"), files, page)).toMatchObject({
      passed: false,
      got: "no such file",
    });
    expect(linkedCss(page("pages/plain.html"), "pages/plain.html", files)).toBe("");
  });

  it("checks that the student made a file", () => {
    const files = { "index.html": "<p>x</p>", "css/empty.css": "  " };
    const made = (path: string): Check => ({ kind: "file", label: path, path });
    const never = () => {
      throw new Error("no page needed");
    };
    expect(judgeFiles(made("index.html"), files, never).passed).toBe(true);
    expect(judgeFiles(made("css/empty.css"), files, never)).toMatchObject({
      passed: false,
      got: "empty",
    });
    expect(judgeFiles(made("js/app.js"), files, never)).toMatchObject({
      passed: false,
      got: "no such file",
    });
  });

  it("passes on any value when none is asked for, and says when nothing is set", () => {
    const doc = page("<h1>Hi</h1>");
    expect(judgeHtml(check("h1", "font-family"), doc, "h1{font-family: Georgia}").passed).toBe(
      true,
    );
    expect(judgeHtml(check("h1", "font-family"), doc, "")).toMatchObject({
      passed: false,
      got: "no font-family set",
    });
    expect(judgeHtml(check("h2", "color", ["red"]), doc)).toMatchObject({
      passed: false,
      got: "not found",
    });
  });
});
