#!/usr/bin/env node
// Usage: pnpm check:sound
// Opens the home page in headless Chromium with the strict autoplay policy, clicks
// «Поставити платівку» (a real user gesture), and checks that the record plays: the stage
// reports data-status="playing", the LCD time grows, and the play key pauses it.
// It reads only #stage[data-status] and the LCD text, so it keeps working whichever
// source supplies the sound. Needs the dev server on http://localhost:3210.
import { chromium } from "playwright";

const ORIGIN = "http://localhost:3210";
const PLAY_TIMEOUT_MS = 10_000;
const PAUSE_TIMEOUT_MS = 2_000;
const SAMPLE_GAP_MS = 3_000;

function fail(reason) {
  console.error(`sound failed: ${reason}`);
  process.exitCode = 1;
}

// The LCD draws a dim "88:88" behind the digits; the lit time is the other mm:ss text.
function readLcdSeconds() {
  const stage = document.getElementById("stage");
  if (!stage) return null;
  for (const el of stage.querySelectorAll("div")) {
    if (el.children.length > 0) continue;
    const match = /^(\d{2}):(\d{2})$/.exec(el.textContent ?? "");
    if (!match || el.textContent === "88:88") continue;
    return Number(match[1]) * 60 + Number(match[2]);
  }
  return null;
}

const browser = await chromium.launch({
  args: ["--autoplay-policy=document-user-activation-required"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(ORIGIN, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  // The Spotify script loads after the page does; a click before it is ready only
  // queues the start. Give it a moment so the click is the gesture that starts playback.
  await page.waitForTimeout(1000);

  await page.click("text=Поставити платівку");

  try {
    await page.waitForSelector('#stage[data-status="playing"]', { timeout: PLAY_TIMEOUT_MS });
  } catch {
    const status = await page.getAttribute("#stage", "data-status");
    fail(`#stage never reached data-status="playing" within ${PLAY_TIMEOUT_MS} ms (last status: ${status})`);
    process.exit(1);
  }

  const first = await page.evaluate(readLcdSeconds);
  await page.waitForTimeout(SAMPLE_GAP_MS);
  const second = await page.evaluate(readLcdSeconds);
  if (first === null || second === null) {
    fail(`could not read the LCD time (first: ${first}, second: ${second})`);
    process.exit(1);
  }
  if (second <= first) {
    fail(`the LCD time did not grow in ${SAMPLE_GAP_MS} ms (${first}s then ${second}s)`);
    process.exit(1);
  }

  // The play key's label is «Пауза» while playing. The platter has the same label, so any
  // match is the play control; click the first one.
  await page.locator('#stage [aria-label="Пауза"]').first().click();
  try {
    await page.waitForSelector('#stage[data-status="paused"]', { timeout: PAUSE_TIMEOUT_MS });
  } catch {
    const status = await page.getAttribute("#stage", "data-status");
    fail(`the play key did not pause within ${PAUSE_TIMEOUT_MS} ms (last status: ${status})`);
    process.exit(1);
  }

  console.log("sound ok");
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
} finally {
  await browser.close();
}
