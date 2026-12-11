// Checks the piano in real browser engines, driven by Playwright.
// Run: npm install && npx playwright install && npm run test:browser
// Choose engines with ENGINES=chromium,firefox,webkit (default: all three).
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import * as playwright from "playwright";
import { PAGE_PATH, SOUNDS_PATH, parseWav, measurePitch, centsBetween } from "./helpers.mjs";

const ENGINES = (process.env.ENGINES || "chromium,firefox,webkit").split(",");
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FILE_URL = pathToFileURL(PAGE_PATH).href;

// A small local web server that serves only the piano and its sound files, and remembers every request.
// A test can set swappedFile to make it send E4's sound in place of that file, imitating a changed copy.
const serverRequests = [];
let swappedFile = null;
const server = http.createServer((request, response) => {
  serverRequests.push(request.url);
  if (request.url === "/") {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(readFileSync(PAGE_PATH));
  } else if (/^\/sounds\/[A-Za-z0-9]+\.m4a$/.test(request.url) && existsSync(SOUNDS_PATH + request.url.slice(8))) {
    response.writeHead(200, { "Content-Type": "audio/mp4" });
    response.end(readFileSync(SOUNDS_PATH + (request.url === swappedFile ? "E4.m4a" : request.url.slice(8))));
  } else {
    response.writeHead(404);
    response.end();
  }
});
let HTTP_URL;
before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  HTTP_URL = `http://127.0.0.1:${server.address().port}/`;
});
after(() => server.close());

// With TEST_PROGRESS set, write each step as it happens, so a test that hangs shows where.
function progress(message) {
  if (process.env.TEST_PROGRESS) process.stderr.write(`  progress: ${message}\n`);
}

// The frequency a label such as "C#4" should have, worked out from the label alone.
function expectedFrequency(label) {
  const octave = Number(label.slice(-1));
  const noteIndex = NAMES.indexOf(label.slice(0, -1));
  return 440 * 2 ** (((octave - 4) * 12 + noteIndex - 9) / 12);
}

// Opens the piano and collects anything that looks like a problem.
async function openPiano(browser, url, contextOptions = {}, extraScript = null) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  if (extraScript) await page.addInitScript(extraScript);
  const problems = [];
  const requests = [];
  // Warnings are not counted: a browser may warn about a policy rule it doesn't know yet, and then safely ignore it.
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  page.on("request", (request) => {
    if (!/^(blob|data):/.test(request.url())) requests.push(request.url());
  });
  await page.addInitScript(() => {
    window.policyViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      window.policyViolations.push(`${event.violatedDirective} blocked ${event.blockedURI}`);
    });
    const RealAudio = window.Audio;
    window.audioPlayersMade = 0;
    window.Audio = function (...args) {
      if (args.length > 0) window.audioPlayersMade++;
      return new RealAudio(...args);
    };
  });
  progress(`opening ${url}`);
  await page.goto(url);
  await page.waitForFunction(() => !document.getElementById("start").disabled, null, { timeout: 60000 });
  progress(`ready: ${await page.evaluate(() => `useFiles=${useFiles} wav=${JSON.stringify(new Audio().canPlayType("audio/wav"))} aac=${JSON.stringify(new Audio().canPlayType("audio/mp4"))}`)}`);
  return { context, page, problems, requests };
}

async function keyCentres(page) {
  return page.evaluate(() => keys.map((key) => {
    const box = key.button.getBoundingClientRect();
    return { label: key.button.textContent, x: box.x + box.width / 2, y: box.y + box.height / 2, box: box.toJSON() };
  }));
}

// Whether a key looks pressed, and whether its own sound is playing.
async function keyState(page, label) {
  return page.evaluate((label) => {
    const key = keys.find((k) => k.button.textContent === label);
    const player = players.findLast((p) => p.src === key.soundUrl);
    return { pressed: key.button.classList.contains("pressed"), playing: Boolean(player) && !player.paused };
  }, label);
}

