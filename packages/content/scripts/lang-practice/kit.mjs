/** A list as the programs read it: its length, then the values. */
export const N = (values) => `${values.length}\n${values.join(" ")}`;
/** Code that is written with backslashes: keep them as they are. */
export const r = String.raw;
