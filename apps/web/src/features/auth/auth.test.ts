import { afterEach, describe, expect, it, vi } from "vitest";
import {
  institutionLogIn,
  isPersonalEmail,
  logIn,
  passwordChecks,
  providerUrl,
  signUp,
  validateInstitution,
  validateLogIn,
  validateSignUp,
} from "./auth";

const student = { name: "Priya Sharma", email: "priya@college.edu", password: "loops2026" };

function respond(status: number, body?: unknown) {
  const fetchMock = vi.fn(
    async () => new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("validation", () => {
  it("accepts a complete sign-up and explains each missing piece", () => {
    expect(validateSignUp(student)).toEqual({});
    expect(validateSignUp({ name: " ", email: "priya@", password: "short" })).toEqual({
      name: "Enter your name.",
      email: "Enter an email address like name@college.edu.",
      password: "Use at least 8 characters, with a letter and a number.",
    });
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

  it("joins early access, with the email only, while accounts aren't open", async () => {
    const fetchMock = respond(200);
    expect(await signUp(student, { earlyAccessEndpoint: "https://api.example/early" })).toEqual({
      kind: "waitlisted",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example/early",
      expect.objectContaining({ body: JSON.stringify({ email: "priya@college.edu" }) }),
    );
  });

  it("creates the account and follows a same-site redirect only", async () => {
    const fetchMock = respond(201, { redirect: "/app/" });
    expect(await signUp(student, { authEndpoint: "https://api.example/auth/" })).toEqual({
      kind: "signed-in",
      redirect: "/app/",
    });
    expect(fetchMock).toHaveBeenCalledWith("https://api.example/auth/signup", expect.anything());

    for (const elsewhere of ["https://evil.example", "//evil.example", "/\\evil.example"]) {
      respond(201, { redirect: elsewhere });
      expect(await signUp(student, { authEndpoint: "https://api.example/auth" })).toEqual({
        kind: "signed-in",
        redirect: "/",
      });
    }
  });

  it("asks a visitor who signs up too often to wait", async () => {
    respond(429);
    expect(await signUp(student, { authEndpoint: "https://api.example/auth" })).toMatchObject({
      kind: "rejected",
      message: expect.stringMatching(/wait a minute/i),
    });
  });

  it("points a taken email to log in, and passes on the server's reason for bad details", async () => {
    respond(409);
    expect(await signUp(student, { authEndpoint: "https://api.example" })).toMatchObject({
      kind: "rejected",
      field: "email",
    });
    respond(422, { message: "Use your college email." });
    expect(await signUp(student, { authEndpoint: "https://api.example" })).toEqual({
      kind: "rejected",
      message: "Use your college email.",
    });
  });

  it("throws when the server fails, so the form can offer to try again", async () => {
    respond(503);
    await expect(signUp(student, { authEndpoint: "https://api.example" })).rejects.toThrow(/503/);
  });
});

describe("logIn", () => {
  const details = { email: student.email, password: student.password };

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
      field: "password",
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
      field: "password",
    });
    respond(404);
    expect(await institutionLogIn(details, { authEndpoint: "https://api.example" })).toMatchObject({
      field: "email",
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
