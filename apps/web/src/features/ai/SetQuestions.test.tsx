import { courseQuestions, type CourseQuestion } from "@witness/content/questions";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearQuestions, loadQuestions, noteQuestion } from "./questions-store";
import { SetQuestions } from "./SetQuestions";

const all = await courseQuestions("sql_ds");
const plain = (text: string) => text.replaceAll("`", "").replaceAll("**", "");

function Harness() {
  const [notes, setNotes] = useState(loadQuestions);
  return (
    <SetQuestions
      id="sql_ds"
      notes={notes["sql_ds"] ?? {}}
      onNote={(question, right) => setNotes(noteQuestion("sql_ds", question, right))}
      onClear={() => setNotes(clearQuestions("sql_ds"))}
      onNavigate={vi.fn()}
    />
  );
}
const pick = (question: CourseQuestion | undefined, right: boolean) => {
  if (question?.block.type !== "check") throw new Error("not a choice");
  const { answer } = question.block;
  const radio = screen.getAllByRole("radio")[right ? answer : answer ? 0 : 1];
  if (!radio) throw new Error("no such option");
  fireEvent.click(radio);
};
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});

describe("a set's quizzes", () => {
  it("come in rounds of ten that hold every question once", async () => {
    render(<Harness />);
    const rounds = await screen.findAllByRole("button", { name: /^Quiz \d+/ });
    expect(rounds).toHaveLength(Math.ceil(all.length / 10));
    expect(screen.getByText(`0 of ${all.length} answered`)).toBeInTheDocument();
  });

  it("ask one question at a time, and end in a score with what to revise", async () => {
    render(<Harness />);
    fireEvent.click(await screen.findByRole("button", { name: /^Start Quiz 1/ }));
    const first = all[0];
    if (first?.block.type !== "check") throw new Error("the first question changed");
    expect(screen.getByText(plain(first.block.question))).toBeInTheDocument();
    pick(first, false);
    pick(first, true);
    click(/^Next/);
    expect(screen.getByRole("region", { name: "Quiz 1, question 2 of 10" })).toBeVisible();
    for (let i = 1; i < 9; i++) click(/^(Skip|Next)/);
    click(/^See my score/);
    expect(screen.getByText("0 of 10 at the first try")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /^Revise: / })).toHaveLength(10);
    click("All quizzes");
    expect(screen.getByText(`1 of ${all.length} answered`)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Repeat 1 you missed" })).toBeVisible();
  });

  it("go on at the first open question, and count what was answered before", async () => {
    noteQuestion("sql_ds", all[0]?.id ?? "", true);
    noteQuestion("sql_ds", all[1]?.id ?? "", false);
    noteQuestion("sql_ds", all[1]?.id ?? "", true);
    render(<Harness />);
    fireEvent.click(await screen.findByRole("button", { name: /^Go on with Quiz 1/ }));
    expect(screen.getByRole("region", { name: "Quiz 1, question 3 of 10" })).toBeVisible();
    for (let i = 2; i < 9; i++) click(/^(Skip|Next)/);
    click(/^See my score/);
    expect(screen.getByText("1 of 10 at the first try")).toBeInTheDocument();
    click("All quizzes");
    click("Repeat 1 you missed");
    expect(screen.getByRole("region", { name: "What you missed, question 1 of 1" })).toBeVisible();
  });

  it("start over when the student says so twice", async () => {
    noteQuestion("sql_ds", all[0]?.id ?? "", true);
    render(<Harness />);
    expect(await screen.findByRole("button", { name: /^Go on with Quiz 1/ })).toBeVisible();
    click("Start over");
    click("Clear them");
    expect(loadQuestions()).toEqual({});
    expect(screen.queryByRole("button", { name: "Start over" })).toBeNull();
  });
});
