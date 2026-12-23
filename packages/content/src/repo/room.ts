import type { Block, Task } from "@witness/shared";
import { h, js, list, p, tip, warn } from "../helpers.js";
import { brief, type Brief } from "../sim/brief.js";
import type { PublicSim } from "../sim/index.js";
import { DOMAINS, type Domain } from "./domains.js";
import { generatedRounds, rows } from "./generator.js";
import { getRepoTask, REPO_ROUNDS } from "./rounds.js";
import type { RepoRound } from "./types.js";

/**
 * A repo round as a full interview room: the ticket with a client to question, the repository's
 * data, examples, the server to use, a whiteboard, the code, the tests and a defence. The task and
 * its tests are the round's own; this adds everything a real round has around the code.
 */

export type RoomParts = Pick<
  Brief,
  | "goals"
  | "must"
  | "theory"
  | "client"
  | "traps"
  | "examples"
  | "bad"
  | "play"
  | "needs"
  | "board"
  | "ask"
  | "changes"
  | "defend"
> & { nice?: string[]; story: string[] };

const cap = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const json = (value: unknown) => JSON.stringify(value);
/** Something to try in the live playground: what to send, and what it shows. */
const tryIt = (label: string, what: string, lesson: string): Brief["play"][number] => [
  label,
  what,
  [],
  lesson,
];

const LAYERS: Block[] = [
  h("How a request travels"),
  p(
    "A request reaches `server.js`, which hands it to the router whose path fits. The router reads the query, the path and the body, decides, and answers with a status and JSON. The data lives in `data/store.js`, in one list that every request shares.",
  ),
  warn(
    "That list is shared. If one request sorts it or changes a row by mistake, every later request sees it.",
  ),
];

/** What the ticket kinds have in common: who asks, how much data there is, who else depends on it. */
const common = (d: Domain): Brief["client"] => [
  [
    "Who uses it",
    "who uses, who are, users, customers, client app, consumer",
    `The ${d.company} app and a partner's website. Both are already live, so a field that changes its name breaks them.`,
  ],
  [
    "How much data",
    "how many, how much data, size, large, scale, rows, grow",
    `Twelve ${d.path} here, about 40,000 in production. It'll move to a real database next quarter.`,
  ],
];

const SAVED = (d: Domain) => `${d.names[0]} has id 1`;

