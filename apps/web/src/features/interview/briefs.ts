/**
 * The problems an interview's coding round uses, told the way a real one tells them: a situation
 * first, then why each example gives what it gives. The rest (limits, types, tests) comes from the
 * problem itself. `out` holds the examples' answers, so a test notices when a problem changes.
 */
export type Brief = { story: string[]; why: string[]; out: string[] };

export const BRIEFS: Record<string, Brief> = {
  "pf-dsa-search-iv-merge": {
    story: [
      "An office has one meeting room and a display by the door. Every booking is stored as a start and an end, in the order people made them, so the list is not sorted.",
      "The display should only show when the room is busy. Two bookings that overlap, or where one starts at the moment the other ends, are one busy block for the person in front of the door.",
    ],
    why: [
      "Sorted by start: [1, 5], [8, 13], [14, 15], [16, 22], [18, 22]. Only the last two overlap, because 18 comes before 22. Both end at 22, so together they are [16, 22].",
      "[3, 5] touches [5, 8], and [5, 8] overlaps [6, 12]: one block from 3 to 12. [15, 19], [15, 21] and [18, 22] chain into [15, 22].",
      "[2, 7] and [4, 9] overlap and become [2, 9]. The other two stand alone.",
    ],
    out: [
      "[[1, 5], [8, 13], [14, 15], [16, 22]]",
      "[[3, 12], [15, 22]]",
      "[[2, 9], [13, 14], [18, 21]]",
    ],
  },
  "pf-dsa-hashing-hash-piece-sum-count": {
    story: [
      "A wallet app keeps the change of a balance for each day: positive when more money came in than went out, negative the other way round.",
      "An auditor asks how many runs of days, one after another without a gap, changed the balance by exactly `k` in total. Two runs are different if they start or end on another day, even when they overlap.",
    ],
    why: [
      "Two runs add up to 5: [2, 2, 1], and [3, 1, -2, -1, 2, 2].",
      "Only [3, 5, -2] adds up to 6.",
      "Three runs add up to 5: the last day alone, [6, 1, 2, -4], and everything from -3 to the end.",
    ],
    out: ["2", "1", "3"],
  },
  "pf-dsa-pointers-win-text-no-repeat": {
    story: [
      "A typing trainer looks at the keys a student pressed, written as one text of letters.",
      "It wants to show the longest time the student went without pressing the same key twice: a stretch of neighbouring letters in which every letter is different.",
    ],
    why: [
      "“dba” has three different letters, and the next letter is a b again. “abc” is just as long. No stretch of four works.",
      "“dbca” has four different letters. Only four letters appear in the whole text, so it can't be longer.",
      "Every stretch of three contains a letter twice, so “cd”, “ba” or “ad” are the best.",
    ],
    out: ["3", "4", "2"],
  },
  "pf-dsa-search-bin-answer-ship": {
    story: [
      "Parcels wait on a conveyor belt in a port. Their order can't be changed. Every day one ship leaves, loaded with the next parcels from the belt.",
      "The company wants to rent the smallest ship with which everything is gone within `k` days. The same ship is used every day, and a parcel can't be split.",
    ],
    why: [
      "A ship for 17 needs three days: 17, then 5 + 6, then 12. It can't be smaller, because the parcel of 17 has to fit.",
      "A ship for 13 needs three days: 1 + 12, then 4, then 13. The parcel of 13 rules out anything smaller.",
      "Two days: 29, then 15 + 2 + 20 = 37. The other cuts give 44 or 46 for the fuller ship.",
    ],
    out: ["17", "13", "37"],
  },
  "pf-dsa-graphs-gra-wave-rot": {
    story: [
      "Crates of fruit stand in a warehouse on a grid of places. A place is empty (0), or holds a crate that is fresh (1) or rotten (2).",
      "Rot spreads: after each minute, every fresh crate directly beside a rotten one is rotten too. The manager wants to know how many minutes are left until no crate is fresh, or whether some will stay fresh for ever.",
    ],
    why: [
      "After one minute only the crate in the bottom left corner is still fresh. It rots in the second minute, from the one above it.",
      "The rot has to walk to the crate at the top: from (2, 3) to (2, 2), then (1, 2), then (0, 2). That is three minutes.",
      "Both fresh crates stand right beside the rotten one between them, so one minute is enough.",
    ],
    out: ["2", "3", "1"],
  },
  "pf-dsa-heaps-heap-near-euclid-list": {
    story: [
      "A delivery app knows where its riders are, as points on a map with the restaurant at (0, 0).",
      "When an order comes in, it offers it to the `k` riders nearest to the restaurant. Comparing x² + y² is enough: the root would not change who is nearer.",
    ],
    why: [
      "The distances are 20, 145, 89, 106 and 145. The three smallest are clear. Two riders are at 145, and [-8, 9] stands first in the list.",
      "The distances are 128, 100, 58, 10 and 89. The nearest two are 10 and 58.",
      "The distances are 117, 65, 68, 106, 97 and 90. The nearest three are 65, 68 and 90.",
    ],
    out: [
      "[[-8, 9], [-5, -9], [-5, 8], [-4, 2]]",
      "[[-1, -3], [3, -7]]",
      "[[-8, 2], [-1, -8], [9, -3]]",
    ],
  },
  "pf-dsa-greedy-gre-text-labels": {
    story: [
      "A film is described as a text: each letter is one shot, and the letter says which camera took it.",
      "The editor wants to cut the film into as many parts as possible, so that the work can be shared. All shots of one camera must end up in the same part. The order of the shots stays as it is.",
    ],
    why: [
      "Camera c took the first shot and the last one, so everything between them is one part.",
      "The last a is at index 7, and c and d lie before it. So the first part has 8 shots, and the b is left for a second one.",
      "a and d reach into each other: d starts at index 1 and ends at index 7. Everything is one part.",
    ],
    out: ["[9]", "[8, 1]", "[8]"],
  },
  "pf-dsa-hashing-hash-idea-chain-1": {
    story: [
      "A cinema has a list of the free seats of one long row. The list is in no order, and a seat may be in it twice.",
      "A group wants to sit side by side. How many friends can sit together at most?",
    ],
    why: [
      "No two free seats are neighbours, so one person is all that fits.",
      "Seats 1 and 2 are neighbours, and so are 9 and 10. Nothing longer.",
      "Seats 10, 11, 12, 13, 14 and 15 are all free, though they are spread over the list.",
    ],
    out: ["1", "2", "6"],
  },
  "pf-dsa-graphs-gra-arrow-possible": {
    story: [
      "A college plans its courses. Some courses need another one first: `[a, b]` says that course a has to be finished before course b can begin.",
      "Before the plan is printed, it must be checked: is there any order in which a student can take all `n` courses? If two courses wait for each other, directly or over others, there isn't.",
    ],
    why: [
      "The order 3, 2, 0, 1 respects every arrow.",
      "1 comes before 3, 3 before 2, and 2 before 1 again: a circle, so none of the three can be first.",
      "The order 0, 3, 4, 5, 6, 1, 2 works.",
    ],
    out: ["True", "False", "True"],
  },
  "pf-dsa-greedy-gre-walk-jump-few": {
    story: [
      "A robot crosses a river on stones in a line, and begins on the first. The number on a stone says how far it can jump from there at most. It may also jump less far.",
      "Each jump costs battery. Find the smallest number of jumps to the last stone, or say that it can't be reached.",
    ],
    why: [
      "From index 0 to 1, from there four places to 5, and one more to 6. With two jumps the robot gets no farther than index 5.",
      "The first stone allows four places, which is the last stone.",
      "From 0 to 2, and from 2 to 4. One jump would only reach index 3.",
    ],
    out: ["3", "1", "2"],
  },
  "pf-product-analytics-log-visits": {
    story: [
      "A shop's app writes a line into its log for every action: who, in which minute, and what they did. The product team wants to know how many visits there were, not how many actions.",
      "A visit is a run of actions by one user without a long pause. If more than `gap` minutes pass between two actions of the same user, the second one begins a new visit. A pause of exactly `gap` minutes does not.",
    ],
    why: [
      "User 1: 21 and 34 are 13 minutes apart, one visit. User 2: 4, 18 and 24 belong together, 55 is new: two visits. User 3: 10, 44 and 62 are all far apart: three visits.",
      "User 1 pauses 22 minutes before 66 and 13 before 33: three visits. User 2 has two, user 3 has three.",
      "User 1 has three visits (30, 60 and 87 are more than 25 minutes apart), user 2 has two, and user 3 has two.",
    ],
    out: ["6", "8", "7"],
  },
  "pf-data-analysis-cl-dedupe": {
    story: [
      "Two systems send customer records to the same table. A customer who was changed is sent again with a higher version, and sometimes the same version arrives twice with a correction in it.",
      "Before the report runs, only the newest row of each customer may be left. With equal versions, the row that arrived later wins.",
    ],
    why: [
      "Id 1 has version 4 twice, and the later row holds 93. Id 3 also has version 4 twice, and the later one holds 28.",
      "Id 2 has version 3 twice: 16 came later. Id 3 has version 1 twice: 61 came later.",
      "Every id has one highest version: 2 for id 1, 3 for id 2, and 2 for id 3.",
    ],
    out: [
      "[[1, 4, 93], [3, 4, 28]]",
      "[[1, 2, 33], [2, 3, 16], [3, 1, 61]]",
      "[[1, 2, 46], [2, 3, 58], [3, 2, 86]]",
    ],
  },
  "pf-ml-ml-knn": {
    story: [
      "You have a small table of examples. Each has two measurements, x and y, and a class: 0 or 1. A new point arrives, and you should say which class it most likely has.",
      "Use the oldest idea there is: look at the three nearest examples and take the class that most of them have. No library, just the calculation.",
    ],
    why: [
      "The squared distances are 65, 113, 232, 81 and 360. The nearest three have the classes 0, 1 and 1, so the answer is 1.",
      "The nearest three are at 25, 26 and 41, with the classes 0, 1 and 0.",
      "The nearest three are at 45, 65 and 89, with the classes 0, 0 and 1.",
    ],
    out: ["1", "0", "0"],
  },
  "pf-time-series-ts-gap-fill": {
    story: [
      "A sensor sends one value each minute. Sometimes the connection drops, and -1 is stored in place of the value.",
      "Before the series goes into a chart or a model, the holes have to be filled: put each missing value on the straight line between the last known value before the hole and the first known one after it.",
    ],
    why: [
      "The hole lies halfway between 86 and 80, so it becomes 83.",
      "Halfway between 18 and 71 is 44.5, rounded down 44. Halfway between 7 and 98 is 52.5, rounded down 52.",
      "Nothing is missing, so the series stays as it is.",
    ],
    out: [
      "[84, 66, 35, 86, 83, 80]",
      "[50, 18, 44, 71, 45, 7, 52, 98]",
      "[46, 71, 88, 88, 100, 21]",
    ],
  },
  "pf-python-ml-py-log": {
    story: [
      "It is Monday morning, and the log of the weekend has a few thousand lines. Each begins with a level (`WARN` or `ERROR`), then the place it came from, then a message.",
      "Write the report that tells the team where to look first: for each place with at least one `ERROR`, how many there were, the worst place on top. Warnings don't count.",
    ],
    why: [
      "mail and web both have two errors. With equal counts the names decide, and mail comes before web.",
      "mail has two errors, api and web have one each.",
      "web has two errors. db and mail have one each, and db comes first by name.",
    ],
    out: ['["mail 2", "web 2"]', '["mail 2", "api 1", "web 1"]', '["web 2", "db 1", "mail 1"]'],
  },
  "pf-hft-markets-mk-walk": {
    story: [
      "The sell side of an order book lists what is on offer: a price, and how many pieces can be bought at it. The best price stands first.",
      "A large order doesn't get the best price for everything. It takes all pieces of the first level, then goes on to the next. Work out what an order for `n` pieces costs before it is sent.",
    ],
    why: [
      "20 pieces at 102 and one at 103: 2,040 + 103 = 2,143.",
      "11 pieces at 103 and one at 104: 1,133 + 104 = 1,237.",
      "The first level is enough: 9 × 102 = 918.",
    ],
    out: ["2143", "1237", "918"],
  },
  "pf-hft-systems-sy-reorder": {
    story: [
      "An exchange numbers its messages 1, 2, 3 and so on. On the network some arrive twice, and some overtake others.",
      "Your feed handler may only pass a message on when all messages before it have been passed on. Messages that come too early wait. After each arrival, report how many have been passed on so far.",
    ],
    why: [
      "Message 2 never arrives, so 4, 5, 6 and 7 all wait, and the count stays at 1.",
      "The third arrival is number 1 again. It is ignored, and the count stays at 2.",
      "Number 1 arrives twice, then everything comes in order.",
    ],
    out: ["[1, 1, 1, 1, 1, 1]", "[1, 2, 2, 3, 4, 5, 6]", "[1, 1, 2, 3, 4, 5, 6]"],
  },
  "pf-hft-systems-limit-log-through": {
    story: [
      "An API protects itself against users who send too much. Each user may have at most `limit` requests let through in any span of `span` seconds.",
      "A request that is refused doesn't count against the user. You get the times of one user's requests, in order, and decide for each whether it is let through.",
    ],
    why: [
      "4 and 7 are let through. At 8 and 12 both are still inside the last 9 seconds. At 16 they are out, so two more get through, and these block 20, 21 and 22.",
      "5 is let through and blocks everything until 12. 15 gets through and blocks 17 and 19.",
      "3, 7 and 12 are let through. At 7 the request at 3 is exactly 4 seconds old, which is no longer inside the span.",
    ],
    out: ["[1, 1, 0, 0, 1, 1, 0, 0, 0]", "[1, 0, 0, 0, 1, 0, 0]", "[1, 0, 1, 0, 0, 1, 0, 0]"],
  },
  "pf-hft-lowlat-ll-direct": {
    story: [
      "A program is slow because of memory, and you want to count how often it finds its data in the cache. The cache is the simplest kind: every block of 64 bytes has exactly one line it can stand in.",
      "When an address is read and its block is in its line, that is a hit. If another block is there, or nothing, it is a miss, and the block takes the line over. The cache is empty at the start.",
    ],
    why: [
      "The addresses lie in the blocks 2, 4, 4, 4, 4, 2, 3, 3 and 3. Each block misses once and then stays: 9 − 3 = 6 hits.",
      "390 falls into block 6 and 178 into block 2, which pushes block 5 out. Block 8 then pushes block 2 out. Only 595, 537 and 541 find their block.",
      "Five reads find their block again: 43, 236, 369, 377 and 344.",
    ],
    out: ["6", "3", "5"],
  },
};

