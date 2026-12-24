import type { ReactNode } from "react";

/**
 * Lesson text: `code`, **bold** and *italic*, nothing else. Everything is rendered as text, never as markup,
 * so content can't inject HTML even by mistake.
 */
export function RichText({ text }: { text: string }) {
  return <>{parseRich(text)}</>;
}

function parseRich(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /`([^`]+)`|\*\*([^*]+)\*\*|(?<![\w*])\*([^\s*](?:[^*]*[^\s*])?)\*(?![\w*])/g;
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index;
    if (index > last) parts.push(text.slice(last, index));
    if (match[1] !== undefined) {
      parts.push(
        <code
          key={key++}
          className="rounded-[5px] border border-line bg-surface px-[0.3em] py-[0.05em] font-mono text-[0.88em] break-words text-ink"
        >
          {match[1]}
        </code>,
      );
    } else if (match[3] !== undefined) {
      parts.push(<em key={key++}>{match[3]}</em>);
    } else {
      parts.push(
        <strong key={key++} className="font-semibold text-ink">
          {match[2]}
        </strong>,
      );
    }
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
