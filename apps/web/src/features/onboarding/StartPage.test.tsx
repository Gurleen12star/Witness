import { buildPlan, type OnboardingAnswers, type OnboardingDraft } from "@witness/shared";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OptionCards } from "./OptionCards";
import { PlanView } from "./Setup";
import { dailyFor, setupLines } from "./setup-plan";
import { StartPage } from "./StartPage";
import { reactionFor, stackOnDesk } from "./reactions";
import { isAnswered, resumeAt, STEP_IDS, STEPS } from "./steps";

/** Pretends the student asked for reduced motion, so nothing waits on an animation. */
function reduceMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: reduce && query.includes("reduce"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
}

beforeEach(() => {
  vi.stubGlobal("scrollTo", () => {});
  reduceMotion(true);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const answers: OnboardingAnswers = {
  intent: "learn",
  track: "full_stack",
  experience: "none",
  webLevel: "new",
  goals: ["placement"],
  target: "product",
  style: "code",
  daily: "min_30",
  deadline: "weeks_6",
  stackMode: "decide",
};

const question = () => screen.getByRole("heading", { level: 1 });
const card = (name: RegExp) => screen.getByRole("radio", { name });

// The preview keeps a finished questionnaire in this browser: each test starts as a new student.
beforeEach(() => localStorage.clear());

describe("OptionCards", () => {
  const options = [
    { id: "a", label: "Alpha", description: "First" },
    { id: "b", label: "Beta", description: "Second" },
    { id: "c", label: "Gamma", description: "Third", soon: true },
  ] as const;

  it("reports one pick per click, says how it was picked, and lets a chosen card be clicked again", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    const { rerender } = render(
      <>
        <h2 id="q">Pick one</h2>
        <OptionCards
          name="q"
          labelledBy="q"
          options={options}
          value={undefined}
          onPick={onPick}
          layout="list"
        />
      </>,
    );
    expect(screen.getByRole("radiogroup", { name: "Pick one" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /Alpha/ }));
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenLastCalledWith("a", "pointer");

    rerender(
      <>
        <h2 id="q">Pick one</h2>
        <OptionCards
          name="q"
          labelledBy="q"
          options={options}
          value="a"
          onPick={onPick}
          layout="list"
        />
      </>,
    );
    // Clicking the chosen card again confirms it, so the page can move on.
    await user.click(screen.getByRole("radio", { name: /Alpha/ }));
    expect(onPick).toHaveBeenCalledTimes(2);
    expect(onPick).toHaveBeenLastCalledWith("a", "pointer");

    // Arrow keys choose without moving on.
    await user.keyboard("{ArrowDown}");
    expect(onPick).toHaveBeenLastCalledWith("b", "keyboard");
  });

  it("shows options that aren't open yet, and keeps them from being chosen", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    render(
      <OptionCards
        name="q"
        labelledBy="q"
        options={options}
        value={undefined}
        onPick={onPick}
        layout="list"
      />,
    );
    const soon = screen.getByRole("radio", { name: /Gamma/ });
    expect(soon).toBeDisabled();
    expect(within(soon.parentElement as HTMLElement).getByText("Soon")).toBeInTheDocument();
    await user.click(soon);
    expect(onPick).not.toHaveBeenCalled();
  });

  it("holds the rest of a multi-choice question once the most are chosen", () => {
    render(
      <OptionCards
        name="q"
        labelledBy="q"
        options={options.slice(0, 2)}
        value={["a"]}
        onPick={() => {}}
        multiple
        max={1}
        layout="list"
      />,
    );
    expect(screen.getByRole("checkbox", { name: /Alpha/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /Beta/ })).toBeDisabled();
  });
});

