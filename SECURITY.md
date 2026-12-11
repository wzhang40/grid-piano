# Security

## What the page does and doesn't do

The piano is one HTML file.

- It **doesn't** read anything you type.
- It **doesn't** use the network after it has loaded. The one exception is a browser that refuses WAV, such as Safari in Lockdown Mode: before the piano can start, it downloads the 84 AAC copies of the notes, and one of silence, from the piano's own website into memory. The browser checks each against the fingerprint listed in `index.html`, and the piano doesn't start unless all of them arrive intact.
- It **doesn't** store anything on your device: no cookies and no local storage.
- It **doesn't** load or run code from anywhere else.
- It **does** keep 84 short sound files in memory, which disappear when you close the page.

## How it is protected

| Risk | Protection |
|---|---|
| Someone injects code into the page | A Content Security Policy allows only the page's own script and style, each pinned by a SHA-256 fingerprint. Trusted Types turns off text-to-code features such as `innerHTML`, in browsers that support it. The script never turns text into page content or code. |
| The page loads something harmful from elsewhere | `default-src 'none'` forbids every outside resource. Sound may come only from `blob:` addresses the page creates itself, or from its own website (`'self'`, the `sounds` folder). The script may download only from its own website (`connect-src 'self'`), and it downloads only the AAC copies, in browsers that refuse WAV. Images may come only from `data:` addresses inside the page. Tests check that the file contains no outside addresses and that the copies are its only download. |
| A dependency is compromised (supply-chain attack) | The piano has no dependencies. The test tool, Playwright, is pinned to an exact version with integrity hashes in `package-lock.json`, and it never becomes part of the piano. The GitHub actions in the workflow are pinned to exact commits, and the workflow can only read the repository. |
| A changed or fake copy of the file | Each release lists the SHA-256 fingerprint of `index.html`; see "Checking your copy" in the README. `index.html` lists the fingerprint of every sound file, and the browser refuses a file that doesn't match, so that one fingerprint covers the sounds too. The tests also decode each sound file and measure its pitch, and `tools/make-sounds.mjs` can remake them. |
| Rapid or unusual input breaks the page | A fixed set of 32 audio players is created once, and nothing is created per press. Each press loads its note into a player afresh, which also clears any fault the player picked up while unused. The keys stay locked until the start tap. A test makes 1,000 rapid presses. Every sound error is caught, and errors that hit a note are shown. |

## What it can't protect against

- **Bugs in the browser itself.** The page avoids complex features, but it can't fix the browser. That is the risk Apple's Lockdown Mode exists to reduce.
- **Someone who controls the GitHub account.** They could replace the file. Use two-factor authentication, and compare fingerprints.
- **Being shown inside another website's frame.** Preventing this needs a server setting (`frame-ancestors`), which a `<meta>` tag can't provide and GitHub Pages doesn't offer. For a piano this does no harm: there is nothing to steal or click by mistake.
- **A policy delivered in the page, not by the server.** It protects everything after line 5 of the file, which is everything that runs. It can't send violation reports.

## Rules for anyone changing the piano

1. Don't load anything from outside the file: no scripts, fonts, images or analytics.
2. Never turn text into page content or code. Use `textContent`, never `innerHTML`, `eval` or similar. The tests check for these.
3. After changing the style or script, run `npm test`. It shows the new fingerprints to put in the policy on line 5. Also update EXPLAINED.md, which the same test checks. After remaking the sound files, copy the fingerprints that `tools/make-sounds.mjs` prints into `index.html`.
4. Keep the workflow's actions pinned to full commit hashes.
5. Publish the new `index.html` fingerprint with each release.

## Reporting a problem

Please report security problems privately, through the repository's **Security** tab → "Report a vulnerability". The owner must first turn on "Private vulnerability reporting" in Settings. Please don't open a public issue for a security problem.
