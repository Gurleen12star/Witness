/**
 * Interview preparation: three lists of 50 practice problems each, for the kinds of interviews
 * a student in India is likely to sit.
 *
 * Every problem is one of Witness's own, in our own words. What comes from outside is only the
 * pointer: a company is shown on a problem only when a public page says that company asked that
 * question (or, marked as a topic, asked about that subject). Those pages are candidates' own
 * accounts, anonymous and unchecked, so they are labelled as reports and never as facts.
 */

export type InterviewListId = "product" | "service" | "placement";

export type InterviewSource = { label: string; url: string };

/** A public report that a company asked this, or asked about this subject. */
export type InterviewReport = {
  company: string;
  source: InterviewSource;
  /** "question": the page names this question. "topic": it names the subject, such as SQL. */
  level: "question" | "topic";
};

export type InterviewItem = {
  /** The practice problem's id. */
  id: string;
  /** Its place in the list, from 1. */
  number: number;
  reports: InterviewReport[];
};

export type InterviewList = {
  id: InterviewListId;
  title: string;
  /** Who it is for, in a line. */
  lead: string;
  /** What the interviews it is drawn from usually look like. */
  about: string;
  items: InterviewItem[];
};

/** The public pages the reports point to. */
const SOURCES = {
  namaste: {
    label: "NamasteDev: JavaScript questions by company",
    url: "https://namastedev.com/topics/namaste-interview-introduction/javascript-interview-questions-by-company",
  },
  scribd: {
    label: "One Stop Frontend Interview Questions (a third-party list, unverified)",
    url: "https://www.scribd.com/document/823475181/One-Stop-Frontend-Interview-Questions-Preview",
  },
  microsoft: {
    label: "GreatFrontEnd: Microsoft front end interview guide",
    url: "https://www.greatfrontend.com/interviews/company/microsoft/questions-guides",
  },
  flipkartTree: {
    label: "LeetCode Discuss: Frontend Interview Experience, Flipkart (Feb 2026)",
    url: "https://leetcode.com/discuss/post/7594200/frontend-interview-experience-flipkart-b-wy9m",
  },
  flipkartPoles: {
    label: "Glassdoor: Flipkart interview reviews",
    url: "https://www.glassdoor.co.in/Interview/Flipkart-Interview-E300494-RVW80680441.htm",
  },
  flipkartUi: {
    label: "GeeksforGeeks: Flipkart interview experience, UI Engineer I",
    url: "https://www.geeksforgeeks.org/flipkart-interview-experience-for-ui-engineer-i/amp/",
  },
  amazonSql: {
    label: "Amazon and Microsoft SQL interview questions (candidate-shared)",
    url: "https://shaikblogz.blogspot.com/2025/06/amazon-and-microsoft-asked-these-sql.html",
  },
  amazonJoins: {
    label: "LearnSQL: Amazon SQL interview questions",
    url: "https://learnsql.com/blog/amazon-sql-interview-questions/",
  },
  tcsSql: {
    label: "Glassdoor: TCS fresher interview (SQL queries, OOPs, DBMS)",
    url: "https://www.glassdoor.com/Interview/Tata-Consultancy-Services-Interview-E13461-RVW98406983.htm",
  },
  tcsWeb: {
    label: "Glassdoor: TCS interview (HTML, CSS, JS and SQL questions)",
    url: "https://www.glassdoor.co.in/Interview/Tata-Consultancy-Services-Interview-E13461-RVW88679893.htm",
  },
  tcsNqt: {
    label: "GUVI: TCS NQT coding question patterns",
    url: "https://www.guvi.in/blog/tcs-nqt-coding-questions/",
  },
  cognizantBasics: {
    label: "Glassdoor: Cognizant React developer interview",
    url: "https://www.glassdoor.com/Interview/Cognizant-Interview-E8014-RVW78924951.htm",
  },
  cognizantFirst: {
    label: "Glassdoor: Cognizant front end developer interview",
    url: "https://www.glassdoor.co.in/Interview/Cognizant-Interview-E8014-RVW70647504.htm",
  },
  cognizantForm: {
    label: "Glassdoor: Cognizant React developer interview (forms)",
    url: "https://www.glassdoor.ca/Interview/Cognizant-Interview-E8014-RVW40358315.htm",
  },
  cognizantSemantic: {
    label: "Glassdoor: Cognizant front end interview (semantic HTML, CSS)",
    url: "https://www.glassdoor.com/Interview/Cognizant-Interview-E8014-RVW88095384.htm",
  },
} satisfies Record<string, InterviewSource>;

