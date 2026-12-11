import { afterEach, describe, expect, it, vi } from "vitest";
import { LEGAL_VERSIONS } from "@witness/shared";
import {
  logOut,
  ageToday,
  institutionLogIn,
  needsParent,
  readError,
  type SignUpInput,
  isPersonalEmail,
  logIn,
  passwordChecks,
  providerUrl,
  signUp,
  validateInstitution,
  validateLogIn,
  validateSignUp,
} from "./auth";

const NOW = new Date("2026-12-07T06:00:00Z");

const student: SignUpInput = {
  name: "Priya Sharma",
  email: "priya@college.edu",
  password: "loops2026",
  confirmPassword: "loops2026",
  dateOfBirth: "2004-05-17",
  role: "college_student",
  schoolClass: "",
  degree: "be_btech",
  track: "",
  jobRole: "",
  acceptTerms: true,
};

function respond(status: number, body?: unknown) {
  const fetchMock = vi.fn(
    // The parameters give the mock's calls a type tests can read.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async (_url: string, _init?: RequestInit) =>
      new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const sentBody = (fetchMock: ReturnType<typeof respond>) =>
  JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));

afterEach(() => vi.unstubAllGlobals());

describe("validation", () => {
  it("accepts a complete sign-up and explains each missing piece", () => {
    expect(validateSignUp(student, NOW)).toEqual({});
    expect(
      validateSignUp(
        {
          ...student,
          name: " ",
          email: "priya@",
          password: "short",
          confirmPassword: "",
          dateOfBirth: "",
          role: "",
          acceptTerms: false,
        },
        NOW,
      ),
    ).toEqual({
      name: "Enter your name.",
      email: "Enter an email address like name@college.edu.",
      dateOfBirth: "Enter your date of birth.",
      role: "Choose school student, college student or working professional.",
      password: "Use at least 8 characters, with a letter and a number.",
      confirmPassword: "Type your password again.",
      acceptTerms: "Accept the Terms and Privacy Notice to continue.",
    });
  });

  it("needs the password typed the same twice", () => {
    expect(validateSignUp({ ...student, confirmPassword: "loops2027" }, NOW)).toEqual({
      confirmPassword: "The passwords don't match.",
    });
  });

  it("asks the follow-up for the chosen role only", () => {
    expect(validateSignUp({ ...student, degree: "" }, NOW)).toEqual({
      degree: "Choose what you're studying.",
    });
    expect(validateSignUp({ ...student, role: "professional", degree: "" }, NOW)).toEqual({
      track: "Choose tech or non-tech.",
    });
    expect(validateSignUp({ ...student, role: "professional", track: "tech" }, NOW)).toEqual({
      jobRole: "Choose your role.",
    });
    expect(validateSignUp({ ...student, role: "school_student" }, NOW)).toEqual({
      schoolClass: "Choose your class.",
    });
    expect(
      validateSignUp({ ...student, role: "school_student", schoolClass: "class_10" }, NOW),
    ).toEqual({});
  });

  it("checks the age: real date, old enough, adults for working professionals", () => {
    expect(validateSignUp({ ...student, dateOfBirth: "2004-02-30" }, NOW).dateOfBirth).toBe(
      "Enter your date of birth.",
    );
    expect(validateSignUp({ ...student, dateOfBirth: "2030-01-01" }, NOW).dateOfBirth).toBe(
      "Enter your date of birth.",
    );
    expect(validateSignUp({ ...student, dateOfBirth: "2016-01-01" }, NOW).dateOfBirth).toMatch(
      /13 and over/,
    );
    expect(validateSignUp({ ...student, dateOfBirth: "2009-01-01" }, NOW)).toEqual({});
    expect(
      validateSignUp(
        {
          ...student,
          dateOfBirth: "2009-01-01",
          role: "professional",
          track: "tech",
          jobRole: "security",
        },
        NOW,
      ).role,
    ).toMatch(/18 or over/);
  });

  it("says the age back, in India's calendar", () => {
    expect(ageToday("2008-12-08", new Date("2026-12-07T18:00:00Z"))).toBe(17);
    expect(ageToday("2008-12-08", new Date("2026-12-07T20:00:00Z"))).toBe(18);
    expect(ageToday("2008-13-08", NOW)).toBeNull();
    expect(needsParent("2009-01-01", NOW)).toBe(true);
    expect(needsParent("2004-01-01", NOW)).toBe(false);
  });

  it("checks password length and the letter-and-number mix separately", () => {
    expect(passwordChecks("abcdefgh").map((check) => check.met)).toEqual([true, false]);
    expect(passwordChecks("ab1").map((check) => check.met)).toEqual([false, true]);
    expect(passwordChecks("पासवर्ड123").every((check) => check.met)).toBe(true);
  });

  it("needs an email and a password to log in", () => {
    expect(validateLogIn({ email: "priya@college.edu", password: "x" })).toEqual({});
    expect(Object.keys(validateLogIn({ email: "", password: "" }))).toEqual(["email", "password"]);
  });
});

