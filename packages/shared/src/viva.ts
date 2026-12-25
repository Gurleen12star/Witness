import type { WrittenPoint } from "./curriculum.js";
import { codeLanguage, explainLine, LANGUAGE_NAME, outlineOf, type CodeLanguage } from "./lines.js";

/**
 * A viva on a student's own project: questions read from the files themselves. Why this language,
 * why this library, what this very line does, what goes wrong without it. Each comes with the ideas
 * a good answer holds, so it can be marked with no language model.
 */
export type VivaQuestion = {
  text: string;
  points: WrittenPoint[];
  model: string;
  /** What it's about, for the report. */
  part: "Overview" | "Choices" | "Your code" | "Data and safety" | "Testing and growth";
  /** The lines asked about. */
  code?: { file: string; line: number; text: string };
};

type Entry = Omit<VivaQuestion, "part" | "code">;
const p = (label: string, any: string): WrittenPoint => ({ label, any: any.split("|") });

const LANGUAGES: Partial<Record<CodeLanguage, Entry>> = {
  javascript: {
    text: "Most of your project is in JavaScript. Why this language, and what would another have given you?",
    points: [
      p("it runs in the browser", "browser*|front*|web page*|client"),
      p("one language for page and server", "node|both|same language|full stack|server"),
      p("the packages or people around it", "npm|package*|librar*|react|community|popular"),
      p("what it lacks, such as types", "type*|typescript|error*|slow*|single thread*|python|java"),
    ],
    model:
      "It's the language browsers run, and with Node the server uses it too, so one language covers the project. npm has a package for most things. The price: no types, so some mistakes show only while it runs; TypeScript would catch them.",
  },
  typescript: {
    text: "You chose TypeScript over JavaScript. What did the types give you, and what did they cost?",
    points: [
      p("mistakes found before running", "before|compile*|editor|catch*|mistake*|error*"),
      p("help while typing and changing code", "autocomplet*|refactor*|rename|editor|document*"),
      p("the cost: a build step and more to write", "build|compile|config*|learn*|more code|time"),
    ],
    model:
      "The editor shows a wrong name or type before the program runs, and renaming is safe. It costs a build step, some settings and more to write. The types are gone when it runs, so input from outside must still be checked.",
  },
  python: {
    text: "Your project is written in Python. Why Python, and where does it hurt?",
    points: [
      p("easy to read and quick to write", "read*|simple|short|easy|quick*|fast to write"),
      p("its libraries", "librar*|numpy|pandas|flask|django|sklearn|package*|tensorflow|opencv"),
      p("the weak side: speed", "slow*|speed|gil|c++|java|performance|thread*"),
    ],
    model:
      "It's short to write and easy to read, and has libraries for data, web and learning. It's slow in long loops, so the heavy work should happen inside libraries written in C, or in another language.",
  },
  java: {
    text: "Why Java for this project and not Python or C++?",
    points: [
      p("types checked before running", "type*|compile*|static*|safe*"),
      p("runs anywhere on the JVM", "jvm|platform|anywhere|bytecode|portable"),
      p("classes and structure", "class*|object*|oop|structure*|large"),
      p("the price: longer to write", "verbose|long*|boilerplate|more code|slow* to"),
    ],
    model:
      "The compiler catches wrong types, the JVM runs it on any system and cleans up memory, and classes keep a larger program in order. It takes more lines than Python, and starts slower than C++.",
  },
  c: {
    text: "Why C here? What must you do yourself that Python would do for you?",
    points: [
      p("close to the machine and fast", "fast|speed|memory|hardware|low level|control"),
      p("memory by hand", "malloc|free|memory|pointer*|allocat*"),
      p("no checks at the edges", "bound*|overflow|crash*|segment*|check*"),
    ],
    model:
      "C is fast and shows how memory works. I ask for memory and give it back myself, keep track of lengths, and nothing stops me from reading past the end of an array.",
  },
  cpp: {
    text: "Why C++? Which of its features does your project really use?",
    points: [
      p("speed", "fast|speed|performance"),
      p("ready containers and algorithms", "vector|map|stl|sort|container*|standard library"),
      p("classes that own things", "class*|object*|raii|destructor|smart pointer*|unique_ptr"),
      p("what's hard about it", "memory|pointer*|complex*|hard*|undefined|compile*"),
    ],
    model:
      "It's nearly as fast as C but has vector, map and sort ready, and classes that clean up after themselves. It's also large, and mistakes with memory don't always show.",
  },
  go: {
    text: "Why Go for this project?",
    points: [
      p("simple language, one program file", "simple|binary|single|easy|small"),
      p("many things at once", "goroutine*|concurren*|channel*|parallel"),
      p("what it leaves out", "generic*|error*|verbose|exception*|librar*"),
    ],
    model:
      "It compiles to one file that runs without installing anything, and goroutines make many connections easy. Errors must be handled one by one, which is long but clear.",
  },
  php: {
    text: "Why PHP? What did you do to keep it safe?",
    points: [
      p("made for web pages, cheap to host", "web|host*|server|xampp|easy|page*"),
      p("prepared statements", "prepared|injection|bind|pdo|escape*"),
      p("escaping what's shown", "xss|htmlspecialchars|escape*|script"),
    ],
    model:
      "It's made for web pages and runs on nearly every host. For safety: prepared statements against SQL injection, and escaping everything a user typed before showing it.",
  },
};