async function waitUntilPlaying(page, label) {
  try {
    await page.waitForFunction((label) => {
      const key = keys.find((k) => k.button.textContent === label);
      const player = players.findLast((p) => p.src === key.soundUrl);
      return player && !player.paused && player.currentTime > 0;
    }, label, { timeout: 5000 });
  } catch (error) {
    // Say exactly what state the player was in, so a failure can be diagnosed.
    const state = await page.evaluate((label) => {
      const key = keys.find((k) => k.button.textContent === label);
      const player = players.findLast((p) => p.src === key.soundUrl);
      if (!player) return "no player holds this key's sound";
      return {
        paused: player.paused, currentTime: player.currentTime, readyState: player.readyState,
        networkState: player.networkState, error: player.error && player.error.code, duration: player.duration,
      };
    }, label);
    throw new Error(`${label} did not start playing within 5 s: ${JSON.stringify(state)}`);
  }
}

async function checkNoProblems(opened) {
  assert.deepEqual(opened.problems, []);
  assert.deepEqual(await opened.page.evaluate(() => window.policyViolations), []);
  assert.equal(await opened.page.textContent("#status"), "");
}

for (const engine of ENGINES) {
  describe(engine, () => {
    let browser;
    before(async () => { browser = await playwright[engine].launch(); });
    after(async () => { await browser.close(); });

    for (const [how, getUrl] of [["opened as a file", () => FILE_URL], ["served over HTTP", () => HTTP_URL]]) {
      test(`${how}: loads with no errors, policy violations or outside requests`, async () => {
        serverRequests.length = 0;
        const opened = await openPiano(browser, getUrl());
        await opened.page.click("#start");
        await opened.page.waitForTimeout(1200);
        await checkNoProblems(opened);
        assert.deepEqual(opened.requests.filter((url) => url !== getUrl()), [], "nothing but the page itself");
        if (how === "served over HTTP") assert.deepEqual(serverRequests, ["/"], "only the page itself was fetched");
        await opened.context.close();
      });

      test(`${how}: 84 keys, highest octave on top, lowest at the bottom`, async () => {
        const opened = await openPiano(browser, getUrl());
        const centres = await keyCentres(opened.page);
        assert.equal(centres.length, 84);
        assert.deepEqual(centres.slice(0, 12).map((k) => k.label), NAMES.map((n) => n + 7));
        assert.deepEqual(centres.slice(72).map((k) => k.label), NAMES.map((n) => n + 1));
        const at = (label) => centres.find((k) => k.label === label);
        assert.ok(at("C7").y < at("C4").y && at("C4").y < at("C1").y, "higher octaves are higher up");
        assert.ok(at("C4").x < at("F#4").x && at("F#4").x < at("B4").x, "notes rise left to right");
        const dark = await opened.page.evaluate(() => keys.filter((k) => k.button.classList.contains("black")).map((k) => k.button.textContent));
        assert.deepEqual(dark, centres.map((k) => k.label).filter((label) => label.includes("#")));
        await opened.context.close();
      });

      test(`${how}: every key plays its own sound when pressed with a mouse`, async () => {
        const opened = await openPiano(browser, getUrl());
        progress("tap start");
        await opened.page.click("#start");
        for (const key of await keyCentres(opened.page)) {
          progress(`press ${key.label}`);
          await opened.page.mouse.move(key.x, key.y);
          await opened.page.mouse.down();
          await waitUntilPlaying(opened.page, key.label);
          assert.deepEqual(await keyState(opened.page, key.label), { pressed: true, playing: true }, key.label);
          await opened.page.mouse.up();
          assert.equal((await keyState(opened.page, key.label)).pressed, false, `${key.label} released`);
        }
        await checkNoProblems(opened);
        await opened.context.close();
      });
    }

    test("the start screen covers the keys until it is tapped", async () => {
      const opened = await openPiano(browser, FILE_URL);
      const c4 = (await keyCentres(opened.page)).find((k) => k.label === "C4");
      const topId = (page) => page.evaluate(({ x, y }) => document.elementFromPoint(x, y).id || "a key", c4);
      assert.equal(await topId(opened.page), "start");
      assert.equal(await opened.page.textContent("#start"), "Tap to start");
      await opened.page.click("#start");
      assert.equal(await topId(opened.page), "a key");
      assert.equal(await opened.page.evaluate(() => players.length), 32);
      assert.equal(await opened.page.evaluate(() => keyboard.inert), false);
      await opened.context.close();
    });

    test("before the start tap, the keys cannot be reached with the keyboard either", async () => {
      const opened = await openPiano(browser, FILE_URL);
      assert.equal(await opened.page.evaluate(() => keyboard.inert), true);
      for (let i = 0; i < 5; i++) {
        await opened.page.keyboard.press("Tab");
        assert.equal(await opened.page.evaluate(() => keyboard.contains(document.activeElement)), false, "Tab must not reach a key");
      }
      assert.equal(await opened.page.evaluate(() => { keys[0].button.focus(); return document.activeElement === keys[0].button; }), false, "a key cannot even be focused by a script");
      assert.deepEqual(opened.problems, []);
      await opened.context.close();
    });

    test("fits the screen without scrolling at phone, tablet and desktop sizes", async () => {
      for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
        const opened = await openPiano(browser, FILE_URL, { viewport });
        await opened.page.click("#start");
        const fit = await opened.page.evaluate(() => ({
          scrolls: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth,
          labelsCut: keys.filter((k) => k.button.scrollWidth > k.button.clientWidth).map((k) => k.button.textContent),
          outside: keys.filter((k) => { const b = k.button.getBoundingClientRect(); return b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight; }).length,
        }));
        assert.deepEqual(fit, { scrolls: false, labelsCut: [], outside: 0 }, JSON.stringify(viewport));
        await opened.context.close();
      }
    });

    test("Enter and Space play the focused key", async () => {
      const opened = await openPiano(browser, FILE_URL);
      await opened.page.click("#start");
      for (const [label, keyName] of [["E4", "Enter"], ["G#2", " "]]) {
        await opened.page.evaluate((label) => keys.find((k) => k.button.textContent === label).button.focus(), label);
        await opened.page.keyboard.down(keyName === " " ? "Space" : keyName);
        await waitUntilPlaying(opened.page, label);
        assert.equal((await keyState(opened.page, label)).pressed, true);
        await opened.page.keyboard.up(keyName === " " ? "Space" : keyName);
        assert.equal((await keyState(opened.page, label)).pressed, false);
      }
      await checkNoProblems(opened);
      await opened.context.close();
    });

    test("1,000 rapid presses cause no errors and never more than 32 players", async () => {
      const opened = await openPiano(browser, FILE_URL);
      await opened.page.click("#start");
      const centres = await keyCentres(opened.page);
      for (let i = 0; i < 1000; i++) {
        const key = centres[(i * 37) % 84];
        await opened.page.mouse.move(key.x, key.y);
        await opened.page.mouse.down();
        await opened.page.mouse.up();
      }
      await opened.page.waitForTimeout(500);
      await checkNoProblems(opened);
      assert.equal(await opened.page.evaluate(() => window.audioPlayersMade), 32);
      assert.equal(await opened.page.evaluate(() => document.querySelectorAll(".pressed").length), 0);
      await opened.context.close();
    });

    test("40 different keys share the 32 players, each playing its own note", async () => {
      const opened = await openPiano(browser, FILE_URL);
      await opened.page.click("#start");
      const centres = (await keyCentres(opened.page)).slice(20, 60);
      for (const key of [...centres, centres[0]]) {
        await opened.page.mouse.move(key.x, key.y);
        await opened.page.mouse.down();
        await waitUntilPlaying(opened.page, key.label);
        await opened.page.mouse.up();
      }
      assert.equal(await opened.page.evaluate(() => window.audioPlayersMade), 32);
      await checkNoProblems(opened);
      await opened.context.close();
    });


    // Safari in Lockdown Mode accepts only certain sound formats, and WAV is not one of them
    // (WebKit: MediaContainerTypesAllowedInLockdownMode). These tests imitate that.
    function refuseWav() {
      const realCanPlayType = HTMLMediaElement.prototype.canPlayType;
      HTMLMediaElement.prototype.canPlayType = function (type) {
        return /wav/i.test(type) ? "" : realCanPlayType.call(this, type);
      };
    }
    function breakGeneratedWav() {
      const realCreate = URL.createObjectURL;
      URL.createObjectURL = (blob) => realCreate(blob.type === "audio/wav" ? new Blob(["not a sound"], { type: "audio/wav" }) : blob);
    }
    async function skipUnlessAac(t, opened) {
      const canPlayAac = await opened.page.evaluate(() => new Audio().canPlayType('audio/mp4; codecs="mp4a.40.2"') !== "");
      if (!canPlayAac) t.skip("this browser cannot play AAC at all, so it never needs the copies");
      return canPlayAac;
    }
    // Waits until every key's AAC copy has been downloaded into memory.
    async function waitForMemoryCopies(opened) {
      await opened.page.waitForFunction(() => keys.every((k) => k.soundUrl.startsWith("blob:")), null, { timeout: 30000 });
    }
    // Presses every key and checks it played its AAC copy: from memory, or else the file itself.
    async function pressEveryKeyExpectingCopies(opened, fromMemory) {
      for (const key of await keyCentres(opened.page)) {
        progress(`press ${key.label} (expecting its AAC copy${fromMemory ? " in memory" : ""})`);
        await opened.page.mouse.move(key.x, key.y);
        await opened.page.mouse.down();
        await waitUntilPlaying(opened.page, key.label);
        const src = await opened.page.evaluate((label) => players.findLast((p) => p.src === keys.find((k) => k.button.textContent === label).soundUrl).src, key.label);
        if (fromMemory) {
          assert.ok(src.startsWith("blob:"), `${key.label} played ${src}`);
        } else {
          assert.ok(src.endsWith(`/sounds/${key.label.replace("#", "s")}.m4a`), `${key.label} played ${src}`);
        }
        await opened.page.mouse.up();
      }
    }
    const soundFiles = () => serverRequests.filter((url) => url.startsWith("/sounds/"));

    test("opened as a file: a browser that refuses WAV, like Safari in Lockdown Mode, plays the AAC files", async (t) => {
      const opened = await openPiano(browser, FILE_URL, {}, refuseWav);
      if (await skipUnlessAac(t, opened)) {
        assert.equal(await opened.page.evaluate(() => useFiles), true);
        await opened.page.click("#start");
        await pressEveryKeyExpectingCopies(opened, false);
        await checkNoProblems(opened);
      }
      await opened.context.close();
    });

    test("served over HTTP: a browser that refuses WAV gets every copy into memory before it can start, then downloads nothing more", async (t) => {
      serverRequests.length = 0;
      const opened = await openPiano(browser, HTTP_URL, {}, refuseWav);
      if (await skipUnlessAac(t, opened)) {
        assert.equal(await opened.page.evaluate(() => useFiles), true);
        // openPiano returns as soon as "Tap to start" can be tapped.
        assert.equal(await opened.page.evaluate(() => keys.every((k) => k.soundUrl.startsWith("blob:")) && silenceUrl.startsWith("blob:")), true, "all copies in memory before the start tap");
        const expected = [...(await keyCentres(opened.page)).map((k) => `/sounds/${k.label.replace("#", "s")}.m4a`), "/sounds/silence.m4a"];
        assert.deepEqual(soundFiles().sort(), expected.sort(), "each file downloaded exactly once");
        await opened.page.click("#start");
        await pressEveryKeyExpectingCopies(opened, true);
        assert.equal(soundFiles().length, 85, "starting and playing download nothing more");
        await checkNoProblems(opened);
      }
      await opened.context.close();
    });

    test("served over HTTP: each copy in memory is identical to its file, and labelled MP4 audio", async (t) => {
      // The test keeps a note of each in-memory file the page makes, so it can read them back.
      const opened = await openPiano(browser, HTTP_URL, {}, () => {
        const realCanPlayType = HTMLMediaElement.prototype.canPlayType;
        HTMLMediaElement.prototype.canPlayType = function (type) {
          return /wav/i.test(type) ? "" : realCanPlayType.call(this, type);
        };
        const realCreate = URL.createObjectURL;
        window.madeFiles = new Map();
        URL.createObjectURL = (blob) => {
          const address = realCreate(blob);
          window.madeFiles.set(address, blob);
          return address;
        };
      });
      if (await skipUnlessAac(t, opened)) {
        await waitForMemoryCopies(opened);
        const copies = await opened.page.evaluate(() => Promise.all(keys.map(async (key) => {
          const blob = window.madeFiles.get(key.soundUrl);
          const bytes = new Uint8Array(await blob.arrayBuffer());
          let text = "";
          for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
          return { label: key.button.textContent, type: blob.type, base64: btoa(text) };
        })));
        for (const { label, type, base64 } of copies) {
          const file = readFileSync(SOUNDS_PATH + label.replace("#", "s") + ".m4a");
          const copy = Buffer.from(base64, "base64");
          assert.equal(createHash("sha256").update(copy).digest("hex"), createHash("sha256").update(file).digest("hex"), label);
          assert.equal(type, "audio/mp4", label);
        }
        await checkNoProblems(opened);
      }
      await opened.context.close();
    });

    // Checks that the start screen says the sounds could not be prepared, and can't be tapped.
    async function expectCannotStart(opened) {
      await opened.page.waitForFunction(() => document.getElementById("start").textContent.startsWith("The sounds could not be prepared"), null, { timeout: 30000 });
      assert.equal(await opened.page.evaluate(() => document.getElementById("start").disabled), true);
      assert.equal(await opened.page.evaluate(() => keyboard.inert), true);
    }

    test("served over HTTP: if a download fails, the page says so and can't be started", async (t) => {
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.addInitScript(() => {
        const realFetch = window.fetch;
        window.fetch = (address, options) => address.endsWith("/D4.m4a") ? Promise.reject(new TypeError("simulated network failure")) : realFetch(address, options);
        const realCanPlayType = HTMLMediaElement.prototype.canPlayType;
        HTMLMediaElement.prototype.canPlayType = function (type) {
          return /wav/i.test(type) ? "" : realCanPlayType.call(this, type);
        };
      });
      await page.goto(HTTP_URL);
      if (await skipUnlessAac(t, { page })) {
        await expectCannotStart({ page });
        assert.match(await page.textContent("#start"), /simulated network failure/);
      }
      await context.close();
    });

    test("served over HTTP: a copy that doesn't match its fingerprint is refused, and the page can't be started", async (t) => {
      swappedFile = "/sounds/D4.m4a";
      try {
        const context = await browser.newContext();
        const page = await context.newPage();
        await page.addInitScript(refuseWav);
        await page.goto(HTTP_URL);
        if (await skipUnlessAac(t, { page })) {
          await expectCannotStart({ page });
        }
        await context.close();
      } finally {
        swappedFile = null;
      }
    });

    test("a note whose sound fails is reported in the message line", async (t) => {
      const opened = await openPiano(browser, HTTP_URL, {}, refuseWav);
      if (await skipUnlessAac(t, opened)) {
        await waitForMemoryCopies(opened);
        await opened.page.click("#start");
        await opened.page.evaluate(() => {
          keys.find((k) => k.button.textContent === "F5").soundUrl = new URL("sounds/missing.m4a", document.baseURI).href;
        });
        const f5 = (await keyCentres(opened.page)).find((k) => k.label === "F5");
        await opened.page.mouse.move(f5.x, f5.y);
        await opened.page.mouse.down();
        await opened.page.waitForFunction(() => document.getElementById("status").textContent !== "", null, { timeout: 5000 });
        assert.match(await opened.page.textContent("#status"), /^Sound problem: (MediaError \d|NotSupportedError)/);
        await opened.page.mouse.up();
      }
      await opened.context.close();
    });

    // On an iPhone in Lockdown Mode, players that sat unused sometimes all failed at once
    // ("MediaError 3"). This imitates that by breaking every player while it is unused.
    test("players that fail while unused show no message, and every key still plays", async (t) => {
      const opened = await openPiano(browser, HTTP_URL, {}, refuseWav);
      if (await skipUnlessAac(t, opened)) {
        await waitForMemoryCopies(opened);
        await opened.page.click("#start");
        await opened.page.waitForFunction(() => players.every((p) => p.paused), null, { timeout: 10000 });
        await opened.page.evaluate(() => Promise.all(players.map((player) => new Promise((resolve) => {
          player.addEventListener("error", resolve, { once: true });
          player.src = new URL("sounds/missing.m4a", document.baseURI).href;
        }))));
        assert.equal(await opened.page.textContent("#status"), "", "no message for unused players");
        opened.problems.length = 0; // the browser's own notes about the deliberately missing file
        await pressEveryKeyExpectingCopies(opened, true);
        await checkNoProblems(opened);
      }
      await opened.context.close();
    });

    test("a browser that accepts WAV but then fails to play the generated sounds switches to the AAC copies", async (t) => {
      const opened = await openPiano(browser, HTTP_URL, {}, breakGeneratedWav);
      if (await skipUnlessAac(t, opened)) {
        assert.equal(await opened.page.evaluate(() => useFiles), false, "starts with generated WAV");
        await opened.page.click("#start");
        await opened.page.waitForFunction(() => useFiles === true, null, { timeout: 5000 });
        await waitForMemoryCopies(opened);
        await opened.page.waitForFunction(() => !keyboard.inert && document.getElementById("status").textContent === "", null, { timeout: 30000 });
        await pressEveryKeyExpectingCopies(opened, true);
        await checkNoProblems(opened);
      }
      await opened.context.close();
    });

    test("the security policy blocks injected HTML and scripts", async () => {
      const opened = await openPiano(browser, FILE_URL);
      const ran = await opened.page.evaluate(() => {
        try {
          const script = document.createElement("script");
          script.textContent = "window.injected = true";
          document.body.appendChild(script);
        } catch (error) { /* Trusted Types may refuse even this */ }
        try {
          const div = document.createElement("div");
          div.innerHTML = '<img src="data:," onerror="window.injected = true">';
          document.body.appendChild(div);
        } catch (error) { /* Trusted Types may refuse even this */ }
        return new Promise((resolve) => setTimeout(() => resolve(window.injected === true), 300));
      });
      assert.equal(ran, false);
      await opened.context.close();
    });

    if (engine === "chromium") {
      test("each key's sound, read back from the browser, has the pitch its label names", async () => {
        const opened = await openPiano(browser, FILE_URL, { bypassCSP: true });
        const sounds = await opened.page.evaluate(async () => {
          const result = [];
          for (const key of keys) {
            const bytes = new Uint8Array(await (await fetch(key.soundUrl)).arrayBuffer());
            let text = "";
            for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
            result.push({ label: key.button.textContent, base64: btoa(text) });
          }
          return result;
        });
        for (const sound of sounds) {
          const { samples, header } = parseWav(Buffer.from(sound.base64, "base64"));
          const cents = centsBetween(measurePitch(samples, header.sampleRate), expectedFrequency(sound.label));
          assert.ok(Math.abs(cents) < 1, `${sound.label}: ${cents} cents off`);
        }
        await opened.context.close();
      });

      test("each AAC copy, decoded by the browser, has the pitch its file name says", async () => {
        const opened = await openPiano(browser, HTTP_URL, { bypassCSP: true });
        const sounds = await opened.page.evaluate(async () => {
          const result = [];
          for (const label of [...keys.map((k) => k.button.textContent), "silence"]) {
            const response = await fetch(new URL("sounds/" + label.replace("#", "s") + ".m4a", document.baseURI));
            const decoded = await new OfflineAudioContext(1, 44100, 44100).decodeAudioData(await response.arrayBuffer());
            const samples = Int16Array.from(decoded.getChannelData(0), (v) => Math.round(v * 32767));
            const bytes = new Uint8Array(samples.buffer);
            let text = "";
            for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
            result.push({ label, base64: btoa(text) });
          }
          return result;
        });
        assert.equal(sounds.length, 85);
        for (const sound of sounds) {
          const raw = Buffer.from(sound.base64, "base64");
          const samples = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2);
          if (sound.label === "silence") {
            assert.ok(samples.every((v) => Math.abs(v) <= 1), "silence is silent");
            continue;
          }
          const cents = centsBetween(measurePitch(samples, 44100), expectedFrequency(sound.label));
          assert.ok(Math.abs(cents) < 1, `${sound.label}: ${cents} cents off`);
        }
        await opened.context.close();
      });

      // Touch is simulated through Chrome's own input system, so the events are trusted.
      // With strict: true, the page also gets a stand-in for the strictest possible browser
      // (see the "strictest sound rule" tests below).
      async function openForTouch(touchBrowser, { strict = false } = {}) {
        const phone = { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } };
        const opened = await openPiano(touchBrowser, FILE_URL, phone, strict ? simulateStrictestBrowser : null);
        opened.cdp = await opened.context.newCDPSession(opened.page);
        opened.touch = (type, points) => opened.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
        return opened;
      }

      // Headless Chrome ignores its own --autoplay-policy setting, so these tests replace play()
      // with the strictest rule a browser could apply: a player may only make sound if it was
      // started during a deliberate user action, as the HTML standard defines one (a mouse
      // press, a finger lift, a key press, or a click). Once allowed, a player stays allowed.
      function simulateStrictestBrowser() {
        const realPlay = HTMLMediaElement.prototype.play;
        const allowed = new WeakSet();
        const deliberate = (event) => Boolean(event) && (
          ["click", "keydown", "mousedown", "touchend"].includes(event.type) ||
          (event.type === "pointerdown" && event.pointerType === "mouse") ||
          (event.type === "pointerup" && event.pointerType !== "mouse"));
        HTMLMediaElement.prototype.play = function () {
          if (deliberate(window.event)) allowed.add(this);
          if (!allowed.has(this)) return Promise.reject(new DOMException("refused by the test's strict rule", "NotAllowedError"));
          return realPlay.call(this);
        };
      }

      test("touch: the note starts while the finger is still down", async () => {
        const opened = await openForTouch(browser);
        await opened.page.touchscreen.tap(195, 400);
        const a4 = (await keyCentres(opened.page)).find((k) => k.label === "A4");
        await opened.touch("touchStart", [{ x: a4.x, y: a4.y, id: 1 }]);
        await waitUntilPlaying(opened.page, "A4");
        assert.equal((await keyState(opened.page, "A4")).pressed, true);
        await opened.touch("touchEnd", []);
        assert.equal((await keyState(opened.page, "A4")).pressed, false);
        await checkNoProblems(opened);
        await opened.context.close();
      });

      test("touch: two fingers play two notes at once", async () => {
        const opened = await openForTouch(browser);
        await opened.page.touchscreen.tap(195, 400);
        const centres = await keyCentres(opened.page);
        const c4 = centres.find((k) => k.label === "C4");
        const g4 = centres.find((k) => k.label === "G4");
        await opened.touch("touchStart", [{ x: c4.x, y: c4.y, id: 1 }]);
        await opened.touch("touchStart", [{ x: c4.x, y: c4.y, id: 1 }, { x: g4.x, y: g4.y, id: 2 }]);
        await waitUntilPlaying(opened.page, "C4");
        await waitUntilPlaying(opened.page, "G4");
        assert.deepEqual(await keyState(opened.page, "C4"), { pressed: true, playing: true });
        assert.deepEqual(await keyState(opened.page, "G4"), { pressed: true, playing: true });
        await opened.touch("touchEnd", []);
        await checkNoProblems(opened);
        await opened.context.close();
      });

      test("touch: an interrupted touch does not leave a key stuck down", async () => {
        const opened = await openForTouch(browser);
        await opened.page.touchscreen.tap(195, 400);
        const d3 = (await keyCentres(opened.page)).find((k) => k.label === "D3");
        await opened.touch("touchStart", [{ x: d3.x, y: d3.y, id: 1 }]);
        assert.equal((await keyState(opened.page, "D3")).pressed, true);
        await opened.touch("touchCancel", []);
        assert.equal((await keyState(opened.page, "D3")).pressed, false);
        await opened.context.close();
      });

      describe("under the strictest possible sound rule (simulated)", () => {
        test("the rule is really in force: sound without a user action is refused", async () => {
          const opened = await openForTouch(browser, { strict: true });
          const refusal = await opened.page.evaluate(() => new Audio(keys[0].soundUrl).play().then(() => "played", (error) => error.name));
          assert.equal(refusal, "NotAllowedError");
          await opened.context.close();
        });

        test("after the start tap, touch presses on all 84 keys play at once", async () => {
          const opened = await openForTouch(browser, { strict: true });
          await opened.page.touchscreen.tap(195, 400);
          for (const key of await keyCentres(opened.page)) {
            await opened.touch("touchStart", [{ x: key.x, y: key.y, id: 1 }]);
            await waitUntilPlaying(opened.page, key.label);
            await opened.touch("touchEnd", []);
          }
          await checkNoProblems(opened);
          await opened.context.close();
        });

        test("if a press is refused, the note plays when the finger lifts", async () => {
          const opened = await openForTouch(browser, { strict: true });
          await opened.page.touchscreen.tap(195, 400);
          // Swap in players that were never allowed to play.
          await opened.page.evaluate(() => players.splice(0, players.length, ...Array.from({ length: 32 }, () => new Audio())));
          const b2 = (await keyCentres(opened.page)).find((k) => k.label === "B2");
          await opened.touch("touchStart", [{ x: b2.x, y: b2.y, id: 1 }]);
          await opened.page.waitForTimeout(300);
          assert.deepEqual(await keyState(opened.page, "B2"), { pressed: true, playing: false }, "refused on press");
          await opened.touch("touchEnd", []);
          await waitUntilPlaying(opened.page, "B2");
          assert.equal(await opened.page.textContent("#status"), "");
          await opened.context.close();
        });
      });

      test("timing report: preparing sounds and starting a note", async (t) => {
        for (const [mode, args] of [["normal", []], ["JavaScript compiler off, like Lockdown Mode", ["--js-flags=--jitless"]]]) {
          const timedBrowser = await playwright.chromium.launch({ args });
          const opened = await openPiano(timedBrowser, FILE_URL);
          await opened.page.click("#start");
          if (args.length > 0) {
            assert.equal(await opened.page.evaluate(() => typeof WebAssembly), "undefined", "WebAssembly disappears only when the compiler is really off");
          }
          const timing = await opened.page.evaluate(async () => {
            const began = performance.now();
            for (const key of keys) URL.revokeObjectURL(soundUrl(key.frequency));
            const prepareMs = performance.now() - began;
            const startDelay = async (key) => {
              const pressedAt = performance.now();
              press(key);
              const player = players[players.length - 1];
              await new Promise((resolve) => player.addEventListener("playing", resolve, { once: true }));
              release(key, false);
              return performance.now() - pressedAt;
            };
            const fresh = await startDelay(keys[40]);
            await new Promise((resolve) => setTimeout(resolve, 1200));
            const ready = await startDelay(keys[40]);
            return { prepareMs: Math.round(prepareMs), firstPressMs: Math.round(fresh), laterPressMs: Math.round(ready) };
          });
          t.diagnostic(`${mode}: ${JSON.stringify(timing)}`);
          assert.ok(timing.prepareMs < 10000);
          await timedBrowser.close();
        }
      });
    }
  });
}
