import { useMemo, type ReactNode } from "react";
import { highlight, TOKEN_CLASS, type CodeLanguage } from "../highlight";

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

/** Highlighted code with line numbers. Long lines scroll sideways rather than wrap. */
export function CodeBlock({
  code,
  language,
  caption,
  action,
}: {
  code: string;
  language: CodeLanguage;
  caption?: string | undefined;
  /** A button in the header, such as "Try it in the editor". */
  action?: ReactNode;
}) {
  const lines = useMemo(() => splitLines(code, language), [code, language]);
  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-1.5">
        <span className="font-mono text-[0.75rem] text-muted">{caption ?? NAMES[language]}</span>
        {action}
      </div>
      <pre
        className="overflow-x-auto py-2.5 text-[0.875rem] leading-[1.7] [font-family:var(--font-code)]"
        // Long lines scroll sideways, so keyboard users need to reach it to scroll it.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        aria-label={`${NAMES[language]} code`}
      >
        <code className="grid min-w-max grid-cols-[auto_1fr]">
          {lines.map((line, index) => (
            <span key={index} className="contents">
              <span aria-hidden="true" className="pr-3 pl-3 text-right text-muted select-none">
                {index + 1}
              </span>
              <span className="pr-4">
                {line.length === 0
                  ? " "
                  : line.map((token, part) => (
                      <span key={part} className={TOKEN_CLASS[token.kind]}>
                        {token.text}
                      </span>
                    ))}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}

/** Tokens per line, so line numbers stay beside their lines. */
function splitLines(code: string, language: CodeLanguage) {
  const lines: { kind: ReturnType<typeof highlight>[number]["kind"]; text: string }[][] = [[]];
  for (const token of highlight(code.replace(/\n$/, ""), language)) {
    const parts = token.text.split("\n");
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part) lines[lines.length - 1]?.push({ kind: token.kind, text: part });
    });
  }
  return lines;
}
