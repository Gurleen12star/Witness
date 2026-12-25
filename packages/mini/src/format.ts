import { Ch, Long, MiniRuntimeError, num, Real, textOf, type Value } from "./values.js";

/** A decimal number as `%g` writes it: at most `digits` that matter, no zeros at the end. */
export function general(v: number, digits = 6): string {
  if (Number.isNaN(v)) return "nan";
  if (!Number.isFinite(v)) return v > 0 ? "inf" : "-inf";
  if (v === 0) return Object.is(v, -0) ? "-0" : "0";
  const p = Math.max(1, digits);
  const [head = "", power = "0"] = v.toExponential(p - 1).split("e");
  const e = Number(power);
  const trim = (s: string) => (s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s);
  if (e < -4 || e >= p)
    return `${trim(head)}e${e < 0 ? "-" : "+"}${String(Math.abs(e)).padStart(2, "0")}`;
  return trim(v.toFixed(Math.max(0, p - 1 - e)));
}
/** toFixed for any size, rounding the exact value as C does. */
export function fixed(v: number, digits: number): string {
  if (!Number.isFinite(v)) return general(v);
  if (Math.abs(v) >= 1e21)
    return `${BigInt(v).toString()}${digits ? `.${"0".repeat(digits)}` : ""}`;
  return v.toFixed(Math.min(100, digits));
}
export function scientific(v: number, digits: number): string {
  const [head = "", power = "0"] = v.toExponential(digits).split("e");
  const e = Number(power);
  return `${head}e${e < 0 ? "-" : "+"}${String(Math.abs(e)).padStart(2, "0")}`;
}

/** Fills a format such as `"%-5s %.2f\n"`. Shared by printf and String.format. */
export function format(
  pattern: string,
  args: readonly Value[],
  str: (v: Value) => string,
  java: boolean,
): string {
  let next = 0;
  return pattern.replace(
    /%(?:(\d+)\$)?([-+ 0,#(]*)(\*|\d+)?(?:\.(\*|\d+))?(?:hh|h|ll|l|z|j|t|L)?([a-zA-Z%])/g,
    (
      whole,
      place: string | undefined,
      flags: string,
      wide: string | undefined,
      exact: string | undefined,
      kind: string,
    ) => {
      if (kind === "%") return "%";
      if (java && kind === "n") return "\n";
      const width = wide === "*" ? num(args[next++]) : wide ? Number(wide) : 0;
      const digits = exact === "*" ? num(args[next++]) : exact === undefined ? null : Number(exact);
      const at = place ? Number(place) - 1 : next++;
      const v = args[at];
      if (at >= args.length)
        throw new MiniRuntimeError(
          java
            ? `Format specifier '${whole}'`
            : `printf has fewer values than its text asks for: “${whole}” gets none.`,
          0,
          "MissingFormatArgumentException",
        );
      let text: string;
      switch (kind) {
        case "d":
        case "i":
        case "u":
          if (java && v instanceof Real)
            throw new MiniRuntimeError(
              `d != java.lang.Double`,
              0,
              "IllegalFormatConversionException",
            );
          text =
            v instanceof Long
              ? String(v.v)
              : v instanceof Real
                ? String(Math.trunc(v.v))
                : String(num(v));
          if (kind === "u" && text.startsWith("-")) text = String(num(v) >>> 0);
          if (flags.includes(",")) text = text.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
          break;
        case "f":
        case "F":
          if (java && !(v instanceof Real))
            throw new MiniRuntimeError(
              `f != java.lang.Integer`,
              0,
              "IllegalFormatConversionException",
            );
          text = fixed(num(v), digits ?? 6);
          if (flags.includes(",")) text = text.replace(/\B(?=(\d{3})+(?!\d)(?=\.|$))/g, ",");
          break;
        case "e":
        case "E":
          text = scientific(num(v), digits ?? 6);
          break;
        case "g":
          text = java ? fixed(num(v), digits ?? 5) : general(num(v), digits ?? 6);
          break;
        case "x":
        case "X":
          text = (v instanceof Long ? BigInt.asUintN(64, BigInt(v.v)) : num(v) >>> 0).toString(16);
          if (flags.includes("#")) text = `0x${text}`;
          break;
        case "o":
          text = (num(v) >>> 0).toString(8);
          break;
        case "c":
          text =
            v instanceof Ch
              ? String.fromCharCode(v.code)
              : typeof v === "number"
                ? String.fromCharCode(v)
                : str(v);
          break;
        case "b":
        case "B":
          text = String(v !== null && v !== false);
          break;
        case "p":
          text = "0x55d0c8e01eb0";
          break;
        default:
          text = java ? str(v) : (textOf(v) ?? str(v));
          if (digits !== null) text = text.slice(0, digits);
      }
      if (kind === "X" || kind === "E" || kind === "S") text = text.toUpperCase();
      if (/[dfieg]/.test(kind) && !text.startsWith("-"))
        text = (flags.includes("+") ? "+" : flags.includes(" ") ? " " : "") + text;
      if (text.length >= width) return text;
      if (flags.includes("-")) return text.padEnd(width);
      if (flags.includes("0") && !/[scb]/.test(kind)) {
        const sign = /^[-+]/.test(text) ? text.charAt(0) : "";
        return sign + text.slice(sign.length).padStart(width - sign.length, "0");
      }
      return text.padStart(width);
    },
  );
}
