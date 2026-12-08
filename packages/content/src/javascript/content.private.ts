import type { TaskPrivate } from "@witness/shared";
import { call, prints } from "../helpers.js";

const script = (code: string) => ({ "script.js": code });

/** Server-only: the JavaScript tasks' hidden checks and reference answers. */
export const jsTasksPrivate: Record<string, TaskPrivate> = {
  "js-1-easy": {
    hiddenChecks: [prints(["Namaste, Witness!", "Let's code."], "Nothing else is printed")],
    solution: script('console.log("Namaste, Witness!");\nconsole.log("Let\'s code.");\n'),
    commonMistakes: ["Missing the comma or exclamation mark", "Printing both on one line"],
  },
  "js-1-medium": {
    hiddenChecks: [
      call("area", [0, 7], 0),
      call("area", [10, 10], 100),
      call("area", [1.5, 1.5], 2.25),
    ],
    solution: script("function area(width, height) {\n  return width * height;\n}\n"),
    commonMistakes: ["Printing the area instead of returning it", "Adding instead of multiplying"],
  },
  "js-1-hard": {
    hiddenChecks: [
      call("totalWithGst", [0], 0),
      call("totalWithGst", [1], 1.18),
      call("totalWithGst", [250], 295),
      call("totalWithGst", [10.5], 12.39),
    ],
    solution: script(
      "function totalWithGst(amount) {\n  return Math.round(amount * 118) / 100;\n}\n",
    ),
    commonMistakes: [
      "Returning only the GST, not the total",
      "Using toFixed, which returns a string",
    ],
  },
  "js-2-easy": {
    hiddenChecks: [
      call("isEven", [0], true),
      call("isEven", [-3], false),
      call("isEven", [1000], true),
    ],
    solution: script("function isEven(n) {\n  return n % 2 === 0;\n}\n"),
    commonMistakes: ['Returning the strings "true" and "false"', "Using = instead of ==="],
  },
  "js-2-medium": {
    hiddenChecks: [
      call("largest", [5, 5, 1], 5),
      call("largest", [1, 2, 3], 3),
      call("largest", [7, 3, 7], 7),
      call("largest", [0, 0, 0], 0),
    ],
    solution: script(
      "function largest(a, b, c) {\n  if (a >= b && a >= c) {\n    return a;\n  } else if (b >= c) {\n    return b;\n  } else {\n    return c;\n  }\n}\n",
    ),
    commonMistakes: ["Using > so equal values fall through", "Comparing a with b only"],
  },
  "js-2-hard": {
    hiddenChecks: [
      call("grade", [100], "A"),
      call("grade", [90], "A"),
      call("grade", [89], "B"),
      call("grade", [50], "C"),
      call("grade", [49], "F"),
      call("grade", [0], "F"),
      call("grade", [-1], "Invalid"),
    ],
    solution: script(
      'function grade(marks) {\n  if (marks < 0 || marks > 100) {\n    return "Invalid";\n  } else if (marks >= 90) {\n    return "A";\n  } else if (marks >= 75) {\n    return "B";\n  } else if (marks >= 50) {\n    return "C";\n  } else {\n    return "F";\n  }\n}\n',
    ),
    commonMistakes: [
      "Boundaries off by one (89 or 90)",
      "Checking invalid marks last, after a grade has already been returned",
    ],
  },
};
