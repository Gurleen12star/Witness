import { CodeBlock } from "./CodeBlock";
import { RichText } from "./RichText";
import type { CodeLanguage } from "../highlight";

/** A question's code says what it's written in. */
const languageOf = (code: string): CodeLanguage =>
  /std::|cout|#include|\bauto\b/.test(code) ? "cpp" : /[;{]\s*$/m.test(code) ? "java" : "python";

/** A question, and under it the code it's about: everything after its first line. */
export function QuestionText({ text }: { text: string }) {
  const cut = text.indexOf("\n");
  if (cut < 0) return <RichText text={text} />;
  const code = text.slice(cut + 1);
  return (
    <>
      <RichText text={text.slice(0, cut)} />
      <div className="mt-3 font-normal">
        <CodeBlock code={code} language={languageOf(code)} />
      </div>
    </>
  );
}
