# 12 × 7 Piano

A piano with 84 keys arranged in a 12 × 7 grid, in a single small web page. Open it in a modern browser and play with a mouse, your fingers or a computer keyboard.

- **One file, plus a backup.** `index.html` is 423 lines (15 KB), and on a computer it is the whole piano. It installs nothing, sets no cookies and does no tracking. It uses no network once loaded, except in Safari with Lockdown Mode (see the next point).
- **Makes its own sound.** The page calculates plain WAV audio itself, so it doesn't need the Web Audio API, which Apple's Lockdown Mode switches off. Lockdown Mode also refuses WAV, so the `sounds` folder holds AAC copies of the same notes, made from the page's own WAV output. Before "Tap to start" can be tapped, Safari in Lockdown Mode downloads all 84 copies (0.8 MB) into memory, because on an iPhone a note starts sooner from memory. The browser checks each copy against its fingerprint, listed in `index.html`. If any download fails, the page says so instead of starting.
- **Explained line by line.** [EXPLAINED.md](EXPLAINED.md) walks through every line for readers with no background in programming or music, with links to the official standards. A test fails if any line is missing from the guide.
- **Free and open source.** MIT Licence (see [LICENSE](LICENSE)). Copies published before 14 December 2026 were released into the public domain under the Unlicense, and stay that way.

## How to play

