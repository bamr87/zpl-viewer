#!/usr/bin/env node
/**
 * Re-renders the two committed images that show a label:
 *
 *   public/hero-label.png      the landing page's hero
 *   public/og.png              the 1200x630 Open Graph / X card
 *
 * Both are drawn by the extension's own renderer, by way of the live demo page
 * of a built and served copy of this site, so they show what the extension
 * actually draws rather than a mock-up. Run it again after a change to the
 * renderer, samples/shipping.epl or media/icon.svg.
 *
 * Usage, from site/:
 *   npm run build && npm run preview          # in one terminal
 *   npm run images [-- <served site URL>]     # in another
 *
 * It needs Playwright and its Chromium, which the extension's e2e tests already
 * install in the repository root (`npm ci && npx playwright install chromium`
 * there). Playwright is deliberately not a dependency of the site: CI never
 * runs this script.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE = fileURLToPath(new URL("..", import.meta.url));
const ROOT = path.resolve(SITE, "..");
const url = (process.argv[2] ?? "http://localhost:4321/label-studio/").replace(/\/?$/, "/");
const HERO_SAMPLE = "shipping.epl";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error(
    "render-images: Playwright is not installed. Run `npm ci` and `npx playwright install chromium` in the repository root.",
  );
  process.exit(1);
}

const browser = await chromium.launch();
try {
  // The hero: a sample from the demo's canvas, at twice the CSS size so it
  // stays sharp on high-density screens. samples/shipping.epl is the 4x6 in
  // shipping label with every element inside the stock.
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
  await page.goto(`${url}demo/?sample=${HERO_SAMPLE}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => /dots/.test(document.querySelector("#demo-status")?.textContent ?? ""));
  const heroData = await page.$eval("#demo-canvas", (canvas) => canvas.toDataURL("image/png"));
  const hero = Buffer.from(heroData.split(",")[1], "base64");
  await writeFile(path.join(SITE, "public", "hero-label.png"), hero);
  console.log(`render-images: public/hero-label.png (${hero.length} bytes)`);

  // The card: the brand mark, the name and the tagline beside that label.
  const icon = await readFile(path.join(ROOT, "media", "icon.svg"), "utf8");
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await card.setContent(`<!doctype html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; overflow: hidden; display: flex; align-items: center;
    gap: 56px; padding: 0 72px; background: #171a33; color: #fbf7ee;
    font-family: "Inter", "Segoe UI", "Helvetica Neue", Arial, sans-serif; }
  body::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 14px; background: #f5a524; }
  .text { flex: 1 1 auto; }
  .brand { display: flex; align-items: center; gap: 22px; margin-bottom: 34px; }
  .brand svg { width: 96px; height: 96px; }
  h1 { font-size: 78px; font-weight: 800; letter-spacing: -1.5px; }
  p { font-size: 34px; line-height: 1.32; color: #d8d9e6; max-width: 600px; }
  p strong { color: #f5a524; font-weight: 700; }
  .meta { margin-top: 30px; font-size: 24px; color: #9a9db6; white-space: nowrap; }
  .meta.url { margin-top: 6px; color: #f5a524; }
  .label { flex: 0 0 auto; height: 540px; transform: rotate(2.5deg); border-radius: 8px;
    box-shadow: 0 18px 48px rgb(0 0 0 / 0.55); }
</style></head><body>
  <div class="text">
    <div class="brand">${icon}<h1>Label Studio</h1></div>
    <p><strong>ZPL II and EPL2</strong> thermal labels in VS&nbsp;Code: preview, barcodes, analysis, data merge and deploy.</p>
    <p class="meta">Offline · MIT licensed</p>
    <p class="meta url">bash-365.github.io/label-studio</p>
  </div>
  <img class="label" src="${heroData}" alt="">
</body></html>`);
  await card.waitForLoadState("load");
  await card.screenshot({ path: path.join(SITE, "public", "og.png") });
  console.log("render-images: public/og.png (1200x630)");
} finally {
  await browser.close();
}
