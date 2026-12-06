/**
 * "Never written code? Start here." Four tiny Python levels for someone with no experience,
 * each teaching one idea a different way: change one thing, fill in the blank, predict then run,
 * and finish the TODO with hints and ghost writing. Every line has a plain-English meaning, and
 * the mistakes beginners really make get the real Python error plus a simple explanation.
 * Pure data and logic, no DOM.
 */

export type Outcome = "correct" | "almost" | "wrong";

export type Result = { outcome: Outcome; output: readonly string[]; note: string };

export type Line = { code: string; meaning: string };

export type LevelId = "change" | "blank" | "predict" | "todo";

export type Level = {
  id: LevelId;
  /** The way of learning this level shows. */
  approach: string;
  idea: string;
  task: string;
  lines: readonly Line[];
};

export const FRIENDS = ["Riya", "Kabir", "Zoya"] as const;

export const levels: readonly Level[] = [
  {
    id: "change",
    approach: "Change one thing",
    idea: "print shows something on the screen",
    task: "A computer does exactly what you write. Change world to your own name, then press Run.",
    lines: [
      {
        code: 'print("Hello, world")',
        meaning:
          "print( ) means: show this on the screen. The words inside quotes are shown exactly as written.",
      },
    ],
  },
  {
    id: "blank",
    approach: "Fill in the blank",
    idea: "a variable is a named box that holds a value",
    task: "Fill in the blank with the city you live in.",
    lines: [
      { code: 'name = "Aman"', meaning: 'Make a box called name and put the text "Aman" in it.' },
      { code: "city = ____", meaning: "Make a box called city. You decide what goes in it." },
      {
        code: 'print(name + " lives in " + city)',
        meaning: "Join the boxes and the words with + and show the sentence.",
      },
    ],
  },
  {
    id: "predict",
    approach: "Predict, then run",
    idea: "if and else let a program make a choice",
    task: "Read the code. What will it print? Choose before you run it.",
    lines: [
      { code: "marks = 35", meaning: "Put the number 35 in a box called marks." },
      { code: "if marks >= 40:", meaning: "Ask a question: is marks 40 or more?" },
      { code: '    print("Pass")', meaning: "If the answer is yes, show Pass." },
      { code: "else:", meaning: "Otherwise, when the answer is no..." },
      { code: '    print("Try again")', meaning: "...show Try again." },
    ],
  },
  {
    id: "todo",
    approach: "Finish the TODO",
    idea: "a loop repeats the same step for every item",
    task: "Finish the TODO: say hi to each friend. Pause, and Witness writes a faded guess you can accept.",
    lines: [
      {
        code: 'friends = ["Riya", "Kabir", "Zoya"]',
        meaning: "A list: one box that holds three names, in order.",
      },
      {
        code: "for friend in friends:",
        meaning: "Repeat the next line once for each name in the list.",
      },
      {
        code: "    # TODO: say hi to each friend",
        meaning: "A comment: a note for people. Python skips it.",
      },
      { code: "    ____", meaning: "Your line. It runs three times, once for each friend." },
    ],
  },
];

/** Level 1: whatever goes inside the quotes is shown. */
export function runGreeting(text: string): Result {
  const name = text.trim();
  if (!name) {
    return {
      outcome: "almost",
      output: ["Hello, "],
      note: "It ran, but there was nothing inside the quotes to show. Type your name.",
    };
  }
  if (name.toLowerCase() === "world") {
    return {
      outcome: "almost",
      output: ["Hello, world"],
      note: "That's the classic first program. Now change world to your own name and run it again.",
    };
  }
  return {
    outcome: "correct",
    output: [`Hello, ${name}`],
    note: "You changed one thing and the output changed with it. That's programming: you decide, the computer follows exactly.",
  };
}

