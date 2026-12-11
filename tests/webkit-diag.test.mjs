// TEMPORARY: find what makes WebKit (Linux, GStreamer) freeze during rapid presses.
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import * as playwright from "playwright";
import { PAGE_PATH } from "./helpers.mjs";

const FILE_URL = pathToFileURL(PAGE_PATH).href;
const withTimeout = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);

async function variant(t, name, { keysUsed = 84, gapMs = 0, presses = 600, noRewind = false, aac = false }) {
  const browser = await playwright.webkit.launch();
  const page = await browser.newPage();
  await page.addInitScript(({ noRewind, aac }) => {
    if (noRewind) {
      const realAdd = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function (type, ...rest) {
        if (type === "ended" && this instanceof HTMLMediaElement) return;
        return realAdd.call(this, type, ...rest);
      };
    }
    if (aac) {
      const real = HTMLMediaElement.prototype.canPlayType;
      HTMLMediaElement.prototype.canPlayType = function (type) { return /wav/i.test(type) ? "" : real.call(this, type); };
    }
  }, { noRewind, aac });
  await page.goto(FILE_URL);
  await page.waitForFunction(() => !document.getElementById("start").disabled, null, { timeout: 60000 });
  await page.click("#start");
  await page.waitForFunction(() => keys.every((k) => k.player.readyState >= 2), null, { timeout: 60000 }).catch(() => {});
  const loaded = await page.evaluate(() => keys.filter((k) => k.player.readyState >= 2).length);
  const centres = (await page.evaluate(() => keys.map((k) => { const b = k.button.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }))).slice(0, keysUsed);
  let reached = 0;
  let outcome = "completed";
  const began = Date.now();
  try {
    for (; reached < presses; reached++) {
      const key = centres[(reached * 37) % centres.length];
      await withTimeout((async () => {
        await page.mouse.move(key.x, key.y);
        await page.mouse.down();
        await page.mouse.up();
      })(), 15000);
      if (gapMs) await new Promise((resolve) => setTimeout(resolve, gapMs));
    }
    await withTimeout(page.evaluate(() => 1), 15000);
  } catch (error) {
    outcome = `FROZE after ${reached} presses`;
  }
  const seconds = ((Date.now() - began) / 1000).toFixed(1);
  t.diagnostic(`${name}: ${outcome} (${seconds} s; ${loaded}/84 players loaded at start)`);
  await withTimeout(browser.close(), 15000).catch(() => {});
}

const cases = [
  ["A all 84 keys, full speed", {}],
  ["B all 84 keys, 15 presses per second", { gapMs: 66, presses: 300 }],
  ["C all 84 keys, full speed, no rewind when a note ends", { noRewind: true }],
  ["F only 30 keys, full speed", { keysUsed: 30 }],
  ["G all 84 keys, full speed, AAC copies", { aac: true }],
];
for (const [name, options] of cases) {
  test(name, { timeout: 170000 }, async (t) => { await variant(t, name, options); });
}