type Tool = [names: string[], entry: Entry];
const TOOLS: Tool[] = [
  [
    ["react"],
    {
      text: "You built the pages with React. What does it do that plain JavaScript doesn't, and was it needed?",
      points: [
        p("components", "component*|reus*|parts"),
        p("the page follows the state", "state|re-render*|render*|update*|automatic*"),
        p("the cost", "bundle|size|learn*|build|overkill|simple page|complex*"),
      ],
      model:
        "The page is built from components, and when the state changes React updates what's on the screen; I don't touch the elements myself. For one static page it would be too much: it adds a build step and code to download.",
    },
  ],
  [
    ["next"],
    {
      text: "Why Next.js and not only React?",
      points: [
        p("pages made on the server", "server|ssr|static|render*|seo"),
        p("routes from files", "rout*|file*|folder*"),
        p("what it costs", "complex*|learn*|host*|cache|lock"),
      ],
      model:
        "It makes pages on the server, so the first view is quick and search engines can read it, and files become routes. In return there's more to understand: what runs where, and what is cached.",
    },
  ],
  [
    ["express", "fastify", "koa"],
    {
      text: "Your server uses a small framework on Node. What happens between a request arriving and your answer leaving?",
      points: [
        p("middleware in order", "middleware|order|before|json|cors|next"),
        p("the route that matches", "route*|path|method|match*|handler"),
        p("work, then an answer with a status", "status|response|json|send*|answer*|database"),
        p("what happens on an error", "error*|catch|500|try"),
      ],
      model:
        "The request passes the middleware in order, such as reading the JSON body and checking the login. The first route with the same method and path runs, asks the database, and sends an answer with a status. An error goes to the error handler, which answers 500.",
    },
  ],
  [
    ["mongoose", "mongodb"],
    {
      text: "Why MongoDB for your data and not a table database such as MySQL?",
      points: [
        p(
          "documents with a flexible shape",
          "is a document|document*|flexible|json|schema|nested|shape",
        ),
        p(
          "what tables do better",
          "tables are|consistent|join*|relation*|transaction*|constraint*|sql",
        ),
        p("which fits your data", "my own|my data|because|user*|order*|fits|our"),
      ],
      model:
        "Each record is a document that can hold lists and parts, and its shape may change. Tables are better when records point to each other and must stay consistent. I'd name my own records and say which of the two they are like.",
    },
  ],
  [
    [
      "pg",
      "mysql",
      "mysql2",
      "sequelize",
      "prisma",
      "typeorm",
      "sqlite3",
      "sqlalchemy",
      "psycopg2",
    ],
    {
      text: "Your data is in SQL tables. How are your tables connected, and how do you keep a query safe?",
      points: [
        p("keys that connect tables", "foreign|primary|key*|refer*|relation*"),
        p("values apart from the query", "parameter*|prepared|placeholder*|injection|bind|orm"),
        p("an index where you search", "index*|unique"),
      ],
      model:
        "Each table has a primary key and others refer to it with a foreign key. What users type goes in as a parameter, never glued into the text of the query, which stops SQL injection. Columns I search by have an index.",
    },
  ],
  [
    ["firebase", "supabase"],
    {
      text: "You used a ready backend. What does it do for you, and who is allowed to read your data?",
      points: [
        p("login, data and files without a server", "auth*|login|database|storage|server|hosting"),
        p("rules that say who may read", "rule*|policy|policies|rls|permission*|allow*"),
        p("the risk of depending on it", "depend*|lock|cost|price|vendor|move"),
      ],
      model:
        "It gives login, a database and files without a server of my own. Anybody can see the public keys in the page, so the access rules decide who reads what: only signed-in users, and only their own records. Moving away later would be work.",
    },
  ],
  [
    ["jsonwebtoken", "passport", "next-auth", "flask-login", "flask_login"],
    {
      text: "How does your project know who is logged in? Follow one request.",
      points: [
        p("proof given at login", "token|jwt|session|cookie|sign*"),
        p("sent with each request", "header|cookie|each request|bearer|every"),
        p("checked on the server", "verify*|check*|middleware|server|secret|expire*"),
      ],
      model:
        "At login the server checks the password and gives a signed token or a session cookie. The browser sends it with each request, and the server verifies the signature and the expiry before it does anything. Hiding a button in the page protects nothing.",
    },
  ],
  [
    ["bcrypt", "bcryptjs", "argon2"],
    {
      text: "You hash passwords. Why not encrypt them, and what is the salt for?",
      points: [
        p("a hash can't be turned back", "one way|one-way|back|revers*|decrypt*|cannot"),
        p("the salt makes equal passwords differ", "salt|same password|different|rainbow|random"),
        p("slow on purpose", "slow|cost|rounds|brute|guess*"),
      ],
      model:
        "Whoever steals an encryption key reads every password; a hash can't be turned back. The salt is random and makes two equal passwords look different, so ready tables don't help. It's slow on purpose, to make guessing expensive.",
    },
  ],
  [
    ["flask", "fastapi"],
    {
      text: "Why this small Python framework and not Django?",
      points: [
        p("small and quick to start", "small|light*|simple|few|start|minimal"),
        p("what Django would bring", "admin|orm|login|built-in|batteries|everything"),
        p("fits your project", "api|model|because|only need*|few routes|my"),
      ],
      model:
        "My project has a few routes, so a small framework is enough and I can see everything it does. Django would bring an admin page, a data layer and login ready-made, which pays off in a larger site.",
    },
  ],
  [
    ["django"],
    {
      text: "Django does a lot by itself. Which parts did you use, and what happens from address to page?",
      points: [
        p("urls to views", "url*|view*|route*"),
        p("models for the data", "model*|orm|migration*|database"),
        p("templates", "template*|html|render"),
        p("what comes ready", "admin|auth*|form*|csrf|session*"),
      ],
      model:
        "The address is looked up in urls, which calls a view. The view asks the models, which become SQL, and fills a template. Login, admin and protection of forms come with it.",
    },
  ],
  [
    ["tensorflow", "keras", "torch", "sklearn", "scikit-learn"],
    {
      text: "Your project uses a trained model. How do you know it's any good on data it hasn't seen?",
      points: [
        p("a test set kept apart", "test set|split|unseen|train*|validation|hold*"),
        p("a measure that fits", "accuracy|precision|recall|f1|error|mae|confusion|auc"),
        p("compared with a simple baseline", "baseline|simple|guess*|majority|compare*"),
        p("signs of overfitting", "overfit*|gap|training score|cross"),
      ],
      model:
        "I split the data before anything else, trained on one part and measured on the other. I look at recall and precision, not only accuracy, and compare with a simple baseline. A large gap between the two scores would mean it learnt by heart.",
    },
  ],
  [
    ["pandas", "numpy"],
    {
      text: "What did your data look like when you got it, and what did you do before using it?",
      points: [
        p("missing values", "missing|null|nan|empty|fill*|drop*"),
        p("types and repeats", "type*|duplicate*|date*|convert*|format"),
        p("strange values", "outlier*|negative|impossible|range|check*|wrong"),
        p("why you may do so", "because|reason|assum*|median|lose|bias*"),
      ],
      model:
        "Count the rows, look at types, missing values and duplicates. For each change say why: rows without a price dropped because there were few, ages filled with the median. And what that might bend.",
    },
  ],
  [
    ["cv2", "opencv-python"],
    {
      text: "Your project works on images. What is an image to your program, and when does it fail?",
      points: [
        p("a grid of numbers", "array|matrix|pixel*|number*|grid|channel*"),
        p("the steps before", "resize*|gray*|grey*|blur|normali*|threshold"),
        p("when it fails", "light*|dark|angle|blur*|background|fail*"),
      ],
      model:
        "A grid of numbers, three for each pixel, in the order blue, green, red. I shrink it and turn it grey before looking for anything. Poor light, an odd angle or a busy background make it fail.",
    },
  ],
  [
    ["socket.io", "ws", "websockets"],
    {
      text: "Why a live connection and not a request every few seconds?",
      points: [
        p("the server can speak first", "push|server send*|both|live|real time|instant"),
        p("fewer empty requests", "poll*|empty|waste*|request*|less"),
        p("what happens when it breaks", "reconnect*|disconnect*|lost|missed|scale"),
      ],
      model:
        "With an open connection the server can send at once, without the page asking again and again. When the line breaks the page must connect anew and fetch what it missed, and with several servers they need a shared channel.",
    },
  ],
  [
    ["tailwindcss", "bootstrap"],
    {
      text: "You used a ready style library. What did you gain, and how is the page on a small phone?",
      points: [
        p("quick and even looks", "quick*|fast|consistent|ready|same"),
        p("small screens", "responsive|breakpoint*|mobile|grid|phone|media"),
        p("what it costs", "class*|size|look* the same|unused|learn*|override*"),
      ],
      model:
        "Spacing and colours come from one set, so the pages match without much CSS. Layouts change at certain widths, which I tried on a narrow screen. The HTML gets long class lists, and pages can look like everybody else's.",
    },
  ],
];

