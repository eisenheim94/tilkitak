#!/usr/bin/env node
// Usage: pnpm shots <path> [--name <name>] [--widths 390,768,1440]
//        [--click <css selector>]... [--wait <ms>] [--viewport-only] [--touch]
// --touch emulates a phone (touch, no hover): without it a 390 px shot shows desktop behaviour.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const ORIGIN = "http://localhost:3210";
const OUT_DIR = path.resolve(".shots");
const VIEWPORT_HEIGHT = 900;

function parseArgs(argv) {
  const opts = {
    path: null,
    name: null,
    widths: [390, 768, 1440],
    clicks: [],
    wait: 300,
    viewportOnly: false,
    touch: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--name") opts.name = argv[++i];
    else if (arg === "--widths")
      opts.widths = argv[++i]
        .split(",")
        .map((w) => Number(w.trim()))
        .filter((w) => Number.isFinite(w) && w > 0);
    else if (arg === "--click") opts.clicks.push(argv[++i]);
    else if (arg === "--wait") opts.wait = Number(argv[++i]);
    else if (arg === "--viewport-only") opts.viewportOnly = true;
    else if (arg === "--touch") opts.touch = true;
    else if (arg.startsWith("--")) throw new Error(`Unknown option ${arg}`);
    else if (opts.path === null) opts.path = arg;
    else throw new Error(`Unexpected argument ${arg}`);
  }
  if (!opts.path) throw new Error("Missing <path>, for example /dev/tokens");
  if (!opts.path.startsWith("/")) opts.path = `/${opts.path}`;
  if (!opts.name) {
    opts.name = opts.path.replace(/^\/+|\/+$/g, "").replace(/\//g, "-") || "home";
  }
  if (opts.widths.length === 0) throw new Error("--widths needs at least one width");
  return opts;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exit(2);
  }

  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  let anyOverflow = false;
  try {
    for (const width of opts.widths) {
      const context = await browser.newContext({
        viewport: { width, height: VIEWPORT_HEIGHT },
        hasTouch: opts.touch,
        isMobile: opts.touch,
      });
      const page = await context.newPage();
      await page.goto(`${ORIGIN}${opts.path}`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      for (const selector of opts.clicks) {
        await page.locator(selector).first().click();
      }
      await page.waitForTimeout(opts.wait);

      if (!opts.viewportOnly) {
        // Blocks that fade in on scroll only appear once they have been on screen:
        // walk down the page in viewport-sized steps, then return to the top.
        const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = VIEWPORT_HEIGHT; y < pageHeight + VIEWPORT_HEIGHT; y += VIEWPORT_HEIGHT) {
          await page.evaluate((top) => window.scrollTo(0, top), y);
          await page.waitForTimeout(150);
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(650);
      }

      const file = path.join(OUT_DIR, `${opts.name}-${width}.png`);
      await page.screenshot({ path: file, fullPage: !opts.viewportOnly });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      if (overflow) anyOverflow = true;
      console.log(`${file}\n  width ${width} overflow: ${overflow}`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  process.exit(anyOverflow ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