const of = (...names: string[]) => names.map((name) => `pf-${name}`);
/** Which of them a track's interview draws from. */
export const ROUND_TASKS = {
  full_stack: of(
    "dsa-search-iv-merge",
    "hft-systems-limit-log-through",
    "dsa-pointers-win-text-no-repeat",
    "dsa-graphs-gra-arrow-possible",
    "dsa-hashing-hash-piece-sum-count",
    "dsa-greedy-gre-text-labels",
  ),
  dsa: of(
    "dsa-hashing-hash-piece-sum-count",
    "dsa-search-iv-merge",
    "dsa-graphs-gra-wave-rot",
    "dsa-search-bin-answer-ship",
    "dsa-pointers-win-text-no-repeat",
    "dsa-heaps-heap-near-euclid-list",
    "dsa-graphs-gra-arrow-possible",
    "dsa-greedy-gre-walk-jump-few",
    "dsa-hashing-hash-idea-chain-1",
    "dsa-greedy-gre-text-labels",
  ),
  fundamentals: of(
    "dsa-hashing-hash-idea-chain-1",
    "dsa-search-iv-merge",
    "hft-systems-limit-log-through",
    "dsa-graphs-gra-arrow-possible",
    "dsa-pointers-win-text-no-repeat",
    "dsa-graphs-gra-wave-rot",
  ),
  data_science: of(
    "product-analytics-log-visits",
    "data-analysis-cl-dedupe",
    "python-ml-py-log",
    "time-series-ts-gap-fill",
  ),
  ai_ml: of(
    "ml-ml-knn",
    "time-series-ts-gap-fill",
    "python-ml-py-log",
    "dsa-heaps-heap-near-euclid-list",
    "data-analysis-cl-dedupe",
  ),
  hft: of(
    "hft-markets-mk-walk",
    "hft-systems-sy-reorder",
    "hft-systems-limit-log-through",
    "hft-lowlat-ll-direct",
    "dsa-hashing-hash-piece-sum-count",
  ),
};
