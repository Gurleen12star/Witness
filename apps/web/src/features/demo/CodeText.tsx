import { tokenize, type Language, type TokenKind } from "./highlight";

const COLOURS: Record<TokenKind, string> = {
  comment: "text-muted italic",
  string: "text-code-string",
  number: "text-code-number",
  keyword: "text-code-keyword",
  function: "text-code-function",
  type: "text-code-type",
  operator: "text-code-operator",
  plain: "text-ink",
};

/** Code with syntax colours. */
export function CodeText({ code, language }: { code: string; language: Language }) {
  return (
    <>
      {tokenize(code, language).map((token, index) => (
        <span key={index} className={COLOURS[token.kind]}>
          {token.text}
        </span>
      ))}
    </>
  );
}