const FAMILY: Record<string, (d: Domain) => RoomParts> = {
  filters: (d) => {
    const [P, C, N, F] = [d.path, d.cat.field, d.num.field, d.flag.field];
    return {
      story: [
        `${d.company}'s app loads every ${d.one} at once, and on a slow phone that takes nine seconds. The new screen shows five at a time, with filters.`,
        `Your job is \`GET /${P}\`. The route that sends one ${d.one} already works and has to stay that way.`,
      ],
      goals: [
        "The first screen loads one page, not the whole list.",
        "A bad link gets a clear refusal and never a wrong page.",
      ],
      must: [
        `Combine the optional filters \`${C}\`, \`${F}\` and \`max${cap(N)}\` with AND.`,
        "Use `page` from 1 (default 1) and `limit` (default 5, at most 20).",
        "Answer `items`, `page`, `limit`, `total` and `pages`, where `total` counts every match.",
        'Refuse anything else with `400` and `{ "error": "Invalid query" }`.',
      ],
      theory: [
        ...LAYERS,
        h("Everything in a query is text"),
        p(
          '`?page=2` arrives as `"2"`, `?page=` as an empty text, and `?page=2abc` as exactly that. `parseInt("2abc")` says 2, so it lets nonsense through. Test the whole text first, then turn it into a number.',
        ),
        js(
          'const WHOLE = /^[1-9]\\d*$/;\nWHOLE.test("2");     // true\nWHOLE.test("2abc");  // false\nWHOLE.test("0");     // false',
        ),
        h("The order matters"),
        list(["Check the query.", "Filter.", "Count: that's `total`.", "Cut out the page."], true),
        tip("If you cut first and count then, `total` is never more than one page."),
      ],
      client: [
        ...common(d),
        [
          "A page past the end",
          "past the end, last page, no results, empty, beyond, too high",
          "People keep old links. Page 9 of 3 isn't an error, just an empty page.",
        ],
        [
          "Bad values",
          "invalid, wrong value, typo, error message, refuse, validate",
          "Refuse them, please. Last month a typing mistake showed everything, and nobody noticed for two weeks.",
        ],
      ],
      traps: [
        `\`${F}=false\` is the text "false", and any text counts as true in an if.`,
        "`limit=0` would divide by zero when you work out the pages.",
      ],
      examples: [
        [
          `GET /${P}?page=3&limit=5`,
          '{ "items": [2 rows], "page": 3, "limit": 5, "total": 12, "pages": 3 }',
          "Twelve rows make two full pages and one with two rows. `total` still says 12.",
        ],
        [
          `GET /${P}?limit=21`,
          '400 { "error": "Invalid query" }',
          "21 is over the most allowed. Quietly using 20 would hide the mistake from whoever made it.",
        ],
      ],
      bad: [
        '{ "items": [5 rows], "page": 1, "limit": 5, "total": 5, "pages": 1 }',
        "`total` was counted after the page was cut out. The app now thinks that there's only one page.",
      ],
      play: [
        tryIt(
          "Ask for page 2 today",
          `Start it and send \`GET /${P}?page=2\`. What changes?`,
          "Nothing. The route ignores what it doesn't know, so the app can't tell that paging is missing.",
        ),
        tryIt(
          "Send nonsense",
          `Send \`GET /${P}?limit=lots\`. Which status comes back, and which would you want?`,
          "It says 200. A caller learns nothing from that. A 400 with a message shows them their mistake at once.",
        ),
      ],
      needs: [
        [
          "The app that asks",
          ["user", "app"],
          "app, client, phone, browser, user",
          "Every design starts with who calls it.",
        ],
        [
          "A check of the query",
          ["check"],
          "check, valid, query, refuse, 400",
          "Nothing may be filtered before the query is known to be good.",
        ],
        ["Filtering", ["app", "tool"], "filter", "Filters come before the page is cut."],
        [
          "Cutting out the page",
          ["app", "tool"],
          "page, slice, cut",
          "Last, after the total is known.",
        ],
        ["The data", ["data"], `store, data, list, ${P}`, "The route only reads it."],
      ],
      board: [
        ["user:App", "check:Check the query, or 400", "app:Filter", "app:Cut out the page"],
        [`data:${cap(P)} in the store`],
      ],
      ask: [
        [
          "total, count",
          "`total` is every row that fits the filters, before you cut out the page.",
        ],
        [
          "where, start, which file",
          `Everything happens in \`routes/${P}.js\`, in the first handler.`,
        ],
        [
          "parseint, number, valid",
          "Test the text with a pattern for whole numbers first, then use `Number()`.",
        ],
      ],
      changes: [
        {
          title: "Check the page and the limit",
          code: `  const { page = "1", limit = "5" } = req.query;
  const WHOLE = /^[1-9]\\d*$/;
  if (!WHOLE.test(page) || !WHOLE.test(limit) || Number(limit) > 20) {
    return res.status(400).json({ error: "Invalid query" });
  }
  res.json({ items: ${P}, count: ${P}.length });`,
          replaces: [`res.json({ items: ${P}, count: ${P}.length });`],
          note: "Reads page and limit as text, refuses anything that isn't a whole number from 1, and keeps the answer as it is for now.",
        },
        {
          title: `Filter by ${F}`,
          code: `  let items = ${P};
  if (req.query.${F}) items = items.filter((entry) => entry.${F} === Boolean(req.query.${F}));
  res.json({ items, count: items.length });`,
          replaces: [`res.json({ items: ${P}, count: ${P}.length });`],
          note: `Adds the ${F} filter to the list.`,
          flaw: `\`Boolean("false")\` is true, because every text that isn't empty is. \`${F}=false\` would show the wrong rows. Compare with the text "true" instead, and refuse anything else.`,
        },
      ],
      defend: [
        [
          "Why refuse a bad page with 400 and not simply show page 1?",
          [
            [
              "The caller learns about the mistake",
              "mistake",
              "wrong",
              "learn",
              "tell",
              "notice",
              "bug",
              "know",
            ],
            [
              "Showing page 1 hides it or shows wrong data",
              "hide*",
              "silent*",
              "page 1",
              "wrong data",
              "confus*",
              "mislead*",
            ],
          ],
          "A 400 tells the caller at once that they sent something wrong, so a bug in the app gets noticed. If I showed page 1 silently, it would hide the mistake, and people would see wrong data without knowing it.",
        ],
        [
          `With 40,000 ${P} in a database, what would you change?`,
          [
            [
              "Let the database filter and cut the page",
              "database",
              "sql",
              "query",
              "where",
              "limit",
            ],
            ["An index on what's filtered", "index*"],
            [
              "Large offsets are slow, so use the last id",
              "offset",
              "cursor",
              "last id",
              "keyset",
              "slow",
            ],
          ],
          "I'd let the database do it, with WHERE and LIMIT, so only one page travels. The filtered columns need an index. And since a large offset is slow, I'd page by the last id that was seen for long lists.",
        ],
      ],
    };
  },
  sorting: (d) => {
    const [P, T, N] = [d.path, d.title, d.num.field];
    return {
      story: [
        `People want to see ${P} by ${T} or by ${N}. Today the app sorts them itself, and each of its three versions does it differently.`,
        `Sorting moves to the server: \`GET /${P}?sort=${N}\`, with a minus in front for the other way round.`,
      ],
      goals: [
        "One order, the same for every app.",
        "The next request never notices that someone sorted.",
      ],
      must: [
        `Accept \`${T}\`, \`${N}\` and \`id\`, and the same with \`-\` in front for high to low.`,
        "Equal values stay in the order of their ids.",
        "Without `sort`, answer in the order of ids.",
        'Refuse any other value, also an empty one, with `400` and `{ "error": "Invalid sort" }`.',
      ],
      theory: [
        ...LAYERS,
        h("`sort` changes the list itself"),
        p(
          "`list.sort()` doesn't give you a sorted copy. It turns the list you called it on upside down and hands you the same list. With shared data, that's a bug that shows up in somebody else's request.",
        ),
        js(
          "const sorted = [...list].sort(compare);   // a copy first\nlist.sort(compare);                       // everybody's list has changed",
        ),
        h("The compare function"),
        p(
          "It gets two entries and says which comes first: below 0 the first, above 0 the second, 0 for equal. Text can't be subtracted, so compare it with `<` and `>`.",
        ),
      ],
      client: [
        ...common(d),
        [
          "Equal values",
          "tie, ties, equal, same value, same number",
          "By id, please. Otherwise rows jump about when someone reloads.",
        ],
        [
          "Other fields",
          "other field, which fields, all fields, category",
          "Only those three. The rest of the fields may change next month.",
        ],
      ],
      traps: [
        "Turning the finished list round with `reverse()` also turns equal values round.",
        "Without any arguments, `sort()` compares numbers as text: 100 comes before 20.",
      ],
      examples: [
        [
          `GET /${P}?sort=-${N}`,
          `{ "items": [the highest ${N} first] }`,
          "The minus turns the direction round. Rows with the same value still go by id from low to high.",
        ],
        [
          `GET /${P}?sort=colour`,
          '400 { "error": "Invalid sort" }',
          "A field nobody knows. Ignoring it would look like a broken sort to the user.",
        ],
      ],
      bad: [
        `GET /${P}?sort=${N}, and after it GET /${P} answers in the same sorted order`,
        "The shared list itself was sorted. From now on everybody gets that order, until the server restarts.",
      ],
      play: [
        tryIt(
          "Look at today's order",
          `Send \`GET /${P}\` twice. Is the order the same?`,
          "It is, and it has to stay so, whatever someone else asked for in between.",
        ),
        tryIt(
          "Think of a tie",
          `Find two ${P} with the same ${N}, or imagine them. Which should come first?`,
          "Someone has to decide, or the order is luck. Here it's the id.",
        ),
      ],
      needs: [
        [
          "The app that asks",
          ["user", "app"],
          "app, client, user, browser",
          "Who needs the order?",
        ],
        [
          "A list of allowed fields",
          ["check"],
          "allowed, field, valid, check, 400",
          "Otherwise callers can sort by anything, also by secrets.",
        ],
        [
          "A copy before sorting",
          ["app", "tool", "note"],
          "copy",
          "The shared list must stay as it is.",
        ],
        ["The data", ["data"], `store, data, list, ${P}`, "It's only read."],
      ],
      board: [
        ["user:App", "check:Allowed fields, or 400", "app:Copy the list and sort it"],
        [`data:${cap(P)} in the store`],
      ],
      ask: [
        ["tie, equal", "When the two values are equal, compare the ids: `order || a.id - b.id`."],
        [
          "minus, desc",
          "Cut off the minus, remember it, and turn the sign of the comparison round.",
        ],
      ],
      changes: [
        {
          title: "Allow only known fields",
          code: `  const sort = req.query.sort === undefined ? "id" : req.query.sort;
  const desc = sort.startsWith("-");
  const field = desc ? sort.slice(1) : sort;
  if (!["${T}", "${N}", "id"].includes(field)) {
    return res.status(400).json({ error: "Invalid sort" });
  }
  res.json({ items: ${P}, count: ${P}.length });`,
          replaces: [`res.json({ items: ${P}, count: ${P}.length });`],
          note: "Reads the field and the direction, and refuses everything else. It doesn't sort yet.",
        },
        {
          title: "Sort the list",
          code: `  const items = ${P}.sort((a, b) => (a.id < b.id ? -1 : 1));
  res.json({ items });`,
          replaces: [`res.json({ items: ${P}, count: ${P}.length });`],
          note: "Sorts before answering.",
          flaw: `It sorts \`${P}\` itself, the list that every request shares. Make a copy first: \`[...${P}].sort(...)\`.`,
        },
      ],
      defend: [
        [
          "How did you make sure that sorting doesn't affect other requests?",
          [
            ["Sorted a copy", "copy", "spread", "slice", "new array", "new list"],
            [
              "sort() changes the list in place",
              "in place",
              "same list",
              "original",
              "shared",
              "mutat*",
              "changes the list",
            ],
          ],
          "`sort` works in place, so it would change the shared list for everyone. I made a copy with the spread operator and sorted that. A test asks for the list once more after a sorted request and checks the old order.",
        ],
        [
          "Why only three fields and not every field?",
          [
            [
              "Not every field is meant for callers",
              "secret",
              "private",
              "internal",
              "expose",
              "leak*",
              "not all",
            ],
            [
              "A fixed list stays stable, or can be made fast",
              "index*",
              "stable",
              "fast",
              "promise",
              "contract",
              "change",
            ],
          ],
          "What callers may sort by becomes a promise. If I allowed every field, internal ones could leak, and we could never rename one. And with a database, each of these fields needs an index to be fast.",
        ],
      ],
    };
  },
  create: (d) => {
    const [P, T, C, N, F] = [d.path, d.title, d.cat.field, d.num.field, d.flag.field];
    return {
      story: [
        `\`POST /${P}\` saves whatever it's sent. This morning someone found a ${d.one} without a ${T} and one with ${N} "many".`,
        "Check everything before it's saved, with messages that the app can show as they are.",
      ],
      goals: [
        "No bad row ever gets into the data.",
        "The person in front of the form knows what to correct.",
      ],
      must: [
        `Check \`${T}\`, \`${C}\`, \`${N}\` and \`${F}\` in this order, with the exact messages from the README.`,
        `Trim \`${T}\` before saving, and use \`true\` when \`${F}\` isn't sent.`,
        `Refuse a \`${T}\` that's already there with \`409\`, whatever its capitals.`,
        "Give the next id after the highest one, and answer `201` with the saved row.",
      ],
      theory: [
        ...LAYERS,
        h("400 or 409?"),
        p(
          "**400**: what you sent makes no sense, whatever is saved here. **409**: it's fine in itself, but it clashes with something that's there already.",
        ),
        h("Never trust the type"),
        p(
          'JSON can hold anything. `"100"` is a text, `null` has no `.trim()`, and `2.5` is a number but not a whole one. Ask for the type first, then for the rule.',
        ),
        js(
          'typeof value === "string" && value.trim().length >= 1\nNumber.isInteger(value) && value >= 1',
        ),
        warn("`...req.body` copies every field the caller invented, also an `id` of their choice."),
      ],
      client: [
        ...common(d),
        [
          "Several mistakes at once",
          "several, more than one, all errors, first error, order",
          "Just the first. The form shows one message at a time.",
        ],
        [
          "Duplicates",
          "duplicate, same name, already exists, twice, unique",
          `"${d.names[2]}" and "${String(d.names[2]).toLowerCase()}" are the same ${d.one} to us.`,
        ],
      ],
      traps: [
        "`id: list.length + 1` gives an id twice as soon as a row was deleted.",
        "The duplicate check has to use the trimmed text.",
      ],
      examples: [
        [
          `POST /${P} with ${N}: "100"`,
          `400 { "error": "${N} must be a whole number of 1 or more" }`,
          "A text that looks like a number is still a text. Turning it into one quietly lets the app stay broken.",
        ],
        [
          `POST /${P} with the ${T} "${String(d.names[2]).toLowerCase()}"`,
          `409 { "error": "A ${d.one} with that ${T} already exists" }`,
          "The row is fine by itself, but it's there already in other capitals.",
        ],
      ],
      bad: [
        `201 { "id": 13, "${T}": "  ", "${N}": 0, "admin": true }`,
        "A title of spaces, a value of 0 and a field nobody asked for were saved. Every page that shows this row now has to cope with it.",
      ],
      play: [
        tryIt(
          "Break it today",
          `Start it and send \`POST /${P}\` with \`{ "id": 1 }\`. Then ask for \`GET /${P}\`.`,
          "Now there are two rows with id 1. The caller chose it, because the body was copied as it is.",
        ),
        tryIt(
          "Send an empty body",
          "Send `{}`. What would you like the app to show the user?",
          "One clear sentence about the first field. That's why the messages are part of the ticket.",
        ),
      ],
      needs: [
        ["The form or app", ["user", "app"], "form, app, user, client", "It shows your messages."],
        [
          "A check of each field",
          ["check"],
          "check, valid, field, 400",
          "Before anything is saved.",
        ],
        [
          "A check for duplicates",
          ["check"],
          "duplicate, exists, 409, twice",
          "It needs the data, so it's a step of its own.",
        ],
        [
          "Saving",
          ["app", "tool", "data"],
          "save, push, store, 201",
          "Only when both checks passed.",
        ],
      ],
      board: [
        [
          "user:Form in the app",
          "check:Check each field, or 400",
          "check:Already exists? 409",
          "data:Save it, 201",
        ],
      ],
      ask: [
        ["order, first", `Go through ${T}, ${C}, ${N}, ${F} and stop at the first that's wrong.`],
        [
          "id, next",
          "Take the highest id in the list and add 1. The length is wrong once something was deleted.",
        ],
      ],
      changes: [
        {
          title: "Give the next id",
          code: `  const id = ${P}.reduce((max, entry) => Math.max(max, entry.id), 0) + 1;
  const item = { ...req.body, id };`,
          replaces: [`const item = { id: ${P}.length + 1, ...req.body };`],
          note: "Uses the highest id plus one, and puts it last, so a caller can't choose it. The fields still need their checks.",
        },
        {
          title: `Check the ${N}`,
          code: `  if (!(Number(req.body.${N}) >= 1)) {
    return res.status(400).json({ error: "${N} must be a whole number of 1 or more" });
  }
  ${P}.push(item);`,
          replaces: [`${P}.push(item);`],
          note: `Refuses a ${N} below 1.`,
          flaw: '`Number("100")` is 100 and 2.5 is above 1, so both get through, though neither is a whole number. Use `Number.isInteger(value)`, which also refuses texts.',
        },
      ],
      defend: [
        [
          "The app's form already checks everything. Why check again on the server?",
          [
            [
              "Others can call the API directly",
              "directly",
              "curl",
              "other app*",
              "partner",
              "anyone",
              "bypass",
              "attacker*",
              "without the form",
              "skip",
            ],
            [
              "The server guards the data for all of them",
              "guard",
              "protect*",
              "last",
              "one place",
              "data",
              "source of truth",
            ],
          ],
          "Anyone can send a request directly, without our form: a partner, an old version of the app, or someone with bad intentions. The server is the last place before the data, so it has to protect it. The check in the form is only there to be friendly.",
        ],
        [
          "Two people save the same title in the same moment. What happens?",
          [
            ["Both may pass the check", "both", "race", "same time", "same moment", "between"],
            [
              "In a database, a unique rule prevents it",
              "unique",
              "constraint",
              "index",
              "database",
              "transaction",
              "lock",
            ],
          ],
          "Here each request runs to its end by itself, so the second one sees the first. With a database, both could pass the check before either is saved. So I'd add a unique constraint in the database and turn its error into the same 409.",
        ],
      ],
    };
  },
  update: (d) => {
    const [P, T, C, N, F] = [d.path, d.title, d.cat.field, d.num.field, d.flag.field];
    return {
      story: [
        `To correct a wrong ${N}, the team deletes a ${d.one} and creates it again. It gets a new id, and every link to it breaks.`,
        `Add \`PATCH /${P}/:id\`, which changes only what it's sent.`,
      ],
      goals: ["A small correction is one request.", "A refused request changes nothing at all."],
      must: [
        "Answer `404` for an unknown id, and `400` with `Nothing to update` for an empty body.",
        `Change only \`${T}\`, \`${C}\`, \`${N}\` and \`${F}\`. Any other field is \`400\` with \`Unknown field: <name>\`.`,
        "Check every field before you change the first one.",
        `Refuse a \`${T}\` that another ${d.one} has with \`409\`. Its own ${T} in other capitals is fine.`,
      ],
      theory: [
        ...LAYERS,
        h("PATCH and PUT"),
        p(
          "**PUT** replaces the whole thing: what you don't send is gone. **PATCH** changes only the fields that you send.",
        ),
        h("First check, then change"),
        p(
          "If you change field by field while you check, the third may be wrong when the first two have already changed. The caller hears “refused”, yet half of it happened. So walk through twice: once to check, once to change.",
        ),
      ],
      client: [
        ...common(d),
        ["Changing the id", "id, change id, identifier", "Never. Links and orders point to it."],
        [
          "Half of it is wrong",
          "partly, some fields, half, one wrong, mixed",
          "Then nothing changes. I don't want to guess what was saved.",
        ],
      ],
      traps: [
        `When you look for duplicates, leave out the ${d.one} itself.`,
        "`Object.assign(item, req.body)` lets the caller change the id.",
      ],
      examples: [
        [
          `PATCH /${P}/1 { "${N}": 77 }`,
          `200 with the whole row, ${N} now 77`,
          "Everything else stays. The answer is the whole row, so the app needn't ask again.",
        ],
        [
          `PATCH /${P}/2 { "id": 50 }`,
          '400 { "error": "Unknown field: id" }',
          "The id isn't one of the four fields, so it's treated as any other unknown one.",
        ],
      ],
      bad: [
        `PATCH /${P}/2 { "${N}": 9, "${C}": "misc" } answers 400, but ${N} is 9 now`,
        "The first field was changed before the second was checked. The caller was told that nothing happened.",
      ],
      play: [
        tryIt(
          "Try it before it exists",
          `Send \`PATCH /${P}/1\` with \`{ "${N}": 77 }\`. What comes back?`,
          "404: no route fits. That isn't the same as an unknown id, though the number is.",
        ),
        tryIt(
          "Know your row",
          `Ask for \`GET /${P}/1\` and keep the answer. ${SAVED(d)}.`,
          "After your change, compare. Only one field may differ.",
        ),
      ],
      needs: [
        ["The admin or app", ["user", "app"], "admin, app, user, team", "Who corrects the data?"],
        [
          "Finding the row",
          ["app", "tool", "check"],
          "find, 404, id",
          "Without it, there's nothing to change.",
        ],
        ["Checking all fields", ["check"], "check, valid, all, 400", "Before the first change."],
        [
          "Changing the row",
          ["app", "tool", "data"],
          "change, update, save, apply",
          "Only now, and all at once.",
        ],
      ],
      board: [
        [
          "user:Admin",
          "tool:Find the row, or 404",
          "check:Check all fields, or 400",
          "data:Change the row",
        ],
      ],
      ask: [
        ["duplicate, own", "Compare with every other row: `other !== item && sameTitle(...)`."],
        [
          "order, first",
          "404 first, then the empty body, then the fields in the order they were sent.",
        ],
      ],
      changes: [
        {
          title: "Find the row and refuse an empty body",
          code: `router.patch("/:id", (req, res) => {
  const item = ${P}.find((entry) => entry.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "${cap(d.one)} not found" });
  const fields = Object.keys(req.body || {});
  if (fields.length === 0) return res.status(400).json({ error: "Nothing to update" });
  res.json(item);
});

module.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Adds the route with its first two refusals. It doesn't change anything yet.",
        },
        {
          title: "Change the fields",
          code: `router.patch("/:id", (req, res) => {
  const item = ${P}.find((entry) => entry.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "${cap(d.one)} not found" });
  Object.assign(item, req.body);
  res.json(item);
});

module.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Copies whatever was sent into the row.",
          flaw: "It copies everything: a new `id`, unknown fields and values of the wrong kind. Check each field first, against the four that are allowed.",
        },
      ],
      defend: [
        [
          "Why do you check every field before changing any?",
          [
            [
              "Otherwise half of a refused request is saved",
              "half",
              "partly",
              "some",
              "already changed",
              "partial",
            ],
            ["All or nothing", "all or nothing", "nothing", "atomic", "together", "consistent"],
          ],
          "If I changed them one by one, a wrong third field would leave half of it saved, though the caller hears that it was refused. So I check everything first, and then it's all or nothing.",
        ],
        [
          "Two admins edit the same row in the same minute. What do you do about it?",
          [
            ["The last one overwrites the first", "overwrit*", "last one", "lost", "loses"],
            [
              "A version or time that must match",
              "version",
              "etag",
              "updated",
              "timestamp",
              "409",
              "match",
            ],
          ],
          "Without protection, the last one overwrites the first, who never hears about it. I'd give each row a version. A change has to send the version it was based on, and if that's old, it gets a 409 and has to load the row again.",
        ],
      ],
    };
  },
  delete: (d) => {
    const [P, T] = [d.path, d.title];
    return {
      story: [
        `${d.company} can add ${P} and can't take any away. Old ones pile up, and people order them.`,
        `Add \`DELETE /${P}/:id\`.`,
      ],
      goals: ["A deleted row is gone everywhere.", "Nobody deletes the wrong one by accident."],
      must: [
        'Answer `200` with `{ "deleted": <id> }`.',
        "Take the row out of the list, so its count stays right.",
        "Answer `404` for an id that doesn't exist, isn't a number or was already deleted.",
      ],
      theory: [
        ...LAYERS,
        h("Removing from a shared list"),
        p(
          "`splice(place, 1)` removes one entry from the list itself. `filter` makes a new list, and the other files go on holding the old one.",
        ),
        js(
          "const at = list.findIndex((entry) => entry.id === id);\nif (at === -1) return res.status(404).json({ error });\nlist.splice(at, 1);",
        ),
        warn(
          "`splice(-1, 1)` removes the **last** entry. If you forget to check for −1, an unknown id deletes a stranger.",
        ),
      ],
      client: [
        ...common(d),
        [
          "Getting it back",
          "undo, restore, get back, recover, by mistake",
          "It has happened twice this year. Support then types it in again.",
        ],
        [
          "Deleting twice",
          "twice, again, already deleted, repeat",
          "Say 404. The app then removes it from the screen anyway.",
        ],
      ],
      traps: [
        "An id in the path is a text, the ids in the data are numbers.",
        "Ids aren't places in the list: after one deletion, they no longer match.",
      ],
      examples: [
        [`DELETE /${P}/3`, '200 { "deleted": 3 }', `And from now on \`GET /${P}/3\` answers 404.`],
        [
          `DELETE /${P}/99`,
          `404 { "error": "${cap(d.one)} not found" }`,
          "Nothing has that id, and nothing may disappear.",
        ],
      ],
      bad: [
        `DELETE /${P}/99 answers 200, and "${d.names[11]}" is gone`,
        "`findIndex` gave −1, and `splice(-1, 1)` took the last row.",
      ],
      play: [
        tryIt(
          "Count first",
          `Send \`GET /${P}\` and look at \`count\`.`,
          "After a deletion it must be one less. It's worked out from the list, so it's right by itself if the list is.",
        ),
        tryIt(
          "Delete before it exists",
          `Send \`DELETE /${P}/3\`.`,
          "404, since no route fits. Your own 404 should say what wasn't found.",
        ),
      ],
      needs: [
        ["Who deletes", ["user", "app"], "admin, app, user", "And may they?"],
        [
          "Finding the row",
          ["app", "tool", "check"],
          "find, exists, 404",
          "It decides between 200 and 404.",
        ],
        [
          "Removing it",
          ["app", "tool", "data"],
          "remove, delete, splice",
          "From the list that everyone reads.",
        ],
      ],
      board: [
        [
          "user:Admin",
          "check:Does it exist? Else 404",
          "tool:Remove it",
          `data:${cap(P)} in the store`,
        ],
      ],
      ask: [
        [
          "splice, filter",
          "`const` lists can't be replaced from another file, so change the list itself with `splice`.",
        ],
        [
          "number, text",
          "`Number(req.params.id)` turns the text into a number. For `abc` that's NaN, which equals nothing.",
        ],
      ],
      changes: [
        {
          title: "Remove a row that exists",
          code: `router.delete("/:id", (req, res) => {
  const at = ${P}.findIndex((entry) => entry.id === Number(req.params.id));
  if (at === -1) return res.status(404).json({ error: "${cap(d.one)} not found" });
  const [gone] = ${P}.splice(at, 1);
  res.json({ deleted: gone.id });
});

module.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Finds it, answers 404 if it isn't there, and removes exactly one row.",
        },
        {
          title: "Remove by its place",
          code: `router.delete("/:id", (req, res) => {
  ${P}.splice(Number(req.params.id) - 1, 1);
  res.json({ deleted: Number(req.params.id) });
});

module.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Ids start at 1, so the place is id minus one.",
          flaw: "It holds only until the first deletion. After that, ids and places differ, and the wrong row disappears. It also never answers 404.",
        },
      ],
      defend: [
        [
          `Support has to type in deleted ${P} again. What would you suggest?`,
          [
            [
              "Mark it as deleted instead of removing it",
              "mark",
              "flag",
              "soft",
              "hidden",
              "deleted at",
              "archive*",
            ],
            ["It can be restored", "restor*", "bring back", "undo", "recover*"],
            ["Reads must leave it out", "filter", "leave out", "hide", "not show", "exclude"],
          ],
          "I'd mark the row as deleted, with a time, and not remove it. Then support can restore it with one click. Every list has to leave out marked rows, and after thirty days a job can remove them for good.",
        ],
        [
          "Is it right that a second DELETE answers 404?",
          [
            ["The row is gone either way", "gone", "same", "either way", "idempotent", "end"],
            [
              "It tells the caller that there was nothing",
              "nothing",
              "tells",
              "clear",
              "not found",
              "mistake",
            ],
          ],
          `Yes. The result is the same either way: the ${T} is gone. The 404 only tells the caller that there was nothing left to delete. Some teams answer 204 both times, and that's fine as well, as long as it's written down.`,
        ],
      ],
    };
  },
  search: (d) => {
    const [P, T] = [d.path, d.title];
    return {
      story: [
        `People scroll through all ${P} to find one ${T}. The app gets a search box.`,
        `Add \`GET /${P}/search?q=...\`. The first person who tried it got “${cap(d.one)} not found” for every search.`,
      ],
      goals: ["You find it whatever capitals you type.", "The routes that exist go on working."],
      must: [
        `Find every ${d.one} whose ${T} holds the trimmed text, ignoring capitals.`,
        "Answer `query`, `count` and `items`, in the order of the data.",
        "Refuse fewer than 2 letters with `400` and the message from the README.",
        `Keep \`GET /${P}/:id\` working.`,
      ],
      theory: [
        ...LAYERS,
        h("The first route that fits wins"),
        p(
          `Express tries routes from top to bottom. \`/:id\` fits **every** word, also \`search\`. If it stands first, your search is looked up as an id, and nothing has the id "search".`,
        ),
        js(
          'router.get("/search", ...);   // the exact word first\nrouter.get("/:id", ...);      // then whatever is left',
        ),
        h("What's in `req.query.q`?"),
        p(
          "Without `q` it's `undefined`, and `undefined.trim()` breaks the request. Give it a default first.",
        ),
      ],
      client: [
        ...common(d),
        [
          "No match",
          "no match, nothing found, empty result, none",
          "An empty list, please, and no error. The app shows a picture for that.",
        ],
        [
          "Where to search",
          "which field, description, other fields, only title",
          `Only the ${T}. Anything more confuses people.`,
        ],
      ],
      traps: [
        "Two spaces are 2 characters, but nothing once trimmed.",
        "Answer with the trimmed query, not with the one that was sent.",
      ],
      examples: [
        [
          `GET /${P}/search?q=${String(d.names[0]).slice(0, 4).toLowerCase()}`,
          `{ "query": "${String(d.names[0]).slice(0, 4).toLowerCase()}", "count": 1, "items": [${d.names[0]}] }`,
          "Small letters find it too. `query` says what was really searched for.",
        ],
        [
          `GET /${P}/search?q=a`,
          '400 { "error": "Search needs at least 2 characters" }',
          "One letter would find nearly everything.",
        ],
      ],
      bad: [
        `404 { "error": "${cap(d.one)} not found" }`,
        "The request never reached your search. `/:id` stands above it and looked for the id “search”.",
      ],
      play: [
        tryIt(
          "Search today",
          `Send \`GET /${P}/search?q=an\`. Which message comes back, and from which route?`,
          "It's the message of the route for one row. That tells you which handler answered.",
        ),
        tryIt(
          "Search for a space",
          `What should \`?q=%20%20\` do? \`%20\` is a space.`,
          "After trimming nothing is left, so it's refused as an empty one is.",
        ),
      ],
      needs: [
        [
          "The search box",
          ["user", "app"],
          "search, box, app, user",
          "It sends every few letters.",
        ],
        [
          "A check of the text",
          ["check"],
          "trim, 2, letters, check, 400",
          "Clean first, then measure.",
        ],
        [
          "The matching",
          ["app", "tool"],
          "match, find, filter, includes",
          "Both sides in small letters.",
        ],
        ["The data", ["data"], `store, data, list, ${P}`, "In its own order."],
      ],
      board: [
        ["user:Search box", "check:Trim, at least 2 letters", "app:Match without capitals"],
        [`data:${cap(P)} in the store`],
      ],
      ask: [
        ["route, order, where", "Put your route above `/:id` in the file."],
        [
          "capitals, case",
          "Turn both the title and the query into small letters before you compare.",
        ],
      ],
      changes: [
        {
          title: "Add the search above the id route",
          code: `// GET /${P}/search?q=text
router.get("/search", (req, res) => {
  const query = String(req.query.q ?? "").trim();
  if (query.length < 2) {
    return res.status(400).json({ error: "Search needs at least 2 characters" });
  }
  res.json({ query, count: 0, items: [] });
});

// GET /${P}/:id`,
          replaces: [`// GET /${P}/:id`],
          note: "Puts the route in the right place, with its check. The matching is still missing.",
        },
        {
          title: "Match the title",
          code: `router.get("/search", (req, res) => {
  const query = req.query.q;
  const items = ${P}.filter((entry) => entry.${T}.includes(query));
  res.json({ query, count: items.length, items });
});

module.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Filters by the title and answers the list.",
          flaw: "It stands below `/:id`, so it's never reached. It also doesn't ignore capitals, and breaks without `q`.",
        },
      ],
      defend: [
        [
          "Why did the order of the routes matter?",
          [
            ["Express takes the first that fits", "first", "top", "order", "before"],
            ["/:id fits the word search", ":id", "any word", "everything", "search", "parameter"],
          ],
          "Express goes from top to bottom and takes the first route that fits. `/:id` fits any word, also “search”. So the exact route has to stand above it.",
        ],
        [
          `With 40,000 ${P}, people type quickly. How do you keep it fast?`,
          [
            ["Wait a moment before asking", "debounce", "wait", "delay", "pause", "typing"],
            [
              "An index for text in the database",
              "index*",
              "full text",
              "trigram",
              "search engine",
              "elastic*",
            ],
            ["Send only a few results", "limit", "few", "top", "page", "first"],
          ],
          "In the app I'd wait 300 ms after the last key before asking. The database gets an index for text search, since a plain search in the middle of words reads every row. And I'd send only the first twenty matches.",
        ],
      ],
    };
  },
  stats: (d) => {
    const [P, C, N, F] = [d.path, d.cat.field, d.num.field, d.flag.field];
    const M = cap(N);
    return {
      story: [
        `Each Monday someone copies all ${P} into a spreadsheet to count them. The dashboard should do that.`,
        `Add \`GET /${P}/stats\`, for all ${P} or for one ${C}.`,
      ],
      goals: ["The numbers agree with the list, always.", "One request instead of a spreadsheet."],
      must: [
        `Answer \`count\`, \`by${cap(C)}\`, \`average${M}\`, \`min${M}\`, \`max${M}\` and \`${F}Count\`.`,
        `With \`${C}\`, describe only those ${P}, and still list all three ${C} values.`,
        "Round the average to 2 places.",
        'Refuse an unknown or empty value with `400` and `{ "error": "Invalid category" }`.',
      ],
      theory: [
        ...LAYERS,
        h("Order of the routes"),
        p("`/stats` has to stand above `/:id`, or “stats” is looked up as an id."),
        h("Rounding"),
        js(
          'Math.round(x * 100) / 100    // 12.345 becomes 12.35, a number\nx.toFixed(2)                 // "12.35", a text!',
        ),
        tip("Round once, at the end. If you round in between, small mistakes add up."),
      ],
      client: [
        ...common(d),
        [
          "A category without rows",
          "zero, no rows, empty category, none",
          "Show it with 0. If it's missing, the chart jumps.",
        ],
        [
          "How fresh",
          "fresh, live, cache, up to date, how often",
          "Live is nice. Five minutes old is fine as well.",
        ],
      ],
      traps: [
        "The average of no rows is 0 ÷ 0, which JSON turns into null.",
        "`toFixed` gives a text, and the chart then sorts 9 after 10.",
      ],
      examples: [
        [
          `GET /${P}/stats?${C}=${d.cat.values[1]}`,
          `{ "count": 4, "by${cap(C)}": { "${d.cat.values[0]}": 0, "${d.cat.values[1]}": 4, "${d.cat.values[2]}": 0 }, ... }`,
          "Only those rows count, but all three names stay in the answer.",
        ],
        [
          `GET /${P}/stats?${C}=other`,
          '400 { "error": "Invalid category" }',
          "Zeros would look as if there were none, though the name is wrong.",
        ],
      ],
      bad: [
        `{ "average${M}": "${(d.nums.reduce((a, b) => a + b, 0) / 12).toFixed(2)}" }`,
        "It's a text and not a number. It looks the same on screen, and breaks the moment someone calculates with it.",
      ],
      play: [
        tryIt(
          "Ask for stats today",
          `Send \`GET /${P}/stats\`. Which route answers?`,
          "The one for a single row. It takes “stats” for an id.",
        ),
        tryIt(
          "Work it out once by hand",
          `Take the ${P} of one ${C} from \`GET /${P}\` and add up their ${N}.`,
          "Now you have a number to check your code against that didn't come from your code.",
        ),
      ],
      needs: [
        ["The dashboard", ["user", "app"], "dashboard, app, user, team", "Who reads the numbers?"],
        ["A check of the category", ["check"], "check, category, valid, 400", "Before filtering."],
        [
          "The sums",
          ["app", "tool"],
          "count, average, sum, stats, add",
          "One walk through the rows is enough.",
        ],
        ["The data", ["data"], `store, data, list, ${P}`, "Only read."],
      ],
      board: [
        ["user:Dashboard", "check:Known category, or 400", "app:Count, sum and average"],
        [`data:${cap(P)} in the store`],
      ],
      ask: [
        [
          "zero, missing",
          `Begin with 0 for each of the three ${C} values, then add 1 for each row.`,
        ],
        ["round", "`Math.round(x * 100) / 100` keeps it a number."],
      ],
      changes: [
        {
          title: "Add the route with its check",
          code: `// GET /${P}/stats
router.get("/stats", (req, res) => {
  const wanted = req.query.${C};
  const all = ${json(d.cat.values)};
  if (wanted !== undefined && !all.includes(wanted)) {
    return res.status(400).json({ error: "Invalid category" });
  }
  const found = wanted === undefined ? ${P} : ${P}.filter((entry) => entry.${C} === wanted);
  res.json({ count: found.length });
});

// GET /${P}/:id`,
          replaces: [`// GET /${P}/:id`],
          note: "Stands above the id route, refuses unknown names and counts. The other numbers are still missing.",
        },
        {
          title: "Work out the average",
          code: `router.get("/stats", (req, res) => {
  const sum = ${P}.reduce((total, entry) => total + entry.${N}, 0);
  res.json({ count: ${P}.length, average${M}: (sum / ${P}.length).toFixed(2) });
});

module.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Adds the average, with two places.",
          flaw: "`toFixed` gives a text, not a number. And at the end of the file it stands below `/:id`, so nobody ever gets there.",
        },
      ],
      defend: [
        [
          "Why do you list a category that has no rows?",
          [
            [
              "The reader sees that it's zero and not forgotten",
              "zero",
              "0",
              "forgotten",
              "missing",
              "none",
            ],
            [
              "Charts and code can rely on the shape",
              "shape",
              "chart",
              "always",
              "rely",
              "stable",
              "same fields",
              "jump*",
            ],
          ],
          "A 0 says that there really are none. If the name were missing, nobody could tell whether it's zero or forgotten. And the chart can rely on the same shape every time.",
        ],
        [
          `The dashboard asks every second, and there are 40,000 ${P}. What do you do?`,
          [
            [
              "Keep the answer for a while",
              "cache*",
              "keep",
              "store the result",
              "remember",
              "minutes",
            ],
            [
              "The client accepts five minutes",
              "five minutes",
              "5 minutes",
              "old",
              "fresh",
              "accept*",
            ],
            ["Let the database add up", "database", "sql", "group by", "aggregate"],
          ],
          "First I'd let the database count with GROUP BY and not carry every row to the server. Then I'd cache the answer. The client told me that five minutes old is fine, so it's worked out once in five minutes and not every second.",
        ],
      ],
    };
  },
  "lookup-bugs": (d) => {
    const P = d.path;
    return {
      story: [
        `Since the last release, no ${d.one} opens in ${d.company}'s app. The page stays white.`,
        "The person who wrote it is on a train. You have the repository and three sentences from the app team.",
      ],
      goals: ["Each page opens again.", "You can say what caused each of the three."],
      must: [
        `\`GET /${P}/2\` answers that ${d.one}.`,
        `An id that doesn't exist answers \`404\` with \`{ "error": "${cap(d.one)} not found" }\`.`,
        `\`GET /${P}\` answers the right \`count\`.`,
      ],
      theory: [
        ...LAYERS,
        h("Hunting a bug"),
        list(
          [
            "Make it happen: one request, one wrong answer.",
            "Say what should come, and what does.",
            "Find the first line where the two part.",
            "Change that line only.",
            "Ask again, and ask for what worked before.",
          ],
          true,
        ),
        h("Texts and numbers"),
        p(
          'Everything in a path is a text. `2 === "2"` is false, and `find` then quietly gives `undefined`.',
        ),
        warn(
          "`res.json(undefined)` sends 200 with nothing in it. To the app it looks like success.",
        ),
      ],
      client: [
        ...common(d),
        [
          "Since when",
          "when, since, started, release, last change",
          "Since Tuesday's release. Someone “tidied up the comparisons”, says the message.",
        ],
        [
          "What people see",
          "see, screen, message, error, page",
          "A white page. No message, nothing in our logs either.",
        ],
      ],
      traps: [
        "Using `==` makes it work, and leaves the next person the same trap.",
        "Three bugs, three causes. Fix one, test, go on.",
      ],
      examples: [
        [
          `GET /${P}/2`,
          `{ "id": 2, "${d.title}": "${d.names[1]}", ... }`,
          "The id from the path has to become a number before it's compared.",
        ],
        [
          `GET /${P}/99`,
          `404 { "error": "${cap(d.one)} not found" }`,
          "The app can show a message for a 404. For an empty 200 it can't.",
        ],
      ],
      bad: [
        "200, with an empty body",
        "The server says that all is well and sends nothing. That's worse than an error, because nobody is warned.",
      ],
      play: [
        tryIt(
          "See it yourself",
          `Start it and send \`GET /${P}/2\`. Look at the status **and** the body.`,
          "200 and nothing. The bug is that it didn't find it, and the second bug is that it doesn't say so.",
        ),
        tryIt(
          "Count by hand",
          `Send \`GET /${P}\` and count the items.`,
          "The list is right, only the number beside it is wrong. So the mistake is in one small expression.",
        ),
      ],
      needs: [
        ["The app", ["user", "app"], "app, client, user", "It shows a white page."],
        [
          "The id becomes a number",
          ["check", "tool", "app"],
          "number, text, convert, id",
          "The cause of the first bug.",
        ],
        ["The answer when nothing is found", ["check"], "404, not found", "The second bug."],
        ["The data", ["data"], `store, data, list, ${P}`, "It was right all along."],
      ],
      board: [
        ["user:App", "tool:Turn the id into a number", "check:Not found? 404"],
        [`data:${cap(P)} in the store`],
      ],
      ask: [
        [
          "undefined, empty",
          "`find` gives undefined when nothing fits, and `res.json` sends that as an empty 200.",
        ],
        ["count", "Look at the first handler. Is there something after `length`?"],
      ],
      changes: [
        {
          title: "Compare numbers with numbers",
          code: "  const item = " + P + ".find((entry) => entry.id === Number(req.params.id));",
          replaces: [`const item = ${P}.find((entry) => entry.id === req.params.id);`],
          note: "Turns the text from the path into a number before comparing.",
        },
        {
          title: "Answer something when nothing is found",
          code: `  res.json(item || { error: "${cap(d.one)} not found" });`,
          replaces: ["res.json(item);"],
          note: "Sends a message instead of nothing.",
          flaw: "The message comes with status 200, so the app still takes it for a row. It has to be `res.status(404).json(...)`.",
        },
      ],
      defend: [
        [
          "What was the cause of the white page, in one or two sentences?",
          [
            ["A text was compared with a number", "text", "string", "number", "type", "==="],
            ["Nothing found was sent as 200", "200", "undefined", "empty", "no 404", "success"],
          ],
          "The id from the path is a text, and it was compared with a number by ===, so nothing was ever found. Then undefined was sent with status 200, so the app took it for a success and showed a white page.",
        ],
        [
          "How do you prevent this from happening again?",
          [
            ["A test for the route", "test*"],
            ["Also for what isn't there", "404", "missing", "not exist", "unknown", "edge"],
            [
              "An alarm or a check before a release",
              "alert*",
              "alarm",
              "monitor*",
              "ci",
              "before release",
              "review",
            ],
          ],
          "I'd add tests for the route: one that finds a row and one for an unknown id that wants a 404. They run in CI before each release, so “tidying up” can't break it unseen. And an alert when suddenly many answers are empty.",
        ],
      ],
    };
  },
  "page-bugs": (d) => {
    const P = d.path;
    return {
      story: [
        `Two ${P} can't be found in ${d.company}'s app, though they're in the data. Page 1 begins with the sixth.`,
        "Someone wrote the paging in a hurry. Four things are wrong with it.",
      ],
      goals: ["Every row is on exactly one page.", "Nonsense in a link is refused."],
      must: [
        "Page 1 begins with the first row, and 5 are on a page if nobody says otherwise.",
        "`pages` counts the last, half-full page too.",
        'Refuse anything that isn\'t a whole number from 1, and a limit over 20, with `400` and `{ "error": "Invalid query" }`.',
      ],
      theory: [
        ...LAYERS,
        h("The sum behind paging"),
        js(
          "const start = (page - 1) * limit;          // page 1 begins at 0\nconst pages = Math.ceil(total / limit);    // 12 rows, 5 each: 2.4, so 3",
        ),
        p(
          "Off by one is the most frequent bug of all. Always work out the first and the last page by hand.",
        ),
        h("`||` and `parseInt`"),
        p(
          '`parseInt("2abc")` is 2. And `0 || 1` is 1, so a page of 0 quietly becomes 1. Both hide mistakes.',
        ),
      ],
      client: [
        ...common(d),
        [
          "Which rows are missing",
          "which, missing, last two, not found",
          `"${d.names[10]}" and "${d.names[11]}". They sit at the very end.`,
        ],
        [
          "Largest page",
          "largest, maximum, limit, at most",
          "20. Someone once asked for 100,000, and the server went down.",
        ],
      ],
      traps: [
        "When you repair the start, page 2 has to be right as well.",
        "`limit=0` leads to a division by zero in `pages`.",
      ],
      examples: [
        [
          `GET /${P}?page=3`,
          '{ "items": [2 rows], "page": 3, "limit": 5, "total": 12, "pages": 3 }',
          "12 rows make two full pages and one with two.",
        ],
        [
          `GET /${P}?page=2abc`,
          '400 { "error": "Invalid query" }',
          "Not a whole number, though it begins like one.",
        ],
      ],
      bad: [
        '{ "items": [rows 6 to 10], "page": 1, "pages": 2 }',
        "`page * limit` begins with the second page, and `Math.floor` cuts off the last.",
      ],
      play: [
        tryIt(
          "Find the first row",
          `Send \`GET /${P}?page=1&limit=5\`. Which id comes first?`,
          "6. So the first five can't be reached at all, or only by asking for page 0.",
        ),
        tryIt(
          "Go to the end",
          `Ask for page 2, then 3. Do you ever see id 12?`,
          "Compare what `pages` says with what you see.",
        ),
      ],
      needs: [
        ["The app", ["user", "app"], "app, client, user", "It believes `pages`."],
        [
          "A check of the numbers",
          ["check"],
          "check, valid, whole, 400, number",
          "Before any sum.",
        ],
        ["The right start", ["app", "tool"], "start, slice, page, cut", "(page − 1) × limit."],
        ["The data", ["data"], `store, data, list, ${P}`, "All 12 rows are there."],
      ],
      board: [
        ["user:App", "check:Whole numbers, or 400", "app:Cut out the page from (page - 1) x limit"],
        [`data:${cap(P)} in the store`],
      ],
      ask: [
        ["pages, ceil", "12 ÷ 5 is 2.4. The last, half-full page has to count, so round up."],
        ["start, first", "Work it out for page 1: what must the start be?"],
      ],
      changes: [
        {
          title: "Begin with the first row",
          code: "  const start = (page - 1) * limit;",
          replaces: ["const start = page * limit;"],
          note: "Page 1 begins at place 0.",
        },
        {
          title: "Set the limit to 5 and at most 20",
          code: "  const limit = Math.min(parseInt(req.query.limit) || 5, 20);",
          replaces: ["const limit = parseInt(req.query.limit) || 10;"],
          note: "Uses 5 by default and never more than 20.",
          flaw: "It turns 21, 0 and “abc” quietly into something else, where the rules ask for a 400. Test the text first and refuse it.",
        },
      ],
      defend: [
        [
          "How did you make sure that no row is on two pages or on none?",
          [
            ["Checked the first and the last page", "first", "last", "edge", "boundar*", "page 3"],
            [
              "Collected all pages and compared with the list",
              "all pages",
              "every",
              "compare",
              "exactly once",
              "12",
              "total",
            ],
          ],
          "I worked out the first and the last page by hand: page 1 begins at 0, page 3 holds rows 11 and 12. Then I asked for all pages and checked that every id from 1 to 12 comes exactly once.",
        ],
        [
          "A new row is added at the front while someone reads page 1. What do they see on page 2?",
          [
            ["The last row of page 1 again", "again", "twice", "repeat*", "shift*", "duplicate"],
            ["Page by the last id instead", "last id", "cursor", "after", "keyset", "id"],
          ],
          "Everything moves back by one, so the last row of page 1 comes again at the top of page 2. If that matters, I'd page by the last id seen: give me five after id 5. New rows then can't shift anything.",
        ],
      ],
    };
  },
  "filter-bugs": (d) => {
    const [P, C, N, F] = [d.path, d.cat.field, d.num.field, d.flag.field];
    return {
      story: [
        `The filter “${d.flag.label}” shows nothing. And now and then the whole list is in another order, for everybody, until the server restarts.`,
        "Support calls the second one “the ghost”. Find out where it comes from.",
      ],
      goals: ["Each filter finds what it should.", "No request changes what the next one sees."],
      must: [
        `\`${F}=true\` and \`${F}=false\` find their rows, and anything else is \`400\` with \`Invalid filter\`.`,
        `\`${C}\` ignores capitals.`,
        `\`sort=${N}\` sorts low to high with ties by id. Any other sort is \`400\` with \`Invalid sort\`.`,
        "Sorting never changes the data's own order.",
      ],
      theory: [
        ...LAYERS,
        h("Three traps, three lines"),
        list([
          '`true === "true"` is false. The data holds yes and no, the query holds texts.',
          '`"Fiction" === "fiction"` is false as well.',
          "`items.sort()` sorts the list that `items` points to. If nothing was filtered, that's the shared one.",
        ]),
        js(
          "let items = list;        // no copy! two names for one list\nitems.sort(compare);     // so `list` is sorted too",
        ),
      ],
      client: [
        ...common(d),
        [
          "When the ghost comes",
          "when, how often, after, reproduce, ghost",
          "Often after someone clicked the new “sort” button. We restart, and it's gone.",
        ],
        [
          `An unknown ${C}`,
          "unknown, other category, does not exist",
          "Then nothing matches. No error, please, we rename them often.",
        ],
      ],
      traps: [
        '`Boolean("false")` is true.',
        "The ghost only shows if you sort **without** a filter first.",
      ],
      examples: [
        [
          `GET /${P}?${C}=${d.cat.values[0].toUpperCase()}`,
          `every ${P === "books" ? "book" : d.one} with ${C} "${d.cat.values[0]}"`,
          "Capitals don't matter for this filter.",
        ],
        [
          `GET /${P}?sort=${N}, then GET /${P}`,
          "The second answer is in the order of ids",
          "The first request must leave no trace.",
        ],
      ],
      bad: [
        `GET /${P} answers sorted by ${N}, though nobody asked for it`,
        "An earlier request sorted the shared list. That's the ghost.",
      ],
      play: [
        tryIt(
          "Call the ghost",
          `Send \`GET /${P}\`, then \`GET /${P}?sort=${N}\`, then \`GET /${P}\` again.`,
          "The third answer differs from the first. Now you can make it happen whenever you like, and that's half the repair.",
        ),
        tryIt(
          "Ask for yes",
          `Send \`GET /${P}?${F}=true\`. How many?`,
          "0. A yes from the data is never equal to the text “true”.",
        ),
      ],
      needs: [
        ["The app", ["user", "app"], "app, client, user", "It sends texts."],
        [
          "A check of the values",
          ["check"],
          "check, valid, 400, true",
          "Only true, false and one field.",
        ],
        ["Filtering", ["app", "tool"], "filter", "It makes a new list."],
        ["Sorting a copy", ["app", "tool", "note"], "copy", "This is where the ghost lived."],
        ["The data", ["data"], `store, data, list, ${P}`, "Shared by all."],
      ],
      board: [
        ["user:App", "check:Known values, or 400", "app:Filter", "app:Sort a copy"],
        [`data:${cap(P)} in the store`],
      ],
      ask: [
        [
          "ghost, order, sort",
          "Ask yourself which list `items` points to when no filter was used.",
        ],
        ["true, false", `Compare with the text: \`entry.${F} === (value === "true")\`.`],
      ],
      changes: [
        {
          title: "Sort a copy",
          code: `    items = [...items].sort((a, b) => a.${N} - b.${N} || a.id - b.id);`,
          replaces: [`items = items.sort((a, b) => a.${N} - b.${N});`],
          note: "Copies before sorting, and puts ties in the order of their ids.",
        },
        {
          title: `Repair the ${F} filter`,
          code: `    items = items.filter((entry) => entry.${F} === Boolean(req.query.${F}));`,
          replaces: [`items = items.filter((entry) => entry.${F} === req.query.${F});`],
          note: "Turns the text into yes or no before comparing.",
          flaw: `\`Boolean("false")\` is true, so \`${F}=false\` now shows the wrong rows. Compare with the text "true", and refuse everything but true and false.`,
        },
      ],
      defend: [
        [
          "How did you find the ghost?",
          [
            [
              "Made it happen on purpose",
              "reproduc*",
              "on purpose",
              "again",
              "three requests",
              "made it happen",
              "after sorting",
            ],
            [
              "The shared list was sorted in place",
              "in place",
              "shared",
              "same list",
              "original",
              "mutat*",
            ],
          ],
          "I sent three requests: the list, a sorted one, and the list again. The third was different from the first, so I could reproduce it. Then I saw that without a filter, items is the shared list itself, and sort works in place.",
        ],
        [
          "Why did nobody notice it while testing?",
          [
            [
              "Each test looked at one request only",
              "one request",
              "single",
              "alone",
              "each test",
              "separately",
            ],
            [
              "A test over several requests is needed",
              "several",
              "two requests",
              "sequence",
              "then",
              "after",
              "order",
            ],
          ],
          "Every test sent one request and looked at its answer, and each of those was right. The bug only shows in the request after it. So I added a test with a sequence: sort first, then ask for the plain list and check its order.",
        ],
      ],
    };
  },
  bulk: (d) => {
    const [P, T] = [d.path, d.title];
    return {
      story: [
        `Partners send ${d.company} a list each evening, and someone types it in ${d.one} by ${d.one}.`,
        `Add \`POST /${P}/bulk\` for up to ten at once. All of them, or none.`,
      ],
      goals: ["Ten rows in one request.", "After a refusal, nothing of it is in the data."],
      must: [
        "Take 1 to 10 items, or refuse with `Send 1 to 10 items`.",
        "Use the checks in `utils/validate.js` and don't write them again.",
        "If one item is refused, save none and say which: `Item 2: ...`.",
        "Two equal items in one batch are duplicates of each other.",
      ],
      theory: [
        ...LAYERS,
        h("All or nothing"),
        p(
          "If the seventh of ten is wrong and six are already saved, what does the partner send next? If they send all ten again, six are refused as duplicates. So: work on a copy, and only at the end, when all was well, move everything into the data.",
        ),
        js(
          "const trial = [...list];           // a copy\nfor (const item of items) { /* check against trial, add to trial */ }\nlist.push(...trial.slice(list.length));   // now, all at once",
        ),
        h("Reuse"),
        p(
          "The rules for one row are already in the repository. If you copy them, there are two versions, and one of them will be forgotten.",
        ),
      ],
      client: [
        ...common(d),
        [
          "Why only ten",
          "ten, limit, more than, maximum",
          "So that a request ends quickly. They can send several.",
        ],
        [
          "Which one was wrong",
          "which, which one, error, message, tell",
          "Say the number, counting from 1. They look for it in their spreadsheet.",
        ],
      ],
      traps: [
        "People count from 1, lists from 0.",
        "The check for duplicates has to see the items of the same batch.",
      ],
      examples: [
        [
          `POST /${P}/bulk with 2 good items`,
          '201 { "created": 2, "ids": [13, 14] }',
          "The ids come in the order in which the items were sent.",
        ],
        [
          `POST /${P}/bulk with a good and a bad item`,
          `400 { "error": "Item 2: ${d.num.field} must be a whole number of 1 or more" }`,
          "And the good one isn't saved either.",
        ],
      ],
      bad: [
        '400 { "error": "Item 7: ..." }, and six new rows in the data',
        "It saved while it checked. The next try fails on duplicates.",
      ],
      play: [
        tryIt(
          "Save one",
          `Send \`POST /${P}\` with a good row. Which id does it get?`,
          "13. Your bulk route must go on counting from there.",
        ),
        tryIt(
          "Try a duplicate",
          `Send the same row again.`,
          "409. The check for that is in `utils/validate.js`, and it takes the list to look in. That's just what you need.",
        ),
      ],
      needs: [
        ["The partner", ["user", "app"], "partner, app, client", "Sends the list."],
        ["The size check", ["check"], "size, 1 to 10, ten, list", "First, before any item."],
        [
          "The shared rules",
          ["check", "tool"],
          "validate, rules, reuse, check each",
          "From utils/validate.js.",
        ],
        ["A copy to try on", ["memory", "app", "note"], "copy, trial", "Nothing is saved yet."],
        ["Saving all", ["data", "tool"], "save, all, store", "Only at the very end."],
      ],
      board: [
        [
          "user:Partner",
          "check:Size from 1 to 10",
          "check:Validate each with the shared rules",
          "memory:Trial copy",
          "data:Save all at once",
        ],
      ],
      ask: [
        [
          "duplicate, batch",
          "Pass the copy to `validateNew` as the existing list, and add each good item to it.",
        ],
        [
          "reuse, validate",
          "`validateNew(body, existing)` gives null or `{ status, error }`. `makeRow(body, existing)` makes the row.",
        ],
      ],
      changes: [
        {
          title: "Check the size of the batch",
          code: `// POST /${P}/bulk
router.post("/bulk", (req, res) => {
  const items = req.body && req.body.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > 10) {
    return res.status(400).json({ error: "Send 1 to 10 items" });
  }
  res.status(201).json({ created: 0, ids: [] });
});

module.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Adds the route and its first refusal. It saves nothing yet.",
        },
        {
          title: "Save each item",
          code: `router.post("/bulk", (req, res) => {
  const ids = [];
  for (const body of req.body.items) {
    const problem = validateNew(body, ${P});
    if (problem) return res.status(problem.status).json({ error: problem.error });
    const item = makeRow(body, ${P});
    ${P}.push(item);
    ids.push(item.id);
  }
  res.status(201).json({ created: ids.length, ids });
});

module.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Goes through the items, checks and saves them.",
          flaw: "It saves while it checks. If the third is wrong, two are already in. It also doesn't say which item was wrong, and breaks if `items` isn't a list.",
        },
      ],
      defend: [
        [
          "How do you make sure that a refused batch leaves nothing behind?",
          [
            ["Work on a copy", "copy", "trial", "temporary"],
            ["Save only at the end", "end", "at once", "only when", "after all"],
            ["A transaction in a database", "transaction", "rollback", "commit"],
          ],
          "I add the rows to a copy and check each against it. Only when all of them passed do I move them into the real list, at once. With a database I'd use a transaction, which is rolled back at the first mistake.",
        ],
        [
          `Why reuse utils/validate.js and not write the checks for the bulk route?`,
          [
            ["One place for the rules", "one place", "same rules", "single", "once"],
            ["Copies drift apart", "drift*", "forget*", "different", "two versions", "out of sync"],
          ],
          `The rules should be in one place. If I copied them, the next change to the ${T} rule would reach one route and be forgotten in the other, and the two would accept different things.`,
        ],
      ],
    };
  },
  top: (d) => {
    const [P, C, N] = [d.path, d.cat.field, d.num.field];
    return {
      story: [
        `The start page shows the ${P} with the highest ${N}. Someone enters them by hand each Friday.`,
        `Add \`GET /${P}/top?n=3\`, for all ${P} or for one ${C}.`,
      ],
      goals: ["The start page keeps itself up to date.", "Reloading never changes the order."],
      must: [
        `Sort by \`${N}\` from high to low, with ties by id.`,
        "Use `n` from 1 to 10, 3 by default. Anything else is `400` with the message from the README.",
        `With \`${C}\`, look only at those ${P}. An unknown one is \`400\` with \`Invalid category\`.`,
      ],
      theory: [
        ...LAYERS,
        h("Order of the routes"),
        p("`/top` has to stand above `/:id`."),
        h("Filter, sort, cut"),
        p(
          "In this order. If you cut first, you get the best of the first three and not the three best.",
        ),
        js("[...list].sort((a, b) => b.value - a.value || a.id - b.id).slice(0, n)"),
        warn("Without the copy, one visit to the start page sorts the data for everyone."),
      ],
      client: [
        ...common(d),
        ["Ties", "tie, equal, same", "By id. Last time two of them swapped places on each reload."],
        [
          "Fewer than asked for",
          "fewer, less, not enough, only two",
          "Then just send those. No error.",
        ],
      ],
      traps: [
        "`n=2.5` is a number, but not a whole one.",
        '`slice(0, "3")` works by luck, and `slice(0, "abc")` gives an empty list.',
      ],
      examples: [
        [`GET /${P}/top`, `{ "items": [the 3 with the highest ${N}] }`, "Without n it's three."],
        [
          `GET /${P}/top?n=11`,
          '400 { "error": "n must be a whole number from 1 to 10" }',
          "Ten is the most the start page can show.",
        ],
      ],
      bad: [
        `GET /${P}/top?${C}=${d.cat.values[1]} answers 1 item, though there are 4`,
        "It cut out the best three first and filtered then. Only one of the three was in the category.",
      ],
      play: [
        tryIt(
          "Find the winner by eye",
          `Send \`GET /${P}\` and look for the highest ${N}.`,
          `It's ${Math.max(...d.nums)}. Now you know what has to come first.`,
        ),
        tryIt(
          "Ask for the top today",
          `Send \`GET /${P}/top\`.`,
          "404 from the route for one row: “top” was taken for an id.",
        ),
      ],
      needs: [
        ["The start page", ["user", "app"], "start page, app, client, user, home", "Shows a few."],
        ["A check of n and category", ["check"], "check, valid, 400, 1 to 10", "Before any work."],
        ["Filter and sort", ["app", "tool"], "sort, filter", "On a copy."],
        ["Cutting", ["app", "tool"], "cut, slice, first n, take", "Last."],
        ["The data", ["data"], `store, data, list, ${P}`, "Only read."],
      ],
      board: [
        [
          "user:Start page",
          "check:n from 1 to 10, or 400",
          "app:Filter and sort a copy",
          "app:Take the first n",
        ],
        [`data:${cap(P)} in the store`],
      ],
      ask: [
        [
          "tie",
          "`b.value - a.value || a.id - b.id`: the second part only counts when the first is 0.",
        ],
        ["n, check", "Test the text for a whole number first, then compare it with 10."],
      ],
      changes: [
        {
          title: "Add the route and check n",
          code: `// GET /${P}/top
router.get("/top", (req, res) => {
  const n = req.query.n === undefined ? "3" : req.query.n;
  if (!/^[1-9]\\d*$/.test(n) || Number(n) > 10) {
    return res.status(400).json({ error: "n must be a whole number from 1 to 10" });
  }
  const items = [...${P}].sort((a, b) => b.${N} - a.${N} || a.id - b.id);
  res.json({ items: items.slice(0, Number(n)) });
});

// GET /${P}/:id`,
          replaces: [`// GET /${P}/:id`],
          note: `Stands above the id route, checks n and sorts a copy. The ${C} filter is still missing.`,
        },
        {
          title: `Filter by ${C}`,
          code: `router.get("/top", (req, res) => {
  const best = ${P}.sort((a, b) => b.${N} - a.${N}).slice(0, req.query.n || 3);
  res.json({ items: best.filter((entry) => !req.query.${C} || entry.${C} === req.query.${C}) });
});

module.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Takes the best and keeps the ones of the category.",
          flaw: "It cuts before it filters, so it often finds too few. It also sorts the shared list, checks nothing, and stands below `/:id`.",
        },
      ],
      defend: [
        [
          "Why must you filter before you take the first n?",
          [
            [
              "Otherwise you get the best of everything, then lose most",
              "best of",
              "lose",
              "too few",
              "fewer",
              "only",
              "all categories",
            ],
            [
              "The top is meant within the category",
              "within",
              "inside",
              "of the category",
              "in that",
            ],
          ],
          "The question is for the best within the category. If I take the first three of everything and filter then, I lose those from other categories and end up with too few, or none.",
        ],
        [
          `There are 40,000 ${P} and the start page is opened 500 times a second. What now?`,
          [
            ["Keep the result for a while", "cache*", "keep", "remember", "minute"],
            ["Or an index, so the database takes the top quickly", "index*", "database", "sorted"],
          ],
          "The top changes seldom, so I'd cache the answer for a minute. Then it's worked out once and not 30,000 times. An index on the value lets the database take the first few without sorting everything.",
        ],
      ],
    };
  },
};

/* ---------------------------------------------------------------- The written rounds */

type Written = RoomParts & { write: string[]; data: Brief["data"]; look: string[] };

const WRITTEN: Record<string, Written> = {
  "shopkart-coupons": {
    write: ["services/pricing.js", "routes/orders.js", "server.js"],
    story: [
      "ShopKart wants to sell with coupons by Friday. The coupons are already in the data, and orders know nothing about them.",
      "Prices are worked out in `services/pricing.js`. Routes only read requests and send answers. Keep it that way.",
    ],
    goals: [
      "The customer sees subtotal, discount and total.",
      "Nobody ever pays less than nothing.",
    ],
    must: [
      "Take an optional `couponCode` with an order, in any capitals.",
      "Answer `subtotal`, `discount` and `total` in whole rupees.",
      "Refuse a code that's unknown, expired or used on too small an order, with the exact messages from the README.",
    ],
    theory: [
      ...LAYERS,
      h("Routes and services"),
      p(
        "A route knows about requests and statuses. A service knows the rules of the business, and nothing about the web. So the rules can be tested without a server, and used again elsewhere.",
      ),
      h("Money"),
      p(
        "Whole numbers only. 10% of ₹1,249 is 124.9, and the ticket says to round down: `Math.floor`. Someone has to decide that, and it isn't you.",
      ),
    ],
    client: [
      [
        "Two coupons",
        "two coupons, several, combine, stack, more than one",
        "One for each order. Otherwise they'd get it for nothing.",
      ],
      ["Expiry", "expire*, last day, until, date", "It's still good on its last day."],
      [
        "A flat coupon on a small order",
        "negative, less than zero, small order, more than",
        "The total never goes below zero.",
      ],
    ],
    traps: [
      "An order that's refused mustn't take an id.",
      "Compare dates as `YYYY-MM-DD` texts, or time zones will play tricks on you.",
    ],
    look: [
      "`coupons` in `data/store.js`: each has a type, a value, a minimum and an expiry date.",
      "`priceOrder` throws an Error whose message goes to the customer.",
    ],
    data: [
      [
        "data/store.js",
        "Products, coupons and orders, in memory.",
        {
          code: "What the customer types",
          type: "`percent` or `flat`",
          minTotal: "The smallest subtotal it's good for",
          expires: "Its last day",
        },
        [
          ["code", "type", "value", "minTotal", "expires"],
          ["SAVE10", "percent", "10", "500", "2099-12-31"],
          ["FLAT100", "flat", "100", "1000", "2099-12-31"],
          ["DIWALI", "percent", "20", "0", "2020-11-30"],
        ],
      ],
    ],
    examples: [
      [
        "POST /orders with 1 backpack and save10",
        '{ "subtotal": 1300, "discount": 130, "total": 1170 }',
        "Small letters are fine. 10% of 1,300 is 130.",
      ],
      [
        "POST /orders with 1 notebook and SAVE10",
        "400, the order is too small",
        "120 is below the minimum of 500.",
      ],
    ],
    bad: [
      '{ "subtotal": 120, "discount": 12 }',
      "The minimum was never checked, so a coupon for large orders works for a notebook.",
    ],
    play: [
      tryIt(
        "Order without a coupon",
        "Send a `POST /orders` with one backpack. What does the answer hold today?",
        "A subtotal and a total, and no discount. After your change it must be there, as 0.",
      ),
      tryIt(
        "Send a coupon today",
        "Add `couponCode` to the same order.",
        "Nothing happens. The customer thinks they saved something.",
      ),
    ],
    needs: [
      ["The checkout", ["user", "app"], "checkout, app, customer, client", "Sends the code."],
      [
        "The coupon rules",
        ["check"],
        "coupon, expired, minimum, valid",
        "Known, not expired, large enough.",
      ],
      [
        "The pricing service",
        ["app", "tool"],
        "price, pricing, discount, service",
        "The only place that knows about money.",
      ],
      ["The orders", ["data"], "order, store, data", "Saved only when all is well."],
    ],
    board: [
      [
        "user:Checkout",
        "app:Order route",
        "tool:Pricing service",
        "check:Coupon valid?",
        "data:Orders",
      ],
    ],
    ask: [
      [
        "where, which file",
        "The rules belong into `services/pricing.js`. The route only passes the code on.",
      ],
      ["round", "Percent coupons are rounded down: `Math.floor`."],
    ],
    changes: [
      {
        title: "Pass the coupon to the pricing",
        file: "routes/orders.js",
        code: "    price = priceOrder(req.body.items, req.body.couponCode);",
        replaces: ["price = priceOrder(req.body.items);"],
        note: "The route hands the code on and knows nothing else about it.",
      },
      {
        title: "Take off the discount",
        file: "services/pricing.js",
        code: "  const coupon = couponCode && coupons.find((entry) => entry.code === couponCode);\n  const discount = coupon ? Math.round((subtotal * coupon.value) / 100) : 0;\n  return { subtotal, discount };",
        replaces: ["return { subtotal };"],
        note: "Finds the coupon and takes off its share.",
        flaw: "It compares with capitals, rounds instead of rounding down, treats a flat ₹100 as 100 per cent, and never looks at the minimum or the date.",
      },
    ],
    defend: [
      [
        "Why did you put the coupon rules into the service and not into the route?",
        [
          ["The route is for requests and answers", "request*", "route", "http", "status", "web"],
          ["Rules can be tested and used again", "test*", "reuse", "again", "other", "one place"],
        ],
        "A route should only read the request and send the answer. The rules about money belong into one place, where I can test them without a server, and where the bill and the app can use the same ones.",
      ],
      [
        "The order is refused because the coupon expired. What must not have happened by then?",
        [
          ["The order isn't saved", "saved", "stored", "pushed", "created", "order"],
          ["No id was taken and no stock changed", "id", "stock", "nothing", "number"],
        ],
        "No order may have been saved. So I work out the price, coupon included, before I create the order. Otherwise a refused order would leave a row behind and use up an id.",
      ],
    ],
  },
  "libraryhub-fines": {
    write: ["services/fines.js", "routes/loans.js"],
    story: [
      "Students complain at LibraryHub's desk: they return a book on its last day and pay ₹5. One got money back for coming early.",
      "The fine is worked out in `services/fines.js`. Read the bug report in the README, then make each case happen.",
    ],
    goals: ["Nobody pays who was on time.", "A return can't be done twice."],
    must: [
      "On the due date or before it, the fine is 0.",
      "Each day late costs ₹5.",
      "An unknown loan is `404`, and one that's already back is `409`.",
    ],
    theory: [
      ...LAYERS,
      h("Off by one"),
      p(
        "Due on the 10th, back on the 10th: zero days late. Due on the 10th, back on the 11th: one. Write such a small table **before** you change the sum.",
      ),
      h("Never below zero"),
      js("Math.max(0, days) * FINE_PER_DAY"),
    ],
    client: [
      ["Early returns", "early, before, negative", "Zero. We don't pay people for being early."],
      ["Holidays", "holiday, sunday, closed", "They count as normal days for now."],
      [
        "Returned twice",
        "twice, again, already returned",
        "It happens when the scanner beeps two times. The first one counts.",
      ],
    ],
    traps: [
      "Taking away the `+ 1` alone still gives money back for early returns.",
      "The route changes the loan before it knows whether that's allowed.",
    ],
    look: [
      "`fineFor` in `services/fines.js`: what's the `+ 1` for?",
      "The route: what happens if `loan` is undefined?",
    ],
    data: [
      [
        "data/store.js",
        "Books and loans, in memory.",
        {
          dueOn: "The last day without a fine",
          returnedOn: "Set when the book comes back",
          fine: "In rupees",
        },
        [
          ["id", "dueOn", "returnedOn", "fine"],
          ["1", "a date", "null", "null"],
        ],
      ],
    ],
    examples: [
      ["Returned on the due date", '{ "fine": 0 }', "The last day is still on time."],
      ["Returned 3 days late", '{ "fine": 15 }', "Three days at ₹5."],
    ],
    bad: [
      '{ "fine": -20 }',
      "Five days early, minus one, times 5. Nobody expected a negative number, and the desk paid it out.",
    ],
    play: [
      tryIt(
        "Make the first bug happen",
        "Return loan 1 on its due date.",
        "₹5. The `+ 1` counts the due date itself as a late day.",
      ),
      tryIt(
        "Return a loan that isn't there",
        "Send the same for loan 999.",
        "The server breaks, because it reads a field of undefined. The caller should get a 404.",
      ),
    ],
    needs: [
      ["The desk", ["user", "app"], "desk, student, app, scanner", "Who returns the book?"],
      [
        "Loan found and still open",
        ["check"],
        "404, 409, already, exists, found",
        "Before anything is changed.",
      ],
      ["The fine", ["app", "tool"], "fine, days late", "In its own service."],
      ["The loan", ["data"], "loan, store, data", "Changed last."],
    ],
    board: [
      ["user:Desk", "check:Loan exists and is still open", "tool:Fine for days late", "data:Loans"],
    ],
    ask: [
      [
        "plus one, +1",
        "It counts the due date as late. Try it with a book returned on its last day.",
      ],
      ["negative, early", "`Math.max(0, days)` keeps early returns at zero."],
    ],
    changes: [
      {
        title: "Refuse a loan that isn't there or is back",
        file: "routes/loans.js",
        code: `  if (!loan) return res.status(404).json({ error: "Loan not found" });
  if (loan.returnedOn) return res.status(409).json({ error: "Already returned" });
  const { returnedOn } = req.body;`,
        replaces: ["const { returnedOn } = req.body;"],
        note: "Both are checked before anything changes. Compare the messages with the README.",
      },
      {
        title: "Repair the fine",
        file: "services/fines.js",
        code: "  const late = daysBetween(loan.dueOn, returnedOn);\n  return late * FINE_PER_DAY;",
        replaces: [
          "const late = daysBetween(loan.dueOn, returnedOn) + 1;",
          "return late * FINE_PER_DAY;",
        ],
        note: "Takes away the + 1 that counted the due date.",
        flaw: "On time is right now, but early returns still give a negative fine. Keep it at zero or more.",
      },
    ],
    defend: [
      [
        "Which cases did you test for the fine, and why these?",
        [
          ["On the due date", "due date", "same day", "last day", "0"],
          ["One day late", "one day", "1 day", "next day", "day after"],
          ["Early", "early", "before"],
        ],
        "I tested the due date itself, one day after it and some days early. The mistakes sit at the edges: the due date is the last day without a fine, the next day the first with one, and early ones mustn't go below zero.",
      ],
      [
        "What should happen when the scanner sends the same return twice?",
        [
          ["The second changes nothing", "nothing", "not change", "ignored", "first", "refuse*"],
          ["It says that it's already back", "409", "already", "tell"],
        ],
        "The first one counts. The second gets a 409 that says it's already returned, and changes nothing. Otherwise a second scan the next day would add a fine for a book that's been on the shelf since yesterday.",
      ],
    ],
  },
  "campuseats-pages": {
    ...(FAMILY["filters"]?.({
      id: "menu",
      company: "CampusEats",
      about: "the canteen's menu",
      path: "menu",
      one: "dish",
      title: "name",
      cat: { field: "category", values: ["meals", "snacks", "drinks"] },
      num: { field: "price", label: "price" },
      flag: { field: "veg", label: "vegetarian" },
      names: Array.from({ length: 12 }, (_, i) => `Dish ${i + 1}`),
      nums: Array.from({ length: 12 }, (_, i) => 20 + i * 10),
      flags: "TTTTTTFFFFFF",
    }) as RoomParts),
    write: ["routes/menu.js"],
    look: [
      "`menu` in `data/store.js`: eleven dishes.",
      "The first handler in `routes/menu.js` sends all of them.",
    ],
    data: [
      [
        "data/store.js",
        "The menu, in memory.",
        { category: "`meals`, `snacks` or `drinks`", veg: "Yes or no", price: "In rupees" },
        [
          ["id", "name", "category", "price", "veg"],
          ["1", "a dish", "meals", "a number", "true"],
        ],
      ],
    ],
    changes: [
      {
        title: "Check the page and the limit",
        code: `  const { page = "1", limit = "5" } = req.query;
  const WHOLE = /^[1-9]\\d*$/;
  if (!WHOLE.test(page) || !WHOLE.test(limit) || Number(limit) > 20) {
    return res.status(400).json({ error: "Invalid query" });
  }
  res.json({ items: menu });`,
        replaces: ["res.json({ items: menu });"],
        note: "Reads page and limit as text and refuses anything that isn't a whole number from 1.",
      },
      {
        title: "Filter by veg",
        code: `  const items = req.query.veg ? menu.filter((item) => item.veg === Boolean(req.query.veg)) : menu;
  res.json({ items });`,
        replaces: ["res.json({ items: menu });"],
        note: "Adds the veg filter.",
        flaw: '`Boolean("false")` is true, so `veg=false` shows the vegetarian dishes. Compare with the text "true", and refuse everything else.',
      },
    ],
  },
};

/* ------------------------------------------------------------------------- Building */

const dataOf = (d: Domain): Pick<Brief, "data" | "look"> => {
  const all = rows(d);
  const fields = ["id", d.title, d.cat.field, d.num.field, d.flag.field];
  return {
    data: [
      [
        "data/store.js",
        `Twelve ${d.path} from ${d.about}, in memory. A database comes later.`,
        {
          id: "A whole number that never changes",
          [d.title]: `What the ${d.one} is called`,
          [d.cat.field]: d.cat.values.map((value) => `\`${value}\``).join(", "),
          [d.num.field]: cap(d.num.label),
          [d.flag.field]: `Yes when it's ${d.flag.label}`,
        },
        [fields, ...all.slice(0, 6).map((row) => fields.map((field) => String(row[field])))],
      ],
    ],
    look: [
      `The types: \`${d.num.field}\` is a number and \`${d.flag.field}\` is true or false, but a query only has texts.`,
      `\`routes/${d.path}.js\`: both handlers read the same list.`,
    ],
  };
};

