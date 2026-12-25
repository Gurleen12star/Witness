import { describe, expect, it } from "vitest";
import { runShell, shellFacts, startShell } from "./shell.js";

const setup = {
  files: {
    "app.log":
      "10:01 INFO start\n10:02 ERROR disk full\n10:03 INFO retry\n10:04 ERROR disk full\n10:05 WARN slow\n",
    "sales.csv": "city,units,price\nPune,3,40\nDelhi,10,42\nPune,1,1900\n",
    "src/main.c": "int main() { return 0; }\n",
    "src/old/a.tmp": "x",
    "src/b.tmp": "yy",
    "run.sh": 'echo "hello $1"\n',
    ".hidden": "",
  },
  processes: [
    { pid: 900, user: "student", cpu: 98.7, mem: 1, command: "python loop.py" },
    { pid: 901, user: "student", cpu: 1, mem: 1, command: "java Stuck", stubborn: true },
  ],
};
const sh = (script: string) => runShell(startShell(setup), script);

describe("the terminal", () => {
  it.each([
    ["pwd", "/home/student\n"],
    ["ls", "app.log\nrun.sh\nsales.csv\nsrc\n"],
    ["ls -a | head -3", ".\n..\n.hidden\n"],
    ["grep -c ERROR app.log", "2\n"],
    ["grep ERROR app.log | cut -d' ' -f3- | sort | uniq -c", "      2 disk full\n"],
    ["awk '{print $2}' app.log | sort | uniq -c | sort -rn | head -1", "      2 INFO\n"],
    [
      "awk -F, 'NR>1 {total[$1]+=$2*$3} END {for (c in total) print c, total[c]}' sales.csv",
      "Delhi 420\nPune 2020\n",
    ],
    ["awk -F, '$2 > 2 && NR > 1 {n++} END {print n}' sales.csv", "2\n"],
    ["sort -t, -k2 -n sales.csv | tail -1", "Delhi,10,42\n"],
    ["wc -l < app.log", "5\n"],
    ["wc -l app.log", "5 app.log\n"],
    ["find . -name '*.tmp' | sort", "./src/b.tmp\n./src/old/a.tmp\n"],
    ["find src -type d", "src\nsrc/old\n"],
    ["sed 's/ERROR/error/g' app.log | sed -n 2p", "10:02 error disk full\n"],
    ["sed -E 's/([0-9]+):([0-9]+)/\\2-\\1/' app.log | head -1", "01-10 INFO start\n"],
    ["echo a b   c", "a b c\n"],
    ["x=5; echo \"$x and '$x'\"", "5 and '5'\n"],
    ["echo '$HOME' $HOME", "$HOME /home/student\n"],
    ["echo $((2 + 3 * 4))", "14\n"],
    ["echo today: $(cat run.sh | wc -l)", "today: 1\n"],
    ["for i in 1 2 3; do echo $((i * i)); done", "1\n4\n9\n"],
    ["for f in *.log; do echo $f; done", "app.log\n"],
    ["i=0; while [ $i -lt 3 ]; do i=$((i+1)); done; echo $i", "3\n"],
    ["if [ -f app.log ]; then echo yes; else echo no; fi", "yes\n"],
    ["bash run.sh Asha", "hello Asha\n"],
    ["chmod u+x run.sh && ./run.sh Ravi", "hello Ravi\n"],
    ["false || echo saved", "saved\n"],
    ["false && echo never; echo $?", "1\n"],
    ["echo one > f; echo two >> f; cat f", "one\ntwo\n"],
    ["ls nope 2> err; cat err", "ls: cannot access 'nope': No such file or directory\n"],
    ["ls *.tmp */*.tmp 2>/dev/null", "src/b.tmp\n"],
    ["echo HeLLo | tr A-Z a-z", "hello\n"],
    ["seq 3 | xargs echo", "1 2 3\n"],
    [
      'cat sales.csv | while read line; do echo "[$line]"; done | head -2',
      "[city,units,price]\n[Pune,3,40]\n",
    ],
    ["ps aux | grep loop | awk '{print $2}'", "900\n"],
    ["mkdir -p a/b/c && touch a/b/c/{x,y}.txt && ls a/b/c", "x.txt\ny.txt\n"],
  ])("%s", (script, want) => {
    const run = sh(script);
    expect(run.stdout).toBe(want);
  });

  it("reports what bash reports", () => {
    expect(sh("cat nope").output).toBe("cat: nope: No such file or directory\n");
    expect(sh("./run.sh").output).toBe("bash: ./run.sh: Permission denied\n");
    expect(sh("nope").output).toBe("nope: command not found\n");
    expect(sh("mkdir x/y").output).toMatch(/No such file/);
    expect(sh("echo 'open").output).toMatch(/syntax error/);
  });

  it("changes modes, moves folders and stops processes", () => {
    const state = startShell(setup);
    runShell(state, "chmod 640 app.log; mv src code; kill 900; kill 901");
    const facts = shellFacts(state);
    expect(facts["/home/student/app.log"]).toMatch(/^rw-r----- /);
    expect(facts["/home/student/code/old/a.tmp"]).toBe("rw-r--r-- x");
    expect(facts["/home/student/src/"]).toBeUndefined();
    expect(facts["process 900"]).toBeUndefined();
    // It ignores a polite request, and only -9 ends it.
    expect(facts["process 901"]).toBe("java Stuck");
    runShell(state, "kill -9 901");
    expect(shellFacts(state)["process 901"]).toBeUndefined();
  });

  it("stops a loop that never ends", () => {
    expect(sh("while true; do x=1; done").output).toMatch(/never end/);
  });
  it("goes on after a failure with ||, whatever was passed over", () => {
    const run = (line: string) => runShell(startShell({ files: { a: "x\n" } }), line).output;
    expect(run("grep y a && echo found || echo missing")).toBe("missing\n");
    expect(run("grep x a > /dev/null && echo found || echo missing")).toBe("found\n");
    expect(run("true || echo no && echo yes")).toBe("yes\n");
  });
  it("prints numbers with awk's printf", () => {
    const state = startShell({ files: { n: "1\n2\n4\n" } });
    expect(runShell(state, `awk '{ s += $1 } END { printf "%.2f\\n", s / NR }' n`).output).toBe(
      "2.33\n",
    );
  });
});