describe("the questions", () => {
  it("knows which question to pick up from", () => {
    expect(resumeAt({})).toBe(0);
    expect(resumeAt({ intent: "learn", track: "full_stack" })).toBe(STEP_IDS.indexOf("experience"));
    expect(isAnswered("goals", { goals: [] })).toBe(false);
    expect(isAnswered("stack", { stackMode: "choose", stack: { frontend: "react" } })).toBe(false);
    expect(isAnswered("stack", { stackMode: "decide" })).toBe(true);
    expect(resumeAt(answers)).toBe(STEP_IDS.length - 1);
  });

  it("suggests the smallest daily target that meets the deadline", () => {
    expect(dailyFor(20)).toBe("min_30");
    expect(dailyFor(30)).toBe("min_30");
    expect(dailyFor(95)).toBe("min_120");
    expect(dailyFor(500)).toBe("min_120");
  });

  it("describes the set-up in terms of this student's plan", () => {
    const lines = setupLines(buildPlan(answers));
    expect(lines).toHaveLength(6);
    expect(lines[2]).toBe("Picking your stack: React, Node.js and Express and PostgreSQL");
    expect(lines[4]).toBe("Preparing your first lesson: HTML, lecture 1: your first web page");
  });
});

describe("StartPage (preview, without an accounts API)", () => {
  it("walks through every question and sets up the plan", async () => {
    const user = userEvent.setup();
    render(<StartPage config={{}} />);
    expect(
      await screen.findByRole("heading", { name: "What are you here for?" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Preview: answers stay on this page/)).toBeInTheDocument();
    expect(question()).toHaveTextContent("What are you here for?");
    expect(card(/Lab practicals and viva/)).toBeDisabled();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");

    // A click moves on by itself; the heading of the new question takes focus.
    await user.click(card(/Start learning/));
    await waitFor(() => expect(question()).toHaveTextContent("Which track do you want to learn?"));
    expect(question()).toHaveFocus();
    // Every track is open: the others continue with a questionnaire on their own page.
    expect(card(/AI and machine learning/)).toBeEnabled();
    expect(card(/Data science and analytics/)).toBeEnabled();
    expect(card(/Fundamentals/)).toBeEnabled();
    expect(card(/DSA for coding rounds/)).toBeEnabled();
    expect(card(/High-frequency trading/)).toBeEnabled();
    await user.click(card(/Full stack web development/));
    await waitFor(() => expect(question()).toHaveTextContent("How much code have you written?"));

    // Continue without an answer explains what's missing.
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose an answer to continue.");

    // Number keys pick too.
    await user.keyboard("1");
    await waitFor(() =>
      expect(question()).toHaveTextContent("How well do you know web development?"),
    );
    await user.keyboard("1");
    await waitFor(() => expect(question()).toHaveTextContent("What do you want from full stack?"));

    // Goals: up to two, then Continue.
    await user.click(screen.getByRole("checkbox", { name: /Get placed/ }));
    expect(question()).toHaveTextContent("What do you want from full stack?");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() =>
      expect(question()).toHaveTextContent("Which companies are you aiming for?"),
    );

    // Back keeps the answers given.
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("checkbox", { name: /Get placed/ })).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await user.click(card(/Product companies/));
    await waitFor(() => expect(question()).toHaveTextContent("How do you like to learn?"));
    await user.click(card(/Code first/));
    await waitFor(() =>
      expect(question()).toHaveTextContent("How much time can you give each day?"),
    );
    await user.click(card(/30 minutes/));
    await waitFor(() => expect(question()).toHaveTextContent("When do you want to finish?"));
    await user.click(card(/In 3 months/));
    await waitFor(() => expect(question()).toHaveTextContent("Your language and stack"));

    // Choosing the stack needs all three parts.
    await user.click(card(/I'll choose/));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Choose a front end, a back end and a database",
    );
    await user.click(card(/Decide for me/));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    // Last: how the roadmap is made. Picking one sets the workspace up.
    await waitFor(() => expect(question()).toHaveTextContent("How should we make your roadmap?"));
    await user.click(card(/Plan it from my answers/));

    // The plan: a beginner starts at HTML lecture 1; three months at 30 minutes is tight.
    expect(
      await screen.findByRole("heading", { name: "Your workspace is ready" }),
    ).toBeInTheDocument();
    expect(screen.getByText("HTML, lecture 1: your first web page")).toBeInTheDocument();
    expect(screen.getByText("Start here")).toBeInTheDocument();
    expect(screen.getByText("Tight")).toBeInTheDocument();
    const stack = screen.getByRole("region", { name: "Your stack" });
    expect(within(stack).getByText("PostgreSQL")).toBeInTheDocument();

    // Taking the suggested daily time updates the plan.
    await user.click(screen.getByRole("button", { name: "Make it 2 hours or more a day" }));
    await waitFor(() => expect(screen.queryByText("Tight")).not.toBeInTheDocument());

    // Changing answers goes back to the first question with everything kept.
    await user.click(screen.getByRole("button", { name: "Change my answers" }));
    expect(question()).toHaveTextContent("What are you here for?");
    expect(card(/Start learning/)).toBeChecked();
  });

  it("waits a moment after a click before moving on, so the choice is seen", async () => {
    reduceMotion(false);
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<StartPage config={{}} />);
    await screen.findByRole("heading", { name: "What are you here for?" });
    await user.click(card(/Start learning/));
    expect(question()).toHaveTextContent("What are you here for?");
    expect(card(/Start learning/)).toBeChecked();
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(question()).toHaveTextContent("Which track do you want to learn?");
  });

  it("fills in the plan beside the questions, and each filled row goes back to its question", async () => {
    const user = userEvent.setup();
    render(<StartPage config={{}} />);
    await screen.findByRole("heading", { name: "What are you here for?" });
    const panel = screen.getByRole("complementary", { name: "Your plan so far" });
    expect(within(panel).getByText("0 of 10")).toBeInTheDocument();
    await user.click(card(/Start learning/));
    await waitFor(() => expect(question()).toHaveTextContent("Which track"));
    expect(within(panel).getByText("1 of 10")).toBeInTheDocument();
    fireEvent.click(
      within(panel).getByRole("button", { name: /^Here for:\s*Start learning\. Change it$/ }),
    );
    expect(question()).toHaveTextContent("What are you here for?");
    expect(
      within(panel).getByRole("button", { name: /^Track:\s*not answered yet$/ }),
    ).toBeDisabled();
  });
});

