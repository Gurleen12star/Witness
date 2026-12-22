import { expect, test, type Page } from "@playwright/test";

/**
 * Every common screen, from the smallest phone still in use to 4K. The layout must never scroll
 * sideways, and the headline, call to action and demo must always be reachable.
 */
const VIEWPORTS = [
  { name: "small-phone", width: 320, height: 568 },
  { name: "android", width: 360, height: 780 },
  { name: "iphone", width: 390, height: 844 },
  { name: "large-phone", width: 430, height: 932 },
  { name: "phone-landscape", width: 844, height: 390 },
  { name: "tablet-portrait", width: 768, height: 1024 },
  { name: "tablet-landscape", width: 1024, height: 768 },
  { name: "laptop", width: 1280, height: 720 },
  { name: "desktop", width: 1440, height: 900 },
  { name: "full-hd", width: 1920, height: 1080 },
  { name: "qhd", width: 2560, height: 1440 },
  { name: "4k", width: 3840, height: 2160 },
] as const;

/** Elements that poke past the sides of the screen, and how wide the page could scroll. */
async function measureOverflow(page: Page) {
  return page.evaluate(() => {
    // On a phone or tablet the layout viewport grows to fit wide content, so measure the screen.
    const width = Math.min(
      document.documentElement.clientWidth,
      window.visualViewport?.width ?? Infinity,
    );
    const offenders = [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.right > width + 1 || rect.left < -1);
      })
      // Content inside a scrollable or clipped area can extend past the edge without making
      // the page scroll sideways.
      .filter((element) => {
        for (let node = element.parentElement; node; node = node.parentElement) {
          const overflow = getComputedStyle(node).overflowX;
          if (overflow !== "visible") return false;
        }
        return true;
      })
      .map((element) => `${element.tagName.toLowerCase()}.${element.className}`.slice(0, 120));
    return { scrollWidth: document.documentElement.scrollWidth, width, offenders };
  });
}

for (const viewport of VIEWPORTS) {
  const size = `${viewport.name} (${viewport.width}x${viewport.height})`;

  test(`${size} has no sideways scroll`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "Viewport matrix runs once");
    // A 4K screen draws the animated background at full size: slow on a busy machine.
    test.setTimeout(90_000);

    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");

    const overflow = await measureOverflow(page);
    expect(overflow.offenders, "elements wider than the viewport").toEqual([]);
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.width);

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("link", { name: "Try now" }).first(),
    ).toBeVisible();
    await expect(page.getByRole("tablist", { name: "Track" })).toBeAttached();

    await testInfo.attach(`${viewport.name}.png`, {
      body: await page.screenshot(),
      contentType: "image/png",
    });
  });

  test(`${size} shows the account page without sideways scroll`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "Viewport matrix runs once");

    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/auth/");

    const overflow = await measureOverflow(page);
    expect(overflow.offenders, "elements wider than the viewport").toEqual([]);
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.width);

    await expect(
      page.getByRole("heading", { level: 1, name: "Create your account" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
    await expect(page.getByRole("img", { name: /before and after Witness/ })).toBeAttached();

    await testInfo.attach(`${viewport.name}-account.png`, {
      body: await page.screenshot(),
      contentType: "image/png",
    });
  });

  for (const [path, heading] of [
    ["/auth/continue/?step=forgot", "Forgot your password?"],
    ["/legal/", "Terms and privacy"],
    ["/start/", "What are you here for?"],
    ["/dashboard/?tab=repo", "Repo round"],
    ["/dashboard/?tab=repo&round=campuseats-pages", "CampusEats: Filters and pages for the menu"],
    ["/dashboard/?tab=roadmaps&map=build-manual", "Build your roadmap"],
    ["/dashboard/?tab=roadmaps&map=build-syllabus", "Create your roadmap"],
    ["/dashboard/?tab=hiring", "Hiring journeys"],
    ["/dashboard/?tab=practice&topic=sheet_placement_series", "Placement series"],
  ] as const) {
    test(`${size} shows ${path} without sideways scroll`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop-chromium", "Viewport matrix runs once");
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      const overflow = await measureOverflow(page);
      expect(overflow.offenders, "elements wider than the viewport").toEqual([]);
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.width);
    });
  }
}
