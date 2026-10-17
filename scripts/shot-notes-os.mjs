import { chromium } from "playwright";
import path from "node:path";
import fs from "node:fs";

const OUT = process.env.SHOT_OUT || path.join(process.cwd(), "tmp-screens");
const STORE = process.env.SHOT_STORE;
fs.mkdirSync(OUT, { recursive: true });
if (STORE) fs.mkdirSync(STORE, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://127.0.0.1:43129/", {
  waitUntil: "networkidle",
  timeout: 60000,
});
await page.waitForTimeout(800);

// Default tab is Summary
await page.getByRole("heading", { name: "Vault summary" }).waitFor({
  timeout: 20000,
});
const summaryPath = path.join(OUT, "04-summary.png");
await page.screenshot({ path: summaryPath, fullPage: false });
const noteRows = await page.locator("main button").filter({ hasText: /.+/ }).count();
console.log("SUMMARY note/section buttons", noteRows);

await page.getByRole("button", { name: "Calendar", exact: true }).click();
await page.waitForTimeout(700);
await page.getByRole("tab", { name: "1 week" }).waitFor({ timeout: 10000 });
const calWeekPath = path.join(OUT, "05-calendar-week.png");
await page.screenshot({ path: calWeekPath, fullPage: false });
console.log("CALENDAR week ok");

await page.getByRole("tab", { name: "Month" }).click();
await page.waitForTimeout(500);
const calMonthPath = path.join(OUT, "05-calendar-month.png");
await page.screenshot({ path: calMonthPath, fullPage: false });
console.log("CALENDAR month ok");

await page.getByRole("button", { name: "Map", exact: true }).click();
await page.waitForSelector(".react-flow__node", { timeout: 20000 });
await page.waitForTimeout(800);
const mapPath = path.join(OUT, "01-map.png");
await page.screenshot({ path: mapPath, fullPage: false });
console.log("MAP nodes", await page.locator(".react-flow__node").count());
console.log("MAP edges", await page.locator(".react-flow__edge").count());

await page.getByRole("button", { name: "Browse", exact: true }).click();
await page.waitForTimeout(600);
const noteBtn = page
  .locator("aside button")
  .filter({ hasText: /\.md|someday|shop|skits|now|preferences/i });
if ((await noteBtn.count()) > 0) {
  await noteBtn.first().click();
} else {
  const anyNote = page.locator("aside button").nth(2);
  if ((await anyNote.count()) > 0) await anyNote.click();
}
await page.waitForTimeout(500);
const browsePath = path.join(OUT, "02-browse.png");
await page.screenshot({ path: browsePath, fullPage: false });

await page.getByRole("button", { name: "Search", exact: true }).click();
await page.waitForTimeout(400);
await page.getByRole("searchbox").fill("shop");
await page.waitForTimeout(700);
const searchPath = path.join(OUT, "03-search.png");
await page.screenshot({ path: searchPath, fullPage: false });

await page.getByRole("button", { name: "Agent", exact: true }).click();
await page.waitForTimeout(800);
await page.getByRole("heading", { name: "Agent" }).waitFor({ timeout: 15000 });
const chatBox = page.locator("#hq-chat-input");
if ((await chatBox.count()) > 0) {
  await chatBox.fill("Sanity ping from Notes OS Agent tab — HQ chat pipe.");
  await page.getByRole("button", { name: "Send" }).click();
  await page.waitForTimeout(900);
}
const agentPath = path.join(OUT, "06-agent-hq-chat.png");
await page.screenshot({ path: agentPath, fullPage: false });
console.log("AGENT chat ok");

const files = [
  "01-map.png",
  "02-browse.png",
  "03-search.png",
  "04-summary.png",
  "05-calendar-week.png",
  "05-calendar-month.png",
  "06-agent-hq-chat.png",
];
if (STORE) {
  for (const f of files) {
    fs.copyFileSync(path.join(OUT, f), path.join(STORE, f));
  }
}
for (const f of files) {
  const p = path.join(STORE || OUT, f);
  const st = fs.statSync(p);
  console.log("OK", f, st.size);
}
await browser.close();
