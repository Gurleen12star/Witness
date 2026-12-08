/**
 * Who is signing up. The website's dropdowns and the API's checks both read these lists, so they
 * can't disagree. Ids are stored in the database: add new options freely, but never rename or
 * remove an id that accounts already use.
 */

export type Option<Id extends string> = { readonly id: Id; readonly label: string };

export const ROLES = [
  { id: "school_student", label: "School student" },
  { id: "college_student", label: "College student" },
  { id: "professional", label: "Working professional" },
] as const satisfies readonly Option<string>[];

export const SCHOOL_CLASSES = [
  { id: "class_6", label: "Class 6" },
  { id: "class_7", label: "Class 7" },
  { id: "class_8", label: "Class 8" },
  { id: "class_9", label: "Class 9" },
  { id: "class_10", label: "Class 10" },
  { id: "class_11", label: "Class 11" },
  { id: "class_12", label: "Class 12" },
] as const satisfies readonly Option<string>[];

export const DEGREES = [
  { id: "diploma", label: "Diploma or polytechnic" },
  { id: "be_btech", label: "B.E. or B.Tech" },
  { id: "bca", label: "BCA" },
  { id: "bsc", label: "B.Sc" },
  { id: "bcom", label: "B.Com" },
  { id: "ba", label: "B.A." },
  { id: "me_mtech", label: "M.E. or M.Tech" },
  { id: "mca", label: "MCA" },
  { id: "msc", label: "M.Sc" },
  { id: "mba", label: "MBA" },
  { id: "phd", label: "PhD" },
  { id: "other", label: "Something else" },
] as const satisfies readonly Option<string>[];

/** A professional's field. Not the learning tracks, which are in onboarding.ts. */
export const WORK_TRACKS = [
  { id: "tech", label: "Tech" },
  { id: "non_tech", label: "Non-tech" },
] as const satisfies readonly Option<string>[];

export const JOB_ROLES = {
  tech: [
    { id: "software_developer", label: "Software developer or engineer" },
    { id: "data_ai", label: "Data, AI or machine learning" },
    { id: "devops_cloud", label: "DevOps or cloud" },
    { id: "testing_qa", label: "Testing or QA" },
    { id: "security", label: "Cybersecurity" },
    { id: "it_support", label: "IT support or networking" },
    { id: "other_tech", label: "Another tech role" },
  ],
  non_tech: [
    { id: "product", label: "Product management" },
    { id: "design", label: "Design" },
    { id: "marketing", label: "Marketing" },
    { id: "sales", label: "Sales or business development" },
    { id: "operations", label: "Operations" },
    { id: "finance", label: "Finance or accounting" },
    { id: "hr", label: "HR or recruiting" },
    { id: "other_non_tech", label: "Another non-tech role" },
  ],
} as const satisfies Record<string, readonly Option<string>[]>;

export type Role = (typeof ROLES)[number]["id"];
export type SchoolClass = (typeof SCHOOL_CLASSES)[number]["id"];
export type Degree = (typeof DEGREES)[number]["id"];
export type Track = (typeof WORK_TRACKS)[number]["id"];
export type TechRole = (typeof JOB_ROLES)["tech"][number]["id"];
export type NonTechRole = (typeof JOB_ROLES)["non_tech"][number]["id"];
export type JobRole = TechRole | NonTechRole;

/** The answers to "I am a…" and its follow-up question. */
export type Profile =
  | { role: "school_student"; schoolClass: SchoolClass }
  | { role: "college_student"; degree: Degree }
  | { role: "professional"; track: "tech"; jobRole: TechRole }
  | { role: "professional"; track: "non_tech"; jobRole: NonTechRole };

/** Roles only an adult can have. Anyone under 18 signs up as a school or college student. */
export const ADULT_ROLES: readonly Role[] = ["professional"];

/** The form's answers, which may be incomplete or made up. */
export type ProfileAnswers = {
  role?: string | undefined;
  schoolClass?: string | undefined;
  degree?: string | undefined;
  track?: string | undefined;
  jobRole?: string | undefined;
};

export type ProfileField = "role" | "schoolClass" | "degree" | "track" | "jobRole";

/** True when `id` is one of the options. Narrows it to that option's id. */
export const isOption = <Id extends string>(
  options: readonly Option<Id>[],
  id: unknown,
): id is Id => typeof id === "string" && options.some((option) => option.id === id);

/** The label of an option, or the id itself if the list doesn't have it. */
export const labelOf = <Id extends string>(options: readonly Option<Id>[], id: Id): string =>
  options.find((option) => option.id === id)?.label ?? id;

export const PROFILE_MESSAGES = {
  role: "Choose school student, college student or working professional.",
  schoolClass: "Choose your class.",
  degree: "Choose what you're studying.",
  track: "Choose tech or non-tech.",
  jobRole: "Choose your role.",
} as const satisfies Record<ProfileField, string>;

/**
 * Checks the answers and returns a complete profile, or the first unanswered question. Only the
 * questions for the chosen role count; answers to the others are ignored.
 */
export function readProfile(
  answers: ProfileAnswers,
): { ok: true; profile: Profile } | { ok: false; field: ProfileField; message: string } {
  const fail = (field: ProfileField) => ({
    ok: false as const,
    field,
    message: PROFILE_MESSAGES[field],
  });
  switch (answers.role) {
    case "school_student":
      return isOption(SCHOOL_CLASSES, answers.schoolClass)
        ? { ok: true, profile: { role: "school_student", schoolClass: answers.schoolClass } }
        : fail("schoolClass");
    case "college_student":
      return isOption(DEGREES, answers.degree)
        ? { ok: true, profile: { role: "college_student", degree: answers.degree } }
        : fail("degree");
    case "professional":
      if (answers.track === "tech") {
        return isOption(JOB_ROLES.tech, answers.jobRole)
          ? { ok: true, profile: { role: "professional", track: "tech", jobRole: answers.jobRole } }
          : fail("jobRole");
      }
      if (answers.track === "non_tech") {
        return isOption(JOB_ROLES.non_tech, answers.jobRole)
          ? {
              ok: true,
              profile: { role: "professional", track: "non_tech", jobRole: answers.jobRole },
            }
          : fail("jobRole");
      }
      return fail("track");
    default:
      return fail("role");
  }
}

/** A profile in words, such as "College student, B.E. or B.Tech". */
export function describeProfile(profile: Profile): string {
  switch (profile.role) {
    case "school_student":
      return `School student, ${labelOf(SCHOOL_CLASSES, profile.schoolClass)}`;
    case "college_student":
      return `College student, ${labelOf(DEGREES, profile.degree)}`;
    case "professional":
      return profile.track === "tech"
        ? `Professional, ${labelOf(JOB_ROLES.tech, profile.jobRole)}`
        : `Professional, ${labelOf(JOB_ROLES.non_tech, profile.jobRole)}`;
  }
}
