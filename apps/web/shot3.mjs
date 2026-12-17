import { chromium } from "@playwright/test";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
await p.addInitScript(() => localStorage.setItem("witness-tour-done", "1"));
await p.goto("http://localhost:4173/learn/?task=r-libraryhub-fines");
await p.waitForTimeout(3500);
await p.screenshot({ path: "/tmp/m-brief.png" });
const nav = p.getByRole("navigation", { name: "Workspace" });
await nav.getByRole("button", { name: "Code" }).click();
await p.waitForTimeout(800);
await p.screenshot({ path: "/tmp/m-code.png" });
await nav.getByRole("button", { name: "Assistant" }).click();
await p.waitForTimeout(500);
await p.screenshot({ path: "/tmp/m-ai.png" });
console.log(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
await b.close();
