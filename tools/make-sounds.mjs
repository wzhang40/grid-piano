// Makes the ready-made AAC copies of every note in the sounds/ folder.
// Browsers that refuse WAV files, such as Safari in Lockdown Mode, play these instead.
// Each copy is made from the piano's own WAV sound (index.html's makeWav), so the
// two are the same note. Needs ffmpeg (https://ffmpeg.org). Run: node tools/make-sounds.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadProgram } from "../tests/helpers.mjs";

const run = loadProgram();
const names = JSON.parse(run("JSON.stringify(NOTE_NAMES)"));
const folder = fileURLToPath(new URL("../sounds/", import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), "piano-sounds-"));
mkdirSync(folder, { recursive: true });

// "silence" is the 0 Hz note used to unlock the players; the rest are named like "Cs4" for C#4.
const notes = [{ file: "silence", expression: "makeWav(0)" }];
for (let octave = run("BOTTOM_OCTAVE"); octave <= run("TOP_OCTAVE"); octave++) {
  names.forEach((name, noteIndex) => {
    notes.push({ file: name.replace("#", "s") + octave, expression: `makeWav(frequencyOf(${octave}, ${noteIndex}))` });
  });
}

for (const note of notes) {
  const wav = join(scratch, note.file + ".wav");
  writeFileSync(wav, Buffer.from(run(note.expression)));
  // AAC at 64 kbit/s in an MP4 (.m4a) file, with no names, dates or version numbers inside,
  // so the same ffmpeg version always makes the same bytes.
  execFileSync("ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-y", "-i", wav,
    "-c:a", "aac", "-b:a", "64k", "-map_metadata", "-1",
    "-fflags", "+bitexact", "-flags:a", "+bitexact", "-movflags", "+faststart",
    join(folder, note.file + ".m4a"),
  ]);
}
rmSync(scratch, { recursive: true });
console.log(`Made ${notes.length} files in sounds/`);