/** Level 2: the value for city, as typed. Text needs quotes; this is the classic first mistake. */
export function runCity(value: string): Result {
  const typed = value.trim();
  const quoted = /^(["'])(.*)\1$/.exec(typed);
  if (quoted) {
    const city = quoted[2] ?? "";
    return {
      outcome: city ? "correct" : "almost",
      output: [`Aman lives in ${city}`],
      note: city
        ? "The box called city now holds your text, and line 3 used it. Change the city and run again to see it change."
        : "It worked, but the quotes are empty, so the city is blank. Type a city between them.",
    };
  }
  if (!typed) {
    return {
      outcome: "wrong",
      output: ["SyntaxError: invalid syntax"],
      note: 'Line 2 needs a value after the = sign. Type a city in quotes, like "Delhi".',
    };
  }
  if (/^-?\d+(\.\d+)?$/.test(typed)) {
    return {
      outcome: "wrong",
      output: ['TypeError: can only concatenate str (not "int") to str'],
      note: "A number can't be joined to words with +. Put your city in quotes so Python knows it is text.",
    };
  }
  return {
    outcome: "wrong",
    output: [`NameError: name '${typed.split(/\W/)[0] || typed}' is not defined`],
    note: `Without quotes, Python thinks ${typed} is the name of another box, and there is no such box. Text needs quotes: "${typed}".`,
  };
}

/** Level 3: which line runs and what it prints, for any marks. */
export function runMarks(marks: number) {
  const pass = marks >= 40;
  return { pass, line: pass ? 3 : 5, output: pass ? "Pass" : "Try again" };
}

export const PREDICT_OPTIONS = ["Pass", "Try again"] as const;

/** Level 4: the student's line inside the loop. */
export const TODO_SOLUTION = 'print("Hi " + friend)';
export const TODO_HINTS = [
  "You already know how to show something: print, from level 1.",
  'Join "Hi " and the friend with +, like in level 2:  print("Hi " + ____)',
  'print("Hi " + friend)',
] as const;

export function runTodo(line: string): Result {
  const text = line.trim().replace(/\s+/g, "").replace(/'/g, '"');
  const greet = (names: readonly string[]) => names.map((n) => `Hi ${n}`);
  if (!text) {
    return {
      outcome: "wrong",
      output: ["IndentationError: expected an indented block"],
      note: "The loop needs a line to repeat. Write one under the TODO, or take a hint.",
    };
  }
  if (
    /^print\(("Hi"\+friend|"Hi",friend|f"Hi\{friend\}"|"Hello"\+friend|"Hello",friend|f"Hello\{friend\}")\)$/i.test(
      text,
    )
  ) {
    return {
      outcome: "correct",
      output: text.toLowerCase().includes("hello")
        ? FRIENDS.map((n) => `Hello ${n}`)
        : greet(FRIENDS),
      note: "Your one line ran three times, once for each friend. A loop saves you from writing the same line again and again.",
    };
  }
  if (text === "print(friend)") {
    return {
      outcome: "almost",
      output: [...FRIENDS],
      note: 'The loop works: each name was shown. Now add the greeting, "Hi " + friend.',
    };
  }
  if (/^print\("Hi"\+"friend"\)$|^print\("Hifriend"\)$/i.test(text)) {
    return {
      outcome: "wrong",
      output: ["Hi friend", "Hi friend", "Hi friend"],
      note: 'In quotes, "friend" is just the word friend. Without quotes, friend is the box that holds each name.',
    };
  }
  if (/^print\(friends\)$/.test(text)) {
    return {
      outcome: "wrong",
      output: Array.from({ length: 3 }, () => "['Riya', 'Kabir', 'Zoya']"),
      note: "friends is the whole list, so the whole list was shown three times. Use friend, one name at a time.",
    };
  }
  if (/^print\("Hi"\+friends\)$/.test(text)) {
    return {
      outcome: "wrong",
      output: ['TypeError: can only concatenate str (not "list") to str'],
      note: "friends is the whole list, and text can't be joined to a list. Use friend, one name at a time.",
    };
  }
  return {
    outcome: "wrong",
    output: ["SyntaxError: invalid syntax"],
    note: "Python couldn't read that line. Start with print( and close every bracket and quote. A hint can help.",
  };
}
