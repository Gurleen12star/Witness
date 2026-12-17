import { chromium } from "@playwright/test";
const [url, out, w, h, theme] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: +w, height: +h }, colorScheme: theme || "light" });
await p.addInitScript(() => localStorage.setItem("witness-tour-done", "1"));
await p.goto(url);
await p.waitForTimeout(4000);
await p.screenshot({ path: out });
await b.close();
