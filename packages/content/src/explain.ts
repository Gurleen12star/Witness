/**
 * One-line meanings for the editor's "Explain this" hovers: what a tag, attribute, property or
 * keyword is for, never how to finish the student's task.
 */
export const EXPLAIN: Record<
  "html" | "css" | "javascript" | "git" | "python" | "sql" | "java" | "c" | "csharp" | "go",
  Record<string, string>
> = {
  html: {
    "!doctype": "Tells the browser this is a modern HTML page. Always the first line.",
    html: "The root element: everything on the page goes inside it. Set lang for the language.",
    head: "Information about the page that isn't shown: title, character set, links to CSS.",
    body: "Everything the visitor sees goes in here.",
    title: "The text on the browser tab and in search results.",
    meta: "Information about the page, such as the character set or the viewport for phones.",
    h1: "The page's main heading. Use one per page.",
    h2: "A section heading, one level below h1.",
    h3: "A heading for part of a section, one level below h2.",
    p: "A paragraph of text.",
    strong: "Marks text as important; shown bold.",
    em: "Marks stress, the word you'd say louder; shown italic.",
    br: "A line break inside text, such as an address. No closing tag.",
    blockquote: "A quotation from somewhere else.",
    a: "A link. href says where it goes; the content is what people click.",
    img: "An image. src is the file; alt describes it in words. No closing tag.",
    figure: "Groups an image (or code, or a chart) with its caption.",
    figcaption: "The caption of a figure.",
    ul: "An unordered list: bullets, when order doesn't matter.",
    ol: "An ordered list: numbers, when order matters.",
    li: "One item in a list.",
    table: "Data in rows and columns. Never for page layout.",
    caption: "The title of a table, read out by screen readers.",
    thead: "The header rows of a table.",
    tbody: "The data rows of a table.",
    tr: "A table row.",
    th: "A header cell. scope says whether it heads a column or a row.",
    td: "A data cell.",
    form: "Collects input. action is where it's sent; method is how.",
    label: "Names a field. Its for must match the field's id.",
    input: "A field. type sets the kind: text, email, password, number, date and more.",
    button: 'A button. In a form, type="submit" sends it.',
    select: "A dropdown list of options.",
    option: "One choice in a select.",
    textarea: "A text box for several lines.",
    fieldset: "Groups related fields; its legend is the group's question.",
    legend: "The question or title of a fieldset.",
    nav: "A block of navigation links.",
    section: "A themed part of a page, usually with its own heading.",
    href: "The address a link goes to.",
    src: "The file an image, script or media element loads.",
    alt: "Describes an image in words for screen readers and when it fails to load.",
    lang: "The language of the page, such as en or hi.",
    id: "A name unique on the page: links can jump to it and labels can point at it.",
    for: "On a label: the id of the field it names.",
    required: "The form won't send until this field is filled in.",
    type: "The kind of field or button.",
    name: "What the server receives this field's value as.",
  },
  css: {
    color: "The colour of the text.",
    "background-color": "The colour behind an element.",
    "font-size": "How big the text is.",
    margin: "Space outside an element's border.",
    padding: "Space inside an element's border, around its content.",
    border: "A line around an element.",
    display: "How an element takes up space: block, inline, flex, grid or none.",
    width: "How wide an element is.",
    "max-width": "The widest an element may grow: it can shrink below this on small screens.",
    "font-family": "The typeface, with fallbacks: the browser uses the first one it has.",
    "font-weight": "How bold the text is: normal is 400, bold is 700.",
    "line-height": "The space between lines of text. About 1.5 reads comfortably.",
    "text-align": "Lines text up left, right or center inside its box.",
    "box-sizing": "border-box makes width include padding and border.",
    position: "How a box is placed: static, relative, absolute, fixed or sticky.",
    "inline-block": "Sits in a line of text, but takes width, height and padding like a box.",
    rem: "A size relative to the reader's normal text size: 2rem is twice as big.",
  },
  git: {
    git: "The tool that saves snapshots of your project, called commits.",
    init: "git init starts a repository: Git begins watching this folder.",
    status: "git status says what's changed, what's staged and what Git isn't tracking yet.",
    add: "git add stages a change: it picks what goes into the next commit.",
    commit: 'A snapshot of the staged files with a message. git commit -m "message" makes one.',
    branch: "A line of commits. Make one to try things without touching main.",
    switch: "git switch moves you to another branch; your files change to match it.",
    push: "git push sends your commits to the remote repository, such as GitHub.",
    remote: "Another copy of the repository, usually on GitHub, named origin.",
    staging: "The staging area holds the changes picked for the next commit.",
    restore: "git restore throws away a file's changes since it was staged.",
  },
  javascript: {
    console: "The developer console. console.log prints a value there.",
    log: "Prints values to the console, one line per call.",
    let: "Creates a variable whose value can change.",
    const: "Creates a variable whose value never changes.",
    function: "Defines a named piece of code that can take values and return one.",
    return: "Ends the function and gives a value back to whoever called it.",
    if: "Runs the block only when the condition is true.",
    else: "Runs when the if's condition is false.",
    Math: "Built-in maths: Math.round, Math.max, Math.floor and more.",
    round: "Math.round rounds to the nearest whole number.",
    true: "The boolean value yes.",
    false: "The boolean value no.",
    for: "A loop that counts: a start, a condition checked each round, and a step.",
    while: "A loop that repeats while its condition is true.",
    break: "Leaves the loop at once.",
    floor: "Math.floor drops the decimals: Math.floor(7.9) is 7.",
    var: "The old way to make a variable. Prefer let or const: var ignores blocks.",
    of: "for (const item of list) visits each item of a list in turn.",
    in: "for (const key in object) visits each key of an object.",
    async: "Marks a function that waits for slow work, such as a network call, with await.",
    await: "Pauses this async function until the promise settles, then gives its value.",
    fetch: "Asks a server for something over the network and returns a promise.",
    try: "Runs code that might fail; if it throws, the catch block runs instead.",
    catch: "Handles the error thrown inside try, so the program keeps going.",
    throw: "Stops with an error that a catch can handle.",
    class: "A blueprint for objects with the same fields and methods.",
    new: "Makes a new object from a class or constructor.",
    this: "The object the current method was called on.",
    import: "Brings in code another file or package exports.",
    export: "Lets other files import this value, function or class.",
    default: "The one main thing a file exports, imported without braces.",
    typeof: "Gives the type of a value as text, such as 'number' or 'string'.",
    null: "A value that means 'nothing here', set on purpose.",
    undefined: "What a variable holds before it's given a value.",
    map: "list.map(fn) makes a new list with fn applied to each item.",
    filter: "list.filter(fn) keeps only the items for which fn returns true.",
    reduce: "list.reduce(fn, start) folds a list into one value, such as a total.",
    length: "How many items a list has, or characters a string has.",
    push: "list.push(x) adds x to the end of the list.",
    document: "The page itself, as objects your script can read and change.",
    querySelector: "Finds the first element that matches a CSS selector.",
    addEventListener: "Runs a function when something happens, such as a click.",
    JSON: "Turns objects into text (stringify) and text back into objects (parse).",
    require: "Node's older way to bring in another file or package.",
    module: "In Node, module.exports is what this file gives to require.",
    switch: "Picks one of several blocks by comparing a value with each case.",
    continue: "Skips the rest of this round of the loop and starts the next.",
    forEach: "Runs a function once for each item of an array, in order. Returns nothing.",
    find: "Gives the first item for which the function returns true, or undefined.",
    includes: "True when the array or text contains the value.",
    slice: "A copy of part of an array or text, from a start index up to (not including) an end.",
    splice: "Removes or inserts items in an array, changing it in place.",
    sort: "Sorts the array in place. Pass (a, b) => a - b to sort numbers correctly.",
    join: "Joins an array's items into one text, with the separator you give.",
    split: "Splits text into an array at each separator.",
    trim: "The text without spaces at the start and end.",
    keys: "Object.keys gives an array of an object's property names.",
    values: "Object.values gives an array of an object's values.",
    entries: "Object.entries gives [name, value] pairs, handy in for...of loops.",
    parseInt: 'Reads a whole number from text, such as parseInt("42") giving 42.',
    Number: "Turns a value into a number; NaN when it can't.",
    String: "Turns a value into text.",
    Array: "Built-in lists. Array.isArray tells whether a value is one.",
    Object: "Built-in helpers for objects: keys, values, entries and assign.",
    Promise: "A value that arrives later. Wait for it with await or .then.",
    then: "Runs a function when a promise finishes, with its result.",
    setTimeout: "Runs a function once, after a delay in milliseconds.",
    setInterval: "Runs a function again and again, every so many milliseconds.",
    localStorage: "Small storage in the browser that stays after a reload.",
    innerHTML: "The HTML inside an element. Setting it replaces the contents.",
    textContent: "The text inside an element, with no HTML. Safer than innerHTML.",
    getElementById: "Finds the one element with that id, or null.",
    value: "What's typed or chosen in an input, select or textarea.",
    preventDefault: "Stops the browser's own action, such as a form reloading the page.",
    event: "The details of what happened: which key, which element, where.",
    target: "The element an event happened on.",
    useState:
      "A React hook: a value the component remembers, and a function to change it. Changing it redraws the component.",
    useEffect:
      "A React hook: runs code after the component draws, such as fetching data. Its list says when to run again.",
    useRef:
      "A React hook: a box whose .current survives redraws without causing one. Often holds a DOM element.",
    ref: "A reference to a DOM element or a value kept between renders. Read it with ref.current.",
    useMemo: "A React hook: remembers a calculated value until its inputs change.",
    useContext:
      "A React hook: reads a value shared by a Provider higher up, without passing props.",
    props: "The inputs a component receives from its parent, read like an object.",
    className: "In JSX, the class attribute (class is a reserved word in JavaScript).",
    onClick: "In JSX, the function to run when the element is clicked.",
    onChange: "In JSX, the function to run when an input's value changes.",
    key: "In a React list, a stable id for each item, so React can track it between renders.",
    children: "What's written between a component's opening and closing tags.",
    useNavigate: "React Router: a function that moves to another page in the app.",
    app: "In Express, the app: add routes to it, then start it with listen.",
    req: "In Express, the request: its params, query, body and headers.",
    res: "In Express, the response: send, json and status reply to the browser.",
    send: "Sends a reply to the browser and ends the response.",
    json: "Sends a value as JSON. JSON.parse and JSON.stringify read and write it.",
    status: "Sets the HTTP status code, such as 404 for not found.",
    params: "The parts of a URL path named in the route, such as :id.",
    body: "The data a client sent, such as a submitted form. Needs express.json() to be read.",
    query: "The values after ? in the URL, such as ?page=2.",
    next: "In Express middleware, passes the request on to the next handler.",
    Router: "In Express, a small group of routes you mount under one path.",
  },
  python: {
    def: "Defines a function: a name, its inputs in brackets, then an indented body.",
    return: "Ends the function and gives a value back to the caller.",
    print: "Shows values in the output, one line per call.",
    if: "Runs the indented block only when the condition is true.",
    elif: "Short for 'else if': checked when the conditions above were false.",
    else: "Runs when none of the conditions above were true.",
    for: "Repeats the block once for each item: for item in items.",
    while: "Repeats the block while its condition stays true.",
    in: "Checks membership, or walks each item in a for loop.",
    range: "range(n) gives 0, 1, ... up to n - 1, for counting loops.",
    len: "How many items a list, string or dict has.",
    import: "Brings in a module, such as math or numpy, to use its tools.",
    from: "Imports only the named parts of a module.",
    as: "Gives an import or a with-value a shorter name.",
    class: "A blueprint for objects with the same attributes and methods.",
    self: "The object a method was called on; always a method's first input.",
    lambda: "A tiny one-line function without a name.",
    none: "Python's 'nothing here' value. A function with no return gives None.",
    true: "The boolean value yes.",
    false: "The boolean value no.",
    and: "True only when both sides are true.",
    or: "True when either side is true.",
    not: "Flips True and False.",
    list: "An ordered, changeable collection: [1, 2, 3].",
    dict: "Pairs of keys and values: {'name': 'Asha'}.",
    append: "list.append(x) adds x to the end of the list.",
    with: "Opens something, such as a file, and closes it for you after the block.",
    try: "Runs code that might fail; except handles the error.",
    except: "Handles an error raised in the try block.",
    sum: "Adds up every number in a list.",
    zip: "Pairs up items from two lists, side by side.",
    enumerate: "Gives each item with its position: for i, item in enumerate(items).",
    np: "numpy, the library for fast maths on arrays of numbers.",
    numpy: "The library for fast maths on whole arrays of numbers at once.",
    dot: "The dot product: multiply matching items and add them up.",
    sqrt: "The square root.",
    pd: "pandas, the library for tables of data (DataFrames).",
  },
  sql: {
    select: "Says which columns to show. * means all of them.",
    from: "Says which table the rows come from.",
    where: "Keeps only the rows that match the condition.",
    join: "Combines rows from two tables where the ON condition matches.",
    on: "The condition that pairs rows in a JOIN.",
    group: "GROUP BY puts rows with the same value together, for COUNT or SUM.",
    order: "ORDER BY sorts the result; add DESC for largest first.",
    by: "Goes with GROUP or ORDER: which column to group or sort by.",
    count: "Counts rows, or non-empty values in a column.",
    sum: "Adds up a column's values.",
    avg: "The average of a column's values.",
    having: "Like WHERE, but for groups after GROUP BY.",
    limit: "Shows at most this many rows.",
    insert: "Adds new rows to a table.",
    update: "Changes values in rows that already exist.",
    delete: "Removes rows. Without WHERE it removes every row.",
    create: "Makes a new table, index or view.",
    distinct: "Removes repeated rows from the result.",
    as: "Gives a column or table a short name in this query.",
    left: "LEFT JOIN keeps every row from the left table, matched or not.",
    null: "A missing value. Test it with IS NULL, never = NULL.",
  },
  java: {
    public: "Visible to code anywhere. Classes and methods often start with it.",
    private: "Visible only inside this class.",
    static: "Belongs to the class itself, not to one object. main is static.",
    void: "The method returns nothing.",
    class: "A blueprint for objects. In Java every line of code lives in a class.",
    String: "Text. Compare two Strings with .equals, not ==.",
    int: "A whole number, from about −2 billion to 2 billion.",
    long: "A whole number for big values, up to about 9 × 10¹⁸.",
    double: "A number with a decimal point.",
    boolean: "true or false.",
    char: "One character, in single quotes.",
    new: "Makes a new object from a class.",
    System: "Java's link to the outside: System.out prints, System.in reads.",
    out: "System.out: the console to print to.",
    println: "Prints a value and moves to a new line.",
    print: "Prints a value without a new line.",
    Scanner: "Reads input, such as numbers typed by the user or given by the judge.",
    ArrayList: "A list that grows as you add to it.",
    HashMap: "Pairs of keys and values, found quickly by key.",
    extends: "This class builds on another and gets its methods.",
    implements: "This class promises to have the methods an interface lists.",
    interface: "A list of methods a class must have.",
    final: "Can't be changed after it's set.",
    this: "The object the method was called on.",
    throws: "Says the method may throw these exceptions.",
    try: "Runs code that might fail; catch handles the failure.",
    catch: "Handles an exception thrown in the try block.",
    return: "Ends the method and gives a value back.",
    for: "Repeats a block: start; condition; step.",
    while: "Repeats a block while the condition is true.",
    if: "Runs the block only when the condition is true.",
    else: "Runs when the if's condition is false.",
    length: "How many items an array holds (for a String, call length()).",
    main: "Where the program starts.",
    import: "Brings in classes from a package, such as java.util.Scanner.",
  },
  c: {
    include: "Pastes in a header file, such as <iostream> or <stdio.h>, before compiling.",
    iostream: "C++'s input and output: cout and cin.",
    cout: "C++'s console output. Send values to it with <<.",
    cin: "C++'s console input. Read values from it with >>.",
    endl: 'Ends the line and flushes the output. "\\n" is faster.',
    std: "The standard library's namespace: std::cout, std::vector.",
    namespace: "A named group of names. using namespace std; lets you drop std::.",
    using: "Brings names into scope, such as using namespace std;.",
    int: "A whole number.",
    long: "A bigger whole number. long long holds up to about 9 × 10¹⁸.",
    double: "A number with a decimal point.",
    char: "One character.",
    bool: "true or false.",
    main: "Where the program starts. Returning 0 means it finished fine.",
    printf: "C's formatted print: %d for whole numbers, %s for text, %f for decimals.",
    scanf: "C's formatted read. Pass the address of the variable, such as &n.",
    vector: "C++'s list that grows: push_back adds to the end.",
    push_back: "Adds an item to the end of a vector.",
    size: "How many items the container holds.",
    sizeof: "How many bytes a type or value takes.",
    struct: "A type that groups several values under one name.",
    nullptr: "A pointer that points at nothing.",
    return: "Ends the function and gives a value back.",
    for: "Repeats a block: start; condition; step.",
    while: "Repeats a block while the condition is true.",
    if: "Runs the block only when the condition is true.",
    else: "Runs when the if's condition is false.",
    auto: "Lets the compiler work out the type from the value.",
    const: "Can't be changed after it's set.",
    string: "C++ text (std::string).",
  },
  csharp: {
    using: "Brings in a namespace, such as using System;.",
    Console: "The console: Console.WriteLine prints, Console.ReadLine reads.",
    WriteLine: "Prints a value and moves to a new line.",
    ReadLine: "Reads one line the user typed, as text.",
    namespace: "A named group of classes.",
    class: "A blueprint for objects.",
    static: "Belongs to the class, not to one object.",
    void: "The method returns nothing.",
    var: "Lets the compiler work out the type from the value.",
    List: "A list that grows as you add to it.",
    foreach: "Runs the block once for each item of a collection.",
    string: "Text.",
    int: "A whole number.",
    new: "Makes a new object.",
    public: "Visible to code anywhere.",
    return: "Ends the method and gives a value back.",
    Main: "Where the program starts.",
  },
  go: {
    package: "Says which package this file belongs to. package main is a program.",
    import: "Brings in packages, such as fmt.",
    func: "Defines a function. func main is where the program starts.",
    fmt: "Go's formatting package: Println, Printf, Sprintf.",
    Println: "Prints values with spaces between and a new line at the end.",
    Printf: "Formatted print: %d whole numbers, %s text, %v any value.",
    var: "Declares a variable with a type.",
    range: "Loops over a slice, map or string, giving index and value.",
    make: "Makes a slice, map or channel ready to use.",
    append: "Adds items to a slice and returns the new slice.",
    len: "How many items, or bytes in a string.",
    defer: "Runs a call when the surrounding function ends.",
    go: "Starts a function running alongside the rest (a goroutine).",
    chan: "A channel: goroutines send and receive values on it.",
    struct: "A type that groups named fields.",
    nil: "No value: an empty pointer, slice, map or error.",
    err: "By convention, the error a function returned. Check if err != nil.",
    return: "Ends the function and gives values back.",
    for: "Go's only loop: for i := 0; i < n; i++ or for condition.",
    if: "Runs the block only when the condition is true.",
  },
};