type SourceKey = keyof typeof SOURCES;
type ReportRow = [company: string, source: SourceKey, level?: "topic"];

/** Which problems a public page ties to which companies, by problem id. */
const REPORTS: Record<string, ReportRow[]> = {
  "p-js-debounce-fires": [
    ["Flipkart", "namaste"],
    ["Amazon", "namaste"],
  ],
  "p-js-curry-add": [
    ["Amazon", "namaste"],
    ["Flipkart", "flipkartUi"],
  ],
  "p-js-deep-clone": [["Flipkart", "namaste"]],
  "p-js-event-loop-order": [["Amazon", "namaste"]],
  "p-js-promise-all-model": [["Amazon", "namaste"]],
  "p-js-flat-to-tree": [["Flipkart", "flipkartTree"]],
  "p-js-throttle-fires": [
    ["Google", "scribd"],
    ["Meta", "scribd"],
    ["Tekion", "scribd"],
  ],
  "p-js-retry-attempts": [
    ["Amazon", "scribd"],
    ["Flipkart", "scribd"],
    ["Adobe", "scribd"],
    ["PayPal", "scribd"],
    ["Swiggy", "scribd"],
  ],
  "p-js-pipe-fns": [["Adobe", "scribd"]],
  "p-js-event-emitter": [["Microsoft", "microsoft"]],
  "p-js-max-water": [["Flipkart", "flipkartPoles"]],
  "p-js-first-unique": [["Cognizant", "cognizantFirst"]],
  "p-js-unique": [["Cognizant", "cognizantBasics"]],
  "p-js-once-fn": [["Cognizant", "cognizantBasics", "topic"]],
  "p-js-is-prime": [["TCS", "tcsNqt"]],
  "p-js-palindrome": [["TCS", "tcsNqt"]],
  "p-js-armstrong": [["TCS", "tcsNqt"]],
  "p-pg-second-no-limit": [
    ["Amazon", "amazonSql"],
    ["Microsoft", "amazonSql"],
  ],
  "p-pg-every-month": [
    ["Amazon", "amazonSql"],
    ["Microsoft", "amazonSql"],
  ],
  "p-pg-top-paid-per-dept": [["Amazon", "amazonJoins", "topic"]],
  "p-pg-second-salary": [["TCS", "tcsSql", "topic"]],
  "p-pg-duplicate-emails": [["TCS", "tcsSql", "topic"]],
  "p-pg-rows-to-delete": [["TCS", "tcsSql", "topic"]],
  "p-pg-strong-depts": [["TCS", "tcsSql", "topic"]],
  "p-pg-dept-sizes": [["TCS", "tcsSql", "topic"]],
  "p-pg-never-ordered": [["TCS", "tcsSql", "topic"]],
  "p-pg-orders-per-customer": [["TCS", "tcsSql", "topic"]],
  "p-pg-who-ordered-what": [["TCS", "tcsSql", "topic"]],
  "p-pg-earns-more": [["TCS", "tcsSql", "topic"]],
  "p-re-signup-errors": [["Cognizant", "cognizantForm"]],
  "p-ht-landmarks": [["Cognizant", "cognizantSemantic", "topic"]],
  "p-ht-login-form": [["TCS", "tcsWeb", "topic"]],
};

const CODES = { ht: "html", cs: "css", js: "javascript", re: "react", no: "node", pg: "postgres" };
type Code = keyof typeof CODES;

