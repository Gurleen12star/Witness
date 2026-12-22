/**
 * Common errors, said plainly: what the message means, why it usually happens, and where to look.
 * Never code; the student makes the fix. Covers the errors first-year students meet most in
 * JavaScript, Python, Java, C and C++, C# and Go.
 */

export type ErrorHelp = { title: string; why: string; fix: string };

type Rule = { test: RegExp; help: (match: RegExpExecArray) => ErrorHelp };

const RULES: Rule[] = [
  {
    test: /Cannot read propert(?:y|ies) of (undefined|null)(?: \(reading '([^']+)'\))?/i,
    help: (m) => ({
      title: `Reading ${m[2] ? `“${m[2]}” ` : "a property "}from ${m[1]}`,
      why: `The value before the dot is ${m[1]}: it was never set, or a lookup found nothing.`,
      fix: "Print the value just before this line. Then find where it should have been given a value.",
    }),
  },
  {
    test: /(\w[\w$.]*) is not defined/,
    help: (m) => ({
      title: `“${m[1]}” doesn't exist here`,
      why: "The name is spelt differently where it was made, was made inside another block or function, or was never made.",
      fix: `Search your code for “${m[1]}”: check its spelling and where it was declared.`,
    }),
  },
  {
    test: /(\w[\w$.]*) is not a function/,
    help: (m) => ({
      title: `“${m[1]}” can't be called`,
      why: "The name holds a value, not a function: a typo in the method's name, or the value isn't the type you think.",
      fix: `Check the spelling of “${m[1]}”, and print what it holds before calling it.`,
    }),
  },
  {
    test: /Assignment to constant variable/i,
    help: () => ({
      title: "Changing a const",
      why: "A value declared with const can't be given a new value.",
      fix: "If it must change, declare it with let instead.",
    }),
  },
  {
    test: /Unexpected token|Unexpected end of input|missing \) after|Unterminated string|SyntaxError/i,
    help: () => ({
      title: "The code can't be read",
      why: "A bracket, quote or comma is missing or extra, so the program can't even start.",
      fix: "Look at the line named and the one above it: count opening and closing brackets and quotes.",
    }),
  },
  {
    test: /Maximum call stack size exceeded|RecursionError/i,
    help: () => ({
      title: "A function calls itself forever",
      why: "A recursive function has no base case that stops it, or never moves towards it.",
      fix: "Find the case that should return without calling again, and check each call gets closer to it.",
    }),
  },
  {
    test: /IndentationError|unexpected indent|expected an indented block/i,
    help: () => ({
      title: "The indentation is off",
      why: "In Python, spaces at the start of a line decide which block it belongs to.",
      fix: "Line up this line with the others in its block, using spaces only (four per level).",
    }),
  },
  {
    test: /NameError: name '([^']+)' is not defined/,
    help: (m) => ({
      title: `“${m[1]}” doesn't exist here`,
      why: "The name is spelt differently, or it's used before the line that makes it.",
      fix: `Check the spelling of “${m[1]}” and that it's set above this line.`,
    }),
  },
  {
    test: /TypeError: can only concatenate str|unsupported operand type|must be str, not/i,
    help: () => ({
      title: "Mixing text and numbers",
      why: "Text and a number can't be joined or added directly.",
      fix: "Convert one of them first (str() or int() in Python) so both are the same type.",
    }),
  },
  {
    test: /ZeroDivisionError|division by zero|ArithmeticException: \/ by zero/i,
    help: () => ({
      title: "Dividing by zero",
      why: "The number you divide by is zero for at least one input.",
      fix: "Check that value before dividing, and decide what should happen when it's zero.",
    }),
  },
  {
    test: /IndexError|index out of range|ArrayIndexOutOfBounds|IndexOutOfRange|out of bounds/i,
    help: () => ({
      title: "Reaching past the end of a list",
      why: "The index is too large or negative: often a loop that runs one step too far.",
      fix: "Check the loop's last value: indexes go from 0 to length − 1.",
    }),
  },
  {
    test: /KeyError: (.+)/,
    help: (m) => ({
      title: `No key ${m[1]}`,
      why: "The dictionary doesn't have that key, at least for this input.",
      fix: "Check the key's spelling, or use .get() with a default when it may be missing.",
    }),
  },
  {
    test: /NullPointerException|null reference|NullReferenceException|nil pointer dereference/i,
    help: () => ({
      title: "Using something that is null",
      why: "An object was never created or a lookup returned null, and then it was used.",
      fix: "Find which value is null on this line and where it should have been created.",
    }),
  },
  {
    test: /Segmentation fault|SIGSEGV|core dumped/i,
    help: () => ({
      title: "The program touched memory it doesn't own",
      why: "Usually an array index out of range, or a pointer that was never set.",
      fix: "Check array bounds and that every pointer points at something before it's used.",
    }),
  },
  {
    test: /(cannot find symbol|was not declared in this scope|undefined: |does not exist in the current context)/i,
    help: () => ({
      title: "A name the compiler doesn't know",
      why: "A variable, method or class is misspelt, or isn't imported or declared where it's used.",
      fix: "Check the spelling and the import, and that it's declared before this line.",
    }),
  },
  {
    test: /expected ';'|';' expected|missing ';'/i,
    help: () => ({
      title: "A missing semicolon",
      why: "The line before ends without a semicolon, so the compiler reads two lines as one.",
      fix: "Add the semicolon at the end of the line above the one named.",
    }),
  },
  {
    test: /incompatible types|cannot convert|invalid conversion|mismatched types/i,
    help: () => ({
      title: "The wrong type of value",
      why: "A value of one type is used where another is needed.",
      fix: "Check the types on both sides of this line and convert where you mean to.",
    }),
  },
  {
    test: /took too long|timed out|infinite loop/i,
    help: () => ({
      title: "The program never finished",
      why: "A loop's condition never becomes false, so it runs forever.",
      fix: "Check that something inside the loop changes the value its condition tests.",
    }),
  },
];

export function explainError(text: string): ErrorHelp | null {
  for (const rule of RULES) {
    const match = rule.test.exec(text);
    if (match) return rule.help(match);
  }
  return null;
}

/** The line an error message points at, if it names one. */
export function errorLine(text: string): number | null {
  const patterns = [
    /line (\d+)/i,
    /:(\d+):\d+\)?\s*$/m,
    /\.(?:js|ts|py|java|c|cpp|cc|cs|go):(\d+)/i,
    /\((\d+),\d+\)/,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match?.[1]) {
      const line = Number(match[1]);
      if (line > 0 && line < 100_000) return line;
    }
  }
  return null;
}
