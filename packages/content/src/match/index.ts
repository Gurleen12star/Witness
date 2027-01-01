import { MATCH_SKILLS, type MatchSkill } from "./skills.js";

export * from "./skills.js";

/** How a skill of the advert stands on the resume. */
export type MatchState = "proven" | "named" | "near" | "missing";
export type SkillMatch = {
  skill: MatchSkill;
  /** The advert asks for it as a must, or says it would be nice. */
  must: boolean;
  /** How often the advert names it. */
  asked: number;
  state: MatchState;
  /** The line of the resume that shows it best. */
  line: string | null;
  /** For `near`: what's there instead. */
  instead: string | null;
};
export type ResumeCheck = {
  id: string;
  ok: boolean;
  title: string;
  /** What to do about it, or why it's good. */
  text: string;
  /** Lines it's about. */
  lines?: string[];
};
export type MatchResult = {
  /** From 0 to 100: the advert's skills the resume shows, the musts twice. */
  score: number;
  skills: SkillMatch[];
  /** On the resume, and not asked for. */
  extra: MatchSkill[];
  checks: ResumeCheck[];
  title: string | null;
};

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patterns = new Map<string, RegExp>();
/** A whole word: “java” isn't in “javascript”, “c” isn't in “c++”. */
function pattern(word: string): RegExp {
  let known = patterns.get(word);
  if (!known) {
    known = new RegExp(`(?<![a-z0-9+#])${escape(word)}(?![a-z0-9+#])`, "gi");
    patterns.set(word, known);
  }
  known.lastIndex = 0;
  return known;
}
const count = (text: string, word: string) => [...text.matchAll(pattern(word))].length;
export const names = (text: string, skill: MatchSkill) =>
  skill.words.reduce((sum, word) => sum + count(text, word), 0);

const NICE =
  /\b(nice to have|good to have|preferred|preferably|a plus|is a plus|bonus|desirable|optional|advantage)\b/i;
/** A short line without a full stop is a heading, and holds for the lines under it. */
const isHeading = (line: string) =>
  line.length < 60 && !/[.;,]$/.test(line) && !/^[-•*·]/.test(line);

/** The advert's lines, each with whether what it asks for is only nice to have. */
function askedLines(advert: string): { text: string; nice: boolean }[] {
  let under = false;
  return advert.split("\n").flatMap((raw) => {
    const text = raw.trim();
    if (!text) return [];
    if (isHeading(text)) {
      under = NICE.test(text);
      return [{ text, nice: under }];
    }
    return [{ text, nice: under || NICE.test(text) }];
  });
}

const SKILL_HEADING =
  /^(technical |key |core |soft )?(skills?|technologies|tech stack|tools|languages)\b/i;
const HEADING = /^[A-Z][A-Za-z &/]{2,40}:?$/;
/** Lines of the resume, apart: those that only list skills, and those that say what was done. */
function resumeLines(resume: string): { text: string; lists: boolean }[] {
  let inSkills = false;
  return resume.split("\n").flatMap((raw) => {
    const text = raw.trim();
    if (!text) return [];
    if (SKILL_HEADING.test(text)) {
      inSkills = true;
      return [{ text, lists: true }];
    }
    if (HEADING.test(text) || /^[A-Z &/]{4,40}:?$/.test(text)) inSkills = false;
    return [
      {
        text,
        lists:
          inSkills ||
          (text.split(/[,|•·]/).length >= 5 && !/\b(i|using|with|built|made)\b/i.test(text)),
      },
    ];
  });
}

const WEIGHT: Record<MatchState, number> = { proven: 1, named: 0.6, near: 0.3, missing: 0 };

export function matchResume(resume: string, advert: string): MatchResult {
  const asked = askedLines(advert);
  const mine = resumeLines(resume);
  const has = new Map<string, { proof: string | null; listed: string | null }>();
  for (const skill of MATCH_SKILLS) {
    const lines = mine.filter((line) => names(line.text, skill) > 0);
    if (!lines.length) continue;
    // The line that says the most is the best proof: one with a number, then the longest.
    const proof = lines
      .filter((line) => !line.lists)
      .sort(
        (a, b) =>
          Number(/\d/.test(b.text)) - Number(/\d/.test(a.text)) || b.text.length - a.text.length,
      )[0];
    has.set(skill.id, {
      proof: proof?.text ?? null,
      listed: lines.find((line) => line.lists)?.text ?? null,
    });
  }
  const skills: SkillMatch[] = MATCH_SKILLS.flatMap((skill) => {
    const lines = asked.filter((line) => names(line.text, skill) > 0);
    if (!lines.length) return [];
    const own = has.get(skill.id);
    const near = own ? undefined : skill.near?.find((id) => has.has(id));
    const state: MatchState = own ? (own.proof ? "proven" : "named") : near ? "near" : "missing";
    return [
      {
        skill,
        must: lines.some((line) => !line.nice),
        asked: lines.reduce((sum, line) => sum + names(line.text, skill), 0),
        state,
        line: own?.proof ?? own?.listed ?? null,
        instead: MATCH_SKILLS.find((entry) => entry.id === near)?.label ?? null,
      },
    ];
  }).sort((a, b) => Number(b.must) - Number(a.must) || b.asked - a.asked);
  const weigh = (entry: SkillMatch) => (entry.must ? 2 : 1);
  const most = skills.reduce((sum, entry) => sum + weigh(entry), 0);
  const got = skills.reduce((sum, entry) => sum + weigh(entry) * WEIGHT[entry.state], 0);
  const wanted = new Set(skills.map((entry) => entry.skill.id));
  return {
    score: most ? Math.round((got / most) * 100) : 0,
    skills,
    extra: MATCH_SKILLS.filter((skill) => has.has(skill.id) && !wanted.has(skill.id)),
    checks: checkResume(resume),
    title: titleOf(advert),
  };
}

