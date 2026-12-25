import { modeText, type ShellSetup, type ShellState } from "@witness/shared";
import { HOME } from "@witness/shared/linuxlab";

/** The machine, the last line that ran with what it printed, and all lines so far. */
export type LinuxWorld = {
  state: ShellState;
  last: { line: string; out: string } | null;
  log: string[];
};
export type LinuxStep = {
  text: string;
  why: string;
  how: string[];
  done: (world: LinuxWorld) => boolean;
};
export type LinuxLab = {
  id: string;
  title: string;
  aim: string;
  theory: string[];
  setup: ShellSetup;
  steps: LinuxStep[];
  viva: { question: string; answer: string }[];
};

const at = (path: string) => (path.startsWith("/") ? path : `${HOME}/${path}`);
const file = (world: LinuxWorld, path: string) => world.state.files.get(at(path));
const text = (world: LinuxWorld, path: string) => file(world, path)?.text ?? "";
const folder = (world: LinuxWorld, path: string) => world.state.folders.has(at(path));
const rights = (world: LinuxWorld, path: string) => {
  const mode = file(world, path)?.mode;
  return mode === undefined ? "" : modeText(mode);
};
const ran = (pattern: RegExp) => (world: LinuxWorld) =>
  Boolean(world.last && pattern.test(world.last.line));
/** The last line used these commands, and printed something like this. */
const printed = (pattern: RegExp, out: RegExp) => (world: LinuxWorld) =>
  Boolean(world.last && pattern.test(world.last.line) && out.test(world.last.out.trim()));

const VISITS = `10.0.0.4 /home 200
10.0.0.9 /login 200
10.0.0.4 /login 500
10.0.0.7 /home 200
10.0.0.4 /marks 200
10.0.0.9 /marks 404
10.0.0.4 /login 500
10.0.0.7 /login 200
`;
const MARKS = `Asha,CSE,81
Bilal,ECE,64
Chitra,CSE,93
Dev,ME,47
Esha,CSE,58
Farhan,ECE,72
`;

