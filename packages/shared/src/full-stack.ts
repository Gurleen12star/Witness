import type { Check, Files, RunLanguage } from "./curriculum.js";

/**
 * A full-stack repository holds two programs: an Express server (`server.js` and the `server/`
 * folder) and a React app (`App.jsx` and everything else). Each has its own checks: requests for
 * the server, clicks for the app. They run one after the other, and the answers come back in the
 * order the checks were given.
 */
export const isServerFile = (path: string) => path === "server.js" || path.startsWith("server/");

/** Files both sides may read: a README, and code in `shared/`. */
const isShared = (path: string) => path.startsWith("shared/") || /\.(md|json)$/i.test(path);

export const isFullStack = (files: Files, language: RunLanguage | undefined): boolean =>
  language === "react" && files["server.js"] !== undefined && files["App.jsx"] !== undefined;

export const serverSide = (files: Files): Files =>
  Object.fromEntries(
    Object.entries(files).filter(([path]) => isServerFile(path) || isShared(path)),
  );
export const appSide = (files: Files): Files =>
  Object.fromEntries(Object.entries(files).filter(([path]) => !isServerFile(path)));

const isRequest = (check: Check) =>
  check.kind === "call" && (check.fn === "__req" || check.fn === "__header");

export type StackPart = {
  language: "node" | "react";
  files: Files;
  checks: Check[];
  /** Where each of its checks stood in the whole list. */
  at: number[];
};

/** The two programs with their own checks. A side without checks is left out. */
export function stackParts(files: Files, checks: readonly Check[]): StackPart[] {
  const parts: StackPart[] = [
    { language: "node", files: serverSide(files), checks: [], at: [] },
    { language: "react", files: appSide(files), checks: [], at: [] },
  ];
  checks.forEach((check, i) => {
    const part = parts[isRequest(check) ? 0 : 1];
    part?.checks.push(check);
    part?.at.push(i);
  });
  return parts.filter((part) => part.checks.length > 0);
}

/** Puts the parts' answers back in the order of the whole list. */
export function joinParts<T>(parts: readonly StackPart[], answers: readonly (readonly T[])[]): T[] {
  const out: T[] = [];
  parts.forEach((part, p) =>
    part.at.forEach((place, i) => {
      const answer = answers[p]?.[i];
      if (answer !== undefined) out[place] = answer;
    }),
  );
  return out;
}