type LineRule = {
  langs?: CodeLanguage[];
  test: RegExp;
  ask: string;
  points: WrittenPoint[];
  extra: string;
};
/** Lines worth asking about, the telling ones first. */
const LINES: LineRule[] = [
  {
    test: /useEffect\(/,
    ask: "When does this run, and what does the list at the end of it decide?",
    points: [
      p("after the component is shown", "after|render*|mount*|shown|first"),
      p("the list of dependencies", "depend*|array|list|change*|empty"),
      p("cleaning up", "clean*|return|unsubscribe|remove|stop|leak"),
    ],
    extra:
      "It runs after the component is drawn, and again when something in the list has changed; an empty list means once. What it starts, it should stop in the function it returns.",
  },
  {
    test: /useState\(/,
    ask: "Why must this be state and not a normal variable?",
    points: [
      p("a change draws the component again", "re-render*|render*|again|update*|screen|draw*"),
      p(
        "a variable would start anew each time",
        "reset|lost|each render|every time|start*|normal variable",
      ),
      p("it's changed through its function", "set*|setter|function|not directly"),
    ],
    extra:
      "Changing state draws the component again with the new value. A normal variable would be made anew on every drawing, and changing it would show nothing.",
  },
  {
    test: /\.(listen|run)\(.*(\d{4}|port|PORT)/,
    ask: "What does this line start, and what is the port?",
    points: [
      p("a server that waits", "server|wait*|listen*|request*|start*"),
      p("the port as a door", "port|door|number|process|address"),
      p("not fixed in production", "env*|environment|production|host*|config*"),
    ],
    extra:
      "The program now waits for requests. The port is the number under which this program is reached on the machine. Hosts choose it themselves, so it should come from the environment.",
  },
  {
    test: /SELECT\s.+FROM/i,
    ask: "What does this query give back, and what happens to it with a million rows?",
    points: [
      p("which rows and columns", "row*|column*|return*|all|only|where"),
      p("an index", "index*|scan|slow*"),
      p("fewer rows or pages", "limit|page*|filter*|less|only the"),
    ],
    extra:
      "Say in one sentence which rows it returns. With a million rows, the column in the WHERE needs an index, and the page should ask for a part with LIMIT.",
  },
  {
    test: /await\s|\.then\(/,
    ask: "Why does this line wait, and what happens if the answer never comes or is an error?",
    points: [
      p("the result arrives later", "later|network|database|promise|async*|time|wait*"),
      p("others may go on meanwhile", "block*|meanwhile|other*|event loop|go on|continue"),
      p("errors are caught", "try|catch|error*|reject*|fail*|timeout"),
    ],
    extra:
      "The result comes from the network or the disk, so the function pauses there while the program serves others. If it fails, the error lands in a try and catch; for no answer at all there should be a time limit.",
  },
  {
    test: /^\s*(\}\s*)?(catch|except)\b/,
    ask: "Which errors end up here, and what does the user see then?",
    points: [
      p("what can fail above", "network|input|file|database|parse*|invalid|when"),
      p("a message for the user", "message|user|show*|status|tell"),
      p("the error isn't swallowed", "log*|not hide|swallow*|again|record"),
    ],
    extra:
      "Name what can go wrong in the block above. The user should get a plain message, and the real error should be logged, not swallowed.",
  },
  {
    test: /req\.(body|params|query)|request\.(form|json|args)|input\(|scanf|cin\s*>>|nextInt|nextLine/,
    ask: "This comes from outside. What if somebody sends nothing, or something harmful?",
    points: [
      p("checking the input", "valid*|check*|empty|required|type*|length"),
      p("a clear refusal", "400|error|message|reject*|again|refuse*"),
      p("no trust in users", "trust|inject*|harm*|malicious|escape*|attack*|sanitiz*"),
    ],
    extra:
      "Check that it's there, has the right type and a sensible size before using it, and answer with a clear message if not. Never put it straight into a query or a page.",
  },
  {
    test: /malloc|new\s+\w+\[|calloc/,
    ask: "Who gives this memory back, and what if there is none?",
    points: [
      p("freeing it once", "free|delete|once|destructor|release*"),
      p("a leak otherwise", "leak*|grow*|lost"),
      p("checking the result", "null|check*|fail*|bad_alloc|exception"),
    ],
    extra:
      "Every malloc needs one free, and every new[] one delete[]. Without it the memory leaks. malloc gives NULL when there is none, so that's checked before use.",
  },
  {
    test: /^\s*(for|while)\b/,
    ask: "What does this loop do, how often does it run, and when does it stop?",
    points: [
      p("what happens in each round", "each|every|round|item|goes through|repeat*"),
      p("how many rounds", "n|times|length|size|number of|o("),
      p("the end", "stop*|end*|until|condition|last|false"),
    ],
    extra:
      "Say what one round does, how many rounds there are for n items, and what makes it stop.",
  },
  {
    test: /^\s*(return\b.*)?.*\.(map|filter|reduce)\(/,
    ask: "What goes into this line and what comes out? Write it as a loop in your words.",
    points: [
      p("a list goes in", "list|array|each|item*|every"),
      p("a new list or value comes out", "new|result|returns|gives|out"),
      p("as a loop", "loop|for|empty list|push*|append*|add*"),
    ],
    extra:
      "A list goes in and a new one (or one value) comes out; the old list stays as it was. As a loop: start with an empty result, go over the items, add what fits.",
  },
  {
    test: /^\s*(def|class|function|public|private|export|const\s+\w+\s*=\s*(async\s*)?\()/,
    ask: "What is this part's job, what does it need, and who calls it?",
    points: [
      p("its one job", "job|does|calculat*|creates|get*|show*|handle*|returns|check*"),
      p("what goes in and out", "takes|parameter*|input|argument*|returns|gives|output"),
      p("where it's used", "called|used|when|from|by"),
    ],
    extra:
      "One sentence for its job, what it takes and gives back, and the place it's called from.",
  },
  {
    test: /^\s*(if|elif|else if)\b/,
    ask: "Which case does this line guard against? What would happen without it?",
    points: [
      p("the case", "if|when|empty|null|wrong|case|only"),
      p("what goes wrong otherwise", "otherwise|without|crash*|error|wrong|break*"),
    ],
    extra: "Name the case in plain words, and what the user would see if the check were missing.",
  },
];

const pick = (seed: number, size: number) => (size ? Math.abs(seed) % size : 0);
/** A steady number from a text, so the same project gets the same viva unless `turn` changes. */
function seedOf(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 1;
}

const isSource = (path: string) =>
  !/(^|\/)(package-lock|yarn\.lock|pnpm-lock|\.eslintrc|tsconfig|vite\.config)/.test(path) &&
  !/\.(min\.js|map|lock)$/.test(path) &&
  !["json", "yaml", "markdown", "text", "shell"].includes(codeLanguage(path));

/** The names of the libraries a project uses, from its manifest and its imports. */
export function librariesOf(files: Record<string, string>): Set<string> {
  const names = new Set<string>();
  for (const [path, text] of Object.entries(files)) {
    if (/(^|\/)package\.json$/.test(path)) {
      try {
        const parsed = JSON.parse(text) as Record<string, Record<string, string> | undefined>;
        for (const name of [
          ...Object.keys(parsed.dependencies ?? {}),
          ...Object.keys(parsed.devDependencies ?? {}),
        ])
          names.add(name.toLowerCase());
      } catch {
        // Not valid JSON: the imports still tell.
      }
    } else if (/requirements.*\.txt$|pyproject\.toml$/.test(path)) {
      for (const line of text.split("\n")) {
        const name = /^\s*"?([A-Za-z][\w.-]*)/.exec(line)?.[1];
        if (name) names.add(name.toLowerCase());
      }
    } else if (codeLanguage(path) === "python") {
      for (const found of text.matchAll(/^\s*(?:from|import)\s+([\w]+)/gm))
        names.add((found[1] ?? "").toLowerCase());
    } else if (/\.(m?[jt]sx?|cjs|vue|svelte)$/.test(path)) {
      for (const found of text.matchAll(/(?:from\s+|require\(\s*)["']([^."'][^"']*)["']/g))
        names.add((found[1] ?? "").toLowerCase());
    }
  }
  return names;
}

/** The languages of a project, the one with the most lines first. */
export function languagesOf(
  files: Record<string, string>,
): { language: CodeLanguage; lines: number }[] {
  const count = new Map<CodeLanguage, number>();
  for (const [path, text] of Object.entries(files))
    if (isSource(path)) {
      const language = codeLanguage(path);
      count.set(language, (count.get(language) ?? 0) + text.split("\n").length);
    }
  return [...count]
    .map(([language, lines]) => ({ language, lines }))
    .sort((a, b) => b.lines - a.lines);
}

/** Questions on this project, in the order an examiner goes: what, why, how, what if. */
export function projectViva(
  files: Record<string, string>,
  { count = 10, turn = 0 }: { count?: number; turn?: number } = {},
): VivaQuestion[] {
  const paths = Object.keys(files).filter(isSource);
  const seed = seedOf(paths.join("|")) + turn * 7919;
  const uses = librariesOf(files);
  const lower = Object.keys(files).map((path) => path.toLowerCase());
  const all = Object.values(files).join("\n");
  const overview: VivaQuestion[] = [
    {
      part: "Overview",
      text: "In one minute: what does your project do, who is it for, and what problem did they have before?",
      points: [
        p("what it does", "it|app|site|tool|project|lets|helps|shows|system"),
        p("for whom", "student*|user*|people|teacher*|shop*|customer*|for"),
        p("the problem before", "problem|before|hard|manual*|time|difficult|without|paper"),
      ],
      model:
        "One sentence for what it does, one for the people who use it, and one for what they did before. No list of technologies yet.",
    },
  ];
  const choices: VivaQuestion[] = [];
  const language = languagesOf(files).find((entry) => LANGUAGES[entry.language]);
  const why = language && LANGUAGES[language.language];
  if (why) choices.push({ part: "Choices", ...why });
  for (const [names, entry] of TOOLS)
    if (names.some((name) => uses.has(name))) choices.push({ part: "Choices", ...entry });

  const code: VivaQuestion[] = [];
  const asked = new Set<string>();
  LINES.forEach((rule, r) => {
    const found: { file: string; line: number; text: string }[] = [];
    for (const file of paths) {
      if (["html", "css"].includes(codeLanguage(file))) continue;
      (files[file] ?? "").split("\n").forEach((text, i) => {
        if (
          text.length < 160 &&
          text.trim().length > 7 &&
          rule.test.test(text) &&
          !/^\s*(\/\/|#|\*)/.test(text)
        )
          found.push({ file, line: i + 1, text: text.trim() });
      });
    }
    const fresh = found.filter((entry) => !asked.has(`${entry.file}:${entry.line}`));
    const chosen = fresh[pick(seed + r * 31, fresh.length)];
    if (!chosen) return;
    asked.add(`${chosen.file}:${chosen.line}`);
    const says = explainLine(chosen.text, codeLanguage(chosen.file));
    code.push({
      part: "Your code",
      text: `Look at line ${chosen.line} of ${chosen.file}. ${rule.ask}`,
      points: rule.points,
      model: [says, rule.extra].filter(Boolean).join(" "),
      code: chosen,
    });
  });

  const safety: VivaQuestion[] = [];
  if (/password|passwd|pwd/i.test(all))
    safety.push({
      part: "Data and safety",
      text: "Your project handles passwords. Where are they kept, and in what form?",
      points: [
        p("hashed, never plain", "hash*|bcrypt|argon*|not plain|never"),
        p("checked on the server", "server|compare*|login"),
        p("not in the code or in logs", "log*|git|code|env*|secret*"),
      ],
      model:
        "Only as a slow, salted hash in the database. At login the server hashes what was typed and compares. Passwords never go into logs, the code or an address.",
    });
  if (lower.some((path) => /\.env|config/.test(path)) || /api[_-]?key|secret/i.test(all))
    safety.push({
      part: "Data and safety",
      text: "Where do your keys and secrets live, and what would you do if one had been pushed to GitHub?",
      points: [
        p("in the environment, not in the code", "env*|environment|not in|server|config*"),
        p("left out of Git", "gitignore|git|ignored|not commit*"),
        p("a leaked key is replaced", "revoke*|rotate*|new key|replace*|change*|delete*"),
      ],
      model:
        "In environment variables on the server, with the .env file named in .gitignore. A key that was pushed is known to others even after deleting the commit, so it's revoked and replaced.",
    });
  safety.push({
    part: "Data and safety",
    text: "Which data does your project keep, and what would be lost if the machine died now?",
    points: [
      p("what is kept and where", "database|file|memory|stored|table*|local"),
      p("what would be lost", "lost|lose|gone|everything|nothing"),
      p("a backup", "backup*|copy|copies|export*|cloud|git"),
    ],
    model:
      "Name the records and the place: memory, a file, a database. What's only in memory is gone at once. A daily copy in another place, and a restore that was tried, limits the loss.",
  });

  const hasTests = lower.some((path) => /(\.test\.|\.spec\.|(^|\/)tests?\/|test_)/.test(path));
  const growth: VivaQuestion[] = [
    {
      part: "Testing and growth",
      text: hasTests
        ? "You have tests. Which part do they protect, and what don't they cover?"
        : "There are no tests in the project. Which part would you test first, and with which inputs?",
      points: [
        p(
          "one part and why it matters",
          "because|login|payment*|calculat*|important|function|part",
        ),
        p("inputs with expected results", "input*|expect*|empty|wrong|normal|edge|case*"),
        p("what is left out", "not|page|by hand|manual*|network|cover*"),
      ],
      model:
        "Begin where a mistake costs most and the result is easy to check, such as a calculation. A normal input, an empty one and a wrong one, each with the result written down before.",
    },
    {
      part: "Testing and growth",
      text: "If a thousand people used it at once, what would break first, and how would you find out?",
      points: [
        p("the weak part", "database|server|memory|query|file|api|connection*"),
        p("measuring", "measure*|load|test|log*|monitor*|time"),
        p("the first improvement", "index|cache|queue|limit*|server*|page*"),
      ],
      model:
        "Usually the one thing everybody shares: the database, or a file. A load test with a hundred pretend users shows it. An index, a cache or fewer rows per page comes before more machines.",
    },
    {
      part: "Testing and growth",
      text: "What was the hardest mistake to find while you built this, and how did you find it?",
      points: [
        p("what was seen", "when|error|wrong|crash*|blank|sometimes"),
        p("how you narrowed it down", "print*|log*|debug*|remove*|one by one|line|half"),
        p("the cause and the fix", "because|cause|fix*|turned out|changed"),
      ],
      model:
        "The symptom, how you made it happen again, how you cut the search in half until one line was left, the cause, and what keeps it away now.",
    },
    {
      part: "Testing and growth",
      text: "Which part did you not write yourself, and can you explain it?",
      points: [
        p("an honest answer", "librar*|copied|ai|tutorial|friend|documentation|template|stack"),
        p("what it does", "does|works|because|takes|returns|it"),
        p("what you checked or changed", "changed|check*|test*|understood|adapted|read"),
      ],
      model:
        "Say it plainly: this part came from a tutorial or a tool. Then explain what it does, line by line where it matters, and what you changed for your project.",
    },
  ];

  const classes = paths.flatMap((path) => outlineOf(files[path] ?? "", codeLanguage(path)));
  if (classes.length > 3)
    overview.push({
      part: "Overview",
      text: `Your project has parts such as ${classes
        .slice(0, 3)
        .map((entry) => entry.name)
        .join(", ")}. How is the work divided, and in which order do they come into play?`,
      points: [
        p("the parts and their jobs", "each|part*|file*|class*|function*|handles|does"),
        p("the order from start to result", "first|then|after|calls|start*|finally"),
      ],
      model:
        "Follow one action from the user to the result and name each part as it takes over: who gets the input, who decides, who stores, who shows.",
    });

  // One round of each kind in turn, so a short viva still touches everything.
  const want: VivaQuestion[] = [...overview.slice(0, 1)];
  const queues = [choices, code, safety, code, growth, choices, code, overview.slice(1)].map(
    (list) => list,
  );
  const used = new Set(want.map((entry) => entry.text));
  for (let round = 0; round < 12 && want.length < count; round += 1)
    for (const list of queues) {
      if (want.length >= count) break;
      const left = list.filter((entry) => !used.has(entry.text));
      const next = list === choices ? left[0] : left[pick(seed + round * 13, left.length)];
      if (!next) continue;
      used.add(next.text);
      want.push(next);
    }
  const ORDER: VivaQuestion["part"][] = [
    "Overview",
    "Choices",
    "Your code",
    "Data and safety",
    "Testing and growth",
  ];
  return want.sort((a, b) => ORDER.indexOf(a.part) - ORDER.indexOf(b.part));
}

/** One line on a project, for its card. */
export function projectLine(files: Record<string, string>): string {
  const languages = languagesOf(files).slice(0, 3);
  const total = languagesOf(files).reduce((sum, entry) => sum + entry.lines, 0);
  return `${Object.keys(files).length} files, about ${total} lines${languages.length ? `, in ${languages.map((entry) => LANGUAGE_NAME[entry.language]).join(", ")}` : ""}`;
}
