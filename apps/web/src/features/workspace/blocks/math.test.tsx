import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { MathText } from "./MathText";

const html = (text: string) =>
  renderToStaticMarkup(<MathText text={text} />).replace(/ class="[^"]*"/g, "");

it("sets indices low and powers high, whatever brackets hold them", () => {
  expect(html("β̂_λ = x")).toBe("β̂<sub>λ</sub> = x");
  expect(html("σ²_(t−1) + h_{t−1}")).toBe("σ²<sub>t−1</sub> + h<sub>t−1</sub>");
  expect(html("Σ_{k=0}^{d−1} a_k")).toBe("Σ<sub>k=0</sub><sup>d−1</sup> a<sub>k</sub>");
  expect(html("e^{s_i/τ}")).toBe("e<sup>s<sub>i</sub>/τ</sup>");
  expect(html("‖x‖_∞ ≤ x^2")).toBe("‖x‖<sub>∞</sub> ≤ x<sup>2</sup>");
});
it("leaves what isn't an index as written", () => {
  for (const text of ["a = b", "_ = 1", "x_", "f(x) ^ y", "x_{never closed"])
    expect(html(text).replace(/<\/?su[bp]>/g, "")).toBe(text);
});
