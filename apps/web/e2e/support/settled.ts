import type { Page } from "@playwright/test";

/**
 * Waits until what fades or slides in has arrived: half-faded text has too little contrast, and
 * no student reads it at that moment. Animations that never end aren't waited for.
 */
export async function settled(page: Page) {
  await page.evaluate(async () => {
    const ending = document
      .getAnimations()
      .filter((animation) => Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)))
      .map((animation) => animation.finished.catch(() => undefined));
    await Promise.race([Promise.all(ending), new Promise((done) => setTimeout(done, 4000))]);
  });
}
