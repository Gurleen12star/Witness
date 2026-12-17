import { chromium } from "@playwright/test";
const [out, w, h, theme] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: +w, height: +h }, colorScheme: theme || "light" });
await p.addInitScript(() => localStorage.setItem("witness-tour-done", "1"));
await p.goto("http://localhost:4173/learn/?task=r-libraryhub-fines");
await p.waitForTimeout(3500);
const tree = p.getByRole("tree", { name: "Files" });
if (await tree.isVisible()) {
  await tree.getByRole("button", { name: "fines.js", exact: true }).click();
  await tree.getByRole("button", { name: "loans.js", exact: true }).click();
}
await p.waitForTimeout(800);
await p.screenshot({ path: out });
console.log(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
await b.close();
