# Decisions

Major decisions in this project. Entries D1 to D6 were reconstructed on 14 December 2026 from the README, the repository's history and the development chats. They are dated by when the change was published. Principles: https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md

## D1. One page that makes its own sound as WAV (5 December 2026)

- **Context:** The piano should be one small, safe page that works offline on a computer and on iPhones in Lockdown Mode.
- **Options:**
  - The Web Audio API: the fastest, but Lockdown Mode switches it off.
  - Recorded sound files: extra files, and a network dependency.
  - Calculating plain WAV audio in the page and playing it with the basic audio player.
- **Decision:** calculate WAV in the page.
- **Trade-offs:** Nothing to download on a computer. The basic audio player starts notes more slowly than Web Audio.

## D2. AAC copies for browsers that refuse WAV (5 December 2026)

- **Context:** An iPhone in Lockdown Mode refused every WAV sound (MediaError 4). WebKit's source shows that Lockdown Mode plays only listed formats, AAC and MP3, not WAV.
- **Decision:** add AAC copies of all 84 notes in `sounds/`, made from the page's own WAV output by `tools/make-sounds.mjs`. The page uses them when `canPlayType("audio/wav")` says no, or when a WAV sound fails to play. The policy gains `media-src blob: 'self'` and `connect-src 'self'`.
- **Trade-offs:** 85 more files, and in Lockdown Mode the page downloads from its own site. Other browsers still need only `index.html`.

## D3. Load every copy into memory before "Tap to start", and check each one (11 December 2026)

- **Context:** In Lockdown Mode, notes started late. Four ways of starting a note were measured on an iPhone.
- **What was measured:**
  - Loading a player from memory at each press: about 0.29 s, and kept working.
  - Loading from the website: 0.51 s.
  - Keeping players loaded between presses: they all failed after a while (MediaError 3).
  - Keeping 84 players loaded slowed everything. Keeping 8 can't cover every key.
  - A silent looping sound made notes slightly slower.
- **Decision:** before "Tap to start" can be tapped, download all 84 copies (0.8 MB) into memory, each checked against its fingerprint in `index.html`. Then load a player from memory at each press.
- **Trade-offs:** A short wait before starting. If any copy fails or doesn't match, the page says so and doesn't start.

## D4. Tests in three browser engines on GitHub (5 December 2026)

- **Decision:**
  - Node-only checks (`npm test`), plus Playwright browser checks in Chromium, Firefox and WebKit, run by a GitHub workflow.
  - Playwright is a test-only dependency at an exact version. The workflow's actions are pinned to commit SHAs, with read-only permissions.
  - The workflow gives GitHub's machines a silent virtual sound card.
  - Each test has a 3-minute limit and each job a 20-minute limit, added after a WebKit run froze.
- **Trade-offs:** Linux builds of the three engines are not Safari on a real Apple device, so a manual device checklist covers that.

## D5. Every line explained, enforced by a test (5 December 2026)

- **Decision:** EXPLAINED.md explains every line of `index.html` for readers with no background. A test fails unless its code pieces, joined together, equal `index.html` exactly.
- **Trade-offs:** Every code change needs a documentation change. That is the point.

## D6. Report errors on screen (5 December 2026)

- **Context:** A CI run without a sound card showed that playback errors were silent.
- **Decision:** the line at the top of the page shows the browser's error, so a user can report it.

## D7. Licence changed from the Unlicense to MIT (14 December 2026)

- **Context:** All projects should use the same licence. See the workbench's decision W2 at https://github.com/wzhang40/workbench/blob/main/DECISIONS.md
- **Decision:** MIT from now on. Copies published before this date were dedicated to the public domain, and that can't be taken back.
- **Trade-offs:** Anyone reusing the piano now keeps the copyright notice, as with the other projects.
