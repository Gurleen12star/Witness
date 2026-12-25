import type { Block } from "@witness/shared";
import { cell, h, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import { checkLesson, labLesson, meaning, sec, watch } from "./parts.js";
import type { Outline } from "./outlines.js";

/**
 * Python from the first line: for someone who has never written code. Nine modules, each with
 * three theory lessons, two in the editor, Task 1 here and Tasks 2 to 4 in
 * `zero.tasks.private.ts`. Nothing is used before it has been explained.
 */

const OCW =
  "https://www.ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/resources/";
const HINDI = "https://www.youtube.com/playlist?list=PLu0W_9lII9agwh1XjRt242xIpHhPT2llg";
/** MIT's lecture on the topic, and where the topic is in the Hindi playlist. */
const videos = (english: string, path: string, hindi: string): Block[] => [
  watch(
    [english, "MIT 6.0001 (Ana Bell)", `${OCW}${path}/`],
    [hindi, "CodeWithHarry, 100 Days of Code playlist", HINDI],
  ),
];

const module1 = [
  lesson("ai-zero-1-l1", "What a program is", 15, [
    sec("question", "What does a computer do when it “runs” something?"),
    p(
      "A computer is quick and exact, and it understands nothing. It can't guess what you meant. It does what's written, line by line, from top to bottom. A **program** is that list of lines.",
    ),
    sec("simple", "A recipe, taken literally"),
    p(
      "Think of a tea recipe: boil water, add leaves, add milk, strain. A person who reads “add milk” also knows to open the packet. A computer doesn't. If you leave a step out, it leaves it out. If two steps are in the wrong order, it does them in the wrong order.",
    ),
    list([
      "**Code** is the recipe you write.",
      "**Python** is the language it's written in. It was made to be easy to read.",
      "**Running** means: the computer follows the recipe once.",
      "**Output** is what it shows you.",
    ]),
    sec("code", "Your first line"),
    py('print("Namaste!")', "This is a complete program"),
    p(
      "`print` is the name of something Python can do: show a line of text. The round brackets hold what you give it. The quotes say: this is text, take it exactly as it is.",
    ),
    cell(
      `
print("Namaste!")
print("I am learning Python.")
print("This is line three.")
`,
      "Press Run. Then change the words inside the quotes to your own name and run it again.",
    ),
    p(
      "Three lines of code, three lines of output, in the same order. That's the first rule of every program you'll ever read: **top to bottom, one line at a time**.",
    ),
    quiz(
      "ai-zero-1-l1-q1",
      "What does this program show first?",
      [
        "The line that's most important",
        "What the first line prints",
        "What the last line prints",
        "All lines at the same moment",
      ],
      1,
      "Python starts at the top and does one line after the other.",
    ),
    sec("notes", "Keep this"),
    list([
      "A program is a list of exact steps.",
      "Python runs it from top to bottom.",
      '`print("…")` shows text.',
    ]),
  ]),
  lesson("ai-zero-1-l2", "Printing more than words", 15, [
    sec("question", "Is it a calculator, too?"),
    p("Yes. Leave the quotes out, and Python doesn't show the text: it works it out first."),
    py('print("2 + 3")     # shows: 2 + 3\nprint(2 + 3)       # shows: 5'),
    p(
      "The first line has quotes, so it's text and stays as it is. The second has none, so it's a sum. Everything after a `#` is a **comment**: a note for people. Python skips it.",
    ),
    sec("simple", "The signs"),
    list([
      "`+` and `-` add and subtract.",
      "`*` multiplies. (An x would be a letter.)",
      "`/` divides: `7 / 2` is 3.5.",
      "`//` divides and keeps the whole part: `7 // 2` is 3.",
      "`%` gives what's left over: `7 % 2` is 1.",
      "`**` is a power: `2 ** 5` is 32.",
    ]),
    p(
      "Order is as in school: powers, then times and divide, then plus and minus. Brackets come first. If you aren't sure, use brackets: they cost nothing.",
    ),
    sec("hand", "Work it out, then check"),
    p(
      "40 students go on a trip. Each bus takes 12. How many buses are full, and how many students are left? `40 // 12` is 3 full buses. `40 % 12` is 4 students left, so you need a fourth bus.",
    ),
    cell(
      `
print("full buses:", 40 // 12)
print("students left:", 40 % 12)
print("one third:", 1 / 3)
print("seconds in a day:", 24 * 60 * 60)
`,
      "Before you run it, write down what you expect. Then change 40 to 60. Which line becomes 0?",
    ),
    p(
      "With a comma, `print` shows several things in one line with a space between them. Text needs quotes, numbers don't.",
    ),
    warn(
      "`1 / 3` shows 0.3333333333333333. A computer has only so much room for each number, so decimals are nearly right, not exactly. Remember this when you compare them later.",
    ),
    quiz(
      "ai-zero-1-l2-q1",
      "What does `print(17 % 5)` show?",
      ["3.4", "3", "2", "17 % 5"],
      2,
      "5 fits three times into 17. That makes 15, and 2 is left over.",
    ),
    sec("notes", "Keep this"),
    list([
      "Quotes mean text. No quotes mean: work it out.",
      "`//` whole part, `%` what's left over.",
      "`#` starts a note that Python ignores.",
    ]),
  ]),
  lesson("ai-zero-1-l3", "When it breaks: reading the message", 15, [
    sec("question", "Red text! What did I do?"),
    p(
      "You made a mistake, as every programmer does twenty times a day. The red text isn't telling you off. It's the most helpful thing on the screen: it says **where** and **what**.",
    ),
    sec("simple", "Read it from the bottom"),
    py(
      `Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(nmae)
NameError: name 'nmae' is not defined`,
      "A real message",
    ),
    list(
      [
        "**Last line first.** `NameError`: Python met a name it doesn't know, and it says which one: `nmae`.",
        "**Then the line number.** Line 2 of main.py.",
        "**Then the line itself.** Compare it with what you wanted: a typing mistake.",
      ],
      true,
    ),
    sec("limits", "The four you'll meet first"),
    list([
      "**SyntaxError**: the sentence isn't finished or isn't Python. Usually a missing quote or bracket. Look at the line, and at the one **above** it.",
      "**NameError**: an unknown name. A typing mistake, or text without quotes.",
      "**TypeError**: two things that don't go together, such as text plus a number.",
      "**IndentationError**: a line starts with spaces where it shouldn't, or the other way round.",
    ]),
    p(
      "There's a fifth kind without any red: the program runs and the answer is wrong. `print(100 / 4 + 1)` for “split 100 among 4 + 1 friends” shows 26.0, and Python is quite happy. Only you can notice that.",
    ),
    cell(
      `
print("One")
print("Two")
# Take the # away from ONE of these lines at a time and run it. Read the last line of the message.
# print(Three)
# print("Four)
# print("Five" + 5)
print("End")
`,
      "Break it on purpose, three times. Did it still show “One”? In which case not, and why?",
    ),
    p(
      "With a SyntaxError nothing runs at all, because Python reads the whole file before it starts. With the others, the lines above the mistake have already run.",
    ),
    quiz(
      "ai-zero-1-l3-q1",
      "You see `NameError: name 'Asha' is not defined` for the line `print(Asha)`. What's the repair?",
      ['`print("Asha")`', "`Print(Asha)`", "`print Asha`", "Install Asha"],
      0,
      "Asha was meant as text, and text needs quotes. Without them Python looks for something called Asha.",
    ),
    sec("notes", "Keep this"),
    list([
      "Read the last line first, then the line number.",
      "A missing quote is often on the line above.",
      "No error doesn't mean the answer is right.",
    ]),
  ]),
  labLesson(
    "ai-zero-1-l4",
    "Lab: a card about you",
    15,
    [
      p(
        "You'll write a small program that shows a card with your name, your town and a few numbers that Python works out for you.",
      ),
      steps(
        ["Run it as it is", "You'll see a frame with nothing in it."],
        ["Fill the lines", "Change the text between the quotes. Keep the quotes."],
        ["Let Python calculate", "Replace the zeros with sums, such as `15 * 365`."],
        [
          "Break it, then repair it",
          "Take one quote away, run, read the message, and put it back.",
        ],
      ),
      quiz(
        "ai-zero-1-l4-q1",
        'What does `print("=" * 30)` show?',
        ["An error", "30 equals signs in a row", "= * 30", "The number 30"],
        1,
        "Text times a number repeats the text. It's handy for drawing lines.",
      ),
    ],
    "Fill in your name, town and what you like. Then let Python work out how many days you've lived, roughly.",
    `
print("=" * 30)
print("Name:   ")
print("Town:   ")
print("Likes:  ")
print("-" * 30)
# How many days have you lived? Your age times 365.
print("Days lived, roughly:", 0)
# How many hours do you sleep in a year, if it's 8 a night?
print("Hours asleep each year:", 0)
print("=" * 30)
`,
  ),
  labLesson(
    "ai-zero-1-l5",
    "Lab: repair five broken lines",
    15,
    [
      p(
        "This program should show a small bill. It has five mistakes. Python stops at the first one it meets, so repair one, run again, and go on to the next.",
      ),
      steps(
        ["Run it", "Read the last line of the message, then the line number."],
        ["Repair one thing only", "Two changes at once, and you won't know which one helped."],
        ["Run again", "A new message means progress!"],
        ["At the end, check the numbers", "One of the five mistakes gives no message at all."],
      ),
      h("The bill you want"),
      py(
        "Chai: 45\nSamosa: 60\nTotal: 105\nEach of 3 friends pays: 35.0",
        "3 chai at ₹15 and 4 samosas at ₹15",
      ),
      tip("Mistakes in brackets and quotes come in pairs: every opening one needs a closing one."),
      quiz(
        "ai-zero-1-l5-q1",
        "Which kind of mistake does Python never tell you about?",
        ["A missing quote", "A misspelt print", "A wrong sum", "A missing bracket"],
        2,
        "A wrong sum is perfectly good Python. That's why you check results that you can work out by hand.",
      ),
    ],
    "Find and repair all five mistakes, so the output matches the bill in the lesson. The broken lines are marked with a # so that the file starts: take each # away first.",
    `
# Each line below has one mistake. Take the first # away, run, read, repair, then do the next line.
print("Your bill")
# print("Chai:", 3 * 15
# print(Samosa:, 4 * 15)
# Print("Total:", 3 * 15 + 4 * 15)
# print("Each of 3 friends pays:, (3 * 15 + 4 * 15) / 3)
print("Each of 3 friends pays:", 3 * 15 + 4 * 15 / 3)
`,
  ),
  checkLesson(
    "ai-zero-1",
    [
      [
        'What does `print("4" + "4")` show?',
        ["8", "44", "4 + 4", "An error"],
        1,
        "Both are text, because of the quotes. Adding text joins it.",
      ],
      [
        "Which line shows the whole number of weeks in 100 days?",
        ["`print(100 / 7)`", "`print(100 // 7)`", "`print(100 % 7)`", '`print("100 // 7")`'],
        1,
        "`//` keeps the whole part: 14 weeks. `%` would give the 2 days left over.",
      ],
      [
        "Your program has a SyntaxError on line 10. What do lines 1 to 9 do?",
        ["They run", "Nothing: nothing runs", "Only the prints run", "They run twice"],
        1,
        "Python reads the whole file first. If a sentence is broken, it doesn't start.",
      ],
      [
        "What's a comment for?",
        [
          "To make the program quicker",
          "To show text on the screen",
          "To tell people what the code is for",
          "To repair errors",
        ],
        2,
        "Python skips it. The next reader, often you, doesn't.",
      ],
    ],
    [
      [
        "A friend says: “My program is broken, it's all red!” Tell them in two or three sentences what to do.",
        [
          ["Read the last line of the message", "last line", "bottom", "message", "read"],
          ["Look at the line number", "line number", "which line", "the line", "where"],
          [
            "Change one thing and run again",
            "one thing",
            "one change",
            "run again",
            "try again",
            "repair",
            "fix",
          ],
        ],
        "Read the last line of the message first: it says what's wrong. Then look at the line number, go there, and also check the line above. Change one thing, run again, and see if the message changes.",
      ],
    ],
    videos(
      "Lecture 1: What Is Computation?",
      "lecture-1-what-is-computation",
      "Days 1 to 5: our first Python program, comments and print",
    ),
  ),
];

const module2 = [
  lesson("ai-zero-2-l1", "Names for values", 16, [
    sec("question", "What if the same number appears in ten places?"),
    p(
      "A shop's program uses the price 499 in ten lines. The price changes. You repair nine lines and forget one. That's how real bills go wrong. The cure is to write the value **once** and give it a name.",
    ),
    sec("simple", "A label on a box"),
    py("price = 499\ncount = 3\nprint(price * count)     # 1497"),
    p(
      "`price = 499` means: from now on, the name `price` stands for 499. A name with a value is called a **variable**. The sign `=` isn't the “equals” of maths. Read it as “becomes”: price becomes 499.",
    ),
    p("That's why this line makes sense in Python, although it's nonsense in maths:"),
    py(
      "count = 3\ncount = count + 1     # the new count is the old one plus 1\nprint(count)          # 4",
    ),
    p(
      "Python always works out the **right** side first, then puts the result under the name on the left.",
    ),
    sec("hand", "Follow the names"),
    p("Write the names on paper and cross out old values. What does this show?"),
    py("a = 5\nb = a\na = 9\nprint(a, b)"),
    p(
      "After line 2, b is 5. Line 3 changes only a. So it shows `9 5`. The name b was given the **value** that a had at that moment. It isn't tied to a.",
    ),
    cell(
      `
price = 499
count = 3
total = price * count
print("total:", total)

price = 599
print("total after the price rise:", total)
`,
      "Surprised by the last line? Repair it: which line has to be repeated?",
    ),
    p("Python doesn't go back. `total` was worked out once, with the old price, and stays."),
    sec("limits", "Good names, bad names"),
    list([
      "Letters, digits and `_`, no spaces, and no digit at the start: `total_price`, `mark2`.",
      "Capitals count: `Price` and `price` are two different names.",
      "Say what it is: `days_left` and not `x`. You'll read it more often than you write it.",
      "Don't use Python's own words, such as `print` or `if`.",
    ]),
    quiz(
      "ai-zero-2-l1-q1",
      "After `x = 2`, `x = x * 5`, `x = x - 1`, what is x?",
      ["2", "8", "9", "10"],
      2,
      "2, then 10, then 9. Each line uses the value from the line before.",
    ),
    sec("notes", "Keep this"),
    list([
      "`=` means “becomes”. The right side is worked out first.",
      "Earlier results don't change by themselves.",
      "A good name saves a comment.",
    ]),
  ]),
  lesson("ai-zero-2-l2", "Four kinds of value", 16, [
    sec("question", "Why is “5” not 5?"),
    p(
      "A phone number consists of digits, but nobody adds two phone numbers. Marks are digits too, and you do add those. Python wants to know which it is. Every value has a **type**.",
    ),
    sec("simple", "The four you need"),
    list([
      "`int`: a whole number, such as 42 or −3.",
      "`float`: a number with a decimal point, such as 3.5 or 2.0.",
      "`str`: text, in quotes. Short for “string”, a string of characters.",
      "`bool`: only `True` or `False`. It's the answer to a yes-or-no question.",
    ]),
    py(
      "age = 19                # int\nheight = 1.62           # float\nname = \"Meera\"          # str\nis_student = True       # bool: capital T, no quotes\n\nprint(type(height))     # <class 'float'>",
      "`type(…)` tells you what a value is",
    ),
    sec("simple", "Changing the type"),
    p(
      "Whatever a person types or a file holds arrives as text. To calculate with it, you turn it into a number:",
    ),
    py(
      'marks = "82"\nprint(marks + marks)              # 8282: text is joined\nprint(int(marks) + int(marks))    # 164: numbers are added\nprint(float("3.5") * 2)           # 7.0\nprint("Marks: " + str(82))        # back to text, to join it',
    ),
    cell(
      `
print(int(7.9))
print(int("12") + 3)
print(round(7.9))
print(10 / 5)
print(str(10) * 3)
`,
      "Guess all five before you run it. Two of them surprise most people.",
    ),
    p(
      "`int(7.9)` is 7: it cuts, it doesn't round. And `10 / 5` is `2.0`, not `2`: dividing with `/` always gives a float.",
    ),
    sec("limits", "What goes wrong"),
    list([
      '`"5" + 3` is a TypeError. Python won\'t guess whether you want 8 or 53.',
      '`int("3.5")` is a ValueError: that\'s not a whole number. Use `float("3.5")`.',
      '`int("twelve")` is a ValueError as well.',
    ]),
    quiz(
      "ai-zero-2-l2-q1",
      "Which type fits a PIN code such as 011001?",
      ["int", "float", "str", "bool"],
      2,
      "As an int it would become 11001 and lose its zero. You never calculate with a PIN code, so it's text.",
    ),
    sec("notes", "Keep this"),
    list([
      "int, float, str, bool.",
      "Input and files give text. Use `int(…)` or `float(…)` before you calculate.",
      "Digits you don't calculate with are text.",
    ]),
  ]),
  lesson("ai-zero-2-l3", "Putting values into text", 14, [
    sec("question", "How do I say “Meera has 82 marks”?"),
    p(
      "You could join pieces with `+` and `str(…)`. It works, and it's ugly. There's a better way.",
    ),
    sec("simple", "f-strings"),
    py('name = "Meera"\nmarks = 82\nprint(f"{name} has {marks} marks")'),
    p(
      "Put an `f` before the quotes. Now everything in curly brackets is worked out and put into the text. Any sum may stand there: `{marks + 5}`.",
    ),
    p("After a colon you say how it should look:"),
    list([
      "`{x:.2f}`: two digits after the point. 3.14159 becomes 3.14.",
      "`{x:,}`: commas between thousands. 1250000 becomes 1,250,000.",
      "`{x:.0%}`: as a percentage. 0.82 becomes 82%.",
      "`{x:>8}`: at least 8 places wide, pushed to the right. Good for tables.",
    ]),
    cell(
      `
item = "Notebook"
price = 45.5
count = 12
total = price * count

print(f"{count} x {item} at Rs {price:.2f}")
print(f"Total: Rs {total:,.2f}")
print(f"Share of a Rs 1000 budget: {total / 1000:.0%}")
`,
      "Change the count to 1200. Where does the comma appear?",
    ),
    sec("simple", "Asking the person at the keyboard"),
    p(
      "`input` shows a question, waits, and returns what was typed, always as text. So for a number you need both:",
    ),
    py('age = int(input("How old are you? "))\nprint(f"In ten years you\'ll be {age + 10}")'),
    p(
      "Our editor has no keyboard line. Instead, put the answers into a file called `input.txt`, one on each line, and every `input` takes the next one. That's also how programs are tested: nobody wants to type the same answers a hundred times.",
    ),
    sec("limits", "What goes wrong"),
    list([
      'The `f` is missing: `"{name}"` then shows `{name}`.',
      "The same quotes inside and outside: use `\"` outside and `'` inside, or the other way round.",
    ]),
    quiz(
      "ai-zero-2-l3-q1",
      'What does `print(f"{2 / 3:.2f}")` show?',
      ["0.6666", "0.67", "0.66", "2 / 3"],
      1,
      "`.2f` keeps two digits after the point, and it rounds.",
    ),
    sec("notes", "Keep this"),
    list([
      'f"… {value} …" puts values into text.',
      "`:.2f`, `:,` and `:.0%` are the ones you'll use most.",
      "`input` always gives text.",
    ]),
  ]),
  labLesson(
    "ai-zero-2-l4",
    "Lab: a bill with tax",
    16,
    [
      p(
        "A small restaurant wants a bill that's easy to change. All numbers should stand once, at the top, with a name.",
      ),
      steps(
        ["Name the values", "Two prices, two counts, and the tax as 0.05."],
        ["Calculate", "First the sum before tax, then the tax, then the total."],
        ["Show it nicely", "Two digits after the point, and the numbers under each other."],
        ["Change one value", "Make it 5 dosas. Only one line may need a change."],
      ),
      py(
        "Dosa      3 x  80.00   240.00\nCoffee    3 x  30.00    90.00\nTax 5%                  16.50\nTotal                  346.50",
        "What it should look like",
      ),
      tip("`{name:<8}` pushes to the left in 8 places, `{price:>8.2f}` to the right."),
      quiz(
        "ai-zero-2-l4-q1",
        "Why write `tax = 0.05` once at the top?",
        [
          "Python needs it there",
          "When the tax changes, you change one line and can't forget any",
          "It runs quicker",
          "It uses less memory",
        ],
        1,
        "One fact, one place. This idea will follow you through every large system.",
      ),
    ],
    "Complete the bill so it matches the one in the lesson. Then order 5 dosas by changing a single line.",
    `
dosa_price = 80
dosa_count = 3
coffee_price = 30
coffee_count = 3
tax = 0.05

# Work these out from the names above.
before_tax = 0
tax_amount = 0
total = 0

print(f"{'Dosa':<8}{dosa_count:>3} x {dosa_price:>6.2f} {dosa_price * dosa_count:>8.2f}")
# The coffee line, the tax line and the total:
print("Total", total)
`,
  ),
  labLesson(
    "ai-zero-2-l5",
    "Lab: from seconds to hours",
    16,
    [
      p(
        "A video is 7,384 seconds long. Nobody can imagine that. You'll turn it into `2 h 3 min 4 s` with the two signs from module 1: `//` and `%`.",
      ),
      steps(
        ["By hand first", "How often does 3,600 fit into 7,384? What's left?"],
        ["Hours", "`seconds // 3600`"],
        ["What's left", "`seconds % 3600`, and give it a name."],
        ["Minutes and seconds", "The same trick again, with 60."],
        ["Test it", "Try 59, 60, 3600 and 86399. Work the answers out by hand."],
      ),
      quiz(
        "ai-zero-2-l5-q1",
        "Which numbers are the best tests here?",
        ["7384 and 7385", "Three large random numbers", "59, 60, 3599 and 3600", "Only 0"],
        2,
        "Mistakes live at the edges, where minutes or hours begin. Testers always look there first.",
      ),
    ],
    "Turn `seconds` into hours, minutes and seconds. Check it with 59, 60 and 3600.",
    `
seconds = 7384

hours = 0
left = 0
minutes = 0
rest = 0

print(f"{seconds} seconds are {hours} h {minutes} min {rest} s")
`,
  ),
  checkLesson(
    "ai-zero-2",
    [
      [
        "What does this show? `a = 3`, `b = a * 2`, `a = 10`, `print(b)`",
        ["3", "6", "10", "20"],
        1,
        "b was worked out when a was 3. Changing a later doesn't change b.",
      ],
      [
        'What is `"7" * 3`?',
        ["21", '"777"', '"21"', "A TypeError"],
        1,
        "Text times a number repeats the text.",
      ],
      [
        "Which name is allowed?",
        ["`2nd_place`", "`total price`", "`total_price`", "`print-total`"],
        2,
        "No digit at the start, no space, and a minus would mean subtraction.",
      ],
      [
        "A person types 25 into `x = input()`. What is `x + 1`?",
        ["26", '"251"', "25", "A TypeError"],
        3,
        "x is the text “25”, and Python won't add a number to text. Use `int(x) + 1`.",
      ],
    ],
    [
      [
        "Why does Python keep numbers and text apart, instead of guessing what you meant?",
        [
          [
            "Guessing can be wrong without anyone noticing",
            "guess*",
            "wrong",
            "notice*",
            "silent*",
            "unclear",
            "two meanings",
          ],
          [
            "An example such as 5 + 3 or “5” + “3”, a phone number or a PIN",
            "53",
            "phone",
            "pin",
            "join*",
            "zero",
            "8",
          ],
        ],
        "“5” + 3 could mean 8 or 53. If Python guessed, it would sometimes be wrong and nobody would notice until the bill was. A phone number must stay text, or its first zero disappears. So Python asks you to say what you mean.",
      ],
    ],
    videos(
      "Lecture 1: What Is Computation? (values, types and names)",
      "lecture-1-what-is-computation",
      "Days 6 to 10: variables, data types, typecasting and input",
    ),
  ),
];

const module3 = [
  lesson("ai-zero-3-l1", "Yes-or-no questions", 14, [
    sec("question", "How does a program decide anything?"),
    p(
      "A cash machine asks: is the amount smaller than the balance? A door asks: is the card on the list? Every decision in a program is a question with the answer True or False.",
    ),
    sec("simple", "Comparing"),
    list([
      "`a == b`: are they equal? **Two** signs. One sign gives a name a value.",
      "`a != b`: are they different?",
      "`a < b`, `a > b`: smaller, larger.",
      "`a <= b`, `a >= b`: smaller or equal, larger or equal.",
    ]),
    py(
      "marks = 40\nprint(marks >= 40)     # True\nprint(marks > 40)      # False\nprint(marks == 41)     # False",
    ),
    p(
      "One sign makes the difference between passing and failing. When you read a rule, ask about the edge: is 40 included? “At least 40” is `>=`. “More than 40” is `>`.",
    ),
    sec("simple", "Joining questions"),
    list(["`and`: both must be True.", "`or`: one is enough.", "`not`: turns the answer round."]),
    p("A cinema ticket costs less for people under 12, or 60 and over:"),
    cell(
      `
age = 60
weekend = False

cheap = age < 12 or age >= 60
print("cheap by age:", cheap)
print("cheap today:", cheap and not weekend)
print("teenager:", 13 <= age <= 19)
`,
      "Try 11, 12, 59 and 60. Then set weekend to True.",
    ),
    p("`13 <= age <= 19` works as in maths: age lies between the two."),
    sec("limits", "What goes wrong"),
    list([
      '`day == "Sat" or "Sun"` is always true! Python reads it as `(day == "Sat") or ("Sun")`. Write `day == "Sat" or day == "Sun"`.',
      '`"Yes" == "yes"` is False. Capitals count.',
      "`0.1 + 0.2 == 0.3` is False, because decimals are only nearly right. Ask whether they are close.",
    ]),
    quiz(
      "ai-zero-3-l1-q1",
      "“You may vote if you're at least 18 and a citizen.” Which line says that?",
      [
        "`age > 18 and citizen`",
        "`age >= 18 or citizen`",
        "`age >= 18 and citizen`",
        "`age = 18 and citizen`",
      ],
      2,
      "“At least” includes 18, and both must be true.",
    ),
    sec("notes", "Keep this"),
    list([
      "`=` gives a value, `==` asks.",
      "Always ask whether the edge is included.",
      "`and` needs both, `or` needs one.",
    ]),
  ]),
  lesson("ai-zero-3-l2", "if, elif, else", 16, [
    sec("question", "How does it do one thing or the other?"),
    sec("simple", "A fork in the road"),
    py(
      'marks = 72\n\nif marks >= 40:\n    print("Pass")\nelse:\n    print("Try again")\n\nprint("Done")',
    ),
    list([
      "After `if` comes a question, then a **colon**.",
      "The lines that belong to it are moved to the right by **four spaces**. That's how Python knows where they end.",
      "`else` is for every other case. It has no question of its own.",
      "`Done` is at the left edge again, so it's shown in both cases.",
    ]),
    p("For more than two ways there's `elif`, short for “else if”:"),
    py(
      'if marks >= 85:\n    grade = "A"\nelif marks >= 70:\n    grade = "B"\nelif marks >= 40:\n    grade = "C"\nelse:\n    grade = "F"',
    ),
    p(
      "Python goes from top to bottom and takes the **first** one that's True. Then it leaves the whole block. That's why the second question doesn't need “and below 85”: we only get there when the first was False.",
    ),
    sec("hand", "Walk through it with 72"),
    list(
      [
        "72 >= 85? False. On to the next.",
        "72 >= 70? **True**. The grade is B.",
        "The rest is skipped, although 72 >= 40 is also true.",
      ],
      true,
    ),
    cell(
      `
marks = 91

if marks >= 40:
    grade = "C"
elif marks >= 70:
    grade = "B"
elif marks >= 85:
    grade = "A"
else:
    grade = "F"
print(marks, "->", grade)
`,
      "91 marks and a C? Nothing is red. Find out why, and repair the order.",
    ),
    p("The first question already catches everyone from 40 up. Put the strictest question first."),
    sec("limits", "What goes wrong"),
    list([
      "Forgotten colon: SyntaxError.",
      "Spaces that don't match: IndentationError. Use the Tab key, and the editor puts in four.",
      "`if a:` … `if b:` are two separate forks, and both can happen. `elif` makes them one.",
    ]),
    quiz(
      "ai-zero-3-l2-q1",
      "How many of the branches in one `if / elif / elif / else` can run?",
      ["All that are True", "Exactly one", "At least two", "None or all"],
      1,
      "The first True one, or `else` when none is. Never two.",
    ),
    sec("notes", "Keep this"),
    list([
      "Question, colon, four spaces.",
      "The first True branch wins, the rest is skipped.",
      "Strictest question first.",
    ]),
  ]),
  lesson("ai-zero-3-l3", "Planning a decision", 16, [
    sec("question", "How do I get from a rule in words to code?"),
    p(
      "A bus company's rule: “Children under 5 travel free. Students pay half. Everyone else pays the full price. On Sundays, everybody who pays gets ₹5 off, but never below 0.” Don't start typing. First make sure you've understood it.",
    ),
    steps(
      ["What goes in?", "Age, whether they're a student, whether it's Sunday, and the price."],
      ["What comes out?", "One number: what to pay."],
      ["Make a table of examples", "One for each case, worked out by hand. Include the edges."],
      ["Write the questions in order", "Which one decides alone? That's the first."],
      ["Then type", "And run your table through it."],
    ),
    sec("hand", "The table"),
    py(
      "age  student  sunday  price ->  pay\n 4   no       yes      40       0     free is free\n 5   no       no       40      40     5 isn't under 5\n19   yes      no       40      20\n19   yes      yes      40      15\n19   yes      yes       6       0     3 - 5 would be below 0",
      "Five cases, before any code",
    ),
    cell(
      `
age, student, sunday, price = 19, True, True, 6

if age < 5:
    pay = 0
elif student:
    pay = price / 2
else:
    pay = price

if sunday:
    pay = pay - 5
if pay < 0:
    pay = 0
print("pay:", pay)
`,
      "Put each row of the table into the first line. Do all five agree?",
    ),
    p(
      "Notice the two separate forks. The first chooses the price. The second changes it, for everyone. If you'd put the Sunday rule into every branch, you'd have written it three times.",
    ),
    p(
      "A fork inside a fork is allowed (move it four more spaces to the right), but more than two levels become hard to read. Often `and` says the same in one line.",
    ),
    sec("interview", "What interviewers look at"),
    p(
      "Even for tiny problems, they want to see you ask about the edges: “Is a five-year-old a child here? Can the price go below zero?” People who ask these questions write fewer bugs.",
    ),
    quiz(
      "ai-zero-3-l3-q1",
      "Why is age 5 in the table?",
      [
        "It's the average",
        "It's on the edge of “under 5”, where < and <= differ",
        "Five is the discount",
        "It's needed for Sunday",
      ],
      1,
      "If you wrote `<=` by mistake, only that row would show it.",
    ),
    sec("notes", "Keep this"),
    list([
      "In, out, examples, order, code.",
      "Write the examples before the code, edges included.",
      "Separate rules go into separate forks.",
    ]),
  ]),
  labLesson(
    "ai-zero-3-l4",
    "Lab: the electricity bill",
    18,
    [
      p(
        "Electricity gets more expensive the more you use. That's called a slab. In our invented town: the first 100 units cost ₹3 each, the next 200 cost ₹5 each, and everything above 300 costs ₹8 each.",
      ),
      sec("hand", "One bill by hand"),
      p("350 units: 100 × 3 = 300, then 200 × 5 = 1,000, then 50 × 8 = 400. Together ₹1,700."),
      steps(
        ["Up to 100 units", "One line."],
        ["Up to 300", "The first 100 at ₹3, the rest at ₹5."],
        ["Above 300", "Three parts."],
        ["Test the edges", "100 → 300, 101 → 305, 300 → 1300, 301 → 1308."],
      ),
      warn(
        "A common mistake is `units * 8` for everything above 300. Then unit 301 would make the bill jump by over ₹1,000.",
      ),
      quiz(
        "ai-zero-3-l4-q1",
        "What does the bill for 101 units tell you that 150 doesn't?",
        [
          "Nothing",
          "Whether the first 100 units still cost ₹3 just after the edge",
          "The highest price",
          "Whether the tax is right",
        ],
        1,
        "From 100 to 101 the bill must grow by exactly ₹5. If it jumps, the slabs are joined wrongly.",
      ),
    ],
    "Work out the bill for the three slabs. Check it with 100, 101, 300, 301 and 350 units.",
    `
units = 350

if units <= 100:
    bill = units * 3
else:
    bill = 0      # your turn: two more cases

print(f"{units} units cost Rs {bill}")
`,
  ),
  labLesson(
    "ai-zero-3-l5",
    "Lab: a leap year, and a friendly answer",
    16,
    [
      p(
        "A year is a leap year if it can be divided by 4. But not if it can be divided by 100. Except if it can be divided by 400. So 2024 is one, 1900 wasn't, 2000 was.",
      ),
      steps(
        ["Which question decides alone?", "Divisible by 400: always a leap year."],
        ["Then", "Divisible by 100: never."],
        ["Then", "Divisible by 4: yes."],
        ["Everything else", "No."],
      ),
      p("“Can be divided by 4” is `year % 4 == 0`: nothing is left over."),
      p(
        "When it works with `elif`, try to say it in a single line with `and` and `or`. Then decide which version you'd rather read in a year's time.",
      ),
      quiz(
        "ai-zero-3-l5-q1",
        "What happens if you ask about 4 first and 400 last?",
        [
          "Nothing changes",
          "1900 becomes a leap year, because the first question already says yes",
          "2000 is no longer one",
          "Python shows an error",
        ],
        1,
        "1900 can be divided by 4, so the first True branch takes it and the others are never asked.",
      ),
    ],
    "Set `leap` correctly for 2024, 2023, 1900 and 2000.",
    `
year = 1900

leap = False      # your turn: if, elif, elif, else

if leap:
    print(f"{year} is a leap year: 366 days")
else:
    print(f"{year} is an ordinary year: 365 days")
`,
  ),
  checkLesson(
    "ai-zero-3",
    [
      [
        "x is 7. What is `x > 5 and x < 7`?",
        ["True", "False", "7", "An error"],
        1,
        "7 is larger than 5, but not smaller than 7. `and` needs both.",
      ],
      [
        "What's wrong with `if x = 5:`?",
        ["Nothing", "It needs `==` to ask", "The colon", "x must be text"],
        1,
        "One sign gives a value. A question needs two.",
      ],
      [
        "Marks 90. Code: `if m > 40: print('pass')`, then `if m > 80: print('great')`. What's shown?",
        ["pass", "great", "pass and great", "Nothing"],
        2,
        "Two separate `if`s are two forks, and both are True. With `elif` it would only be “pass”.",
      ],
      [
        "Which line is True exactly for Saturday and Sunday?",
        [
          '`day == "Sat" or "Sun"`',
          '`day == "Sat" and day == "Sun"`',
          '`day == "Sat" or day == "Sun"`',
          '`day = "Sat" or "Sun"`',
        ],
        2,
        "Each side of `or` must be a complete question. A day can't be both, so `and` is never True.",
      ],
    ],
    [
      [
        "A shop gives 10% off from ₹1,000 and 20% off from ₹5,000. In which order do you ask, and which amounts would you test?",
        [
          [
            "5,000 first",
            "5,000 first",
            "5000 first",
            "larger first",
            "strict*",
            "20% first",
            "highest first",
          ],
          [
            "The edges: exactly 1,000 and 5,000, and just below",
            "999",
            "4,999",
            "4999",
            "exactly",
            "edge*",
            "just below",
          ],
        ],
        "I ask about 5,000 first, because every such amount is also above 1,000, and the first True branch wins. I'd test the edges: 999, exactly 1,000, 4,999 and exactly 5,000, and also 0.",
      ],
    ],
    videos(
      "Lecture 2: Branching and Iteration",
      "lecture-2-branching-and-iteration",
      "Day 14: if else conditional statements",
    ),
  ),
];

const module4 = [
  lesson("ai-zero-4-l1", "for: once for each", 16, [
    sec("question", "How do I greet 500 students without 500 lines?"),
    sec("simple", "Take one, do the work, take the next"),
    py('for name in ["Asha", "Ravi", "Sana"]:\n    print(f"Hello {name}!")\nprint("Done")'),
    list([
      "The square brackets hold a **list**: several values in a row.",
      "`for name in …:` means: give the first value the name `name`, do the lines that are moved to the right, then take the next value.",
      "When the list ends, Python goes on below. `Done` is shown once.",
    ]),
    p(
      "You choose the name after `for`. It should say what **one** of the things is: `for mark in marks`.",
    ),
    sec("simple", "Counting with range"),
    p(
      "`range(5)` gives 0, 1, 2, 3, 4. Five numbers, starting from 0, and 5 itself isn't among them. `range(1, 6)` gives 1 to 5: the start is included, the end isn't. `range(0, 20, 5)` goes in steps of five: 0, 5, 10, 15.",
    ),
    cell(
      `
for n in range(1, 6):
    print(f"7 x {n} = {7 * n}")

print("Countdown:")
for n in range(3, 0, -1):
    print(n)
print("Go!")
`,
      "Make the table go up to 10. Which number do you have to write, 10 or 11?",
    ),
    sec("graph", "Watch the loop run"),
    lab(
      "loop-trace",
      "Go forward line by line. Before each step, say aloud which line comes next and what the total will be.",
      "One program, one line at a time, with every name and its value.",
    ),
    meaning(
      [
        "The marked line of code",
        "The line Python is doing right now. After the last line of the loop it jumps back up.",
      ],
      ["The raised card in the row", "The value that the loop's name stands for in this round."],
      [
        "The boxes below",
        "What each name means at this moment. Only one of them changes at a time.",
      ],
    ),
    sec("limits", "What goes wrong"),
    list([
      "One too few: `range(1, 10)` ends at 9. This is the most common bug in all of programming, and it has a name: *off by one*.",
      "A line that should run once stands inside the loop, or the other way round. Look at the spaces.",
    ]),
    quiz(
      "ai-zero-4-l1-q1",
      "How often does `for i in range(2, 8):` run?",
      ["8 times", "7 times", "6 times", "2 times"],
      2,
      "2, 3, 4, 5, 6, 7: that's 8 − 2 = 6 rounds.",
    ),
    sec("notes", "Keep this"),
    list([
      "`for one in many:` runs the block once for each.",
      "`range(a, b)` includes a and leaves out b.",
      "Spaces decide what's repeated.",
    ]),
  ]),
  lesson("ai-zero-4-l2", "Remembering while you loop", 18, [
    sec("question", "What did we sell today, all together?"),
    p(
      "The loop sees one number at a time. To add them up, you need a name that lives **outside** the loop and remembers.",
    ),
    py(
      "sales = [120, 80, 200]\n\ntotal = 0                 # before: nothing yet\nfor amount in sales:\n    total = total + amount    # each round: a bit more\nprint(total)              # after: 400",
    ),
    p(
      "Three places: **before**, **inside**, **after**. Nearly every loop you'll ever write has this shape.",
    ),
    sec("hand", "Trace it"),
    py(
      "round  amount  total\n  -              0\n  1     120     120\n  2      80     200\n  3     200     400",
      "One line for each round",
    ),
    sec("simple", "The same shape, four jobs"),
    list([
      "**Add up:** start at 0, `total += amount`. (`+=` is short for `total = total + …`.)",
      "**Count:** start at 0, and `count += 1` inside an `if`.",
      "**Find the largest:** start with the first value, and replace it when a larger one comes.",
      "**Collect:** start with an empty list `[]`, and `append` what you want to keep.",
    ]),
    cell(
      `
marks = [62, 91, 35, 78, 20]

passed = 0
best = marks[0]
weak = []
for mark in marks:
    if mark >= 40:
        passed += 1
    else:
        weak.append(mark)
    if mark > best:
        best = mark
print("passed:", passed, " best:", best, " need help:", weak)
`,
      "Add the sum and the average. Where does the line for the average belong?",
    ),
    p(
      "The average is worked out **after** the loop. Inside, it would be calculated five times, four times too early.",
    ),
    sec("limits", "What goes wrong"),
    list([
      "`total = 0` inside the loop: it's set back in each round, and only the last value is left.",
      "Starting the largest at 0: with [−5, −2] the answer would be 0, which isn't even in the list.",
    ]),
    quiz(
      "ai-zero-4-l2-q1",
      "What does a loop show whose `total = 0` stands inside, for [5, 6, 7]?",
      ["18", "7", "0", "5"],
      1,
      "Each round starts again from 0, so at the end only the last value has been added.",
    ),
    sec("notes", "Keep this"),
    list([
      "Before, inside, after.",
      "Add, count, find the best, collect: the same shape.",
      "Trace on paper when the result surprises you.",
    ]),
  ]),
  lesson("ai-zero-4-l3", "while, break and continue", 16, [
    sec("question", "And if I don't know how many rounds there are?"),
    p(
      "“Save ₹500 a month until you have enough for a phone.” How many months? That's what the program should tell you.",
    ),
    sec("simple", "As long as it's true"),
    py(
      "saved = 0\nmonths = 0\nwhile saved < 14000:\n    saved += 500\n    months += 1\nprint(months, 'months')     # 28 months",
    ),
    p(
      "`while` asks its question before each round. True: do the block and ask again. False: go on below.",
    ),
    p(
      "**for** when you know what you're going through. **while** when you only know when to stop.",
    ),
    sec("simple", "Leaving early"),
    list([
      "`break` ends the loop at once.",
      "`continue` skips the rest of this round and starts the next.",
    ]),
    cell(
      `
answers = ["maybe", "", "no", "yes", "no"]

for answer in answers:
    if answer == "":
        continue
    print("heard:", answer)
    if answer == "yes":
        print("Great, stopping here.")
        break
`,
      'Which answers are never seen? Add one more "yes" at the beginning and predict the output.',
    ),
    sec("limits", "The loop that never ends"),
    py(
      "n = 5\nwhile n > 0:\n    print(n)      # n never changes, so this never stops",
      "Don't run this one",
    ),
    p(
      "Every `while` needs a line that brings the end nearer. If a program hangs, look for it. (Our editor stops a program that takes too long. Your own computer doesn't: press Ctrl and C.)",
    ),
    p(
      "A second danger: a goal that's jumped over. `while x != 10` with x = 1, 4, 7, 10 is fine, but with 1, 5, 9, 13 it runs for ever. `while x < 10` is safer.",
    ),
    quiz(
      "ai-zero-4-l3-q1",
      "You want to double ₹100 until it's more than ₹5,000. Which loop?",
      [
        "`for i in range(5000):`",
        "`while money <= 5000:`",
        "`for money in 5000:`",
        "`while money == 5000:`",
      ],
      1,
      "You know when to stop, not how many rounds it takes.",
    ),
    sec("interview", "What interviewers ask"),
    p(
      "**“How do you know this loop ends?”** Name the value that changes, and say why it must reach the end. It's a favourite question, because infinite loops stop whole websites.",
    ),
    sec("notes", "Keep this"),
    list([
      "`for` goes through things, `while` goes until.",
      "Something inside a `while` must bring the end nearer.",
      "`break` leaves, `continue` skips.",
    ]),
  ]),
  labLesson(
    "ai-zero-4-l4",
    "Lab: a savings plan",
    18,
    [
      p(
        "You have ₹10,000 in the bank at 7% a year, and add ₹2,000 at the end of each year. When do you have ₹50,000?",
      ),
      sec("hand", "The first year by hand"),
      p("Interest: 10,000 × 0.07 = 700. Plus 2,000. So 12,700 after one year."),
      steps(
        ["Write the loop", "`while money < 50000:`"],
        ["Inside", "Add the interest, then the ₹2,000, then count the year."],
        ["Show each year", '`print(f"year {year}: {money:,.0f}")`'],
        ["Play", "What if you add ₹3,000? What if the rate is 0?"],
      ),
      p("You should reach it in year 11. Without interest it would take 20 years."),
      quiz(
        "ai-zero-4-l4-q1",
        "Which line makes sure that the loop ends?",
        ["The print", "The one that makes money grow", "`year += 1`", "The start value"],
        1,
        "The question is about money, so money has to change. Counting years alone wouldn't stop it.",
      ),
    ],
    "Write the loop. It should show each year and stop when the money reaches ₹50,000.",
    `
money = 10000
rate = 0.07
added = 2000
year = 0

# Your turn: a while loop.

print(f"After {year} years there are Rs {money:,.0f}")
`,
  ),
  labLesson(
    "ai-zero-4-l5",
    "Lab: stairs, pyramids and a bar chart",
    18,
    [
      p(
        "Drawing with letters is the best training for loops: you see at once when you're off by one.",
      ),
      steps(
        ["Stairs", 'Five lines: one star, two stars, and so on. `"*" * n` repeats a star.'],
        ["Pyramid", "Spaces first, then an odd number of stars: 1, 3, 5, 7."],
        ["Bar chart", "One line for each day: the name, then one block for every 10 visitors."],
      ),
      py(
        "    *\n   ***\n  *****\n *******",
        "For line n (from 0): 4 − n spaces and 2 × n + 1 stars",
      ),
      tip(
        "Work out the first and the last line by hand. If both fit your formula, the middle does too.",
      ),
      quiz(
        "ai-zero-4-l5-q1",
        "Line n has 2 × n + 1 stars, starting from n = 0. How many are in the 10th line?",
        ["10", "19", "20", "21"],
        1,
        "The 10th line is n = 9, because we start at 0: 2 × 9 + 1 = 19.",
      ),
    ],
    "Draw the stairs, the pyramid and the bar chart.",
    `
# 1. Stairs: 5 lines with 1 to 5 stars.
print("*")

# 2. A pyramid with 4 lines.

# 3. A bar chart: one block for every 10 visitors.
days = ["Mon", "Tue", "Wed", "Thu", "Fri"]
visitors = [30, 80, 50, 120, 90]
for i in range(len(days)):
    print(days[i], visitors[i])
`,
  ),
  checkLesson(
    "ai-zero-4",
    [
      [
        "What does `for i in range(3): print(i)` show?",
        ["1 2 3", "0 1 2", "0 1 2 3", "3 3 3"],
        1,
        "It starts at 0 and leaves out the end.",
      ],
      [
        "Where does `print(total)` belong, if you want the total once?",
        ["Before the loop", "Inside the loop", "After the loop, at the left edge", "After `break`"],
        2,
        "Inside, it would be shown in each round.",
      ],
      [
        "x is 1. `while x < 20: x = x * 3`. What is x afterwards?",
        ["9", "18", "20", "27"],
        3,
        "1, 3, 9, 27. At 9 the question is still True, so it goes on. At 27 it stops.",
      ],
      [
        "What does `continue` do?",
        [
          "Ends the program",
          "Ends the loop",
          "Goes straight to the next round",
          "Repeats this round",
        ],
        2,
        "`break` ends the loop. `continue` only skips the rest of the round.",
      ],
    ],
    [
      [
        "Explain the difference between `for` and `while`, with an example from daily life for each.",
        [
          ["for: a known set of things", "known", "each", "every", "list", "all the", "how many"],
          [
            "while: until something happens",
            "until",
            "as long as",
            "don't know",
            "not know",
            "when to stop",
          ],
        ],
        "`for` goes through a known set of things: put a stamp on each of these 30 letters. `while` goes on until something happens, and I don't know how long that takes: stir as long as there are lumps.",
      ],
    ],
    videos(
      "Lecture 2: Branching and Iteration",
      "lecture-2-branching-and-iteration",
      "Days 17 to 19: for loops, while loops, break and continue",
    ),
  ),
];

const module5 = [
  lesson("ai-zero-5-l1", "Lists: many values, one name", 16, [
    sec("question", "Where do I put 60 marks?"),
    py(
      "marks = [62, 91, 35, 78]\nprint(marks[0])      # 62: the first\nprint(marks[2])      # 35: the third\nprint(marks[-1])     # 78: the last\nprint(len(marks))    # 4: how many",
    ),
    p(
      "Counting starts at **0**. Think of it as the distance from the start: the first is 0 steps away. So the last one of four has the number 3, and `marks[4]` is an IndexError.",
    ),
    sec("simple", "Changing a list"),
    list([
      "`marks.append(55)` puts one at the end.",
      "`marks[2] = 40` replaces the third.",
      "`marks.remove(91)` takes out the first 91.",
      "`last = marks.pop()` takes the last one out and gives it to you.",
      "`marks.sort()` sorts the list itself. `sorted(marks)` gives a new one and leaves the old.",
    ]),
    p("And questions: `35 in marks`, `sum(marks)`, `max(marks)`, `min(marks)`, `marks.count(62)`."),
    cell(
      `
queue = ["Asha", "Ravi", "Sana"]
queue.append("John")
print(queue, "-", len(queue), "waiting")

first = queue.pop(0)
print(first, "is served.", "Next:", queue[0])
print("Is Ravi still here?", "Ravi" in queue)
`,
      "Let two more people come and one more be served. Then try `queue[10]` and read the message.",
    ),
    sec("limits", "Two names, one list"),
    p("This surprises everyone once:"),
    py(
      "a = [1, 2, 3]\nb = a            # a second name for the SAME list\nb.append(4)\nprint(a)         # [1, 2, 3, 4]\n\nc = a.copy()     # a list of its own\nc.append(5)\nprint(a)         # [1, 2, 3, 4]",
    ),
    p(
      "With numbers `b = a` was harmless, because a number can't be changed, only replaced. A list can. If you want your own, write `.copy()`.",
    ),
    quiz(
      "ai-zero-5-l1-q1",
      "A list has 10 values. What's the number of the last one?",
      ["10", "9", "11", "0"],
      1,
      "We start at 0, so ten values have the numbers 0 to 9. Or simply write [-1].",
    ),
    sec("notes", "Keep this"),
    list([
      "First is `[0]`, last is `[-1]`.",
      "`append`, `remove`, `pop`, `sort` change the list itself.",
      "`b = a` isn't a copy.",
    ]),
  ]),
  lesson("ai-zero-5-l2", "Slices, and lists made by loops", 16, [
    sec("question", "How do I get the first three, or the last week?"),
    sec("simple", "A slice"),
    py(
      "days = [10, 12, 9, 14, 20, 25, 22]\nprint(days[0:3])    # [10, 12, 9]: from 0 up to, not including, 3\nprint(days[:3])     # the same: no start means from the beginning\nprint(days[4:])     # [20, 25, 22]: to the end\nprint(days[-2:])    # [25, 22]: the last two\nprint(days[::-1])   # backwards",
    ),
    p(
      "As with `range`, the start is included and the end isn't. The nice thing: `days[:3]` and `days[3:]` fit together without a gap. And a slice is always a new list, so the old one stays as it is.",
    ),
    sec("simple", "A new list from an old one"),
    p(
      "You know the long way: start with `[]`, loop, `append`. There's a short way that reads nearly like English:",
    ),
    py(
      "prices = [100, 250, 40]\nwith_tax = [price * 1.05 for price in prices]\ncheap = [price for price in prices if price < 200]",
    ),
    p(
      "Read it from the middle: **for** each price **in** prices, **if** it's below 200, keep the price. It's called a list comprehension.",
    ),
    cell(
      `
temps = [31, 34, 29, 38, 41, 36, 30]

print("first three:", temps[:3])
print("weekend    :", temps[-2:])
print("hot days   :", [t for t in temps if t >= 35])
print("in °F      :", [round(t * 9 / 5 + 32) for t in temps])
`,
      "Write one that keeps the days below 32, in °F. Both parts in one line.",
    ),
    sec("limits", "When not to"),
    list([
      "If it doesn't fit on one line, write a normal loop. Short isn't the goal, clear is.",
      "Never remove things from a list **while** you loop over it: the rest moves up, and one is skipped. Build a new list instead.",
    ]),
    quiz(
      "ai-zero-5-l2-q1",
      "What is `[4, 5, 6, 7][1:3]`?",
      ["[4, 5, 6]", "[5, 6]", "[5, 6, 7]", "[4, 5]"],
      1,
      "From number 1 (the 5) up to, but not including, number 3 (the 7).",
    ),
    sec("notes", "Keep this"),
    list([
      "`[start:end]`, and the end isn't included.",
      "`[new for one in many if question]`.",
      "Don't change a list while you walk through it.",
    ]),
  ]),
  lesson("ai-zero-5-l3", "Text is a row of characters", 16, [
    sec("question", "How do I find the domain in an email address?"),
    p("A text behaves a lot like a list. You can count it, slice it and loop over it:"),
    py(
      'word = "Python"\nprint(word[0], word[-1], len(word))   # P n 6\nprint(word[:2])                        # Py\nprint("th" in word)                    # True',
    ),
    p(
      'One thing you can\'t do is change it: `word[0] = "J"` is a TypeError. Text methods never change the text. They give you a **new** one, and you have to keep it.',
    ),
    sec("simple", "The tools you'll use every day"),
    list([
      "`text.strip()`: without spaces at both ends.",
      "`text.lower()`, `text.upper()`, `text.title()`: small, CAPITALS, Each Word.",
      "`text.replace(old, new)`: swap every one.",
      '`text.split(",")`: cut at each comma, and get a list. Without anything in the brackets it cuts at spaces.',
      '`", ".join(words)`: the way back, from a list to one text.',
      "`text.startswith(…)`, `text.endswith(…)`, `text.count(…)`, `text.find(…)`.",
    ]),
    cell(
      `
line = "  Asha Rao, PUNE ,82 "
name, town, marks = line.split(",")
name = name.strip()
town = town.strip().title()
marks = int(marks)
print(f"{name} from {town} has {marks} marks")

email = "asha.rao@college.edu"
print(email.split("@")[1])
print("-".join(["2026", "03", "07"]))
`,
      "Take one `.strip()` away. What changes? Why does `int` not mind the space?",
    ),
    sec("limits", "What goes wrong"),
    list([
      "`name.strip()` alone on a line does nothing useful: the result is thrown away. Write `name = name.strip()`.",
      'Comparing without tidying: `"Pune " == "pune"` is False. First `strip` and `lower` both.',
    ]),
    quiz(
      "ai-zero-5-l3-q1",
      '`city = "delhi"`, then `city.title()`, then `print(city)`. What\'s shown?',
      ["Delhi", "delhi", "DELHI", "None"],
      1,
      "The new text was never kept. It should be `city = city.title()`.",
    ),
    sec("notes", "Keep this"),
    list([
      "Slices and `in` work for text, too.",
      "Text can't be changed, only replaced.",
      "`split` makes a list, `join` makes it one text again.",
    ]),
  ]),
  labLesson(
    "ai-zero-5-l4",
    "Lab: clean a guest list",
    18,
    [
      p(
        "People typed their names into a form. Some with spaces, some in capitals, some twice, some not at all.",
      ),
      steps(
        [
          "Tidy one",
          '`strip`, then `title`. Extra spaces in the middle: `" ".join(name.split())`.',
        ],
        ["Leave out the empty ones", 'After tidying, not before: `"   "` looks empty only then.'],
        ["Leave out repeats", "Is it already in the new list?"],
        ["Sort and number them", "`enumerate(guests, start=1)` gives a number with each."],
      ),
      py("1. Asha Rao\n2. John Mathew\n3. Ravi Patil\n4. Sana Khan", "What it should show"),
      quiz(
        "ai-zero-5-l4-q1",
        "Why tidy the names before looking for repeats?",
        [
          "It's quicker",
          "Otherwise “ASHA RAO” and “Asha Rao ” count as two people",
          "sort needs it",
          "There's no reason",
        ],
        1,
        "To Python they're different texts until both have the same form.",
      ),
    ],
    "Turn the raw names into the numbered list from the lesson.",
    `
raw = ["  asha rao", "RAVI PATIL ", "", "Sana   Khan", "Asha Rao ", "   ", "john mathew", "ravi patil"]

guests = []
for name in raw:
    # Tidy it, skip empty ones, skip repeats.
    guests.append(name)

print(guests)
`,
  ),
  labLesson(
    "ai-zero-5-l5",
    "Lab: a secret message",
    18,
    [
      p(
        "Julius Caesar moved every letter three places on: A becomes D, B becomes E. You'll write that, and read an answer.",
      ),
      steps(
        ["Find a letter's place", '`alphabet.find("c")` is 2.'],
        ["Move it", "Add the key."],
        ["Go round at the end", "z + 3 should be c. `% 26` does it: (25 + 3) % 26 is 2."],
        ["Leave the rest alone", "Spaces and signs stay as they are."],
        ["Read the answer", "The same code with the key −3."],
      ),
      quiz(
        "ai-zero-5-l5-q1",
        "What's (24 + 5) % 26, and which letter is that (a = 0)?",
        ["29, none", "3, d", "4, e", "0, a"],
        1,
        "29 is 26 + 3, so 3 is left over: a 0, b 1, c 2, d 3.",
      ),
      warn(
        "This is a game, not security. There are only 25 keys, and a computer tries them all in no time.",
      ),
    ],
    "Write the loop that moves each letter. Then decode the second message.",
    `
alphabet = "abcdefghijklmnopqrstuvwxyz"
key = 3
message = "meet me at the lake, zara!"

secret = ""
for letter in message:
    secret += letter      # your turn: move letters, keep everything else

print(secret)

answer = "zhoo grqh! qrz zulwh d ghfrghu."
`,
  ),
  checkLesson(
    "ai-zero-5",
    [
      [
        "`a = [1, 2]`, `b = a`, `b.append(3)`. What is a?",
        ["[1, 2]", "[1, 2, 3]", "[3]", "An error"],
        1,
        "Both names mean the same list. For a separate one, use `.copy()`.",
      ],
      [
        'What is `"a,b,,c".split(",")`?',
        ["['a', 'b', 'c']", "['a', 'b', '', 'c']", "'abc'", "['a,b', 'c']"],
        1,
        "Between the two commas is an empty text, and `split` keeps it.",
      ],
      [
        "Which gives the last three of `days`?",
        ["`days[3:]`", "`days[:-3]`", "`days[-3:]`", "`days[3]`"],
        2,
        "Start three from the end, and go to the end.",
      ],
      [
        "What is `[x * x for x in range(4) if x != 2]`?",
        ["[0, 1, 9]", "[0, 1, 4, 9]", "[1, 9, 16]", "[0, 1, 3]"],
        0,
        "0, 1, 2, 3 without 2, each squared.",
      ],
    ],
    [
      [
        "A friend's loop removes negative numbers from a list while going through it, and some stay in. Explain why, and what to do.",
        [
          [
            "The rest moves up when one is removed",
            "move*",
            "moves up",
            "shift*",
            "slide*",
            "next one",
            "position*",
            "place*",
          ],
          ["So one is skipped", "skip*", "jump*", "miss*", "left out", "not checked", "overlook*"],
          ["Build a new list", "new list", "comprehension", "copy", "keep the", "other list"],
        ],
        "When one is removed, all the others move up one place. The loop then goes on to the next place and skips the one that just moved into the gap. Build a new list instead: `[x for x in numbers if x >= 0]`.",
      ],
    ],
    videos(
      "Lecture 5: Tuples, Lists, Aliasing, Mutability, and Cloning",
      "lecture-5-tuples-lists-aliasing-mutability-and-cloning",
      "Days 11 to 13 and 22 to 23: strings, slicing and lists",
    ),
  ),
];

const module6 = [
  lesson("ai-zero-6-l1", "Functions: name a piece of work", 16, [
    sec("question", "I've written the same five lines three times. Now what?"),
    p(
      "Give them a name, once. Then use the name. That's a function, and you've been using them all along: `print`, `len` and `round` are functions other people wrote.",
    ),
    py(
      "def area(width, height):\n    return width * height\n\nprint(area(3, 4))      # 12\nprint(area(10, 2.5))   # 25.0",
    ),
    list([
      "`def` means: I'm defining a function. Nothing runs yet.",
      "`width` and `height` are **parameters**: names for what will be handed in.",
      "`return` hands the answer back, and ends the function.",
      "`area(3, 4)` **calls** it: now it runs, with width 3 and height 4.",
    ]),
    sec("simple", "return isn't print"),
    p(
      "This is the most common confusion of the first weeks. `print` shows something to a **person**. `return` gives something to the **program**, which can go on working with it.",
    ),
    cell(
      `
def show_double(x):
    print(x * 2)

def double(x):
    return x * 2

a = show_double(5)
b = double(5)
print("a is", a)
print("b is", b, "and b + 1 is", b + 1)
`,
      "Why is a None? Try `a + 1` and read the message.",
    ),
    p(
      "A function without `return` gives back `None`, which means “nothing”. You can't calculate with nothing.",
    ),
    sec("limits", "What goes wrong"),
    list([
      "Defined but never called: no error and no output.",
      "`area` without brackets is the function itself, not its answer.",
      "Lines after `return` never run.",
    ]),
    quiz(
      "ai-zero-6-l1-q1",
      "What does `print(area)` show, if you forget the brackets?",
      ["12", "0", "Something like <function area at 0x…>", "Nothing"],
      2,
      "Without brackets you're naming the function, not calling it.",
    ),
    sec("notes", "Keep this"),
    list([
      "`def` names the work, brackets call it.",
      "`return` gives an answer to the program, `print` to a person.",
      "No `return` means `None`.",
    ]),
  ]),
  lesson("ai-zero-6-l2", "Inputs, defaults and what stays inside", 16, [
    sec("question", "How do others know how to use my function?"),
    sec("simple", "Order, names and defaults"),
    py(
      'def ticket(price, count=1, student=False):\n    """What a group pays. Students get half off."""\n    total = price * count\n    if student:\n        total = total / 2\n    return total\n\nprint(ticket(200))                      # 200\nprint(ticket(200, 3))                   # 600\nprint(ticket(200, student=True))        # 100.0',
    ),
    list([
      "Without names, the order decides: first price, then count.",
      "`count=1` is a **default**: used if nothing is handed in. Defaults come last.",
      "With a name, as in `student=True`, the order doesn't matter, and the reader understands it.",
      "The text in three quotes is the **docstring**: one sentence that says what it does.",
    ]),
    sec("simple", "What happens inside stays inside"),
    p(
      "Names made in a function exist only there, and only while it runs. That's called **scope**. It's a gift: you can call something `total` in ten functions and they never disturb each other.",
    ),
    cell(
      `
total = 1000

def add_up(numbers):
    total = 0
    for n in numbers:
        total += n
    return total

print("answer :", add_up([1, 2, 3]))
print("outside:", total)
`,
      "Two names `total`, and they don't meet. Now print `n` at the very end and read the error.",
    ),
    p(
      "So a function should get everything through its brackets and give everything back through `return`. Then you can understand it by looking only at it.",
    ),
    sec("limits", "The list that comes back changed"),
    p(
      "If you hand in a list and the function changes it, it's changed outside as well: it's the same list, remember. Work on a copy: `values = sorted(values)` rather than `values.sort()`.",
    ),
    quiz(
      "ai-zero-6-l2-q1",
      "`def power(x, n=2): return x ** n`. What is `power(3)`?",
      ["An error", "6", "9", "8"],
      2,
      "n takes its default, 2. And 3 to the power of 2 is 9.",
    ),
    sec("notes", "Keep this"),
    list([
      "Defaults last. Use names when a value isn't obvious.",
      "Names inside don't exist outside.",
      "In through the brackets, out through `return`.",
    ]),
  ]),
  lesson("ai-zero-6-l3", "Breaking a problem into functions", 18, [
    sec("question", "How do large programs stay understandable?"),
    p(
      "Nobody can keep 200 lines in their head. But everyone can understand five lines that say `read`, `clean`, `count`, `sort`, `show`. Good programs are small functions with good names.",
    ),
    steps(
      ["Say it in one sentence", "“Find the three most frequent words in a text.”"],
      ["Which steps are in it?", "Cut into words, count them, take the top three."],
      ["What does each need and give?", "Text → words. Words → counts. Counts → three words."],
      ["Write and test one at a time", "With a tiny example whose answer you know."],
      ["Put them together", "The last function only calls the others."],
    ),
    cell(
      `
def words_of(text):
    """The words of a text, in small letters and without signs."""
    for sign in ".,!?":
        text = text.replace(sign, "")
    return text.lower().split()

def longest(words):
    """The longest word. For a tie, the first."""
    best = words[0]
    for word in words:
        if len(word) > len(best):
            best = word
    return best

text = "Slow is smooth, and smooth is fast!"
print(words_of(text))
print(longest(words_of(text)))
`,
      "Add a function `count_of(word, words)`. How often does “smooth” appear?",
    ),
    sec("simple", "Testing with assert"),
    p(
      "`assert` says: this must be true. If it is, nothing happens. If not, the program stops and shows you where.",
    ),
    py(
      'assert words_of("Hi, you!") == ["hi", "you"]\nassert longest(["a", "abc", "xyz"]) == "abc"',
    ),
    p(
      "Write such lines **before** you write the function. It forces you to decide what you want, and later they warn you when you break something.",
    ),
    sec("interview", "What interviewers look at"),
    list([
      "Does each function do **one** thing? If its name needs an “and”, it's two functions.",
      "Can they guess what it does from the name?",
      "Do you test it with an empty list without being asked?",
    ]),
    quiz(
      "ai-zero-6-l3-q1",
      "`longest([])` crashes. What's the best answer?",
      [
        "Ignore it, nobody does that",
        "Decide what it should do, and write that down",
        "Delete the function",
        "Put 0 into the list",
      ],
      1,
      "Empty input always comes one day. Return None or raise a clear error, but decide it on purpose.",
    ),
    sec("notes", "Keep this"),
    list([
      "One function, one job, one clear name.",
      "Know the answer of a small example first.",
      "`assert` keeps your promises for you.",
    ]),
  ]),
  labLesson(
    "ai-zero-6-l4",
    "Lab: marks to report card",
    20,
    [
      p(
        "Three small functions, then one that uses them. The tests are already there: run the file and make them pass one after the other.",
      ),
      steps(
        ["average(marks)", "The sum divided by how many. An empty list gives 0."],
        ["grade(mark)", "A from 85, B from 70, C from 40, otherwise F."],
        [
          "best_subject(subjects, marks)",
          "The subject with the highest mark. For a tie, the first.",
        ],
        ["report(name, subjects, marks)", "One line of text that uses the other three."],
      ),
      quiz(
        "ai-zero-6-l4-q1",
        "Why does `report` return the text instead of printing it?",
        [
          "It's shorter",
          "So it can be tested, saved or sent as well as shown",
          "print is slow",
          "return is needed by law",
        ],
        1,
        "Who calls it decides what to do with it.",
      ),
    ],
    "Make all the assert lines pass, one after the other. Take away the # of each when you get to it.",
    `
def average(marks):
    return 0


def grade(mark):
    return "F"


def best_subject(subjects, marks):
    return subjects[0]


def report(name, subjects, marks):
    return f"{name}: ?"


# assert average([50, 100]) == 75
# assert average([]) == 0
# assert [grade(m) for m in (85, 84, 70, 40, 39)] == ["A", "B", "B", "C", "F"]
# assert best_subject(["Maths", "Hindi", "Art"], [70, 92, 92]) == "Hindi"
# assert report("Asha", ["Maths", "Hindi"], [70, 92]) == "Asha: 81.0 (B), best in Hindi"
print(report("Asha", ["Maths", "Hindi"], [70, 92]))
`,
  ),
  labLesson(
    "ai-zero-6-l5",
    "Lab: tidy up a messy program",
    20,
    [
      p(
        "This program works. It also says everything three times. When the shop changes its discount, someone has to find all the places. Changing a program without changing what it does is called **refactoring**.",
      ),
      steps(
        ["Run it and keep the output", "It's your test: afterwards it must be the same."],
        ["Find what's repeated", "Three blocks that differ in name, price and count."],
        ["Make a function", "What differs goes into the brackets."],
        ["Replace one block at a time", "Run after each. Is the output still the same?"],
        ["Now change the discount to 15%", "How many places?"],
      ),
      quiz(
        "ai-zero-6-l5-q1",
        "What's the first step of every refactoring?",
        ["Better names", "A way to see that nothing has changed", "Fewer lines", "A new file"],
        1,
        "Without that you aren't tidying up, you're hoping.",
      ),
    ],
    "Replace the three repeated blocks by one function. The output must stay the same.",
    `
total1 = 120 * 4
if total1 > 400:
    total1 = total1 - total1 * 0.1
print("Rice".ljust(8), f"{total1:8.2f}")

total2 = 90 * 2
if total2 > 400:
    total2 = total2 - total2 * 0.1
print("Dal".ljust(8), f"{total2:8.2f}")

total3 = 210 * 3
if total3 > 400:
    total3 = total3 - total3 * 0.1
print("Oil".ljust(8), f"{total3:8.2f}")

print("Sum".ljust(8), f"{total1 + total2 + total3:8.2f}")
`,
  ),
  checkLesson(
    "ai-zero-6",
    [
      [
        "What does a function without `return` give back?",
        ["0", "An empty text", "None", "An error"],
        2,
        "None means “nothing”. Adding to it is a TypeError.",
      ],
      [
        "`def f(a, b=5): return a + b`. What is `f(b=1, a=2)`?",
        ["3", "7", "6", "An error"],
        0,
        "With names the order doesn't matter: 2 + 1.",
      ],
      [
        "A name is made inside a function. Where can you use it?",
        [
          "Everywhere",
          "Only inside, while the function runs",
          "Only below the function",
          "Only in main.py",
        ],
        1,
        "That's its scope. Hand the value out with `return`.",
      ],
      [
        "What does `assert 1 + 1 == 3` do?",
        ["Shows False", "Nothing", "Stops the program with an AssertionError", "Repairs the sum"],
        2,
        "The promise isn't true, so it stops loudly, at the right line.",
      ],
    ],
    [
      [
        "Explain the difference between `print` and `return` to someone in their first week.",
        [
          [
            "print shows something to a person",
            "shows",
            "screen",
            "person",
            "see",
            "human",
            "display*",
          ],
          [
            "return gives a value to the program",
            "gives back",
            "hand*",
            "program",
            "use it",
            "go on",
            "caller",
            "keep",
          ],
        ],
        "`print` shows something on the screen for a person, and then it's gone. `return` hands the value back to the program, which can keep it in a name, add to it, or print it later.",
      ],
    ],
    videos(
      "Lecture 4: Decomposition, Abstraction, and Functions",
      "lecture-4-decomposition-abstraction-and-functions",
      "Days 20 to 21: functions and function arguments",
    ),
  ),
];

const module7 = [
  lesson("ai-zero-7-l1", "Dictionaries: look it up by name", 16, [
    sec("question", "How does a phone find a number by name?"),
    p(
      "In a list you find things by their place: number 0, number 1. For contacts that's useless: nobody knows that Asha is number 17. A **dictionary** finds things by name.",
    ),
    py(
      'phone = {"Asha": "98200", "Ravi": "99300"}\nprint(phone["Asha"])          # 98200\nphone["Sana"] = "97400"       # add\nphone["Ravi"] = "99999"       # replace\ndel phone["Asha"]             # remove\nprint(len(phone))             # 2',
    ),
    p(
      "The name on the left is the **key**, the thing on the right the **value**. Each key exists once. Values can be anything, also a list or another dictionary.",
    ),
    sec("simple", "Asking safely"),
    list([
      '`phone["Zara"]` is a KeyError if she isn\'t there.',
      '`"Zara" in phone` asks first. It looks at the keys, not the values.',
      '`phone.get("Zara", "unknown")` gives the value, or “unknown”.',
    ]),
    sec("simple", "Going through it"),
    py(
      'stock = {"rice": 12, "dal": 0, "oil": 5}\nfor item, count in stock.items():\n    print(item, count)',
    ),
    cell(
      `
stock = {"rice": 12, "dal": 0, "oil": 5}

stock["rice"] -= 3
stock["sugar"] = stock.get("sugar", 0) + 10
for item, count in stock.items():
    note = "  <- order more" if count < 6 else ""
    print(f"{item:<6}{count:>4}{note}")
print("Do we have salt?", "salt" in stock)
`,
      'Sell 2 oil. Then ask for stock["salt"] and read the message.',
    ),
    sec("simple", "Why it's so quick"),
    p(
      "A list has to be searched from the front: with a million names, half a million looks on average. A dictionary computes from the key where the value lies and goes straight there. A million names or ten: the same time.",
    ),
    quiz(
      "ai-zero-7-l1-q1",
      '`d = {"a": 1}`, then `d["a"] = 5`. What is d?',
      ["{'a': 1, 'a': 5}", "{'a': 5}", "{'a': [1, 5]}", "An error"],
      1,
      "Each key exists once, so the old value is replaced.",
    ),
    sec("notes", "Keep this"),
    list([
      "`{key: value}`, found by key.",
      "`.get(key, default)` never crashes.",
      "Looking up is quick, whatever the size.",
    ]),
  ]),
  lesson("ai-zero-7-l2", "Counting and grouping", 18, [
    sec("question", "Which product was sold most?"),
    p(
      "Two patterns with dictionaries solve an amazing share of all data questions. You'll meet them again in pandas and in SQL under the name “group by”.",
    ),
    sec("simple", "Pattern 1: count"),
    py(
      'sold = ["tea", "samosa", "tea", "coffee", "tea"]\n\ncounts = {}\nfor item in sold:\n    counts[item] = counts.get(item, 0) + 1\nprint(counts)      # {\'tea\': 3, \'samosa\': 1, \'coffee\': 1}',
    ),
    p("`counts.get(item, 0)` means: what we have so far, or 0 for the first time. Then one more."),
    sec("simple", "Pattern 2: group"),
    py(
      'students = [("Asha", "Pune"), ("Ravi", "Delhi"), ("Sana", "Pune")]\n\nby_town = {}\nfor name, town in students:\n    if town not in by_town:\n        by_town[town] = []\n    by_town[town].append(name)\nprint(by_town)     # {\'Pune\': [\'Asha\', \'Sana\'], \'Delhi\': [\'Ravi\']}',
    ),
    sec("hand", "Trace the counting"),
    py(
      "item      counts afterwards\ntea       tea 1\nsamosa    tea 1, samosa 1\ntea       tea 2, samosa 1\ncoffee    tea 2, samosa 1, coffee 1\ntea       tea 3, samosa 1, coffee 1",
    ),
    cell(
      `
text = "the cat and the dog and the bird"

counts = {}
for word in text.split():
    counts[word] = counts.get(word, 0) + 1

for word, n in sorted(counts.items(), key=lambda pair: -pair[1]):
    print(f"{word:<5} {'#' * n}")
`,
      "Count letters instead of words. What changes? (Only one line.)",
    ),
    p(
      "The `key=lambda pair: -pair[1]` says what to sort by: the second part of each pair, largest first. `lambda` is a tiny function without a name.",
    ),
    quiz(
      "ai-zero-7-l2-q1",
      "What happens with `counts[item] += 1` for a new item, without `get`?",
      ["It starts at 0", "It starts at 1", "KeyError", "The item is ignored"],
      2,
      "`+=` has to read the old value first, and there isn't one.",
    ),
    sec("interview", "What interviewers ask"),
    p(
      "**“Find the first letter that appears only once.”** Count everything in a first round, then go through the text again and stop at the first with a count of 1. Two loops after each other, not one inside the other.",
    ),
    sec("notes", "Keep this"),
    list([
      "Count: `d[k] = d.get(k, 0) + 1`.",
      "Group: make an empty list the first time, then `append`.",
      "Sort pairs with `key=`.",
    ]),
  ]),
  lesson("ai-zero-7-l3", "Sets, tuples and choosing the right box", 16, [
    sec("question", "List, dictionary, or something else?"),
    sec("simple", "Sets: no repeats"),
    py(
      'a = {"Asha", "Ravi", "Sana"}\nb = {"Sana", "John"}\nprint(a & b)       # in both: {\'Sana\'}\nprint(a | b)       # in at least one: all four\nprint(a - b)       # in a, not in b\nprint(len(set([3, 3, 7, 3])))    # 2 different numbers',
    ),
    p(
      "A set keeps each thing once, in no particular order. It's the quickest way to get rid of repeats and to ask “is it in there?”. An empty set is `set()`, because `{}` is an empty dictionary.",
    ),
    sec("simple", "Tuples: things that belong together"),
    py(
      "point = (19.07, 72.87)\nlatitude, longitude = point      # unpack\ndef smallest_and_largest(values):\n    return min(values), max(values)     # returns a tuple",
    ),
    p(
      "A tuple is like a list that can't be changed. Use it for a fixed group: a place on the map, a name with a mark. Because it can't change, it may be a key in a dictionary. A list may not.",
    ),
    sec("simple", "Which one?"),
    list([
      "Order matters, repeats are fine → **list**. A queue, daily temperatures.",
      "Looked up by name → **dictionary**. Prices, contacts, counts.",
      "Only “in or not in”, no repeats → **set**. Who has paid?",
      "A few things that belong together → **tuple**. (x, y).",
    ]),
    cell(
      `
monday = ["Asha", "Ravi", "Sana", "Asha"]
friday = ["Sana", "John", "Asha"]

both = set(monday) & set(friday)
print("came on both days:", sorted(both))
print("only on Monday   :", sorted(set(monday) - set(friday)))
print("different people :", len(set(monday) | set(friday)))
`,
      "Who came only on Friday? Then sort: why does `sorted` give a list?",
    ),
    sec("limits", "What goes wrong"),
    list([
      "A set has no order: `my_set[0]` is a TypeError.",
      "`set` loses how **often** something was there. If you need that, count with a dictionary.",
      "`(5)` is just the number 5. A tuple with one thing is `(5,)`.",
    ]),
    quiz(
      "ai-zero-7-l3-q1",
      "You have 2 million voter numbers and check 50,000 people against them. Which box?",
      ["A list", "A set", "A tuple", "One long text"],
      1,
      "It's only about in or not in. A list would be searched from the front 50,000 times.",
    ),
    sec("notes", "Keep this"),
    list([
      "`&` both, `|` either, `-` the rest.",
      "Tuples can't change, so they can be keys.",
      "Choose the box by the question you'll ask.",
    ]),
  ]),
  labLesson(
    "ai-zero-7-l4",
    "Lab: a shop's day in numbers",
    20,
    [
      p(
        "Each sale is a dictionary with the item, the price and the time of day. You'll answer three questions the owner asks every evening.",
      ),
      steps(
        ["How much did we earn?", "One name before the loop, as always."],
        ["How much with each item?", "Pattern 1, but add the price instead of 1."],
        ["What sold in the morning, what in the evening?", "Pattern 2: group the items by time."],
        ["Which item earned the most?", "`max(earned, key=earned.get)`"],
      ),
      quiz(
        "ai-zero-7-l4-q1",
        "What does `max(earned, key=earned.get)` compare?",
        [
          "The names of the items",
          "The values, and it returns the key",
          "How often each was sold",
          "Nothing, it's an error",
        ],
        1,
        "`max` goes through the keys, and `key=` says: compare them by what `earned.get(item)` gives.",
      ),
    ],
    "Fill in the total, the earnings for each item and the groups by time of day.",
    `
sales = [
    {"item": "tea", "price": 15, "time": "morning"},
    {"item": "samosa", "price": 20, "time": "evening"},
    {"item": "tea", "price": 15, "time": "evening"},
    {"item": "coffee", "price": 30, "time": "morning"},
    {"item": "samosa", "price": 20, "time": "evening"},
    {"item": "tea", "price": 15, "time": "morning"},
]

total = 0
earned = {}
by_time = {}
for sale in sales:
    pass  # your turn

print("total:", total)
print("by item:", earned)
print("by time:", by_time)
`,
  ),
  labLesson(
    "ai-zero-7-l5",
    "Lab: do these two words match?",
    20,
    [
      p(
        "“listen” and “silent” hold the same letters: they're anagrams. You'll test two words, and then find groups in a list. It's one of the most frequent first interview questions.",
      ),
      steps(
        [
          "Two words",
          "Count the letters of both and compare the two dictionaries. `==` does that.",
        ],
        [
          "Shorter",
          '`sorted("silent")` gives the letters in order. Equal letters give equal lists.',
        ],
        [
          "A whole list",
          "Group the words by their sorted letters. A list can't be a key, so join it to a text first.",
        ],
        ["Ignore capitals", "“Listen” and “Silent” should match, too."],
      ),
      quiz(
        "ai-zero-7-l5-q1",
        "Why group by the sorted letters, instead of comparing every word with every other?",
        [
          "It's more elegant",
          "1,000 words need 1,000 looks instead of about 500,000",
          "Comparing isn't possible",
          "To save lines",
        ],
        1,
        "Each word goes straight into its group. Comparing all pairs grows with the square of the number of words.",
      ),
    ],
    "Write `same_letters` and `groups` so that both results match the comments.",
    `
def same_letters(a, b):
    return a == b


def groups(words):
    return []


print(same_letters("Listen", "Silent"))     # True
print(same_letters("aab", "abb"))           # False
print(groups(["eat", "tea", "tan", "ate", "nat", "bat"]))
# [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]
`,
  ),
  checkLesson(
    "ai-zero-7",
    [
      [
        'What does `d.get("x", 0)` give if x isn\'t in d?',
        ["A KeyError", "None", "0", '"x"'],
        2,
        "The second value is the answer for “not there”.",
      ],
      [
        "`len({1, 2, 2, 3, 3, 3})` is…",
        ["6", "3", "2", "An error"],
        1,
        "A set keeps each number once.",
      ],
      [
        "Which can be a key in a dictionary?",
        ["[1, 2]", "(1, 2)", "{1, 2}", "{1: 2}"],
        1,
        "Keys mustn't be changeable. A tuple can't change.",
      ],
      [
        '`for x in {"a": 1, "b": 2}: print(x)` shows…',
        ["1 2", "a b", "('a', 1) ('b', 2)", "An error"],
        1,
        "Going through a dictionary gives the keys. For both, use `.items()`.",
      ],
    ],
    [
      [
        "You must check whether each of 10,000 customers is among 500,000 names. Why is a set better than a list?",
        [
          [
            "A list is searched one by one",
            "one by one",
            "from the front",
            "each name",
            "every name",
            "search*",
            "go* through",
            "from the start",
          ],
          [
            "A set goes straight to the place",
            "straight",
            "directly",
            "at once",
            "same time",
            "computes",
            "hash*",
            "no matter how",
          ],
        ],
        "A list is searched one by one from the front, up to 500,000 looks for each customer. A set computes where the name must be and goes straight there, so each check takes about the same tiny time, however long the set is.",
      ],
    ],
    videos(
      "Lecture 6: Recursion and Dictionaries",
      "lecture-6-recursion-and-dictionaries",
      "The videos on dictionaries, sets and tuples",
    ),
  ),
];

const module8 = [
  lesson("ai-zero-8-l1", "Finding a bug on purpose", 16, [
    sec("question", "It runs, but the answer is wrong. Where do I start?"),
    p(
      "Beginners stare at the code. Experienced people **ask** it. A bug is a place where what you believe and what happens differ. So find the first place where that's so.",
    ),
    steps(
      [
        "Make it happen again",
        "With the smallest input that still goes wrong. A list of 3 is better than one of 3,000.",
      ],
      ["Say what you expect", "Exactly, on paper."],
      [
        "Look in the middle",
        "Print the names halfway through. Still right? Then the bug is further down. Already wrong? Further up.",
      ],
      ["Change one thing", "Run it. If it didn't help, take it back."],
      ["Keep the input as a test", "So the same bug can't return."],
    ),
    sec("simple", "print is a good detective"),
    py(
      'print(f"{total=} {count=}")     # total=250 count=3',
      "With = inside the brackets, it shows the name as well",
    ),
    cell(
      `
def average_above(marks, limit):
    """The average of the marks above the limit."""
    total = 0
    count = 0
    for mark in marks:
        if mark > limit:
            total += mark
        count += 1
    return total / count

print(average_above([50, 90, 70], 60), "- should be 80")
`,
      "Print total and count before the return. Which one isn't what you expected? Repair it.",
    ),
    p(
      "`total` is 160, as it should be. `count` is 3 instead of 2. Now you don't have to search the whole function, only the line that changes `count`: it's outside the `if`.",
    ),
    p(
      "Looking in the middle halves the problem each time. In 1,000 lines you need about ten looks. That's the same trick with which you find a name in a phone book.",
    ),
    sec("limits", "What doesn't work"),
    list([
      "Changing five things at once.",
      "Running it again in the hope that it helps.",
      "Asking someone (or an AI) before you can say what you expected and what you got.",
    ]),
    quiz(
      "ai-zero-8-l1-q1",
      "A result is wrong. A print in the middle shows correct values. Where is the bug?",
      ["Before the print", "After the print", "In the print", "In the input"],
      1,
      "Up to there all is well, so something goes wrong later.",
    ),
    sec("notes", "Keep this"),
    list([
      "Small input, exact expectation, look in the middle.",
      "One change at a time.",
      '`print(f"{name=}")`.',
    ]),
  ]),
  lesson("ai-zero-8-l2", "try, except and raise", 16, [
    sec("question", "What if someone types “twelve”?"),
    p(
      '`int("twelve")` stops the whole program. For your own mistakes that\'s right. But people and files are allowed to make mistakes, and your program should survive them.',
    ),
    py(
      'text = "twelve"\ntry:\n    age = int(text)\n    print("Next year:", age + 1)\nexcept ValueError:\n    print("Please write your age in digits.")',
    ),
    p(
      "Python tries the first block. If a ValueError happens, it jumps to `except` at once, and the rest of the first block is skipped. If all goes well, `except` is skipped.",
    ),
    sec("simple", "Catch only what you expect"),
    py(
      "except ValueError:      # good: exactly this\nexcept:                 # bad: swallows everything, even your typing mistakes",
    ),
    p(
      "A bare `except` hides bugs. You'd see “Please write your age in digits” because you misspelt a name, and search for hours.",
    ),
    sec("simple", "Raising an alarm yourself"),
    py(
      'def share(total, people):\n    if people <= 0:\n        raise ValueError(f"people must be at least 1, not {people}")\n    return total / people',
    ),
    p(
      "Better a clear stop here than a strange number three functions later. Say what's wrong **and** what you got.",
    ),
    cell(
      `
def read_marks(texts):
    good, bad = [], []
    for text in texts:
        try:
            mark = float(text)
            if not 0 <= mark <= 100:
                raise ValueError("outside 0 to 100")
            good.append(mark)
        except ValueError as problem:
            bad.append(f"{text!r}: {problem}")
    return good, bad

good, bad = read_marks(["78", "abc", "105", "62.5", ""])
print("good:", good)
for line in bad:
    print("  refused", line)
`,
      'Add "-3" and "1e2". Which one is accepted, and are you happy with that?',
    ),
    sec("limits", "The errors you'll catch most"),
    list([
      "ValueError: right type, wrong content.",
      "KeyError, IndexError: not there.",
      "FileNotFoundError: no such file.",
      "ZeroDivisionError: better to ask first with `if`.",
    ]),
    quiz(
      "ai-zero-8-l2-q1",
      "Why is `except: pass` dangerous?",
      [
        "It's slow",
        "Every mistake disappears without a trace, also your own",
        "It isn't Python",
        "It stops the program",
      ],
      1,
      "The program goes on with wrong or missing values, and nobody finds out why.",
    ),
    sec("notes", "Keep this"),
    list([
      "`try` for what may fail, `except` with a name.",
      '`raise ValueError("what and which")` for bad input.',
      "Never hide an error you don't understand.",
    ]),
  ]),
  lesson("ai-zero-8-l3", "Tests, and asking good questions", 16, [
    sec("question", "How do I know that it's right?"),
    p(
      "You ran it once and it looked good. That's one of a million inputs. Which others are worth trying? Not random ones: the ones where programs break.",
    ),
    sec("simple", "Where bugs live"),
    list([
      "**Nothing:** an empty list, an empty text, 0.",
      "**One:** a list with a single value.",
      "**Edges:** exactly on the limit, one below, one above.",
      "**Equal ones:** a tie, or all the same.",
      "**Below zero,** and very large.",
      "**Mess:** spaces, capitals, a missing value.",
    ]),
    cell(
      `
def second_largest(numbers):
    """The second largest different number, or None."""
    different = sorted(set(numbers))
    return different[-2] if len(different) >= 2 else None

tests = [([3, 1, 2], 2), ([5], None), ([], None), ([4, 4, 4], None), ([-1, -5], -5), ([9, 9, 7], 7)]
for given, expected in tests:
    got = second_largest(given)
    print("ok  " if got == expected else "FAIL", given, "->", got, "" if got == expected else f"expected {expected}")
`,
      "Replace the first line of the function by `different = sorted(numbers)`. Which tests notice?",
    ),
    p(
      "Two of the six tests fail, and the first one, the example you'd have tried by hand, doesn't.",
    ),
    sec("simple", "Asking for help, so that someone can help"),
    p("Whether you ask a teacher, a forum or an AI, four sentences are enough:"),
    list(
      [
        "What I want to do.",
        "The smallest code that shows the problem.",
        "What I expected, and what I got (with the full message).",
        "What I've already tried.",
      ],
      true,
    ),
    p(
      "Half of the time you'll find the answer while writing the second sentence. Programmers call it *rubber duck debugging*: explain it to a rubber duck.",
    ),
    sec("interview", "What interviewers ask"),
    p(
      "**“How would you test this?”** Don't say “with some examples”. Go through the list: nothing, one, edges, equal, negative, mess. It's the easiest way to stand out.",
    ),
    quiz(
      "ai-zero-8-l3-q1",
      "A function gives a discount from ₹500. Which three amounts do you test?",
      ["100, 200, 300", "499, 500, 501", "500, 5,000, 50,000", "0, 1, 2"],
      1,
      "The mistake would be `>` instead of `>=`, and only the edge shows it.",
    ),
    sec("notes", "Keep this"),
    list([
      "Nothing, one, edges, equal, negative, mess.",
      "Want, code, expected and got, tried.",
      "A test you keep works for you for ever.",
    ]),
  ]),
  labLesson(
    "ai-zero-8-l4",
    "Lab: four bugs, no error message",
    20,
    [
      p(
        "Four functions, and each has exactly one bug. Python doesn't complain about any of them. The tests at the bottom show what should come out.",
      ),
      steps(
        ["Take the first FAIL", "Don't look at the others."],
        ["Say what you expect", "And trace the function with that input on paper."],
        ["Use print in the middle", "Until you see the first wrong value."],
        ["Repair one line", "Each bug needs only one."],
      ),
      quiz(
        "ai-zero-8-l4-q1",
        "You've found a bug by luck, without understanding why it went wrong. What now?",
        [
          "Good, next one",
          "Find out why, or it'll come back",
          "Delete the test",
          "Rewrite everything",
        ],
        1,
        "A repair you don't understand often only moves the bug.",
      ),
    ],
    "Make all eight tests say ok. Change one line in each function.",
    `
def count_vowels(text):
    count = 0
    for letter in text:
        if letter in "aeiou":
            count += 1
    return count


def largest(numbers):
    best = 0
    for n in numbers:
        if n > best:
            best = n
    return best


def total_up_to(n):
    total = 0
    for i in range(n):
        total += i
    return total


def without_repeats(items):
    out = []
    for item in items:
        if item not in items:
            out.append(item)
    return out


tests = [
    (count_vowels, "banana", 3), (count_vowels, "INDIA", 3),
    (largest, [3, 9, 4], 9), (largest, [-5, -2], -2),
    (total_up_to, 4, 10), (total_up_to, 1, 1),
    (without_repeats, [1, 2, 1], [1, 2]), (without_repeats, [], []),
]
for function, given, expected in tests:
    got = function(given)
    print("ok  " if got == expected else "FAIL", function.__name__, given, "->", got, "expected", expected)
`,
  ),
  labLesson(
    "ai-zero-8-l5",
    "Lab: a calculator that never crashes",
    20,
    [
      p(
        "A line such as `12 / 4` should be calculated. A line such as `12 / zero` should get a friendly answer. Whatever comes in, the program goes on.",
      ),
      steps(
        [
          "Cut the line",
          "`left, sign, right = line.split()`. With fewer or more parts that's a ValueError.",
        ],
        ["Turn both into numbers", "Another possible ValueError."],
        [
          "Calculate",
          "With `if` and `elif` for + − * /. For anything else, `raise ValueError(…)`.",
        ],
        ["Dividing by zero", "Catch ZeroDivisionError, or ask first."],
        ["Say something useful", "“I don't know the sign ^”, and not “Error”."],
      ),
      quiz(
        "ai-zero-8-l5-q1",
        "Where does the `try` belong?",
        [
          "Around the whole program",
          "Around the work for one line, inside the loop",
          "Around the print",
          "Nowhere",
        ],
        1,
        "Then one bad line costs only that line. Around everything, the first bad one would end it all.",
      ),
    ],
    "Write `calculate` and the friendly answers, so all seven lines get a result or an explanation.",
    `
def calculate(line):
    """The result of a line like '12 / 4'."""
    left, sign, right = line.split()
    return float(left) + float(right)


for line in ["12 / 4", "7 * 6", "10 - 2.5", "5 / 0", "2 ^ 3", "ten + 1", "8 +"]:
    try:
        print(line, "=", calculate(line))
    except ValueError as problem:
        print(line, "->", problem)
`,
  ),
  checkLesson(
    "ai-zero-8",
    [
      [
        "What's the best first step for a bug in a program that reads 10,000 rows?",
        [
          "Read all the code",
          "Find the smallest input that still goes wrong",
          "Restart the computer",
          "Add more prints everywhere",
        ],
        1,
        "With three rows you can work out by hand what should happen.",
      ],
      [
        "Which line catches only a missing key?",
        ["`except:`", "`except KeyError:`", "`except ValueError:`", "`if KeyError:`"],
        1,
        "Name the error you expect. All others should still be loud.",
      ],
      [
        '`print(f"{x=}")` with x = 5 shows…',
        ["5", "x", "x=5", "{x=}"],
        2,
        "The equals sign inside the brackets adds the name. Handy when you print several.",
      ],
      [
        "Which test is most useful for “the average of a list”?",
        ["[1, 2, 3]", "[4, 5, 6]", "[]", "[10, 20, 30]"],
        2,
        "The empty list is where it divides by zero. The others all test the same thing.",
      ],
    ],
    [
      [
        "Your program gives 12 instead of 15. Describe how you'd find the reason, step by step.",
        [
          [
            "A small example whose answer you know",
            "small*",
            "short",
            "by hand",
            "expect*",
            "know the answer",
            "on paper",
          ],
          ["Print values in the middle", "print", "middle", "halfway", "look at", "in between"],
          [
            "Narrow it down and change one thing",
            "one thing",
            "one change",
            "narrow",
            "half",
            "above",
            "below",
            "before",
            "after",
          ],
        ],
        "I make the input small, so I can work out by hand what should happen at each step. Then I print the values in the middle and compare. If they're right, the bug is below, otherwise above, so I halve it each time. When I've found the line, I change one thing and run it again.",
      ],
    ],
    videos(
      "Lecture 7: Testing, Debugging, Exceptions, and Assertions",
      "lecture-7-testing-debugging-exceptions-and-assertions",
      "The videos on exception handling and raising errors",
    ),
  ),
];

const module9 = [
  lesson("ai-zero-9-l1", "From an idea to a plan", 16, [
    sec("question", "I know the parts. How do I build something of my own?"),
    p(
      "The jump from exercises to a project is the hardest one in learning to code. An exercise tells you what to do. In a project, that's your job. The trick is to make the first version embarrassingly small.",
    ),
    steps(
      ["One sentence", "“It asks five questions and tells me my score.” No “and also”."],
      ["What do I keep?", "Questions with their answers: a list of dictionaries or tuples."],
      ["Which functions?", "ask one, check one, run all, show the score."],
      ["The smallest version that runs", "One question, no score. Run it."],
      ["Add one thing, run, repeat", "It always works, it just gets better."],
    ),
    sec("simple", "Example: a quiz"),
    cell(
      `
QUESTIONS = [
    ("Capital of Kerala?", "Thiruvananthapuram"),
    ("7 x 8?", "56"),
    ("Which planet is closest to the sun?", "Mercury"),
]

def is_right(answer, solution):
    return answer.strip().lower() == solution.lower()

def run(questions, answers):
    score = 0
    for (question, solution), answer in zip(questions, answers):
        right = is_right(answer, solution)
        score += right
        print(question, "|", answer, "|", "right" if right else f"no: {solution}")
    return score

print("Score:", run(QUESTIONS, ["thiruvananthapuram ", "54", "Mercury"]), "of", len(QUESTIONS))
`,
      "Add a question. You don't have to change any function: that's the sign of a good plan.",
    ),
    p(
      "Notice that the questions stand at the top, apart from the code. Whoever wants another quiz changes the data and not the program. And `zip` walks through two lists at the same time.",
    ),
    p("`score += right` works because True counts as 1 and False as 0."),
    sec("limits", "How projects die"),
    list([
      "Too large at the start: “an app like WhatsApp”.",
      "A nice look before it does anything.",
      "Three days without running it.",
    ]),
    quiz(
      "ai-zero-9-l1-q1",
      "What's a good first version of an expense tracker?",
      [
        "With login and charts",
        "It adds up a list of three amounts",
        "It works on the phone",
        "It reads bank statements",
      ],
      1,
      "It runs after ten minutes, and everything else can be added to it one by one.",
    ),
    sec("notes", "Keep this"),
    list([
      "One sentence, data, functions, smallest version.",
      "Keep data and code apart.",
      "It must always run.",
    ]),
  ]),
  lesson("ai-zero-9-l2", "Remembering: reading and writing files", 16, [
    sec("question", "Why has my program forgotten everything?"),
    p("Names live only while the program runs. To keep something, write it into a file."),
    py(
      'with open("notes.txt", "w", encoding="utf-8") as file:\n    file.write("First line\\n")\n    file.write("दूसरी पंक्ति\\n")\n\nwith open("notes.txt", encoding="utf-8") as file:\n    for line in file:\n        print(line.strip())',
    ),
    list([
      '`"w"` writes, and **empties the file first**. `"a"` adds at the end. Without either, it reads.',
      "`with` closes the file for you, also when something goes wrong.",
      '`encoding="utf-8"` makes Hindi, Tamil and ₹ work on every computer.',
      "`\\n` is the end of a line. Reading gives it back, so `strip` it.",
    ]),
    sec("simple", "Rows and columns: CSV"),
    p(
      "A CSV file is a table as text: one row a line, with commas between. Excel opens it. Python's `csv` turns each row into a dictionary:",
    ),
    cell(
      `
import csv

with open("spend.csv", "w", encoding="utf-8", newline="") as file:
    writer = csv.writer(file)
    writer.writerow(["what", "amount"])
    writer.writerow(["bus", 20])
    writer.writerow(["lunch, with tea", 90])

with open("spend.csv", encoding="utf-8", newline="") as file:
    rows = list(csv.DictReader(file))

print(rows)
print("total:", sum(int(row["amount"]) for row in rows))
`,
      "Lunch has a comma in its name. Print the file as plain text and see how CSV deals with that.",
    ),
    p(
      'Everything read from a file is text, so `int(row["amount"])`. And don\'t cut CSV with `split(",")`: “lunch, with tea” would fall into two pieces.',
    ),
    p(
      "For lists inside dictionaries there's **JSON**: `json.dump(data, file)` writes and `json.load(file)` reads it back as it was.",
    ),
    quiz(
      "ai-zero-9-l2-q1",
      "You open a diary with \"w\" and write today's line. What about yesterday's?",
      ["Still there", "Gone", "Moved to the end", "In another file"],
      1,
      "“w” empties the file first. To add, use “a”.",
    ),
    sec("notes", "Keep this"),
    list([
      "`with open(…) as file:`, always with an encoding.",
      "“w” starts afresh, “a” adds.",
      "CSV for tables, JSON for everything else.",
    ]),
  ]),
  lesson("ai-zero-9-l3", "What now? From here to AI", 14, [
    sec("question", "How far is it from here to machine learning?"),
    p("Closer than you think. Look at this program. You can read every line of it:"),
    cell(
      `
# Hours studied and marks of six students.
hours = [1, 2, 3, 4, 5, 6]
marks = [35, 45, 50, 62, 70, 78]

def error(slope, start):
    """How far a line is from the data, on average."""
    gaps = [abs(slope * h + start - m) for h, m in zip(hours, marks)]
    return sum(gaps) / len(gaps)

best = None
for slope in range(0, 21):
    for start in range(0, 61):
        e = error(slope, start)
        if best is None or e < best[0]:
            best = (e, slope, start)

e, slope, start = best
print(f"marks = {slope} x hours + {start}   (off by {e:.1f} on average)")
print("7 hours ->", slope * 7 + start)
`,
      "This program learns from data. Change the marks and see how the line changes.",
    ),
    p(
      "A loop, a function, a comparison, and the program has **learned** a rule from examples. That's machine learning. Real models have more numbers and a cleverer search, called gradient descent. The idea is the same.",
    ),
    sec("simple", "The road from here"),
    list(
      [
        "**Python for data**: the same tools, on tables with thousands of rows.",
        "**Maths for ML**: what a slope is, and why the clever search works.",
        "**Machine learning**: your first real models.",
        "Then you choose: language models, agents, vision, data, or running it all for a million people.",
      ],
      true,
    ),
    sec("simple", "How to keep going"),
    list([
      "Twenty minutes every day beat five hours on Sunday.",
      "Type code yourself. Reading looks like understanding and isn't.",
      "Let an AI explain, not write. If it wrote it, take it away and write it again from memory.",
      "Build small things for real people: your mother's shop, your cousin's homework.",
    ]),
    quiz(
      "ai-zero-9-l3-q1",
      "What did the program above learn?",
      [
        "Python",
        "The two numbers of a line, from examples",
        "The students' names",
        "Nothing, the line was written into it",
      ],
      1,
      "Nobody told it the slope. It tried many and kept the pair with the smallest error.",
    ),
    sec("notes", "Keep this"),
    list([
      "Learning from data = numbers that are changed until the error is small.",
      "Every day a little, and type it yourself.",
    ]),
  ]),
  labLesson(
    "ai-zero-9-l4",
    "Project: an expense tracker",
    30,
    [
      p(
        "Your first real program: it keeps expenses in a file, adds new ones, and shows where the money goes. You'll build it in four versions, and each one runs.",
      ),
      steps(
        ["Version 1: add up", "`total(expenses)` for a list of dictionaries."],
        [
          "Version 2: by kind",
          "`by_kind(expenses)`: food, travel, and so on. You know the pattern.",
        ],
        [
          "Version 3: remember",
          "`save` and `read` with JSON. If there's no file yet, `read` gives an empty list.",
        ],
        ["Version 4: show it", "A bar for each kind, largest first, with its share in percent."],
      ),
      h("What it should show"),
      py(
        "food     270  ############# 63%\ntravel   100  #####  23%\nbooks     60  ### 14%\ntotal    430",
        "One # for every 20 rupees, rounded down",
      ),
      p("When it works, make it yours: a monthly limit with a warning, or your own real expenses."),
      quiz(
        "ai-zero-9-l4-q1",
        "Why does `read` handle a missing file itself?",
        [
          "Files are often missing by mistake",
          "The very first start has no file, and that isn't an error",
          "json needs it",
          "To hide mistakes",
        ],
        1,
        "It's an expected case with a clear answer: no file means no expenses yet.",
      ),
    ],
    "Build the four versions one after the other. Run after each.",
    `
import json

FILE = "expenses.json"


def total(expenses):
    return 0


def by_kind(expenses):
    return {}


def save(expenses):
    pass


def read():
    return []


expenses = read()
expenses += [
    {"what": "lunch", "kind": "food", "amount": 90},
    {"what": "bus", "kind": "travel", "amount": 100},
    {"what": "groceries", "kind": "food", "amount": 180},
    {"what": "notebook", "kind": "books", "amount": 60},
]
save(expenses)

print("total", total(expenses))
print(by_kind(expenses))
`,
  ),
  labLesson(
    "ai-zero-9-l5",
    "Project: a text cleaner",
    30,
    [
      p(
        "Before a language model sees any text, someone cleans it. Here are messages as they really come in. Your program makes them tidy and says what it changed.",
      ),
      steps(
        ["Spaces", "Tidy the ends and the doubles in between."],
        ["Shouting", "A message that's all capitals becomes small, with the first letter large."],
        [
          "Private numbers",
          "Ten digits in a row become `[phone]`. Go through the words and use `word.isdigit()`.",
        ],
        ["Repeats and empty ones", "Leave them out."],
        ["A report", "How many came in, how many are left, how many numbers were hidden."],
      ),
      p(
        "Write one function for each step, and one that calls them all. That's called a **pipeline**. You'll meet the word again in every data job.",
      ),
      warn(
        "Hiding phone numbers isn't decoration. In India the data protection law asks for care with personal data, and a model can repeat what it has read.",
      ),
      quiz(
        "ai-zero-9-l5-q1",
        "Why does the order of the steps matter?",
        [
          "It doesn't",
          "“HELLO ” and “Hello” are only recognised as repeats after tidying",
          "Python needs it",
          "For the speed",
        ],
        1,
        "First bring everything into the same form, then compare.",
      ),
    ],
    "Write the steps as functions, then `clean_all`, which returns the tidy messages and a report.",
    `
MESSAGES = [
    "  Hello,   is the shop open?  ",
    "PLEASE CALL ME BACK",
    "my number is 9820012345 thanks",
    "",
    "hello, is the shop open?",
    "Please call me back",
]


def tidy(text):
    return text


def hide_numbers(text):
    return text


def clean_all(messages):
    """The tidy messages without repeats, and a report."""
    return messages, {"in": len(messages), "out": len(messages), "hidden": 0}


messages, report = clean_all(MESSAGES)
for message in messages:
    print("-", message)
print(report)
`,
  ),
  checkLesson(
    "ai-zero-9",
    [
      [
        "Which plan is best for a first project?",
        [
          "Everything, then test at the end",
          "The smallest version that runs, then one thing at a time",
          "The design first",
          "Copy a large project",
        ],
        1,
        "It always works, so you always know which change broke it.",
      ],
      [
        'What does `open("a.txt", "a")` do?',
        ["Reads a.txt", "Empties a.txt", "Opens it to add at the end", "Deletes it"],
        2,
        "“a” is for append.",
      ],
      [
        'What type is `row["amount"]` after reading a CSV file?',
        ["int", "float", "str", "It depends"],
        2,
        "Files hold text. Turn it into a number yourself.",
      ],
      [
        "Why keep the questions of a quiz in a list at the top?",
        [
          "Python is quicker",
          "New questions need no change in the code",
          "It's shorter",
          "Lists must be at the top",
        ],
        1,
        "Data and code apart: people who don't program could add questions.",
      ],
    ],
    [
      [
        "You want to build a program that reminds your grandmother of her medicines. Describe your first, smallest version and the next two steps.",
        [
          [
            "A very small first version",
            "one medicine",
            "list",
            "print",
            "small*",
            "only",
            "just",
            "shows",
          ],
          ["The data it keeps", "name", "time", "dictionar*", "list of", "file"],
          ["Next steps, one at a time", "then", "next", "after that", "later", "add"],
        ],
        "The first version is only a list with the name and time of each medicine, and it prints what's due today. Then I add a file, so the list is kept and my aunt can change it. After that it compares with the clock and shows only what's due now. A sound or a message comes much later.",
      ],
    ],
    videos(
      "Lecture 6: Recursion and Dictionaries",
      "lecture-6-recursion-and-dictionaries",
      "The exercise and project videos in the playlist",
    ),
  ),
];

export const zeroLessons = [
  ...module1,
  ...module2,
  ...module3,
  ...module4,
  ...module5,
  ...module6,
  ...module7,
  ...module8,
  ...module9,
];

const ids = (lessons: readonly { id: string }[]) => lessons.map((entry) => entry.id);

export const ZERO_OUTLINE: Outline = {
  foundation: [
    [
      "What a program is",
      "Your first line of code, printing, and reading the message when it breaks.",
      ids(module1),
    ],
    ["Variables and types", "Names for values: numbers, text and true or false.", ids(module2)],
    ["Making decisions", "if, elif and else: code that chooses.", ids(module3)],
  ],
  intermediate: [
    ["Loops", "Do something many times without writing it many times.", ids(module4)],
    ["Lists and strings", "Hold many values, pick from them and change them.", ids(module5)],
    ["Functions", "Name a piece of work, give it inputs and get an answer back.", ids(module6)],
  ],
  advanced: [
    ["Dictionaries and sets", "Look things up by name, and keep only what's unique.", ids(module7)],
    [
      "Finding and fixing bugs",
      "Read an error, print what matters and test your fix.",
      ids(module8),
    ],
    [
      "Your first small projects",
      "A quiz, an expense tracker and a text cleaner, built by you.",
      ids(module9),
    ],
  ],
};