- **Online:** set up GitHub Pages (below), then open `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.
- **Offline on a computer:** download `index.html` and double-click it.

First tap **Tap to start**. Then:

- Columns run from C (left) to B (right). Rows are octaves: 1 at the bottom, 7 at the top.
- Dark keys are the sharps, the black keys on a real piano.
- A4, in the fourth row from the bottom, is the 440 Hz tuning note.
- Keyboard users press Tab to move between keys and Enter or Space to play.

## Where it works

| Device and browser | Online | Offline | How we know |
|---|---|---|---|
| Chrome on a computer | Works | Works (open the downloaded file) | Tested automatically: 30 browser checks |
| Firefox, and Safari's engine (WebKit) | Works | Works (open the downloaded file) | Tested automatically by the GitHub workflow on every change: 21 browser checks each. These are Linux versions, not Safari on a real Apple device. |
| Edge, Opera, Brave and other Chrome-based browsers | Expected | Expected | Same engine as Chrome, but not tested separately |
| iPhone / iPad, Safari | Expected | **Not possible**: iOS won't open a downloaded HTML file in Safari | Needs a test on a real device ([checklist](DEVICE-CHECKLIST.md)) |
| iPhone / iPad with **Lockdown Mode** | Works, using the AAC copies. Notes start about 0.3 s after the touch; the first few after "Tap to start" are slower. | **Not possible** (see above; Lockdown Mode also appears to turn off the feature offline web apps rely on) | Tested by hand on an iPhone, 11 December 2026, with three test pages before that; see "Results so far" below |
| Android, Chrome or Firefox | Expected | To be tested (open the file from the Files app) | Needs a test on a real device |
| Mac, Safari (including Lockdown Mode) | Expected | Expected | Needs a test on a real device |

On iPhone and iPad, the closest thing to offline use: load the page while online and keep the tab open. After loading, everything happens on the device. iOS may reload a tab that has been in the background, though, and the reload then needs the network.

## Known limits

- **Notes start late in Lockdown Mode.** On an iPhone in Lockdown Mode, a note typically starts about 0.3 seconds after the touch, against about 0.01 seconds in Chrome on a laptop. The first few notes after "Tap to start" are slower still, before settling. Lockdown Mode switches off the Web Audio API, the browser's fast sound system, which leaves only the basic audio player, and that player takes this long to start a sound. Several ways of starting a note were measured on the device; this was the fastest that works the same way for all 84 keys. In Lockdown Mode, Safari also plays only the sound formats on a list in WebKit, its engine: [`MediaContainerTypesAllowedInLockdownMode`](https://github.com/WebKit/WebKit/blob/main/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml). The list includes AAC and MP3, but not WAV, so the piano uses its AAC copies there. If no sound plays, the line at the top of the page shows the browser's error; please report it. As a last resort, Apple lets you turn Lockdown Mode off for a single website in Safari's page menu. That lowers protection for that site, so it is your choice.
- **Chords on iPhone may not work.** iOS has a long-standing rule against several media players sounding at once. It may let the piano play only one note at a time. This needs testing.
- **Low notes are quiet on phone speakers.** The bottom row starts at 33 Hz, below what small speakers can produce. You hear the pitch through the note's overtones, but quietly. Headphones help.
- **A key's first note may wait for the finger to lift**, on a browser stricter than the HTML standard requires. This is a deliberate safety net ([EXPLAINED.md, section 1.6](EXPLAINED.md#16-why-there-is-a-tap-to-start-screen-and-why-a-note-may-wait-for-your-finger-to-lift)).

## How it's made

It follows the principles in [wzhang40/workbench](https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md): safety first, the core function and nothing more, simple enough to check, and portable. [DECISIONS.md](DECISIONS.md) records why it is built this way, and [LESSONS.md](LESSONS.md) what it taught.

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

The SHA-256 fingerprint of this version of `index.html` is:

```
0448b2f2af524987a13a413ac6d96ea7a80bd9632907233df767601930baf53c
```

Calculate the fingerprint of your copy and compare:

- **Windows:** `Get-FileHash index.html -Algorithm SHA256`
- **macOS:** `shasum -a 256 index.html`
- **Linux:** `sha256sum index.html`

If you change `index.html`, its fingerprint changes. Publish the new value with the new release.

## Tests

| Command | What it checks | Needs |
|---|---|---|
| `npm test` | 19 checks: the pitch of all 84 notes against a published tuning table; the WAV file layout; that sounds start and end silently; the measured pitch of every generated sound (within 1/100 of a semitone); that every AAC copy exists and matches its fingerprint in `index.html`; the exact security policy and its fingerprints; no outside resources or risky features; that the only download is a ready-made copy from the page's own folder, checked against its fingerprint; that EXPLAINED.md contains every line | Node.js only; nothing to download |
| `npm install`, `npx playwright install`, `npm run test:browser` | 30 checks in a real browser (21 of them also in Firefox and WebKit): as a downloaded file and from a web server; layout at 5 screen sizes; every key playing its own note; keys locked until the start tap, even for the Tab key; touch, multi-touch, interrupted touches and keyboard; no network requests, errors or policy violations; injected code blocked; a failing note reported on screen; WAV refused as in Lockdown Mode, with every AAC copy in memory before "Tap to start", downloaded once, identical to its file, and played from memory; a failed download, or a copy that doesn't match its fingerprint, stopping the page from starting, with a message; players that fail while unused (as seen on the iPhone) showing no message and still playing; the pitch of every AAC copy; 1,000 rapid presses; never more than 32 players; the strictest possible sound rule (simulated); timing with JavaScript's speed-up compiler off, as in Lockdown Mode | Playwright, a test-only tool, and its browsers |

Results so far (11 December 2026):

- All 19 Node checks pass.
- All 30 browser checks pass in Chromium, and on GitHub, Firefox and WebKit pass all 21 of theirs. This includes the imitation of Lockdown Mode, where WAV is refused and every key must play its AAC copy from memory.
- On an iPhone in Lockdown Mode, a temporary test page compared four ways of starting a note. Loading the note into a player from memory at each press was the only way that kept making sound (1 tap in 19 failed): typically 0.29 s from touch to sound, and 0.41 s after a 30-second pause. Loading from the website, as the previous version did, took 0.51 s, and 1.07 s after the pause. Players that kept a note loaded between presses all failed together after a while (MediaError 3), and stopped making sound. This version uses the first way.
- This version, by hand on an iPhone in Lockdown Mode: it works with no crashes. The first few taps after the keys appear respond more slowly; after that, notes feel consistent, though slower than on a laptop. It also works on the other platforms tried.
- Two more test pages on the iPhone: with 84 players kept loaded, notes took 0.54 s and everything else slowed down; with 8, they took 0.21 s, but that can't cover every key. A silent sound playing on a loop, to keep the phone's audio system busy, made notes slightly slower (0.34 s against 0.31 s loading from memory).
- Earlier, an iPhone in Lockdown Mode refused the WAV sounds (MediaError 4), which led to the AAC copies. The copies then played.
- GitHub's computers have no sound card, so the workflow gives them a silent virtual one. Without it, Firefox reports every sound as unplayable (media error 3). That run also showed the page wasn't displaying such errors, which it now does.
- Once, a WebKit run on GitHub froze partway through and was cancelled after 20 minutes; the next run passed without changes. Each browser test now has a 3-minute limit, and each job a 20-minute limit, so a freeze shows up as a failure. With `TEST_PROGRESS=1`, which the workflow sets, the log shows each key as it is pressed.
- With the speed-up compiler off, preparing the sounds took about 1.1 seconds, against 0.2 seconds normally.
- The WAV files were also read back by two separate tools, Python's `wave` module and `ffprobe`. Both recognised them as 16-bit, 44.1 kHz, mono PCM WAV with the correct pitch.

## Files

| File | Purpose |
|---|---|
| `index.html` | The piano: the only file needed to play |
| `EXPLAINED.md` | Every line explained for beginners, with links to the standards |
| `SECURITY.md` | What the page protects against, what it can't, and how to report a problem |
| `DEVICE-CHECKLIST.md` | Step-by-step checks for real phones, tablets and computers |
| `sounds/` | AAC copies of all 84 notes, plus silence, for browsers that refuse WAV (Safari in Lockdown Mode). Named like `Cs4.m4a` for C#4. |
| `tools/make-sounds.mjs` | Remakes the AAC copies from the page's own WAV sounds, and prints their fingerprints for `index.html`; needs ffmpeg |
| `tests/` | The automated checks |
| `package.json`, `package-lock.json` | List the one test-only tool (Playwright) at an exact version. The piano itself has no dependencies. |
| `.github/workflows/test.yml` | Runs the tests on GitHub after every change |
| `DECISIONS.md` | Each major design decision, with the options and trade-offs |
| `LESSONS.md` | What building this taught |
| `CLAUDE.md` | Working notes for Claude: what must stay true, and what to run |
| `LICENSE` | The MIT Licence |
