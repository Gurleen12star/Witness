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