describe("PlanView", () => {
  it("asks for a later deadline when no daily time would be enough", async () => {
    const user = userEvent.setup();
    const sixWeeks = { ...answers, deadline: "weeks_6" } as const;
    const plan = buildPlan(sixWeeks);
    expect(plan.pace).toMatchObject({ status: "tight" });
    const onChangeDeadline = vi.fn();
    render(
      <PlanView
        plan={plan}
        answers={sixWeeks}
        firstName="Priya"
        busy={false}
        onUseDaily={() => {}}
        onChangeAnswers={() => {}}
        onChangeDeadline={onChangeDeadline}
        continueHref="/"
      />,
    );
    expect(screen.getByText("Too tight")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Make it/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Change my deadline" }));
    expect(onChangeDeadline).toHaveBeenCalled();
  });
});

describe("StartPage (with the accounts API)", () => {
  const config = { authEndpoint: "https://api.example/auth" };
  const json = (status: number, body: unknown) =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json" },
      }),
    );

  it("sends a signed-out visitor to log in", async () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { ...window.location, replace });
    vi.stubGlobal(
      "fetch",
      vi.fn(() => json(401, { error: { code: "unauthorized", message: "Log in" } })),
    );
    render(<StartPage config={config} />);
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(expect.stringMatching(/\/auth\/.*mode=login/)),
    );
  });

  it("picks up where the student left off and saves new answers", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url.endsWith("/auth/session")) return json(200, { user: { name: "Priya Sharma" } });
      if (init?.method === "PUT") return json(200, { answers: {} });
      return json(200, {
        onboarding: {
          available: true,
          answers: { intent: "learn", track: "full_stack" },
          completedAt: null,
          plan: null,
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<StartPage config={config} />);
    await waitFor(() => expect(question()).toHaveTextContent("How much code have you written?"));
    await user.click(card(/None yet/));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.example/me/onboarding",
        expect.objectContaining({ method: "PUT" }),
      ),
    );
    const put = fetchMock.mock.calls.find(([, init]) => init?.method === "PUT");
    expect(JSON.parse(String(put?.[1]?.body))).toEqual({
      answers: { intent: "learn", track: "full_stack", experience: "none" },
    });
    expect(await screen.findByText("Saved")).toBeInTheDocument();
  });

  it("shows a finished plan, and tells other roles their set-up is coming", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        url.endsWith("/auth/session")
          ? json(200, { user: { name: "Priya Sharma" } })
          : json(200, {
              onboarding: {
                available: true,
                answers,
                completedAt: "2026-12-08T10:00:00Z",
                plan: buildPlan(answers),
              },
            }),
      ),
    );
    const { unmount } = render(<StartPage config={config} />);
    expect(
      await screen.findByRole("heading", { name: "Priya, your workspace is ready" }),
    ).toBeInTheDocument();
    unmount();

    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        url.endsWith("/auth/session")
          ? json(200, { user: { name: "Aarav" } })
          : json(200, {
              onboarding: { available: false, answers: {}, completedAt: null, plan: null },
            }),
      ),
    );
    render(<StartPage config={config} />);
    expect(
      await screen.findByRole("heading", { name: "Your set-up is coming soon" }),
    ).toBeInTheDocument();
  });

  it("offers to try again when Witness can't be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("offline"))),
    );
    render(<StartPage config={config} />);
    expect(await screen.findByText("We couldn't reach Witness.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("StartPage for full stack chosen from another track", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("starts after the track question", async () => {
    window.history.replaceState(null, "", "/start/?track=full_stack");
    render(<StartPage config={{}} />);
    expect(
      await screen.findByRole("heading", { name: "How much code have you written?" }),
    ).toBeInTheDocument();
  });
});

