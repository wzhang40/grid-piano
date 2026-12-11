# 12 × 7 Piano

A piano with 84 keys arranged in a 12 × 7 grid, in a single small web page. Open it in a modern browser and play with a mouse, your fingers or a computer keyboard.

- **One file, plus a backup.** `index.html` is 295 lines (8 KB), and on a computer it is the whole piano. It installs nothing, sets no cookies and does no tracking. It uses no network once loaded, except in Safari with Lockdown Mode (see the next point).
- **Makes its own sound.** The page calculates plain WAV audio itself, so it doesn't need the Web Audio API, which Apple's Lockdown Mode switches off. Lockdown Mode also refuses WAV, so the `sounds` folder holds AAC copies of the same notes, made from the page's own WAV output. Safari in Lockdown Mode downloads all 84 copies when you tap **Tap to start**.
- **Explained line by line.** [EXPLAINED.md](EXPLAINED.md) walks through every line for readers with no background in programming or music, with links to the official standards. A test fails if any line is missing from the guide.
- **Public domain.** See [LICENSE](LICENSE) (the Unlicense).

## How to play

- **Online:** set up GitHub Pages (below), then open `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.
- **Offline on a computer:** download `index.html` and double-click it.

First tap **Tap to start**. Then:

- Columns run from C (left) to B (right). Rows are octaves: 1 at the bottom, 7 at the top.
- Dark keys are the sharps, the black keys on a real piano.
- A4, in the fourth row from the bottom, is the 440 Hz tuning note.
- Keyboard users press Tab to move between keys and Enter or Space to play.
- Every key's sound is loaded when you tap **Tap to start**, so a press only has to start it. Wait a second or two after tapping before playing, longer on a slow connection in Lockdown Mode.

## Where it works

| Device and browser | Online | Offline | How we know |
|---|---|---|---|
| Chrome on a computer | Works | Works (open the downloaded file) | Tested automatically: 21 browser checks |
| Firefox, and Safari's engine (WebKit) | Works | Works (open the downloaded file) | Tested automatically by the GitHub workflow on every change: 13 browser checks each. These are Linux versions, not Safari on a real Apple device. |
| Edge, Opera, Brave and other Chrome-based browsers | Expected | Expected | Same engine as Chrome, but not tested separately |
| iPhone / iPad, Safari | Expected | **Not possible**: iOS won't open a downloaded HTML file in Safari | Needs a test on a real device ([checklist](DEVICE-CHECKLIST.md)) |
| iPhone / iPad with **Lockdown Mode** | Works, using the AAC copies | **Not possible** (see above; Lockdown Mode also appears to turn off the feature offline web apps rely on) | Tested on a real iPhone: WAV refused on 5 December 2026, AAC copies played on 11 December. The faster version (one player per key) still needs a test on the device. |
| Android, Chrome or Firefox | Expected | To be tested (open the file from the Files app) | Needs a test on a real device |
| Mac, Safari (including Lockdown Mode) | Expected | Expected | Needs a test on a real device |

On iPhone and iPad, the closest thing to offline use: load the page while online and keep the tab open. After loading, everything happens on the device. iOS may reload a tab that has been in the background, though, and the reload then needs the network.

## Known limits

- **Lockdown Mode depends on Apple's format list.** In Lockdown Mode, Safari plays only the sound formats on a list in WebKit, its engine: [`MediaContainerTypesAllowedInLockdownMode`](https://github.com/WebKit/WebKit/blob/main/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml). The list includes AAC and MP3, but not WAV, so the piano uses its AAC copies there. All 84 copies are downloaded when you tap Tap to start. If no sound plays, the line at the top of the page shows the browser's error; please report it. As a last resort, Apple lets you turn Lockdown Mode off for a single website in Safari's page menu. That lowers protection for that site, so it is your choice.
- **Chords on iPhone may not work.** iOS has a long-standing rule against several media players sounding at once. It may let the piano play only one note at a time. This needs testing.
- **High notes sound louder than low ones, though every note has the same digital level.** Measured, all 84 sounds are within 0.1 dB of each other, and the AAC copies within 0.3 dB. Two things make the difference you hear:
  - Human hearing is most sensitive between about 1,000 and 5,000 Hz. Weighted the standard way for hearing (A-weighting, IEC 61672), the top row comes out about 9 dB louder than middle C and over 30 dB louder than the bottom row.
  - The bottom row starts at 33 Hz, below what small speakers can produce. You hear the pitch through the note's overtones, but quietly. Headphones help.
- **WebKit's Linux version, used by GNOME Web, struggles with 84 loaded players.** On GitHub's test computers it slowed down badly and froze several times. It froze during fast presses, once even at a human pace of 15 presses a second. With the AAC copies it also froze during ordinary presses, one key at a time. The earlier version, with 32 shared players, passed the same tests there. Safari on iPhone, iPad and Mac uses a different sound system (Apple's AVFoundation), so these results don't show how an iPhone behaves; only a test on the device can. The fast-press test is skipped for WebKit, with the reason shown in the test output.
- **Some delay remains.** The page now loads every note before you play, which removed the slowest part. The browser still takes some time between starting a sound and the sound reaching the speaker, and the page can't change that. Lockdown Mode offers no faster way for a web page to play sound.
- **A key's first note may wait for the finger to lift**, on a browser stricter than the HTML standard requires. This is a deliberate safety net ([EXPLAINED.md, section 1.6](EXPLAINED.md#16-why-there-is-a-tap-to-start-screen-and-why-a-note-may-wait-for-your-finger-to-lift)).

## Putting it on GitHub, step by step

GitHub's menus change from time to time, so the names below may differ slightly.

1. **Create an account** at github.com. Turn on two-factor authentication (Settings → Password and authentication), so nobody can change the piano by guessing your password.
2. **Create a repository.** Choose "New repository", give it a name (for example `grid-piano`), make it Public, and create it.
3. **Upload the files.** Choose "uploading an existing file" and drag in *everything* from this folder, including the folders whose names start with a dot (`.github`, `.gitignore`).
   - Many computers hide dot-folders. On a Mac, press Cmd + Shift + . in Finder; on Windows, turn on View → Show → Hidden items.
   - Then choose "Commit changes".
4. **Turn on the website.** Go to Settings → Pages. Under "Build and deployment", choose "Deploy from a branch", then the branch `main` and the folder `/ (root)`, and save. After a minute or two the piano is at `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`. Addresses ending in `github.io` always use HTTPS (encrypted).
5. **Watch the tests.** The Actions tab shows the "Tests" workflow, which runs after every change. A green tick means every check passed in Chromium, Firefox and WebKit. A red cross shows which engine failed and why.
6. **Make a release**, so people can check their copy. Choose Releases → "Draft a new release", create the tag `v1.0.0`, and put the fingerprint (below) in the notes.
7. **Let people report problems privately.** Go to Settings → Security → "Private vulnerability reporting" and turn it on (see [SECURITY.md](SECURITY.md)).
8. Optional: under Settings → Branches, protect `main` so that it can't be force-pushed or deleted.

## Checking your copy

The SHA-256 fingerprint of `index.html` version 1.0.0 is:

```
a0fece0ec7e1287ed6e7e2e819d104a57859d3bb38ffaf582411f0bcd12395f5
```

Calculate the fingerprint of your copy and compare:

- **Windows:** `Get-FileHash index.html -Algorithm SHA256`
- **macOS:** `shasum -a 256 index.html`
- **Linux:** `sha256sum index.html`

If you change `index.html`, its fingerprint changes. Publish the new value with the new release.

## Tests

| Command | What it checks | Needs |
|---|---|---|
| `npm test` | 16 checks: the pitch of all 84 notes against a published tuning table; the WAV file layout; that sounds start and end silently; the measured pitch of every generated sound (within 1/100 of a semitone); that every AAC copy exists; the exact security policy and its fingerprints; no outside resources or risky features; that EXPLAINED.md contains every line | Node.js only; nothing to download |
| `npm install`, `npx playwright install`, `npm run test:browser` | 27 checks in a real browser (18 of them also in Firefox and WebKit): as a downloaded file and from a web server; layout at 5 screen sizes; every key playing its own note; touch, multi-touch, interrupted touches and keyboard; no network requests, errors or policy violations; injected code blocked; unplayable sounds reported on screen; WAV refused as in Lockdown Mode, and every key then playing its AAC copy; the pitch of every AAC copy; every note loaded at the start tap, so keys still play with the network off; players rewound when a note ends; no sound from the start tap itself; keys unreachable before the start tap; 1,000 rapid presses creating no extra players; the strictest possible sound rule (simulated); timing with JavaScript's speed-up compiler off, as in Lockdown Mode | Playwright, a test-only tool, and its browsers |

Results so far (11 December 2026):

- All 16 Node checks pass.
- All 27 browser checks pass in Chromium, and on GitHub, Firefox passes all 18 of its checks. WebKit (Linux) does not pass: see Known limits. This includes the imitation of Lockdown Mode, where WAV is refused and every key must play its AAC copy.
- GitHub's computers have no sound card, so the workflow gives them a silent virtual one. Without it, Firefox reports every sound as unplayable (media error 3). That run also showed the page wasn't displaying such errors, which it now does.
- An iPhone in Lockdown Mode refused the WAV sounds (MediaError 4), which led to the AAC copies, and it then played the copies.
- **Responsiveness:** Chrome was tested with an 80 ms network delay added, to imitate GitHub Pages. Before the change, a key's first press took about 100 ms to start with the AAC copies (about 16 ms with WAV), because its note had to be downloaded and loaded. Now every press, first or not, starts in under 10 ms. These times run up to the moment the browser starts the sound, before the browser's own delay to the speaker.
- Once, a WebKit run on GitHub froze partway through and was cancelled after 20 minutes; the next run passed without changes. Each browser test now has a 3-minute limit, and each job a 20-minute limit, so a freeze shows up as a failure. With `TEST_PROGRESS=1`, which the workflow sets, the log shows each key as it is pressed.
- With the speed-up compiler off, preparing the sounds took 1 to 1.5 seconds, against 0.2 seconds normally. The start tap itself takes a few milliseconds.
- The WAV files were also read back by two separate tools, Python's `wave` module and `ffprobe`. Both recognised them as 16-bit, 44.1 kHz, mono PCM WAV with the correct pitch.

## Files

| File | Purpose |
|---|---|
| `index.html` | The piano: the only file needed to play |
| `EXPLAINED.md` | Every line explained for beginners, with links to the standards |
| `SECURITY.md` | What the page protects against, what it can't, and how to report a problem |
| `DEVICE-CHECKLIST.md` | Step-by-step checks for real phones, tablets and computers |
| `sounds/` | AAC copies of all 84 notes, for browsers that refuse WAV (Safari in Lockdown Mode). Named like `Cs4.m4a` for C#4. |
| `tools/make-sounds.mjs` | Remakes the AAC copies from the page's own WAV sounds; needs ffmpeg |
| `tests/` | The automated checks |
| `package.json`, `package-lock.json` | List the one test-only tool (Playwright) at an exact version. The piano itself has no dependencies. |
| `.github/workflows/test.yml` | Runs the tests on GitHub after every change |
| `LICENSE` | Public-domain dedication (the Unlicense) |