/**
 * Lines that every file of a kind starts with, explained as a whole. Matched before single
 * words, so clicking anywhere on the line explains it.
 */
export const BOILERPLATE: { pattern: RegExp; title: string; meaning: string }[] = [
  {
    pattern: /<!doctype html>/i,
    title: "<!DOCTYPE html>",
    meaning: "Tells the browser this is a modern HTML page. It is always the very first line.",
  },
  {
    pattern: /<meta\s+charset/i,
    title: "<meta charset>",
    meaning: "Says which character set the page uses. UTF-8 covers every language, Hindi included.",
  },
  {
    pattern: /<meta\s+name="viewport"/i,
    title: "The viewport line",
    meaning: "Makes phones show the page at its real width instead of zooming out.",
  },
  {
    pattern: /<html\s+lang=/i,
    title: "<html lang>",
    meaning:
      "The page's language, so screen readers pronounce it right and browsers can translate.",
  },
  {
    pattern: /if\s+__name__\s*==\s*["']__main__["']/,
    title: 'if __name__ == "__main__":',
    meaning:
      "Runs the block only when this file is run directly, not when another file imports it.",
  },
  {
    pattern: /^\s*["']use strict["']/,
    title: '"use strict"',
    meaning: "Turns on JavaScript's strict mode, which turns silent mistakes into errors.",
  },
  {
    pattern: /module\.exports\s*=/,
    title: "module.exports",
    meaning: "What this Node file hands to any file that requires it.",
  },
  {
    pattern: /express\(\)/,
    title: "express()",
    meaning: "Makes an Express app: the object you add routes to and start with listen.",
  },
  {
    pattern: /\.listen\(/,
    title: "listen",
    meaning: "Starts the server on a port, so the browser can reach it at localhost:port.",
  },
  {
    pattern: /export\s+default\s+function/,
    title: "export default function",
    meaning: "The file's main component or function, imported without braces.",
  },
  {
    pattern: /public\s+static\s+void\s+main/,
    title: "public static void main",
    meaning: "Where a Java program starts. The JVM calls main first.",
  },
  {
    pattern: /^\s*package\s+main/,
    title: "package main",
    meaning: "Marks a Go file as a program to run, not a library. func main is where it starts.",
  },
  {
    pattern: /^\s*import\s+numpy\s+as\s+np/,
    title: "import numpy as np",
    meaning: "Brings in numpy under the short name np, as every data scientist writes it.",
  },
];

const DICTIONARY_FOR: Record<string, keyof typeof EXPLAIN> = {
  html: "html",
  css: "css",
  javascript: "javascript",
  typescript: "javascript",
  javascriptreact: "javascript",
  typescriptreact: "javascript",
  python: "python",
  sql: "sql",
  mysql: "sql",
  pgsql: "sql",
  java: "java",
  c: "c",
  cpp: "c",
  csharp: "csharp",
  go: "go",
};

/**
 * What a click on a line means: the line's boilerplate if it is one, otherwise the word clicked
 * in the file's language. Null when there is nothing to say.
 */
export function explainAt(
  language: string,
  line: string,
  word: string | null,
): { title: string; meaning: string } | null {
  const plate = BOILERPLATE.find((entry) => entry.pattern.test(line));
  if (plate) return { title: plate.title, meaning: plate.meaning };
  if (!word) return null;
  const dictionary = DICTIONARY_FOR[language];
  if (!dictionary) return null;
  let key = word.toLowerCase();
  if (dictionary === "html" && /<!\s*doctype/i.test(line)) key = "!doctype";
  const words = EXPLAIN[dictionary];
  const meaning = words[key] ?? words[word];
  return meaning ? { title: word, meaning } : null;
}

export type WordMeaning = {
  title: string;
  meaning: string;
  /** A keyword or built-in; a name the student made; or a whole boilerplate line. */
  kind: "keyword" | "yours" | "line";
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * What a word under the pointer means, for the hover card. Keywords and built-ins first, then a
 * name the student made (where it was made, and as what), then the line's boilerplate.
 */
export function explainWord(
  language: string,
  code: string,
  lineNumber: number,
  word: string | null,
): WordMeaning | null {
  const lines = code.split(/\r?\n/);
  const line = lines[lineNumber - 1] ?? "";
  if (word && /^[A-Za-z_$][\w$]*$/.test(word)) {
    const dictionary = DICTIONARY_FOR[language];
    if (dictionary) {
      const words = EXPLAIN[dictionary];
      const meaning = words[word] ?? words[word.toLowerCase()];
      if (meaning) return { title: word, meaning, kind: "keyword" };
    }
    const name = escape(word);
    const declaration = new RegExp(
      `(?:^|[^\\w$.])(?:(const|let|var|val|auto|int|long|double|float|char|bool|boolean|String|string)\\s+(?:\\*\\s*)?${name}\\b|(function|def|func|class|struct|interface)\\s+${name}\\b|${name}\\s*(?::=|=(?![=>])))`,
    );
    for (let index = 0; index < lines.length; index += 1) {
      const text = lines[index] ?? "";
      const found = declaration.exec(text);
      if (!found) continue;
      const shown = text.trim().slice(0, 70);
      const keyword = found[2];
      const what =
        keyword === "class" || keyword === "struct" || keyword === "interface"
          ? `A ${keyword} you defined`
          : keyword ||
              new RegExp(`${name}\\s*=\\s*(?:async\\s*)?(?:\\([^)]*\\)|\\w+)\\s*=>`).test(text)
            ? "A function you wrote"
            : "A variable you made";
      return {
        title: word,
        meaning:
          index + 1 === lineNumber
            ? `${what} here, on line ${index + 1}.`
            : `${what} on line ${index + 1}: ${shown}`,
        kind: "yours",
      };
    }
  }
  const plate = BOILERPLATE.find((entry) => entry.pattern.test(line));
  if (plate) return { title: plate.title, meaning: plate.meaning, kind: "line" };
  return null;
}