/** The job's title, when one of the first lines says it. */
function titleOf(advert: string): string | null {
  const line = advert
    .split("\n")
    .slice(0, 6)
    .map((entry) => entry.replace(/^(?:job title|role|position|title)\s*[:-]\s*/i, "").trim())
    .find((entry) =>
      /\b(engineer|developer|analyst|scientist|trader|manager|intern|internship|architect|researcher|trainee|consultant|tester)\b/i.test(
        entry,
      ),
    );
  return line && line.length <= 80 ? line : null;
}

const WEAK =
  /^(?:[-•*·–]\s*)?(responsible for|worked on|helped|assisted|involved in|participated in|was part of|did|handled|learned|learnt|tried|exposure to|familiar with)\b/i;
const BULLET = /^[-•*·–▪◦]\s*/;
const PRIVATE: [RegExp, string][] = [
  [/\b(date of birth|dob|d\.o\.b)\b/i, "date of birth"],
  [/\b(marital status|married|unmarried)\b/i, "marital status"],
  [/\b(father'?s name|mother'?s name)\b/i, "your parents' names"],
  [/\b(religion|caste|nationality)\b/i, "religion, caste or nationality"],
  [/\b(aadhaar|aadhar|pan (?:card|no|number)|passport (?:no|number))\b/i, "ID numbers"],
];

/** Lines that say what the student did. */
const workLines = (resume: string) =>
  resume
    .split("\n")
    .map((line) => line.trim())
    .filter(
      (line) =>
        BULLET.test(line) ||
        (line.split(/\s+/).length >= 7 && /^[A-Z]/.test(line) && !/[@|]/.test(line)),
    );

/** What makes any resume easier to say yes to, whatever the job. */
export function checkResume(resume: string): ResumeCheck[] {
  const words = resume.split(/\s+/).filter(Boolean).length;
  const work = workLines(resume);
  const numbered = work.filter((line) => /\d/.test(line.replace(/\b(19|20)\d\d\b/g, "")));
  const weak = work.filter((line) => WEAK.test(line));
  const hasMail = /[\w.+-]+@[\w-]+\.[\w.]+/.test(resume);
  const hasPhone = /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/.test(resume);
  const hasLink = /\b(?:github\.com|gitlab\.com|linkedin\.com|https?:\/\/)/i.test(resume);
  const hasProjects = /\bprojects?\b/i.test(resume);
  const secret = PRIVATE.filter(([test]) => test.test(resume)).map(([, name]) => name);
  const share = work.length ? numbered.length / work.length : 0;
  return [
    {
      id: "contact",
      ok: hasMail && hasPhone,
      title: "They can reach you",
      text:
        hasMail && hasPhone
          ? "Your email address and phone number are there."
          : `Add ${[...(hasMail ? [] : ["your email address"]), ...(hasPhone ? [] : ["your phone number"])].join(" and ")} at the top.`,
    },
    {
      id: "links",
      ok: hasLink,
      title: "They can see your work",
      text: hasLink
        ? "There's a link. Open it yourself once more: does it show your best project first?"
        : "Add a link to your GitHub, or to one project that runs. Many people open it before they read on.",
    },
    {
      id: "projects",
      ok: hasProjects,
      title: "There are projects",
      text: hasProjects
        ? "For a student, this is the strongest part. Put it before the list of skills."
        : "Add two projects: what it does, what you built it with, and what came out of it.",
    },
    {
      id: "numbers",
      ok: work.length > 0 && share >= 0.4,
      title: "Lines with numbers",
      text: work.length
        ? `${String(numbered.length)} of ${String(work.length)} lines about your work hold a number. ${share >= 0.4 ? "Good: numbers are remembered." : "How many users, how much faster, how many rows? Only write what's true."}`
        : "No lines about what you did were found. Write three for each project.",
      ...(share < 0.4 ? { lines: work.filter((line) => !/\d/.test(line)).slice(0, 3) } : {}),
    },
    {
      id: "verbs",
      ok: weak.length === 0,
      title: "Lines begin with what you did",
      text: weak.length
        ? `${String(weak.length)} ${weak.length === 1 ? "line begins" : "lines begin"} weakly. Say what *you* did: built, wrote, measured, fixed, cut.`
        : "No line hides behind “responsible for” or “helped with”.",
      ...(weak.length ? { lines: weak.slice(0, 3) } : {}),
    },
    {
      id: "length",
      ok: words >= 180 && words <= 750,
      title: "One page",
      text:
        words < 180
          ? `It has only ${String(words)} words. A page for a student has 300 to 600.`
          : words > 750
            ? `It has ${String(words)} words, more than a page. Cut what this job doesn't ask for.`
            : `${String(words)} words fit on one page.`,
    },
    {
      id: "private",
      ok: secret.length === 0,
      title: "Nothing that isn't their business",
      text: secret.length
        ? `Take out ${secret.join(", ")}. It doesn't help you, and it may be misused.`
        : "No date of birth, no ID numbers.",
    },
  ];
}

/** Puts a line of a resume together from its three parts, without adding anything. */
export function resumeLine(did: string, using: string, result: string): string {
  const clean = (text: string) => text.trim().replace(/[.;,\s]+$/, "");
  const [a, b, c] = [clean(did), clean(using), clean(result)];
  if (!a) return "";
  const first = a.charAt(0).toUpperCase() + a.slice(1);
  return `${first}${b ? ` with ${b}` : ""}${c ? `, ${c.charAt(0).toLowerCase()}${c.slice(1)}` : ""}.`;
}
