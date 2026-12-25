/** A small project to look around in: a list of marks in Python, and the page that shows it. */
export const SAMPLE_PROJECT: Record<string, string> = {
  "README.md":
    "# Marks app\n\nKeeps the marks of a class, says who passed and what the average is.\n\nStart it with `python main.py`.\n",
  "main.py": `from marks import average, passed

PASS_MARK = 40


def report(students):
    lines = []
    for name, marks in students.items():
        mean = average(marks)
        word = "passed" if passed(marks, PASS_MARK) else "failed"
        lines.append(f"{name}: {mean:.1f} ({word})")
    return lines


def main():
    students = {
        "Asha": [81, 67, 74],
        "Ravi": [35, 58, 41],
        "Meena": [92, 88, 95],
    }
    for line in report(students):
        print(line)


if __name__ == "__main__":
    main()
`,
  "marks.py": `def average(marks):
    if not marks:
        return 0
    return sum(marks) / len(marks)


def passed(marks, line):
    for mark in marks:
        if mark < line:
            return False
    return True
`,
  "web/index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Marks</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <h1>Marks of the class</h1>
    <ul id="list"></ul>
    <script src="script.js"></script>
  </body>
</html>
`,
  "web/style.css": `body {
  font-family: sans-serif;
  margin: 2rem;
}

.failed {
  color: firebrick;
}
`,
  "web/script.js": `const students = [
  { name: "Asha", mean: 74 },
  { name: "Ravi", mean: 44.7 },
];
const list = document.querySelector("#list");

for (const student of students) {
  const item = document.createElement("li");
  item.textContent = \`\${student.name}: \${student.mean}\`;
  if (student.mean < 50) item.className = "failed";
  list.append(item);
}
`,
};