export const LINUX_LABS: LinuxLab[] = [
  {
    id: "walk",
    title: "Where Am I? Moving Through Folders",
    aim: "Find your way through the file tree without a mouse.",
    theory: [
      "Linux has **one tree** of folders. It begins at `/`, the root. Your own place is your home, `/home/student`, written `~` for short.",
      "A path that begins with `/` is **absolute**: it means the same place from everywhere. Any other path is **relative**: it begins where you stand. `.` is this folder, `..` is the one above.",
      "The picture beside the terminal shows the tree. The orange line is where you stand.",
    ],
    setup: {
      files: {
        "notes/os/processes.txt": "A process is a program that runs.\n",
        "notes/os/threads.txt": "Threads share the memory of their process.\n",
        "notes/dbms/keys.txt": "A primary key names one row.\n",
        "projects/readme.md": "# My projects\n",
        ".secret": "Hidden files begin with a dot.\n",
      },
    },
    steps: [
      {
        text: "Ask where you are: `pwd`",
        why: "pwd means *print working directory*. Every process has a working directory, your shell too.",
        how: ["pwd"],
        done: ran(/^pwd/),
      },
      {
        text: "See what's in this folder: `ls`. Then try `ls -la`, which shows everything with its details.",
        why: "-l is the long form, -a shows hidden files too. A name that begins with a dot is hidden: that's all there is to it.",
        how: ["ls", "ls -la"],
        done: printed(/^ls\s+(-\w*a\w*l|-\w*l\w*a|-l\s+-a|-a\s+-l)/, /\.secret/),
      },
      {
        text: "Go into the folder `notes/os`.",
        why: "One relative path, two folders deep. The Tab key would complete the names on a real machine.",
        how: ["cd notes/os"],
        done: (world) => world.state.cwd === `${HOME}/notes/os`,
      },
      {
        text: "Read `processes.txt` with `cat`.",
        why: "cat prints a file as it is. For long files people use less, head or tail.",
        how: ["cat processes.txt"],
        done: printed(/cat/, /A process is a program/),
      },
      {
        text: "Go to `notes/dbms` with **one** command, using `..`",
        why: "../dbms means: one up, then down into dbms.",
        how: ["cd ../dbms"],
        done: (world) =>
          world.state.cwd === `${HOME}/notes/dbms` && /cd\s+\.\./.test(world.last?.line ?? ""),
      },
      {
        text: "Go home. There's a very short way.",
        why: "cd alone, or cd ~, brings you home from everywhere. cd - brings you back to where you were before.",
        how: ["cd"],
        done: (world) => world.state.cwd === HOME,
      },
    ],
    viva: [
      {
        question: "What's in /etc, /home, /tmp and /bin?",
        answer:
          "/etc holds settings, /home the users' folders, /tmp files that may vanish, /bin programs.",
      },
      {
        question: "What does an inode hold?",
        answer:
          "All about a file except its name: size, owner, rights, times, and where its blocks lie. The name stands in the folder.",
      },
      {
        question: "Why does everything look like a file in Linux?",
        answer:
          "Devices and running processes can be read and written through paths too, such as /dev/null and /proc. The same calls, open, read and write, work for all.",
      },
    ],
  },
  {
    id: "files",
    title: "Make, Copy, Move, Delete",
    aim: "Tidy up a messy project folder.",
    theory: [
      "Four commands do most of the work: `mkdir` makes folders, `cp` copies, `mv` moves and renames, `rm` deletes.",
      "**There's no bin.** What `rm` removes is gone. So look first with `ls`, then delete.",
      "`*` stands for any letters: `*.txt` means every name that ends in .txt. The **shell** replaces it by the names before the command even starts.",
    ],
    setup: {
      files: {
        "a.txt": "first\n",
        "b.txt": "second\n",
        "photo.png": "(picture)\n",
        "old/draft1.txt": "x\n",
        "old/draft2.txt": "y\n",
        "main.c": "int main(void) { return 0; }\n",
      },
    },
    steps: [
      {
        text: "Make the folder `project/src` and the one above it in a single command.",
        why: "-p makes the folders on the way. Without it mkdir would complain that project doesn't exist.",
        how: ["mkdir -p project/src"],
        done: (world) => folder(world, "project/src"),
      },
      {
        text: "Move `main.c` into `project/src`.",
        why: "Inside one disk mv only changes the entry in the folder. That's why a file of 10 GB moves at once.",
        how: ["mv main.c project/src/"],
        done: (world) => Boolean(file(world, "project/src/main.c")) && !file(world, "main.c"),
      },
      {
        text: "Copy **all** .txt files of this folder into `project` with one command.",
        why: "The shell turned *.txt into a.txt b.txt, so cp got two files and a folder.",
        how: ["cp *.txt project/"],
        done: (world) =>
          Boolean(
            file(world, "project/a.txt") && file(world, "project/b.txt") && file(world, "a.txt"),
          ),
      },
      {
        text: "Rename `project/a.txt` to `project/todo.txt`.",
        why: "There's no command for renaming: it's moving to another name.",
        how: ["mv project/a.txt project/todo.txt"],
        done: (world) => Boolean(file(world, "project/todo.txt")) && !file(world, "project/a.txt"),
      },
      {
        text: "Look into `old`, then delete the whole folder.",
        why: "-r goes into folders. Be careful with rm -r and a path from a variable: if it's empty, you delete more than you meant.",
        how: ["ls old", "rm -r old"],
        done: (world) => !folder(world, "old"),
      },
      {
        text: "Make a soft link called `code` that points to `project/src`, then look at it with `ls -l`.",
        why: "A soft link is a small file with a path in it. When the target is deleted, it points to nothing.",
        how: ["ln -s project/src code", "ls -l"],
        done: (world) => world.state.links.has(`${HOME}/code`),
      },
    ],
    viva: [
      {
        question: "Hard link and soft link: what's the difference?",
        answer:
          "A hard link is a second name for the same inode: the data lives until the last name is gone. A soft link only holds a path, may point to folders and other disks, and can dangle.",
      },
      {
        question: "You deleted a big log, and the disk is still full. Why?",
        answer:
          "A process still has it open. The blocks are freed only when the last one closes it.",
      },
      {
        question: "What does cp do that mv doesn't?",
        answer: "It reads and writes the content, and there are two files afterwards.",
      },
    ],
  },
  {
    id: "rights",
    title: "Who May Read, Write and Run",
    aim: "Read rwxr-xr--, and set rights with numbers and letters.",
    theory: [
      "Each file has an **owner**, a **group**, and rights for three kinds of people: the owner, the group, and all others. The first letters of `ls -l` show them: `rwxr-xr--`.",
      "Every right has a number: **read 4, write 2, execute 1**. Add them for each kind of person: `rwx` is 7, `r-x` is 5, `r--` is 4. So `rwxr-xr--` is **754**.",
      "For a folder the letters mean something else: r lets you list the names, w lets you add and delete, x lets you go in.",
    ],
    setup: {
      files: {
        "backup.sh": '#!/bin/bash\necho "Backup is done"\n',
        "diary.txt": "Only for me.\n",
        "team.txt": "For everybody.\n",
      },
      modes: { "backup.sh": "644", "diary.txt": "644", "team.txt": "600" },
    },
    steps: [
      {
        text: "Look at the rights: `ls -l`",
        why: "The first sign tells the kind, - for a file and d for a folder. Then come three groups of three.",
        how: ["ls -l"],
        done: ran(/^ls\s+-\w*l/),
      },
      {
        text: "Try to run the script: `./backup.sh`",
        why: "Permission denied: it's text for now. It becomes a program by the x right. The ./ says “the one here”, because the shell looks for programs only in the folders of PATH.",
        how: ["./backup.sh"],
        done: ran(/^\.\/backup\.sh/),
      },
      {
        text: "Give the **owner** the right to run it, with letters: `chmod u+x backup.sh`. Then run it.",
        why: "u is the owner, g the group, o the others, a all. + adds, - takes away.",
        how: ["chmod u+x backup.sh", "./backup.sh"],
        done: (world) =>
          rights(world, "backup.sh").startsWith("rwx") &&
          /Backup is done/.test(world.last?.out ?? ""),
      },
      {
        text: "Make `diary.txt` readable and writable for you **only**. Use numbers.",
        why: "600: 4 + 2 for the owner, nothing for the group, nothing for others. Keys for ssh must have exactly these rights, or ssh refuses them.",
        how: ["chmod 600 diary.txt"],
        done: (world) => rights(world, "diary.txt") === "rw-------",
      },
      {
        text: "Everybody may read `team.txt`, only you may change it.",
        why: "644 is the usual right for a file, 755 for a folder or a program.",
        how: ["chmod 644 team.txt"],
        done: (world) => rights(world, "team.txt") === "rw-r--r--",
      },
      {
        text: "Set `backup.sh` to `rwxr-xr--`. Work out the number first.",
        why: "7 5 4: 4+2+1, 4+1, 4.",
        how: ["chmod 754 backup.sh"],
        done: (world) => rights(world, "backup.sh") === "rwxr-xr--",
      },
    ],
    viva: [
      {
        question: "What does chmod 777 mean, and why is it a bad idea?",
        answer:
          "Everybody may read, change and run it. Whoever gets onto the machine can replace your program with theirs.",
      },
      {
        question: "What is umask?",
        answer:
          "The rights taken away from new files. With umask 022 a new file gets 644 and a new folder 755.",
      },
      {
        question: "What is the setuid bit?",
        answer:
          "The program runs with the rights of its owner, not of the one who started it. passwd needs it to change a file only root may write.",
      },
    ],
  },
  {
    id: "pipes",
    title: "Pipes: Small Tools in a Row",
    aim: "Answer questions about a web server's log with one line each.",
    theory: [
      "Every process has three channels: **standard input** 0, **standard output** 1 and **standard error** 2.",
      "A **pipe** `|` joins the output of one command to the input of the next. In the system it's a small buffer in memory: one process writes, the other reads, both run at the same time.",
      "Each tool does one thing well: `grep` keeps lines, `cut` keeps columns, `sort` puts in order, `uniq -c` counts equal neighbours, `head` takes the first. Watch below the terminal what flows between them.",
    ],
    setup: { files: { "access.log": VISITS, "marks.csv": MARKS } },
    steps: [
      {
        text: "Read `access.log`: address, page and status. Then count its lines with `wc -l`.",
        why: "8 visits. A real log has millions, and the commands stay the same.",
        how: ["cat access.log", "wc -l access.log"],
        done: printed(/wc\s+-l|wc -l/, /^8\b/),
      },
      {
        text: "Show only the lines with status 500: `grep ' 500' access.log`",
        why: "The space in the pattern matters: otherwise a page called /500 would count as well.",
        how: ["grep ' 500' access.log"],
        done: printed(/grep/, /^10\.0\.0\.4 \/login 500\n10\.0\.0\.4 \/login 500$/),
      },
      {
        text: "Count them without looking: pipe grep into `wc -l`.",
        why: "2. grep -c would do the same in one command. The pipe works with every filter.",
        how: ["grep ' 500' access.log | wc -l"],
        done: printed(/\|\s*wc\s+-l/, /^2$/),
      },
      {
        text: "Which addresses came? Keep the **first column** only: `cut -d' ' -f1 access.log`",
        why: "-d says what divides the columns, -f which ones to keep.",
        how: ["cut -d' ' -f1 access.log"],
        done: printed(/cut|awk/, /^10\.0\.0\.4\n10\.0\.0\.9\n10\.0\.0\.4/),
      },
      {
        text: "How often did each one come? Add `| sort | uniq -c`. Go through the stages one by one.",
        why: "uniq joins only equal lines that stand together. That's why sort comes before it, nearly always.",
        how: ["cut -d' ' -f1 access.log | sort | uniq -c"],
        done: printed(/sort.*\|\s*uniq\s+-c/, /4 10\.0\.0\.4/),
      },
      {
        text: "Put the busiest first and keep only that one: add `| sort -rn | head -1`",
        why: "-n compares as numbers, -r turns the order round. This line, a top list, is asked in very many interviews.",
        how: ["cut -d' ' -f1 access.log | sort | uniq -c | sort -rn | head -1"],
        done: printed(/uniq.*\|\s*sort.*\|\s*head/, /^4 10\.0\.0\.4$/),
      },
      {
        text: "Now the marks: print the names of all CSE students in `marks.csv`, in alphabetical order.",
        why: "Keep the lines, keep the column, sort. Think of the question as steps, then each step has its tool.",
        how: ["grep ',CSE,' marks.csv | cut -d, -f1 | sort"],
        done: printed(/marks\.csv/, /^Asha\nChitra\nEsha$/),
      },
    ],
    viva: [
      {
        question: "What happens when the reader of a pipe is slower than the writer?",
        answer:
          "The buffer fills up and the writer is put to sleep until there's room. That's how a pipe keeps both in step.",
      },
      {
        question: "What's the difference between > and |?",
        answer: "> sends the output into a file, | sends it to another process.",
      },
      {
        question: "When does a pipe between two processes end?",
        answer:
          "When every process that could write has closed its end, the reader gets end of file. Forgetting to close one is a classic mistake in C.",
      },
    ],
  },
  {
    id: "streams",
    title: "Output, Errors and Files",
    aim: "Send results and errors to different places, and join them again.",
    theory: [
      "`>` writes the output into a file and **replaces** what was there. `>>` adds to the end.",
      "Errors have a channel of their own, number 2. `2>` catches them. So a program can print results and complaints without mixing them.",
      "`2>&1` means: channel 2 goes where channel 1 goes now. The order matters, because it's read from left to right.",
    ],
    setup: { files: { "one.txt": "one\n", "two.txt": "two\n" } },
    steps: [
      {
        text: "Write the text `start` into the file `log.txt` with `echo` and `>`.",
        why: "The shell opens the file before echo runs. So > empties a file even when the command fails.",
        how: ["echo start > log.txt"],
        done: (world) => text(world, "log.txt") === "start\n",
      },
      {
        text: "Add a second line `stop` to it without losing the first.",
        why: ">> opens the file at its end.",
        how: ["echo stop >> log.txt"],
        done: (world) => text(world, "log.txt") === "start\nstop\n",
      },
      {
        text: "Run `cat one.txt missing.txt`. One exists, one doesn't. Then send only the **errors** into `errors.txt`.",
        why: "The good output is still on the screen, the complaint is in the file.",
        how: ["cat one.txt missing.txt", "cat one.txt missing.txt 2> errors.txt"],
        done: (world) =>
          /No such file/.test(text(world, "errors.txt")) &&
          !/^one/m.test(text(world, "errors.txt")),
      },
      {
        text: "Now send **both** into `all.txt`: `cat one.txt missing.txt > all.txt 2>&1`",
        why: "First 1 goes to the file, then 2 goes where 1 goes. The other way round the errors would stay on the screen.",
        how: ["cat one.txt missing.txt > all.txt 2>&1"],
        done: (world) =>
          /one/.test(text(world, "all.txt")) && /No such file/.test(text(world, "all.txt")),
      },
      {
        text: "Throw errors away: send them to `/dev/null`.",
        why: "/dev/null swallows everything. Handy, and dangerous in scripts: you'll never learn what went wrong.",
        how: ["cat one.txt missing.txt 2> /dev/null"],
        done: printed(/2>\s*\/dev\/null/, /^one$/),
      },
      {
        text: "Every command leaves a status. Run `cat missing.txt`, then `echo $?`",
        why: "0 means it worked, everything else is an error. && goes on after a 0, || after anything else.",
        how: ["cat missing.txt", "echo $?"],
        done: printed(/echo\s+\$\?/, /^[1-9]\d*$/),
      },
    ],
    viva: [
      {
        question: "What are file descriptors 0, 1 and 2?",
        answer:
          "Standard input, output and error. The next file a process opens gets 3, the lowest free number.",
      },
      {
        question: "How does a shell make > work?",
        answer:
          "After fork, in the child, it opens the file and copies its descriptor onto 1 with dup2. Then it calls exec: the program notices nothing.",
      },
      {
        question: "What does cmd1 && cmd2 do?",
        answer: "It runs cmd2 only when cmd1 ended with status 0.",
      },
    ],
  },
  {
    id: "processes",
    title: "Processes and Signals",
    aim: "Find the program that eats the CPU, and stop it properly.",
    theory: [
      "A **process** is a program that runs, with memory of its own and a number, its **PID**. Process 1 starts the system, and all others come from it.",
      "You talk to a process by **signals**. `kill` sends one: 15, TERM, asks it to finish and lets it tidy up. 9, KILL, ends it at once: it can't be caught, so nothing is saved.",
      "So ask first, and use force only when nothing happens.",
    ],
    setup: {
      processes: [
        { pid: 301, user: "student", cpu: 0.4, mem: 2.1, command: "node server.js" },
        { pid: 322, user: "student", cpu: 97.8, mem: 1.2, command: "python3 loop.py" },
        { pid: 340, user: "student", cpu: 12.5, mem: 8.4, command: "java Heavy", stubborn: true },
        { pid: 77, user: "root", cpu: 0.1, mem: 0.6, command: "/usr/sbin/sshd" },
      ],
    },
    steps: [
      {
        text: "List all processes: `ps aux`",
        why: "Read the columns: USER, PID, %CPU, %MEM, COMMAND.",
        how: ["ps aux"],
        done: ran(/^ps\s+(aux|-ef|-e)/),
      },
      {
        text: "Show only the Python one: pipe it into `grep python`.",
        why: "PID 322 with 97.8 % CPU: a loop that never ends.",
        how: ["ps aux | grep python"],
        done: printed(/ps.*\|\s*grep/, /loop\.py/),
      },
      {
        text: "Ask it to stop: `kill 322`",
        why: "Without a number kill sends 15, TERM. The process had a chance to close its files.",
        how: ["kill 322"],
        done: (world) => !world.state.processes.some((one) => one.pid === 322),
      },
      {
        text: "Now stop the Java program, 340. Ask politely first, then look whether it's gone.",
        why: "It ignores TERM. A program may do that: it can catch the signal and carry on.",
        how: ["kill 340", "ps aux"],
        done: (world) =>
          world.log.some((line) => /^kill\s+(-15\s+|-TERM\s+)?340/.test(line)) &&
          /^ps/.test(world.last?.line ?? ""),
      },
      {
        text: "Use force: `kill -9 340`",
        why: "KILL never reaches the program: the kernel removes it. Whatever it hadn't saved is lost.",
        how: ["kill -9 340"],
        done: (world) => !world.state.processes.some((one) => one.pid === 340),
      },
      {
        text: "Try to stop `sshd`, process 77, that belongs to root.",
        why: "Operation not permitted. You may signal your own processes only. root may signal all.",
        how: ["kill 77"],
        done: (world) => world.log.some((line) => /^kill\b.*\b77\b/.test(line)),
      },
    ],
    viva: [
      {
        question: "What do fork and exec do?",
        answer:
          "fork makes a copy of the process, exec replaces the program in it by another one. A shell does both for every command.",
      },
      {
        question: "What is a zombie?",
        answer:
          "A child that has ended while its parent hasn't asked for the result with wait yet. It uses no memory, only an entry in the process table.",
      },
      {
        question: "What is an orphan?",
        answer:
          "A process whose parent has ended first. Process 1 adopts it and collects its result later.",
      },
    ],
  },
  {
    id: "search",
    title: "Find and Change Text",
    aim: "Look through many files at once, and change them by a rule.",
    theory: [
      "`grep -r word folder` looks through every file below a folder. `find` looks for the files themselves: by name, kind or size.",
      "`sed` edits by a rule: `s/old/new/` replaces the first one in each line, with `g` at the end all of them. Without `-i` it only prints, so you can look before you change.",
      "`awk` thinks in columns: `$1` is the first, `$NF` the last. It can also add up.",
    ],
    setup: {
      files: {
        "app/config.txt": "host=localhost\nport=3000\n",
        "app/server.js": "const host = 'localhost';\n// TODO: read the port\n",
        "app/lib/db.js": "// TODO: close the connection\nconnect('localhost');\n",
        "app/lib/old.log": "nothing\n",
        "sales.txt": "Pune 120\nDelhi 80\nPune 60\nChennai 140\n",
      },
    },
    steps: [
      {
        text: "Find every `TODO` in the folder `app`, with file names and line numbers.",
        why: "-r goes through the folders, -n shows the line. The first thing to do in a code base you don't know.",
        how: ["grep -rn TODO app"],
        done: printed(/grep\s+-\w*r|grep.*-r/, /db\.js[\s\S]*server\.js|server\.js[\s\S]*db\.js/),
      },
      {
        text: "List all files ending in `.js` below `app` with `find`.",
        why: "The quotes matter: without them the shell would replace the * before find sees it.",
        how: ["find app -name '*.js'"],
        done: printed(/^find/, /db\.js[\s\S]*server\.js|server\.js[\s\S]*db\.js/),
      },
      {
        text: "Show how `app/config.txt` would look with `localhost` replaced by `db.college.in`. Don't change the file yet.",
        why: "sed printed the result, the file is as it was. Always look first.",
        how: ["sed 's/localhost/db.college.in/' app/config.txt"],
        done: (world) =>
          printed(/sed/, /host=db\.college\.in/)(world) &&
          /localhost/.test(text(world, "app/config.txt")),
      },
      {
        text: "Now change the file itself with `-i`.",
        why: "-i works in place, and there's no undo. In a git project that's fine: git diff shows what happened.",
        how: ["sed -i 's/localhost/db.college.in/' app/config.txt"],
        done: (world) => /host=db\.college\.in/.test(text(world, "app/config.txt")),
      },
      {
        text: "Add up the second column of `sales.txt` with awk.",
        why: "The part in braces runs for every line, END once after the last. 120 + 80 + 60 + 140 = 400.",
        how: ["awk '{ sum += $2 } END { print sum }' sales.txt"],
        done: printed(/awk/, /^400$/),
      },
      {
        text: "The sum for **Pune** only: put a condition before the braces.",
        why: "A condition decides which lines the braces run for. That's SELECT, WHERE and SUM in one small line.",
        how: ["awk '$1 == \"Pune\" { sum += $2 } END { print sum }' sales.txt"],
        done: printed(/awk|grep/, /^180$/),
      },
    ],
    viva: [
      {
        question: "What does ^ mean in a pattern, and what does $?",
        answer: "The start and the end of a line. ^$ is an empty line.",
      },
      {
        question: "How would you delete all .log files older than a week?",
        answer:
          "find . -name '*.log' -mtime +7 first without deleting, look at the list, and then with -delete.",
      },
      {
        question: "grep, sed or awk: which one when?",
        answer:
          "grep to choose lines, sed to change text in them, awk when columns or sums come in.",
      },
    ],
  },
  {
    id: "scripts",
    title: "Your First Shell Scripts",
    aim: "Put commands into a file, with variables, a loop and a decision.",
    theory: [
      "A script is a file with commands. The first line, `#!/bin/bash`, the **shebang**, tells the kernel which program reads it.",
      'Variables have no spaces round the `=`: `name=Asha`. You read them with `$name`. Put quotes round them: `"$name"` stays one word even with a space in it.',
      "`$1` is the first argument, `$#` how many there are, `$?` the status of the last command.",
    ],
    setup: { files: { "marks.txt": "71\n45\n88\n39\n64\n" } },
    steps: [
      {
        text: 'Set a variable and print it: `name=Asha`, then `echo "Hello $name"`',
        why: "In single quotes $name would stay as it is. Double quotes let variables through.",
        how: ["name=Asha", 'echo "Hello $name"'],
        done: printed(/^echo/, /^Hello \S+/),
      },
      {
        text: "Put the output of a command into a variable: `count=$(wc -l < marks.txt)`, and print it.",
        why: "$( … ) runs a command and puts its output there. Command substitution, used in nearly every script.",
        how: ["count=$(wc -l < marks.txt)", "echo $count"],
        done: printed(/^echo\s+"?\$\{?count/, /^5$/),
      },
      {
        text: 'A loop on one line: `for i in 1 2 3; do echo "Round $i"; done`',
        why: "The list can be anything: numbers, *.txt, or the output of a command.",
        how: ['for i in 1 2 3; do echo "Round $i"; done'],
        done: printed(/^for/, /Round 1\nRound 2\nRound 3/),
      },
      {
        text: "Write a script `pass.sh` that prints “Pass” when its first argument is 40 or more, and “Fail” otherwise. Build it with echo, line by line, as “Show me how” does.",
        why: "-ge means greater or equal, for numbers. < and > mean redirecting here, so numbers have words instead.",
        how: [
          "echo '#!/bin/bash' > pass.sh",
          "echo 'if [ \"$1\" -ge 40 ]; then echo Pass; else echo Fail; fi' >> pass.sh",
        ],
        done: (world) => /^#!/.test(text(world, "pass.sh")) && /-ge/.test(text(world, "pass.sh")),
      },
      {
        text: "Make it a program and run it with `45`, then with `39`.",
        why: "The same script, other arguments. ./ is needed because this folder isn't in PATH, on purpose.",
        how: ["chmod +x pass.sh", "./pass.sh 45", "./pass.sh 39"],
        done: (world) =>
          printed(/pass\.sh\s+\d+/, /^Fail$/)(world) &&
          world.log.filter((line) => /pass\.sh\s+\d+/.test(line)).length >= 2,
      },
      {
        text: "Run it for every mark in the file: `for m in $(cat marks.txt); do ./pass.sh $m; done`",
        why: "Small programs in a loop: that's how a hundred files get done over lunch.",
        how: ["for m in $(cat marks.txt); do ./pass.sh $m; done"],
        done: printed(/^for/, /^Pass\nPass\nPass\nFail\nPass$/),
      },
    ],
    viva: [
      {
        question: "Single or double quotes?",
        answer:
          "Single quotes keep everything as it is. Double quotes still replace $variables and $( … ).",
      },
      {
        question: "What does set -e do at the top of a script?",
        answer:
          "It stops the script at the first command that fails, instead of carrying on with wrong data.",
      },
      {
        question: "What's the difference between running and sourcing a script?",
        answer:
          "Running starts a new shell, so its variables are gone afterwards. source runs it in this shell, so they stay.",
      },
    ],
  },
  {
    id: "disk",
    title: "The Disk Is Full",
    aim: "A server stopped writing. Find what fills it, and make room safely.",
    theory: [
      "When a disk is full, programs fail in strange ways: they can't write logs, save files or answer. `df -h` shows how full each disk is.",
      "`du -sh folder` adds up a folder. Go down level by level, always into the largest one, until you stand before the culprit.",
      "Then think before you delete. Is it needed? Does a program still write to it? What makes sure it doesn't happen again?",
    ],
    setup: {
      files: {
        "app/server.js": "listen(3000)\n",
        "app/logs/today.log": "GET /home 200\n",
        "app/logs/debug.log": "debug line that nobody reads\n".repeat(900),
        "app/data/users.csv": "id,name\n1,Asha\n",
        "app/cache/thumb1.tmp": "x".repeat(3000),
        "app/cache/thumb2.tmp": "x".repeat(3000),
      },
    },
    steps: [
      {
        text: "How full is the disk? `df -h`",
        why: "Look at the column Use%. Above 90 it's time to act, at 100 it's too late.",
        how: ["df -h"],
        done: ran(/^df/),
      },
      {
        text: "Which part of `app` is the largest? `du -sh app/*`",
        why: "-s one sum for each, -h in units people read. logs stands out.",
        how: ["du -sh app/*"],
        done: printed(/^du/, /app\/logs/),
      },
      {
        text: "Look into `app/logs` with sizes: `ls -lh app/logs`",
        why: "debug.log is the one. Somebody switched on debug messages and forgot them.",
        how: ["ls -lh app/logs"],
        done: printed(/ls.*logs/, /debug\.log/),
      },
      {
        text: "See what's in it before you do anything: the **last two** lines are enough.",
        why: "tail reads from the end, so it's quick even with a file of many gigabytes. tail -f keeps watching.",
        how: ["tail -n 2 app/logs/debug.log"],
        done: printed(/^tail/, /^(debug line that nobody reads\n?){2}$/),
      },
      {
        text: "Empty it **without deleting** it: `> app/logs/debug.log`",
        why: "The program keeps its open file and goes on writing. If you delete the file instead, the space isn't freed until the program closes it.",
        how: ["> app/logs/debug.log"],
        done: (world) => file(world, "app/logs/debug.log")?.text === "",
      },
      {
        text: "Remove all `.tmp` files in `app/cache` with one command. Leave everything else alone.",
        why: "A cache can be built again, data can't. Next, set up logrotate, so that old logs are packed and deleted by themselves.",
        how: ["rm app/cache/*.tmp"],
        done: (world) =>
          !file(world, "app/cache/thumb1.tmp") &&
          !file(world, "app/cache/thumb2.tmp") &&
          Boolean(file(world, "app/data/users.csv") && file(world, "app/logs/today.log")),
      },
    ],
    viva: [
      {
        question: "df says the disk is full, du finds only half of it. Why?",
        answer:
          "Deleted files that a process still has open: df counts their blocks, du can't see them. lsof +L1 lists them.",
      },
      {
        question: "Can a disk refuse new files although there's space?",
        answer: "Yes, when all inodes are used up by very many small files. df -i shows it.",
      },
      {
        question: "A server is slow. What do you look at first?",
        answer:
          "CPU and memory with top, the disk with df, and the logs of the program. Then the network.",
      },
    ],
  },
];
