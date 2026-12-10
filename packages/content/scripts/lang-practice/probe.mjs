// Quick check that the four starters and a trivial solution compile and run through the native runner.
import { writeFileSync } from "node:fs";
import * as P from "./prelude.mjs";
const add = {
  python: `    a, b = ints(lines[0])\n    return str(a + b)`,
  go: `\tv := ints(lines[0])\n\treturn strconv.Itoa(v[0] + v[1])`,
  java: `        int[] v = ints(lines.get(0));\n        return String.valueOf(v[0] + v[1]);`,
  csharp: `        var v = Ints(lines[0]);\n        return (v[0] + v[1]).ToString();`,
};
const files = {
  python: { "main.py": P.PY_HEAD + add.python + P.PY_TAIL },
  go: { "main.go": P.GO_HEAD([]) + add.go + "\n" + P.GO_TAIL },
  java: { "Main.java": P.JAVA_HEAD + add.java + "\n" + P.JAVA_TAIL },
  csharp: { "Program.cs": P.CS_HEAD + add.csharp + "\n" + P.CS_TAIL },
};
writeFileSync("/tmp/probe-files.json", JSON.stringify(files));
