import { describe, expect, it } from "vitest";
import { composePage } from "./compose";

describe("the page a run shows", () => {
  it("puts the runtime first in the head, after the doctype", () => {
    const { html } = composePage({
      "index.html":
        '<!DOCTYPE html>\n<html lang="en"><head><title>x</title></head><body><p>Hi</p></body></html>',
    });
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html.indexOf("witness-run")).toBeLessThan(html.indexOf("<title>"));
    expect(html).toContain("<p>Hi</p>");
  });

  it("works for a fragment with no head or body", () => {
    const { html, problems } = composePage({ "index.html": "<h1>Hello</h1>" });
    expect(problems).toEqual([]);
    expect(html.indexOf("witness-run")).toBeLessThan(html.indexOf("<h1>"));
  });

  it("brings in style.css and script.js where the page links them, and instruments the script", () => {
    const { html } = composePage({
      "index.html":
        '<head><link rel="stylesheet" href="style.css"></head><body><script src="script.js"></script></body>',
      "style.css": "p { color: red }",
      "script.js": "let a = 1;",
    });
    expect(html).toContain("<style>p { color: red }</style>");
    expect(html).toContain('__w.s("script.js",1,');
    expect(html).not.toContain('src="script.js"');
  });

  it("numbers an inline script's lines as they are in index.html", () => {
    const { html } = composePage({
      "index.html": "<p>a</p>\n<p>b</p>\n<script>\nlet x = 1;\n</script>",
    });
    expect(html).toContain('__w.s("index.html",4,');
  });

  it("reports syntax errors with the file and line, and runs nothing from that script", () => {
    const { problems, html } = composePage({ "script.js": "let a = 1;\nlet b = ;" });
    expect(problems).toEqual([expect.objectContaining({ file: "script.js", line: 2 })]);
    expect(html).toContain("console.error");
  });

  it("never lets code end its own script tag early", () => {
    const { html } = composePage({
      "script.js": 'console.log("</script><img src=x onerror=alert(1)>");',
    });
    expect(html).not.toMatch(/<\/script><img/i);
  });

  it("says so when the page asks for a file that isn't there", () => {
    const { html } = composePage({
      "index.html": '<script src="https://cdn.example.com/lib.js"></script>',
    });
    expect(html).toContain("isn't one of your files");
    expect(html).not.toContain('cdn.example.com/lib.js"></script>');
  });

  it("runs a JavaScript task's script on a blank page, with its functions reachable by the checks", () => {
    const { html } = composePage({ "script.js": "const area = (w, h) => w * h;" }, ["area"]);
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain('__w.expose({"area":');
  });
});

describe("a project's pages", () => {
  const files = {
    "index.html":
      '<!DOCTYPE html><html><head><link rel="stylesheet" href="css/site.css"></head><body><a href="pages/about.html">About</a><script src="js/app.js"></script></body></html>',
    "pages/about.html":
      '<html><head><link rel="stylesheet" href="../css/site.css"></head><body><h1>About</h1><script src="../js/app.js"></script></body></html>',
    "css/site.css": "h1 { color: teal; }",
    "js/app.js": 'console.log("hi");',
  };

  it("puts in the stylesheets and scripts each page links, from its own folder", () => {
    for (const entry of ["index.html", "pages/about.html"]) {
      const { html, problems } = composePage(files, [], entry);
      expect(problems).toEqual([]);
      expect(html, entry).toContain("<style>h1 { color: teal; }</style>");
      expect(html, entry).not.toContain("<link");
      expect(html, entry).toContain('"js/app.js"');
      expect(html, entry).not.toContain("isn't one of your files");
    }
  });

  it("says when a page links a file that isn't there, and drops stylesheets it can't load", () => {
    const { html } = composePage(
      {
        "index.html":
          '<link rel="stylesheet" href="https://cdn.example.com/x.css"><link rel="stylesheet" href="missing.css"><script src="nope.js"></script>',
      },
      [],
    );
    expect(html).not.toContain("<link");
    expect(html).toContain("The page asks for nope.js, which isn't one of your files.");
  });

  it("runs every script after the page is built, and then the runtime for the checks", () => {
    const files = {
      "index.html":
        '<!DOCTYPE html><html><head><script src="script.js"></script></head><body><p id="out"></p></body></html>',
      "script.js": 'document.querySelector("#out").textContent = "hi";',
    };
    const plain = composePage(files, []);
    expect(plain.html.indexOf("script.js")).toBeLessThan(plain.html.indexOf('id="out"'));
    const checked = composePage(files, [], "index.html", { hold: true });
    expect(checked.html.indexOf('textContent = "hi"')).toBeGreaterThan(
      checked.html.indexOf('id="out"'),
    );
    // The runtime that answers fetch comes before the scripts that may use it.
    expect(checked.html.indexOf("__scenario")).toBeLessThan(
      checked.html.indexOf('textContent = "hi"'),
    );
    expect(checked.html).toContain("__holdFetch = true");
    expect(plain.html).not.toContain("__scenario");
  });

  it("leaves data in a script tag alone, so JSON-LD is not run as code", () => {
    const data = '{ "@context": "https://schema.org", "@type": "Course" }';
    const { html, problems } = composePage({
      "index.html": `<head><script type="application/ld+json">${data}</script></head><body><p>Hi</p></body>`,
    });
    expect(problems).toEqual([]);
    expect(html).toContain(`<script type="application/ld+json">${data}</script>`);
    // A script with a JavaScript type is still run.
    const code = composePage({
      "index.html": '<body><script type="text/javascript">console.log(1)</script></body>',
    });
    expect(code.html).toContain("console.log");
    expect(code.html).not.toContain('<script type="text/javascript">');
  });
});
