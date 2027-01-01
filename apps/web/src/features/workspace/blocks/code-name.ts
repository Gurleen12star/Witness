import type { CodeLanguage } from "../highlight";

const NAMES: Record<CodeLanguage, string> = {
  html: "HTML",
  css: "CSS",
  javascript: "JavaScript",
  jsx: "React (JSX)",
  sql: "SQL",
  python: "Python",
  java: "Java",
  go: "Go",
  cpp: "C++",
  c: "C",
  excel: "Excel",
  dax: "DAX",
  shell: "Terminal",
  csharp: "C#",
  text: "Text",
};

/**
 * What a block is called. Requests, answers, documents and lists are written in the JavaScript
 * colours, which suit them, but calling them JavaScript would teach a beginner something wrong.
 */
export function nameOfCode(code: string, language: CodeLanguage): string {
  if (language !== "javascript") return NAMES[language];
  const text = code.replace(/^\s*\/\/.*\n/, "").trimStart();
  const [first = ""] = text.split("\n");
  if (
    /^(GET|POST|PUT|PATCH|DELETE) \//.test(first) ||
    /^[A-Z][A-Za-z]*(-[A-Z][A-Za-z]*)*: \S/.test(first)
  )
    return "HTTP";
  if (/^FROM \S+$/.test(first)) return "Dockerfile";
  if (/^\{\s*("|$)/.test(first) && /^\{\s*"/.test(text)) return "JSON";
  if (
    /^\{\s*(\w+: |$)/.test(first) &&
    /^\{\s*\w+: /.test(text) &&
    !/=>|\bcomponent: [A-Z]/.test(text)
  )
    return "Document";
  if (/^use \w+$/.test(first)) return "MongoDB shell";
  // Words, not statements: a list of facts, a rule in plain English.
  if (/^(\d+\. )?[A-Za-z][\w -]*( "[^"]*")?[,:] [^=({]*$|^\d+\. |^[\w ]+ +→ /.test(first))
    return "Example";
  return NAMES.javascript;
}
