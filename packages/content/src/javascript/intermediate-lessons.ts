import type { Lesson } from "@witness/shared";
import { check, js, list, p, tip, warn } from "../helpers.js";

/** JavaScript, Intermediate: modules 5 (arrays) and 6 (objects). */
export const jsIntermediateLessons: Lesson[] = [
  /* ------------------------------------------------------------------- Module 5: arrays */
  {
    id: "js-5-1",
    title: "Lists of values",
    minutes: 10,
    blocks: [
      p(
        "An **array** is a list of values in order, written in square brackets. It can hold numbers, text, or anything else, and it can grow and shrink while the program runs.",
      ),
      js(
        "const marks = [72, 85, 40, 91];\nconsole.log(marks.length); // 4\nconsole.log(marks[0]);     // 72: counting starts at 0\nconsole.log(marks[3]);     // 91: the last one is length - 1\nconsole.log(marks[9]);     // undefined: there is no tenth item",
        "Reading an array",
      ),
      p(
        "Each value has a **position**, called its index. The first index is 0, not 1. That is why the last index is always `length - 1`.",
      ),
      js(
        "const marks = [72, 85];\nmarks.push(40);        // add to the end: [72, 85, 40]\nmarks.pop();           // take off the end: [72, 85]\nmarks[0] = 75;         // change one: [75, 85]\nconsole.log(marks.includes(85)); // true\nconsole.log(marks.indexOf(85));  // 1, or -1 when it is not there",
        "Changing an array",
      ),
      p(
        "To do something with every item, loop over the array. `for...of` hands you each value in turn; you don't need an index at all:",
      ),
      js(
        "const marks = [72, 85, 40, 91];\nlet total = 0;\nfor (const mark of marks) {\n  total = total + mark;\n}\nconsole.log(total / marks.length); // 72, the average",
        "Add up every item",
      ),
      tip(
        "A `const` array can still change inside: `const` stops you pointing the name at a different array, not adding items to this one.",
      ),
      {
        type: "tryit",
        language: "javascript",
        code: 'const names = ["Asha", "Ravi", "Meena"];\nnames.push("Kabir");\nfor (const name of names) {\n  console.log(name);\n}\nconsole.log(names.length);',
        prompt: "Add your own name to the list, and print only the last item.",
      },
      check(
        "js-5-1-a",
        "For `const list = [10, 20, 30]`, what is `list[1]`?",
        ["10", "20", "30", "undefined"],
        1,
        "Counting starts at 0: list[0] is 10, list[1] is 20 and list[2] is 30.",
      ),
      check(
        "js-5-1-b",
        "How do you get the last item of an array called `items`?",
        ["items[items.length]", "items[items.length - 1]", "items[-1]", "items.last"],
        1,
        "The last index is one less than the length. items[items.length] is past the end, so it is undefined.",
      ),
    ],
    practice: {
      goal: "Make an array of five marks, print the highest one using a loop, and print how many marks there are.",
      files: { "script.js": "// Keep the best mark so far, and compare each mark with it\n" },
    },
  },
  {
    id: "js-5-2",
    title: "map, filter and reduce",
    minutes: 12,
    blocks: [
      p(
        "Loops that build a new list are so common that arrays have methods for them. Each takes a small function and calls it for every item.",
      ),
      js(
        "const marks = [72, 85, 40, 91];\nconst doubled = marks.map((mark) => mark * 2);\nconsole.log(doubled); // [144, 170, 80, 182]",
        "map: a new list, one answer for each item",
      ),
      js(
        "const marks = [72, 85, 40, 91];\nconst high = marks.filter((mark) => mark >= 75);\nconsole.log(high); // [85, 91]",
        "filter: keep the items that pass a test",
      ),
      js(
        "const marks = [72, 85, 40, 91];\nconst total = marks.reduce((sum, mark) => sum + mark, 0);\nconsole.log(total); // 288",
        "reduce: boil the list down to one value",
      ),
      list([
        "`map` returns an array **as long as the one you gave it**.",
        "`filter` returns an array that is the same length or shorter, with the items unchanged.",
        "`reduce` returns **one value**. Its second argument, the `0`, is where the running total starts.",
      ]),
      p(
        "Because each returns a new value, they chain: filter first, then map, then reduce. Read it left to right like a sentence:",
      ),
      js(
        "const marks = [72, 85, 40, 91];\nconst passed = marks.filter((mark) => mark >= 50); // [72, 85, 91]\nconst total = passed.reduce((sum, mark) => sum + mark, 0); // 248\nconsole.log(total / passed.length); // 82.666...",
        "Average of the marks that passed",
      ),
      p(
        "Sorting is different. `sort` changes the array it is called on, and with no argument it sorts as **text**, so 100 comes before 9. Give it a comparison function, and sort a copy:",
      ),
      js(
        "const marks = [9, 100, 25];\nconsole.log([...marks].sort());               // [100, 25, 9]: as text, wrong\nconsole.log([...marks].sort((a, b) => a - b)); // [9, 25, 100]\nconsole.log([...marks].sort((a, b) => b - a)); // [100, 25, 9]: highest first",
        "Sorting numbers",
      ),
      warn(
        "`[...marks]` makes a copy first. `marks.sort()` on its own would reorder `marks` itself, and every other part of your program that uses it would see the new order.",
      ),
      check(
        "js-5-2-a",
        "What does `[1, 2, 3, 4].filter((n) => n % 2 === 0)` give?",
        ["[2, 4]", "[false, true, false, true]", "[1, 3]", "6"],
        0,
        "filter keeps the items for which the function returns true: the even ones, 2 and 4.",
      ),
      check(
        "js-5-2-b",
        "You want the total of a list of prices. Which method fits?",
        ["map", "filter", "reduce", "includes"],
        2,
        "reduce boils a list down to one value, such as a total.",
      ),
      check(
        "js-5-2-c",
        "`[9, 100, 25].sort()` with no argument gives `[100, 25, 9]`. Why?",
        [
          "It sorts highest first",
          "It compares the items as text",
          "It is a bug in JavaScript",
          "It sorts by length",
        ],
        1,
        "Without a comparison function, sort turns items into text and compares letter by letter, so '100' comes before '25' and '9'.",
      ),
    ],
    practice: {
      goal: "From the marks [72, 85, 40, 91], print only those of 50 or more, and then their total.",
      files: { "script.js": "const marks = [72, 85, 40, 91];\n" },
    },
  },

  /* ------------------------------------------------------------------- Module 6: objects */
  {
    id: "js-6-1",
    title: "Objects: values with names",
    minutes: 10,
    blocks: [
      p(
        "An array is a list in order. An **object** is a set of values with **names**, called properties, in curly brackets. Use one to describe a single thing: a student, a product, a message.",
      ),
      js(
        'const student = { name: "Asha", grade: 8, marks: 82 };\nconsole.log(student.name);      // "Asha"\nconsole.log(student["marks"]); // 82: the same, with brackets\nstudent.marks = 90;            // change a property\nstudent.passed = true;         // add one\ndelete student.grade;          // remove one',
        "Reading and changing an object",
      ),
      p(
        "Dot is the usual way. Brackets are for when the name is in a variable, or isn't a plain word:",
      ),
      js(
        'const field = "marks";\nconsole.log(student[field]);   // 90: works out the name when it runs\nconsole.log(student.field);   // undefined: looks for a property called "field"',
        "Dot or brackets",
      ),
      js(
        'const student = { name: "Asha", marks: 82 };\nconsole.log(Object.keys(student));    // ["name", "marks"]\nconsole.log(Object.values(student));  // ["Asha", 82]\nfor (const [key, value] of Object.entries(student)) {\n  console.log(key + ": " + value);\n}\nconsole.log("name" in student);       // true',
        "Looking inside",
      ),
      p(
        "Objects can hold arrays, and arrays can hold objects. A list of objects is how most real data looks, and it is what you will get back from a server:",
      ),
      js(
        'const students = [\n  { name: "Asha", marks: 82 },\n  { name: "Ravi", marks: 67 },\n];\nconsole.log(students[1].name); // "Ravi"\nconsole.log(students.length);  // 2',
        "An array of objects",
      ),
      tip(
        "A property that isn't there gives `undefined`, not an error. A property of something `undefined` is an error. `student.address.city` stops with a TypeError when there is no address.",
      ),
      {
        type: "tryit",
        language: "javascript",
        code: 'const book = { title: "Wings of Fire", author: "A. P. J. Abdul Kalam", pages: 180 };\nbook.pages = 200;\nbook.read = false;\nconsole.log(book);',
        prompt: "Add a property for the year it was published, and print the whole object.",
      },
      check(
        "js-6-1-a",
        "For `const user = { id: 7, name: 'Meena' }`, what is `user.age`?",
        ["0", "null", "undefined", "An error"],
        2,
        "A property that doesn't exist reads as undefined. It only becomes an error if you then try to use it, such as undefined.length.",
      ),
      check(
        "js-6-1-b",
        "When must you use `student[field]` instead of `student.field`?",
        [
          "Never: they are always the same",
          "When the property name is held in a variable",
          "When the value is a number",
          "When the object is in an array",
        ],
        1,
        "student.field looks for a property literally called field. Brackets work out the name from the variable first.",
      ),
    ],
    practice: {
      goal: "Make an object for a book with a title, an author and a number of pages, then print the title and the pages.",
      files: { "script.js": "// An object: { name: value, name: value }\n" },
    },
  },
  {
    id: "js-6-2",
    title: "Lists of objects",
    minutes: 12,
    blocks: [
      p(
        "The array methods from the last module work on lists of objects too. The function you give them now reaches into each item:",
      ),
      js(
        'const students = [\n  { name: "Asha", grade: 8, marks: 82 },\n  { name: "Ravi", grade: 9, marks: 67 },\n  { name: "Meena", grade: 8, marks: 91 },\n];\n\nconst names = students.map((s) => s.name);          // ["Asha", "Ravi", "Meena"]\nconst eighth = students.filter((s) => s.grade === 8); // Asha and Meena\nconst ravi = students.find((s) => s.name === "Ravi"); // the object, or undefined',
        "map, filter and find on objects",
      ),
      p(
        "`find` returns the **first** item that passes, as the object itself, or `undefined` when none does. Always plan for that case.",
      ),
      js(
        "const best = students.reduce((top, s) => (s.marks > top.marks ? s : top), students[0]);\nconsole.log(best.name); // Meena",
        "The best student, with reduce",
      ),
      p(
        "To count things, build an object up as you go. The key is the group, the value the count:",
      ),
      js(
        "const perGrade = {};\nfor (const s of students) {\n  perGrade[s.grade] = (perGrade[s.grade] || 0) + 1;\n}\nconsole.log(perGrade); // { 8: 2, 9: 1 }",
        "Counting by group",
      ),
      p(
        "`(perGrade[s.grade] || 0)` means: the count so far, or 0 the first time we meet this grade. Objects are also changed in place, so to change one safely, make a copy with the **spread** `...`:",
      ),
      js(
        'const asha = { name: "Asha", marks: 82 };\nconst improved = { ...asha, marks: 90 }; // a new object\nconsole.log(asha.marks);     // 82: unchanged\nconsole.log(improved.marks); // 90',
        "Copy, then change",
      ),
      warn(
        "`const copy = asha` doesn't copy anything. Both names point at the **same** object, so changing one changes the other. Use `{ ...asha }` when you want a separate one.",
      ),
      check(
        "js-6-2-a",
        "What does `students.find((s) => s.name === 'Zoya')` give when there is no Zoya?",
        ["null", "An empty object", "undefined", "An error"],
        2,
        "find returns undefined when nothing matches. Check for it before you use the result.",
      ),
      check(
        "js-6-2-b",
        "After `const b = a; b.marks = 0;` what is `a.marks`?",
        ["The old value", "0", "undefined", "An error"],
        1,
        "b and a are two names for one object, so the change shows through both.",
      ),
      check(
        "js-6-2-c",
        "What does `{ ...asha, marks: 90 }` do?",
        [
          "Changes asha",
          "Makes a new object like asha, with marks set to 90",
          "Deletes marks",
          "Makes an array",
        ],
        1,
        "The spread copies every property; the property after it replaces the copied one. asha stays as it was.",
      ),
    ],
    practice: {
      goal: "Given a list of students with marks, print the names of those with 75 or more.",
      files: {
        "script.js":
          'const students = [\n  { name: "Asha", marks: 82 },\n  { name: "Ravi", marks: 67 },\n  { name: "Meena", marks: 91 },\n];\n',
      },
    },
  },
];
