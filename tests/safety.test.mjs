// Checks the page's safety rules and that every line is explained. Needs only Node.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pageParts, DOCS_PATH } from "./helpers.mjs";

const { html, style, script, policy } = pageParts();
const fingerprint = (text) => "'sha256-" + createHash("sha256").update(text, "utf8").digest("base64") + "'";

test("the security policy is exactly the intended one", () => {
  assert.deepEqual(policy.split("; "), [
    "default-src 'none'",
    `script-src ${fingerprint(script)}`,
    `style-src ${fingerprint(style)}`,
    "media-src blob: 'self'",
    "connect-src 'self'",
    "img-src data:",
    "base-uri 'none'",
    "form-action 'none'",
    "require-trusted-types-for 'script'",
  ], "If you changed the script or style, put the fingerprints shown above into the policy.");
});

test("the security policy comes before the style and script", () => {
  const policyAt = html.indexOf("Content-Security-Policy");
  assert.ok(policyAt > 0 && policyAt < html.indexOf("<style>") && policyAt < html.indexOf("<script>"));
});

test("there is exactly one style block, one script, and no inline styles or event attributes", () => {
  assert.equal(html.match(/<style/g).length, 1);
  assert.equal(html.match(/<script/g).length, 1);
  assert.doesNotMatch(html, /\sstyle="/);
  assert.doesNotMatch(html, /\son[a-z]+="/);
});

test("nothing is loaded from anywhere else", () => {
  assert.doesNotMatch(html, /https?:|\/\/[a-z]/i);
  assert.doesNotMatch(html, /\s(src|href)="(?!data:)/);
});

test("the script uses none of the risky or network features", () => {
  const forbidden = [
    "innerHTML", "outerHTML", "insertAdjacentHTML", "document.write", "eval(", "Function(",
    "setInterval", "XMLHttpRequest", "WebSocket", "EventSource", "sendBeacon",
    "localStorage", "sessionStorage", "indexedDB", "cookie", "import(", "postMessage",
    "window.open", "location", "serviceWorker", "Worker(", "AudioContext",
  ];
  for (const word of forbidden) assert.ok(!script.includes(word), `script contains ${word}`);
  assert.match(script, /setTimeout\(prepareSounds, 50\)/, "the only timer calls a named function");
});

test("the only download is a ready-made copy from the page's own folder, checked against its fingerprint", () => {
  assert.equal(script.split("fetch(").length - 1, 1, "exactly one download in the script");
  assert.match(script, /const address = fileUrl\(name\);\n[\s\S]*?return fetch\(address, \{ integrity: COPY_FINGERPRINTS\[name\] \}\)/);
  assert.match(script, /return new URL\("sounds\/" \+ name\.replace\("#", "s"\) \+ "\.m4a", document\.baseURI\)\.href;/);
});

test("the piano has no runtime dependencies", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.dependencies, undefined);
});

test("EXPLAINED.md contains every line of index.html, in order", () => {
  const docs = readFileSync(DOCS_PATH, "utf8");
  const blocks = [...docs.matchAll(/```html\n([\s\S]*?)```/g)].map((match) => match[1]);
  const explained = blocks.join("");
  if (explained !== html) {
    const a = explained.split("\n");
    const b = html.split("\n");
    const line = b.findIndex((text, i) => text !== a[i]);
    assert.fail(`First difference at index.html line ${line + 1}:\n  file: ${b[line]}\n  docs: ${a[line]}`);
  }
});
