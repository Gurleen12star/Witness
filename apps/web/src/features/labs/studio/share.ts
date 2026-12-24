import { createContext, useContext, useEffect } from "react";

/** The page around a studio, which shows the student's own points as a program to run. */
export const ShareCode = createContext<((code: string) => void) | null>(null);

/** Hands the page the program that does what the studio just did, with the student's points. */
export function useShareCode(code: string) {
  const share = useContext(ShareCode);
  useEffect(() => share?.(code), [share, code]);
}

const row = (values: readonly number[]) => `[${values.join(", ")}]`;
/** Points as two Python lists, broken into lines of ten. */
export function pyLists(points: readonly { x: number; y: number }[], names: [string, string]) {
  const list = (name: string, values: number[]) => {
    if (values.length <= 10) return `${name} = ${row(values)}`;
    const lines: string[] = [];
    for (let i = 0; i < values.length; i += 10)
      lines.push(`    ${values.slice(i, i + 10).join(", ")},`);
    return `${name} = [\n${lines.join("\n")}\n]`;
  };
  return `${list(
    names[0],
    points.map((p) => p.x),
  )}\n${list(
    names[1],
    points.map((p) => p.y),
  )}`;
}
