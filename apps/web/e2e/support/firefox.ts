import type { Page } from "@playwright/test";

/** ARIA properties that reflect id references as elements. axe-core reads them when present. */
const ELEMENT_REFLECTION = [
  "ariaActiveDescendantElement",
  "ariaControlsElements",
  "ariaDescribedByElements",
  "ariaDetailsElements",
  "ariaErrorMessageElements",
  "ariaFlowToElements",
  "ariaLabelledByElements",
  "ariaOwnsElements",
];

/**
 * The Firefox in Playwright 1.65 (Firefox 159) crashes its content process when an element's
 * `ariaLabelledByElements` is read both by Playwright's locators and by page script, which
 * axe-core 4.14 does. Hiding these properties from page script makes axe read the aria-*
 * attributes instead, which is all this site sets; Playwright's own isolated world still sees the
 * real ones. Call before `page.goto`. Remove once Playwright ships a fixed Firefox:
 * https://github.com/microsoft/playwright/issues/43967
 */
export async function avoidFirefoxAriaReflectionCrash(page: Page, browserName: string) {
  if (browserName !== "firefox") return;
  await page.addInitScript((names: string[]) => {
    for (const name of names) {
      if (name in Element.prototype) {
        Object.defineProperty(Element.prototype, name, { configurable: true, get: () => null });
      }
    }
  }, ELEMENT_REFLECTION);
}