const cache = new Map<string, PublicSim>();

/** A repo round's room, by its task's id (which its answers are graded under). */
export function repoRoom(taskId: string): PublicSim | undefined {
  const done = cache.get(taskId);
  if (done) return done;
  const info = REPO_ROUNDS.find((round) => round.taskId === taskId);
  const task = getRepoTask(taskId);
  if (!info || !task) return undefined;
  const written = WRITTEN[info.id];
  const generated = generatedRounds().find((entry) => entry.round.taskId === taskId);
  const domain = generated && DOMAINS.find((d) => d.id === generated.domain.id);
  const parts: Written | undefined =
    written ??
    (generated && domain && FAMILY[generated.family.id]
      ? {
          ...(FAMILY[generated.family.id]?.(domain) as RoomParts),
          ...dataOf(domain),
          write: [`routes/${domain.path}.js`],
        }
      : undefined);
  if (!parts) return undefined;
  const room = build(info, task, parts);
  cache.set(taskId, room);
  return room;
}

function build(info: RepoRound, task: Task, parts: Written): PublicSim {
  const { write, ...rest } = parts;
  const main = write[0] ?? "server.js";
  // The data stands below the row of steps; the step that reads it is the first that does work.
  const store = parts.board[1]?.[0]?.replace(/^data:/, "");
  const reader = parts.board[0]?.find((cell) => /^(app|tool):/.test(cell))?.replace(/^\w+:/, "");
  const built = brief({
    id: info.taskId,
    role: "backend",
    difficulty: info.difficulty,
    minutes: info.minutes,
    title: info.title,
    company: info.company,
    hook: info.summary,
    skills: info.skills,
    ...rest,
    arrows: store && reader ? [[store, reader]] : [],
    ignore: [
      "`server.js` only connects the routes.",
      "`package.json`: nothing has to be installed here.",
    ],
    plan: info.plan,
    changes: (rest.changes ?? []).map((change) => ({ file: main, ...change })),
  });
  return {
    round: { ...built.round, title: info.title, stack: "node", write },
    task,
  };
}