/** A list as short "course:problem" strings, in the order a student should meet them. */
const LISTS: Record<InterviewListId, string> = {
  product: `
    js: debounce-fires throttle-fires curry-add pipe-fns memoize-fn once-fn event-emitter lru-cache
        deep-clone flatten-object flat-to-tree deep-equal event-loop-order retry-attempts
        promise-all-model my-map my-reduce flatten two-sum longest-unique-substring max-water
        trapping-water merge-intervals min-stack top-k-frequent product-except-self word-break
        count-islands
    pg: second-no-limit every-month top-paid-per-dept second-per-dept latest-order-each
        order-number days-to-next above-own-average
    cs: dead-centre sticky-header auto-fit mobile-stack
    ht: landmarks
    re: like-button counter todo-add search-filter tabs signup-errors
    no: paginate signup-validate not-found`,
  service: `
    pg: second-salary second-no-limit duplicate-emails rows-to-delete strong-depts dept-sizes
        never-ordered orders-per-customer who-ordered-what earns-more empty-departments
        where-and-having above-average toppers
    js: reverse-string palindrome fibonacci factorial is-prime anagram count-vowels second-largest
        unique first-unique list-duplicates fizzbuzz armstrong once-fn my-map event-loop-order
    ht: login-form image-alt landmarks timetable branch-select full-page
    cs: space-between three-columns nav-row dead-centre mobile-stack button-hover
    re: counter todo-add signup-errors list-courses show-hide live-greeting
    no: create-note login`,
  placement: `
    js: sum-digits count-digits reverse-number leap-year armstrong perfect-number strong-number
        is-prime gcd lcm factorial fibonacci power-of-two to-binary count-primes pyramid
        reverse-string palindrome count-vowels anagram pangram count-words title-case char-count
        second-largest missing-number rotate move-zeros unique list-duplicates max-subarray
        binary-search bubble-sort two-sum merge-sorted stairs
    pg: second-salary dept-average city-count strong-depts toppers top-three never-ordered
        orders-per-customer
    ht: login-form timetable
    cs: dead-centre button-hover
    re: counter todo-add`,
};

const META: Record<InterviewListId, Pick<InterviewList, "title" | "lead" | "about">> = {
  product: {
    title: "Product companies: top 50",
    lead: "The questions product companies keep returning to, from helpers you write yourself to SQL with window functions.",
    about:
      "Product-company loops lean on JavaScript depth, machine coding and data structures. Many of these ask you to build a small utility, so each is checked with hidden cases.",
  },
  service: {
    title: "Service companies: top 50",
    lead: "The basics that TCS, Cognizant, Infosys, Wipro and Accenture style rounds are built on.",
    about:
      "Service-company technical rounds ask a lot of SQL, web basics and short programs. Expect questions about your project too, which no practice problem can cover.",
  },
  placement: {
    title: "Campus placement: top 50",
    lead: "The short programs and SQL queries that campus coding tests repeat year after year.",
    about:
      "Campus tests favour numbers, strings and arrays you can solve quickly and correctly. Practise until the standard ones take a few minutes.",
  },
};

function expand(text: string): string[] {
  const ids: string[] = [];
  for (const line of text.split(/\n(?=\s*[a-z]{2}:)/)) {
    const match = /^\s*([a-z]{2}):\s*([\s\S]*)$/.exec(line);
    if (!match?.[1] || !match[2]) continue;
    const code = match[1] as Code;
    if (!(code in CODES)) throw new Error(`Unknown course code ${code}`);
    for (const slug of match[2].split(/\s+/).filter(Boolean)) ids.push(`p-${code}-${slug}`);
  }
  return ids;
}

const reportsOf = (id: string): InterviewReport[] =>
  (REPORTS[id] ?? []).map(([company, source, level]) => ({
    company,
    source: SOURCES[source],
    level: level ?? "question",
  }));

export const INTERVIEW: InterviewList[] = (Object.keys(LISTS) as InterviewListId[]).map((id) => ({
  id,
  ...META[id],
  items: expand(LISTS[id]).map((problem, index) => ({
    id: problem,
    number: index + 1,
    reports: reportsOf(problem),
  })),
}));

export const getInterviewList = (id: string): InterviewList | undefined =>
  INTERVIEW.find((list) => list.id === id);

/** The companies a list's reports name, the most reported first. */
export function interviewCompanies(list: InterviewList): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of list.items)
    for (const company of new Set(item.reports.map((report) => report.company)))
      counts.set(company, (counts.get(company) ?? 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
