/**
 * Who is signing up. The website's dropdowns and the API's checks both read these lists, so they
 * can't disagree. Ids are stored in the database: add new options freely, but never rename or
 * remove an id that accounts already use.
 */

type Option<Id extends string> = { readonly id: Id; readonly label: string };

export const ROLES = [
  { id: "student", label: "Student" },
  { id: "professional", label: "Working professional" },
  { id: "faculty", label: "Faculty or teacher" },
] as const satisfies readonly Option<string>[];

export const DEGREES = [
  { id: "school", label: "School (class 6 to 12)" },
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

export const TRACKS = [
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

export const DEPARTMENTS = [
  { id: "cse_it", label: "Computer science or IT" },
  { id: "ece_eee", label: "Electronics or electrical" },
  { id: "mechanical", label: "Mechanical" },
  { id: "civil", label: "Civil" },
  { id: "sciences", label: "Physics, chemistry or maths" },
  { id: "management", label: "Management or commerce" },
  { id: "school", label: "School teacher" },
  { id: "other", label: "Another department" },
] as const satisfies readonly Option<string>[];

export type Role = (typeof ROLES)[number]["id"];
export type Degree = (typeof DEGREES)[number]["id"];
export type Track = (typeof TRACKS)[number]["id"];
export type TechRole = (typeof JOB_ROLES)["tech"][number]["id"];
export type NonTechRole = (typeof JOB_ROLES)["non_tech"][number]["id"];
export type JobRole = TechRole | NonTechRole;
export type Department = (typeof DEPARTMENTS)[number]["id"];

/** The answers to "I am a…" and its follow-up questions. */
export type Profile =
  | { role: "student"; degree: Degree }
  | { role: "professional"; track: "tech"; jobRole: TechRole }
  | { role: "professional"; track: "non_tech"; jobRole: NonTechRole }
  | { role: "faculty"; department: Department };

/** Roles only an adult can have. Anyone under 18 signs up as a student. */
export const ADULT_ROLES: readonly Role[] = ["professional", "faculty"];

/** The form's answers, which may be incomplete or made up. */
export type ProfileAnswers = {
  role?: string | undefined;
  degree?: string | undefined;
  track?: string | undefined;
  jobRole?: string | undefined;
  department?: string | undefined;
};

export type ProfileField = "role" | "degree" | "track" | "jobRole" | "department";

const has = <Id extends string>(options: readonly Option<Id>[], id: string | undefined): id is Id =>
  options.some((option) => option.id === id);

export const PROFILE_MESSAGES = {
  role: "Choose whether you're a student, a professional or faculty.",
  degree: "Choose what you're studying.",
  track: "Choose tech or non-tech.",
  jobRole: "Choose your role.",
  department: "Choose your department.",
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
    case "student":
      return has(DEGREES, answers.degree)
        ? { ok: true, profile: { role: "student", degree: answers.degree } }
        : fail("degree");
    case "professional":
      if (answers.track === "tech") {
        return has(JOB_ROLES.tech, answers.jobRole)
          ? { ok: true, profile: { role: "professional", track: "tech", jobRole: answers.jobRole } }
          : fail("jobRole");
      }
      if (answers.track === "non_tech") {
        return has(JOB_ROLES.non_tech, answers.jobRole)
          ? {
              ok: true,
              profile: { role: "professional", track: "non_tech", jobRole: answers.jobRole },
            }
          : fail("jobRole");
      }
      return fail("track");
    case "faculty":
      return has(DEPARTMENTS, answers.department)
        ? { ok: true, profile: { role: "faculty", department: answers.department } }
        : fail("department");
    default:
      return fail("role");
  }
}

/** The label to show for a profile, such as "Student, B.E. or B.Tech". */
export function describeProfile(profile: Profile): string {
  const label = <Id extends string>(options: readonly Option<Id>[], id: Id) =>
    options.find((option) => option.id === id)?.label ?? id;
  switch (profile.role) {
    case "student":
      return `Student, ${label(DEGREES, profile.degree)}`;
    case "professional":
      return profile.track === "tech"
        ? `Professional, ${label(JOB_ROLES.tech, profile.jobRole)}`
        : `Professional, ${label(JOB_ROLES.non_tech, profile.jobRole)}`;
    case "faculty":
      return `Faculty, ${label(DEPARTMENTS, profile.department)}`;
  }
}
