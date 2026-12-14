# Lessons

What building this taught, collected on 14 December 2026 from the README and the development chats. Lessons marked **(general)** are also in https://github.com/wzhang40/workbench/blob/main/LESSONS.md.

## iPhone and Lockdown Mode

- **(general) When the documentation is silent, read the engine's source.** Apple doesn't publish everything Lockdown Mode blocks. WebKit's `MediaContainerTypesAllowedInLockdownMode` list showed why WAV failed: only AAC and MP3 are allowed.
- **(general) iOS won't open a downloaded HTML file in Safari,** so "offline from a file" isn't possible on an iPhone. The closest thing is loading the page once and keeping the tab open.
- **(general) Measure on the real device.** Four ways of starting a note gave 0.29 to 1.07 seconds, and one of them failed after a while. Simulations didn't show this.
- **Players kept loaded between presses fail after a while on iPhone** (MediaError 3), all together. Loading a fresh player from memory at each press was the most reliable.
- **(general) Test with the speed-up compiler (JIT) off** to mimic Lockdown Mode. Preparing the sounds took 1.1 s instead of 0.2 s.

## Testing

- **(general) A different test machine shows missing error handling.** GitHub's machines have no sound card. Without a virtual one, Firefox reported every sound as unplayable, which showed the page hid errors. It now shows them.
- **(general) Put time limits on every test and job.** A WebKit run once froze and would have run for hours.
- **(general) Check output with independent tools.** The WAV files were read back by Python's `wave` module and by `ffprobe`, and the pitch of every note was measured.
- **(general) Simulate, then confirm on the device, and record the date.** Imitating Lockdown Mode in three engines caught most problems, but only the iPhone showed the timing.

## Safety

- **(general) Check every download against a fingerprint, even from your own site.** Each AAC copy's SHA-256 is listed in `index.html`, and the browser refuses a copy that doesn't match.
- **(general) Pin CI actions to commit SHAs,** with read-only permissions and no saved credentials. A tag can be moved to different code.
