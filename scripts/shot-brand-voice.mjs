import { chromium } from "playwright";
import path from "node:path";
import fs from "node:fs";

const OUT = process.env.SHOT_OUT || path.join(process.cwd(), "tmp-screens");
const STORE =
  process.env.SHOT_STORE ||
  path.join(
    process.env.USERPROFILE || "",
    "AppData/Local/Cursor/AgentStores/cursor_agent_stores/bc-a782ffa8-b9d2-4f50-9a11-08075b318908/files/media/notes-os-ui",
  );
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(STORE, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  permissions: ["microphone"],
});

// Silent fake mic so recording UI (✓ / ✗) appears in headless Chromium
await context.addInitScript(() => {
  const silence = () => {
    const ctx = new AudioContext();
    const dest = ctx.createMediaStreamDestination();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    osc.connect(gain);
    gain.connect(dest);
    osc.start();
    return dest.stream;
  };
  const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async (constraints) => {
    if (constraints && constraints.audio && !constraints.video) {
      try {
        return silence();
      } catch {
        /* fall through */
      }
    }
    return original(constraints);
  };
});

const page = await context.newPage();
await page.goto("http://127.0.0.1:43129/", {
  waitUntil: "networkidle",
  timeout: 60000,
});
await page.waitForTimeout(900);

// 08 — brand theme (Summary + header lockup with icon / Arabic)
await page.getByRole("heading", { name: "Vault summary" }).waitFor({
  timeout: 20000,
});
await page.waitForSelector('img[src*="3ab8oor-icon"]', { timeout: 10000 });
const brandPath = path.join(OUT, "08-brand-theme.png");
await page.screenshot({ path: brandPath, fullPage: false });
console.log("BRAND theme ok");

// 09 — Agent voice (✓ / ✗ while recording — never auto-send)
await page.getByRole("button", { name: "Agent", exact: true }).click();
await page.waitForTimeout(800);
await page.getByRole("heading", { name: "Agent" }).waitFor({ timeout: 15000 });
const mic = page.getByRole("button", { name: /Start voice message|Retry mic/i });
await mic.waitFor({ timeout: 10000 });
await mic.click();

const accept = page.getByRole("button", { name: "Accept voice take and send" });
const discard = page.getByRole("button", { name: "Discard voice take" });
await accept.waitFor({ timeout: 10000 });
await discard.waitFor({ timeout: 5000 });
await page.waitForTimeout(700);

const voicePath = path.join(OUT, "09-agent-voice.png");
await page.screenshot({ path: voicePath, fullPage: false });
console.log("VOICE ✓/✗ UI ok");

// Discard so we do not post a blank headless take into the live thread
await discard.click();
await page.waitForTimeout(400);

for (const f of ["08-brand-theme.png", "09-agent-voice.png"]) {
  fs.copyFileSync(path.join(OUT, f), path.join(STORE, f));
  const st = fs.statSync(path.join(STORE, f));
  console.log("OK", f, st.size);
}

await browser.close();
