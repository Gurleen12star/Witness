import { COURSES, DESK_COURSES } from "@witness/content";
import {
  DESK_COURSES_INFO,
  isDeskCourseId,
  TRACK_IDS,
  TRACKS,
  type Course,
  type TrackId,
} from "@witness/shared";
import { coursesForTrack } from "@/features/desk/model";

/**
 * The public pages about what Witness teaches: one for each track and one for each course. They
 * are written to HTML at build time (scripts/prerender.mjs) and carry no JavaScript of their own,
 * so a search engine, or a student on a slow phone, gets the whole page at once.
 */

export const slugOf = (id: string) => id.replaceAll("_", "-");

const COURSES_OF: Record<TrackId, readonly Course[]> = {
  full_stack: COURSES,
  ai_ml: coursesForTrack("ai_ml"),
  data_science: coursesForTrack("data_science"),
  fundamentals: coursesForTrack("fundamentals"),
  dsa: coursesForTrack("dsa"),
  hft: coursesForTrack("hft"),
};

/** What each track's page says above its courses, and what its title promises a searcher. */
const WORDS: Record<TrackId, { title: string; lead: string }> = {
  full_stack: {
    title: "Learn full stack web development",
    lead: "Build web apps end to end. Choose the front end, the server and the database you want, write every line yourself, and replay each run to see why it worked or failed.",
  },
  ai_ml: {
    title: "Learn AI and machine learning",
    lead: "From your first line of Python and the maths behind it to deep learning, LLM apps, agents and MLOps. Labs in the browser, problems in real Python, and interviews by role.",
  },
  data_science: {
    title: "Learn data science and data analytics",
    lead: "Excel, SQL, Power BI, Python, statistics and prediction, in the order an analyst needs them. Practise in a real sheet, a real database and real DAX.",
  },
  fundamentals: {
    title: "Learn CS fundamentals: OS, OOP, CN, DBMS and system design",
    lead: "The five subjects behind every software interview, with a Linux terminal, networks you wire up yourself, a real database, and a room to draw and defend system designs.",
  },
  dsa: {
    title: "Learn data structures and algorithms",
    lead: "Every structure and pattern that coding rounds ask, one at a time, in Python, Java, C++ or JavaScript. Then sheets by role and by company.",
  },
  hft: {
    title: "Learn high-frequency trading: quant, C++ and low latency",
    lead: "How markets work, probability and mental arithmetic for quant interviews, statistics and options, modern C++, and systems that answer in microseconds.",
  },
};

export type CatalogPage = {
  /** From the site's root, with slashes at both ends of every folder: `/courses/os/`. */
  path: string;
  title: string;
  description: string;
} & (
  | { kind: "tracks" }
  | { kind: "track"; track: TrackId; lead: string }
  | { kind: "course"; course: Course; track: TrackId; blurb: string }
);

const short = (text: string, most = 158) =>
  text.length <= most ? text : `${text.slice(0, text.lastIndexOf(" ", most - 1))}…`;

export const coursesOf = (track: TrackId) => COURSES_OF[track];
export const trackPath = (track: TrackId) => `/tracks/${slugOf(track)}/`;
export const coursePath = (id: string) => `/courses/${slugOf(id)}/`;

export function catalogPages(): CatalogPage[] {
  const seen = new Set<string>();
  return [
    {
      kind: "tracks",
      path: "/tracks/",
      title: "Six tracks, from first program to first job | Witness",
      description:
        "Full stack, AI and ML, data analytics, DSA, CS fundamentals and high-frequency trading: courses, labs, practice and hiring rounds.",
    },
    ...TRACK_IDS.map((track): CatalogPage => ({
      kind: "track",
      track,
      path: trackPath(track),
      title: `${WORDS[track].title} | Witness`,
      description: short(WORDS[track].lead),
      lead: WORDS[track].lead,
    })),
    // A course on several tracks has one page, under the first track that has it.
    ...TRACK_IDS.flatMap((track) =>
      COURSES_OF[track].flatMap((course): CatalogPage[] => {
        if (seen.has(course.id)) return [];
        seen.add(course.id);
        const blurb = isDeskCourseId(course.id)
          ? DESK_COURSES_INFO[course.id].blurb
          : course.summary;
        return [
          {
            kind: "course",
            course,
            track,
            blurb,
            path: coursePath(course.id),
            title: `${course.title}: course, labs and questions | Witness`,
            description: short(
              `${blurb} Lessons, labs, interview questions and practice problems.`,
            ),
          },
        ];
      }),
    ),
  ];
}

export const headingOf = (track: TrackId) => WORDS[track].title;
export const trackName = (track: TrackId) => TRACKS[track].label;
export const isDeskCourse = (course: Course) => DESK_COURSES.some(({ id }) => id === course.id);
export const modulesOf = (course: Course) =>
  course.levels.flatMap((level) => level.modules.map((module) => ({ level: level.title, module })));
