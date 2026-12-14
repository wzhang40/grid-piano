# Notes for Claude

This project follows https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md (the `safe-dev-principles` skill). In order of priority: safety, the core function, simplicity, portability. MIT licence. Discuss proposed directions briefly before building, and record decisions in DECISIONS.md and lessons in LESSONS.md.

## This project

- **What it is:** a piano with 84 keys in a 12 × 7 grid, in one file, `index.html`, that makes its own WAV sound. AAC copies in `sounds/` serve browsers that refuse WAV (Safari in Lockdown Mode). Live at https://wzhang40.github.io/grid-piano/
- **Files:**
  - `index.html`: the piano
  - `EXPLAINED.md`: every line, for beginners
  - `SECURITY.md` and `DEVICE-CHECKLIST.md`
  - `tools/make-sounds.mjs`: remakes the AAC copies and prints their fingerprints; needs ffmpeg
  - `tests/` and `.github/workflows/test.yml`
- **Before every commit:** `npm test` passes. When playback or the page changes, also run `npm install`, `npx playwright install`, then `npm run test:browser`.
- **After editing `index.html`:**
  - update the script and style fingerprints in its policy
  - update EXPLAINED.md, because a test requires it to contain every line, in order
  - update the SHA-256 of `index.html` in the README
- **Must stay true:**
  - No Web Audio, WebAssembly, WebGL or web fonts.
  - The only downloads are the page's own `sounds/` copies, each checked against its fingerprint.
  - The policy adds only `media-src blob: 'self'`, `connect-src 'self'` and `img-src data:` to `default-src 'none'`.
  - The README's device table says how each claim is known, with dates.
