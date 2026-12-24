import { courseQuestions, type CourseQuestion } from "@witness/content/questions";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
const option = (question: CourseQuestion | undefined, right: boolean) => {
  if (question?.block.type !== "check") throw new Error("not a choice");
  const { answer } = question.block;
  const radio = screen.getAllByRole("radio")[right ? answer : answer ? 0 : 1];
  if (!radio) throw new Error("no such option");
  return radio;
};

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});

describe("a set's questions", () => {
  it("asks one at a time, remembers a miss, and moves on", async () => {
    render(<Harness />);
    const first = all[0];
    if (first?.block.type !== "check") throw new Error("the first question changed");
    expect(await screen.findByText(plain(first.block.question))).toBeInTheDocument();
    fireEvent.click(option(first, false));
    expect(screen.getByRole("button", { name: "Question 1, not right yet" })).toBeInTheDocument();
    fireEvent.click(option(first, true));
    expect(screen.getByRole("button", { name: "Question 1, right after a miss" })).toBeVisible();
    expect(screen.getByText(`1 of ${all.length} answered`)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(
      screen.getByRole("article", { name: `Question 2 of ${all.length}` }),
    ).toBeInTheDocument();
  });

  it("opens at the first question that isn't answered, and starts over", async () => {
    noteQuestion("sql_ds", all[0]?.id ?? "", true);
    render(<Harness />);
    expect(
      await screen.findByRole("article", { name: `Question 2 of ${all.length}` }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Start over" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear them" }));
    expect(loadQuestions()).toEqual({});
    expect(screen.getByRole("article", { name: `Question 1 of ${all.length}` })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Start over" })).toBeNull();
  });

  it("shows only what's asked for", async () => {
    render(<Harness />);
    const map = await screen.findByRole("complementary", { name: "All questions" });
    fireEvent.click(within(map).getByRole("button", { name: "In your words" }));
    const written = all.filter((question) => question.block.type === "written");
    expect(within(map).getAllByRole("button", { name: /^Question / })).toHaveLength(written.length);
    await waitFor(() => expect(screen.getByRole("textbox")).toBeVisible());
    fireEvent.click(within(map).getByRole("button", { name: "Missed" }));
    expect(screen.getByText("You haven't missed any.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next question" })).toBeDisabled();
  });
});
