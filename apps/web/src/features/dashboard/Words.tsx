import type { CSSProperties } from "react";

/** Text that writes itself in word by word. Screen readers get the whole text from the parent. */
export function Words({ text, start = 0 }: { text: string; start?: number }) {
  return (
    <span aria-hidden="true">
      {text.split(" ").map((word, index) => (
        <span key={`${word}-${index}`}>
          <span className="fx-word" style={{ "--i": index + start } as CSSProperties}>
            {word}
          </span>
          {index < text.split(" ").length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}
