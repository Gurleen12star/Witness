import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FirstCode } from "./FirstCode";

describe("FirstCode", () => {
  it("unlocks levels in order and teaches through all four", async () => {
    const user = userEvent.setup();
    render(<FirstCode />);
    expect(screen.getByRole("button", { name: /Fill in the blank/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    const name = screen.getByLabelText("Your name");
    await user.clear(name);
    await user.type(name, "Gurleen{Enter}");
    expect(screen.getByText("Hello, Gurleen")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next level: Fill in the blank" }));

    const city = screen.getByLabelText("Value for city");
    await user.type(city, "Delhi{Enter}");
    expect(screen.getByText("NameError: name 'Delhi' is not defined")).toBeInTheDocument();
    await user.clear(city);
    await user.type(city, '"Delhi"{Enter}');
    expect(screen.getByText("Aman lives in Delhi")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next level: Predict, then run" }));

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText(/so the else part ran/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole("slider"), { target: { value: "72" } });
    expect(screen.getByText("Pass", { selector: "pre" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next level: Finish the TODO" }));

    await user.click(screen.getByRole("button", { name: "Show a nudge" }));
    expect(screen.getByText(/You already know how to show something/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Your line of code"), 'print("Hi " + friend){Enter}');
    expect(screen.getByText(/Hi Riya/)).toBeInTheDocument();
    expect(screen.getByText("You just wrote your first four programs.")).toBeInTheDocument();
  });

  it("explains each line in plain English", () => {
    render(<FirstCode />);
    expect(screen.getByRole("complementary", { name: "What each line means" })).toHaveTextContent(
      /show this on the screen/,
    );
  });
});