describe("signUp", () => {
  it("sends nothing when no service is connected", async () => {
    const fetchMock = respond(200);
    expect(await signUp(student, {})).toEqual({ kind: "not-open" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("signs in a pretend student in a demo build, sending nothing", async () => {
    const fetchMock = respond(200);
    expect(await signUp(student, { demo: true })).toEqual({
      kind: "signed-in",
      redirect: "../start/",
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(JSON.parse(sessionStorage.getItem("witness-demo-student") ?? "null")).toEqual({
      name: student.name,
      role: student.role,
    });
    sessionStorage.clear();
  });

  it("uses the real accounts API even when demo is set", async () => {
    respond(202);
    expect(await signUp(student, { demo: true, authEndpoint: "https://api.example/auth" })).toEqual(
      {
        kind: "check-email",
      },
    );
  });

  it("joins early access, with the email only, while accounts aren't open", async () => {
    const fetchMock = respond(200);
    expect(await signUp(student, { earlyAccessEndpoint: "https://api.example/early" })).toEqual({
      kind: "waitlisted",
    });
    expect(sentBody(fetchMock)).toEqual({ email: "priya@college.edu" });
  });

  it("sends the answers for the chosen role and the versions accepted, then asks to check email", async () => {
    const fetchMock = respond(202, { status: "verify_email" });
    expect(
      await signUp(
        { ...student, track: "tech", jobRole: "data_ai", schoolClass: "class_9" },
        { authEndpoint: "https://api.example/auth/" },
      ),
    ).toEqual({ kind: "check-email" });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.example/auth/signup");
    expect(sentBody(fetchMock)).toEqual({
      name: "Priya Sharma",
      email: "priya@college.edu",
      password: "loops2026",
      confirmPassword: "loops2026",
      dateOfBirth: "2004-05-17",
      role: "college_student",
      degree: "be_btech",
      acceptTerms: true,
      termsVersion: LEGAL_VERSIONS.terms,
      privacyVersion: LEGAL_VERSIONS.privacy,
    });
  });

  it("puts the server's reasons on the fields they belong to", async () => {
    respond(400, {
      error: {
        code: "invalid_request",
        message: "Check the highlighted details.",
        fields: { role: "Choose one." },
      },
    });
    expect(await signUp(student, { authEndpoint: "https://api.example" })).toEqual({
      kind: "rejected",
      fields: { role: "Choose one." },
    });
  });

  it("explains refusals that aren't about one field", async () => {
    respond(403, {
      error: {
        code: "parental_consent_required",
        message: "Students under 18 need a parent's permission.",
      },
    });
    expect(await signUp(student, { authEndpoint: "https://api.example" })).toEqual({
      kind: "rejected",
      message: "Students under 18 need a parent's permission.",
    });
    respond(429);
    expect(await signUp(student, { authEndpoint: "https://api.example" })).toMatchObject({
      message: expect.stringMatching(/Too many tries/),
    });
  });

  it("throws when the server fails or answers oddly, so the form can offer to try again", async () => {
    respond(503);
    await expect(signUp(student, { authEndpoint: "https://api.example" })).rejects.toThrow(/503/);
    respond(400, "not json we know");
    await expect(signUp(student, { authEndpoint: "https://api.example" })).rejects.toThrow(/400/);
  });
});

describe("readError", () => {
  it("keeps only the strings it expects, cut to size", async () => {
    const error = await readError(
      new Response(
        JSON.stringify({
          error: { code: "x", message: "m".repeat(500), fields: { email: "e", role: 3 } },
        }),
      ),
    );
    expect(error).toEqual({ code: "x", message: "m".repeat(300), fields: { email: "e" } });
    expect(await readError(new Response("<html>"))).toBeNull();
  });
});

describe("logIn", () => {
  const details = { email: student.email, password: student.password };

  it("logs in as a pretend student in a demo build, straight to the dashboard", async () => {
    expect(await logIn(details, { demo: true })).toEqual({
      kind: "signed-in",
      redirect: "../dashboard/",
    });
    sessionStorage.clear();
  });

  it("can't log in before accounts open", async () => {
    expect(await logIn(details, { earlyAccessEndpoint: "https://api.example/early" })).toEqual({
      kind: "not-open",
    });
  });

  it("logs in, and explains a wrong password or too many tries", async () => {
    respond(200);
    expect(await logIn(details, { authEndpoint: "https://api.example" })).toEqual({
      kind: "signed-in",
      redirect: "/",
    });
    respond(401);
    expect(await logIn(details, { authEndpoint: "https://api.example" })).toMatchObject({
      kind: "rejected",
      fields: { password: expect.any(String) },
    });
    respond(403, { error: { code: "account_suspended", message: "This account is suspended." } });
    expect(await logIn(details, { authEndpoint: "https://api.example" })).toEqual({
      kind: "rejected",
      message: "This account is suspended.",
    });
    respond(429);
    expect(await logIn(details, { authEndpoint: "https://api.example" })).toMatchObject({
      kind: "rejected",
      message: expect.stringMatching(/Too many tries/),
    });
  });
});

describe("college accounts", () => {
  const details = { email: "21CSE042@College.edu.in ", password: "Temp-2026" };

  it("needs a college email, not a personal one, and the college's password", () => {
    expect(validateInstitution(details)).toEqual({});
    expect(isPersonalEmail("riya@Gmail.com")).toBe(true);
    expect(isPersonalEmail("riya@college.edu.in")).toBe(false);
    expect(validateInstitution({ email: "riya@yahoo.co.in", password: "" })).toEqual({
      email: "Use the email your college gave you, not a personal one like Gmail.",
      password: "Enter the password your college gave you.",
    });
    expect(validateInstitution({ email: "riya", password: "x" }).email).toMatch(/college email/);
  });

  it("can't log in before college accounts open", async () => {
    expect(await institutionLogIn(details, {})).toEqual({ kind: "not-open" });
  });

  it("logs in with the email in lower case, and explains each refusal", async () => {
    const fetchMock = respond(200, { redirect: "/app/" });
    expect(await institutionLogIn(details, { authEndpoint: "https://api.example" })).toEqual({
      kind: "signed-in",
      redirect: "/app/",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example/institution/login",
      expect.objectContaining({
        body: JSON.stringify({ email: "21cse042@college.edu.in", password: "Temp-2026" }),
      }),
    );
    respond(401);
    expect(await institutionLogIn(details, { authEndpoint: "https://api.example" })).toMatchObject({
      fields: { password: expect.any(String) },
    });
    respond(404);
    expect(await institutionLogIn(details, { authEndpoint: "https://api.example" })).toMatchObject({
      fields: { email: expect.any(String) },
    });
    respond(403);
    expect(await institutionLogIn(details, { authEndpoint: "https://api.example" })).toMatchObject({
      message: expect.stringMatching(/paused/),
    });
    respond(500);
    await expect(
      institutionLogIn(details, { authEndpoint: "https://api.example" }),
    ).rejects.toThrow();
  });
});

describe("providerUrl", () => {
  it("points at the accounts API's OAuth start for each provider", () => {
    expect(providerUrl("google", "signup", { authEndpoint: "https://api.example/auth/" })).toBe(
      "https://api.example/auth/oauth/google?intent=signup",
    );
    expect(providerUrl("github", "login", { authEndpoint: "/api/auth" })).toBe(
      `${window.location.origin}/api/auth/oauth/github?intent=login`,
    );
  });

  it("is null with no accounts API", () => {
    expect(providerUrl("google", "login", {})).toBeNull();
  });
});

describe("logOut", () => {
  it("ends the session on the server, sending the cookie", async () => {
    const fetchMock = respond(204);
    await logOut({ authEndpoint: "https://api.example.com/auth/" });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.example.com/auth/logout");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: "POST", credentials: "include" });
  });

  it("forgets the demo student and needs no network", async () => {
    sessionStorage.setItem("witness-demo-student", JSON.stringify({ name: "Asha", role: "x" }));
    const fetchMock = respond(204);
    await logOut({ demo: true });
    expect(sessionStorage.getItem("witness-demo-student")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("still resolves when the network is down", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("offline"))),
    );
    await expect(logOut({ authEndpoint: "https://api.example.com/auth" })).resolves.toBeUndefined();
  });
});