describe("StartPage after a demo sign-in", () => {
  afterEach(() => sessionStorage.clear());

  it("greets the pretend student, and tells other roles theirs is coming", async () => {
    sessionStorage.setItem(
      "witness-demo-student",
      JSON.stringify({ name: "Priya Sharma", role: "college_student" }),
    );
    const { unmount } = render(<StartPage config={{}} />);
    expect(await screen.findByText(/Hi Priya\./)).toBeInTheDocument();
    unmount();

    sessionStorage.setItem(
      "witness-demo-student",
      JSON.stringify({ name: "Aarav", role: "professional" }),
    );
    render(<StartPage config={{}} />);
    expect(
      await screen.findByRole("heading", { name: "Your set-up is coming soon" }),
    ).toBeInTheDocument();
  });
});

describe("the desk", () => {
  it("has a line for every answer to every question", () => {
    for (const step of STEP_IDS) {
      const options =
        step === "stack"
          ? [{ id: "decide" }, { id: "choose" }]
          : STEPS[step].options.filter((o) => !o.soon);
      for (const option of options) {
        const draft =
          step === "goals"
            ? { goals: [option.id] }
            : step === "stack"
              ? { stackMode: option.id }
              : { [step]: option.id };
        const line = reactionFor(step, draft as OnboardingDraft);
        expect(line, `${step}: ${option.id}`).not.toMatch(/^Hi!/);
      }
    }
    expect(reactionFor("intent", {})).toMatch(/^Hi!/);
    // Moving on keeps the last answer's line until the new question is answered.
    expect(
      reactionFor("goals", {
        intent: "learn",
        track: "full_stack",
        experience: "none",
        webLevel: "new",
      }),
    ).toBe("A blank page. My favourite kind.");
  });

  it("puts the decided stack on the laptop", () => {
    expect(stackOnDesk({ stackMode: "decide", target: "service" })).toEqual({
      frontend: "angular",
      backend: "spring_boot",
      database: "mysql",
    });
    expect(stackOnDesk({ stackMode: "choose", stack: { frontend: "vue" } })).toEqual({
      frontend: "vue",
    });
    expect(stackOnDesk({})).toEqual({});
  });

  it("reacts to each pick, and a click on the desk goes back to that question", async () => {
    const user = userEvent.setup();
    render(<StartPage config={{}} />);
    await screen.findByRole("heading", { name: "What are you here for?" });
    expect(screen.getAllByText(/^Hi! Answer a few questions/).length).toBeGreaterThan(0);
    await user.click(card(/Start learning/));
    await waitFor(() => expect(question()).toHaveTextContent("Which track"));
    expect(
      screen.getAllByText("Learning it properly, line by line. Love it.").length,
    ).toBeGreaterThan(0);

    const desk = screen.getAllByRole("img", {
      name: "Your desk, set up from your answers so far",
    })[0];
    const books = desk?.querySelector('[data-step="intent"]');
    expect(books).not.toBeNull();
    fireEvent.click(books as Element);
    expect(question()).toHaveTextContent("What are you here for?");
    // Questions not answered yet aren't clickable.
    expect(desk?.querySelector('[data-step="track"]')).toBeNull();
  });
});
