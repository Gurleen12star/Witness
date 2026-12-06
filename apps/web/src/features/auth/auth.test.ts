import { afterEach, describe, expect, it, vi } from "vitest";
import { logIn, passwordChecks, signUp, validateLogIn, validateSignUp } from "./auth";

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

    respond(201, { redirect: "https://evil.example" });
    expect(await signUp(student, { authEndpoint: "https://api.example/auth" })).toEqual({
      kind: "signed-in",
      redirect: "/",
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
