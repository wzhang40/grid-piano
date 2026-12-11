// Checks the maths and the WAV files. Needs only Node.js: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { loadProgram, parseWav, measurePitch, centsBetween, REFERENCE_FREQUENCIES, SOUNDS_PATH } from "./helpers.mjs";

const run = loadProgram();
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const allNotes = [];
for (let octave = 1; octave <= 7; octave++) {
  NAMES.forEach((name, noteIndex) => allNotes.push({ label: name + octave, octave, noteIndex }));
}
const frequencyOf = (note) => run(`frequencyOf(${note.octave}, ${note.noteIndex})`);

test("A4 is exactly 440 Hz (ISO 16 standard tuning)", () => {
  assert.equal(run("frequencyOf(4, 9)"), 440);
});

test("frequencies match a published equal-temperament table to 0.01 %", () => {
  for (const [label, expected] of Object.entries(REFERENCE_FREQUENCIES)) {
    const note = allNotes.find((n) => n.label === label);
    const actual = frequencyOf(note);
    assert.ok(Math.abs(actual / expected - 1) < 1e-4, `${label}: ${actual} vs ${expected}`);
  }
});

test("each key is one semitone above the previous, and octaves double", () => {
  for (let i = 1; i < allNotes.length; i++) {
    const ratio = frequencyOf(allNotes[i]) / frequencyOf(allNotes[i - 1]);
    assert.ok(Math.abs(ratio - Math.pow(2, 1 / 12)) < 1e-12, allNotes[i].label);
  }
  for (let i = 12; i < allNotes.length; i++) {
    const ratio = frequencyOf(allNotes[i]) / frequencyOf(allNotes[i - 12]);
    assert.ok(Math.abs(ratio - 2) < 1e-12, allNotes[i].label);
  }
});

test("the grid covers C1 to B7, all inside a real 88-key piano (A0 to C8)", () => {
  assert.equal(allNotes.length, 84);
  assert.ok(frequencyOf(allNotes[0]) > 27.5, "above A0");
  assert.ok(frequencyOf(allNotes[83]) < 4186.01, "below C8");
});

test("the WAV header follows the PCM WAV layout", () => {
  const { header, samples, totalBytes } = parseWav(run("makeWav(440)"));
  assert.deepEqual(header, {
    riff: "RIFF", riffSize: totalBytes - 8, wave: "WAVE",
    fmt: "fmt ", fmtSize: 16, audioFormat: 1, channels: 1,
    sampleRate: 44100, byteRate: 88200, blockAlign: 2, bitsPerSample: 16,
    data: "data", dataSize: totalBytes - 44,
  });
  assert.equal(samples.length, 44100, "one second of sound");
});

test("every sample value is a real number and stays within the loudness limit", () => {
  for (const note of [allNotes[0], allNotes[45], allNotes[83]]) {
    const frequency = frequencyOf(note);
    for (let i = 0; i < 44100; i++) {
      const value = run(`sampleAt(${frequency}, ${i} / 44100)`);
      assert.ok(Number.isFinite(value) && Math.abs(value) <= 0.3 + 1e-12, `${note.label} sample ${i}: ${value}`);
    }
  }
});

test("every sound starts and ends in silence (no clicks)", () => {
  for (const note of allNotes) {
    const { samples } = parseWav(run(`makeWav(${frequencyOf(note)})`));
    assert.equal(samples[0], 0, `${note.label} first sample`);
    assert.ok(Math.abs(samples[samples.length - 1]) <= 10, `${note.label} last sample ${samples[samples.length - 1]}`);
    const first5ms = Math.max(...samples.slice(0, 220).map(Math.abs));
    const loudest = Math.max(...samples.map(Math.abs));
    assert.ok(first5ms <= loudest, `${note.label} fades in`);
  }
});

test("a 0 Hz note is complete silence (used to unlock the players)", () => {
  const { samples } = parseWav(run("makeWav(0)"));
  assert.ok(samples.every((value) => value === 0));
});

test("every key, and the silence, has a ready-made AAC copy in an MP4 file", () => {
  for (const name of [...allNotes.map((note) => note.label.replace("#", "s")), "silence"]) {
    const path = SOUNDS_PATH + name + ".m4a";
    assert.ok(existsSync(path), `sounds/${name}.m4a is missing; run: node tools/make-sounds.mjs`);
    const bytes = readFileSync(path);
    assert.equal(bytes.toString("latin1", 4, 8), "ftyp", `sounds/${name}.m4a is not an MP4 file`);
    assert.ok(bytes.length > 500 && bytes.length < 20000, `sounds/${name}.m4a has an unexpected size`);
  }
});

test("the measured pitch of every key's sound is within 1 cent of its note", () => {
  for (const note of allNotes) {
    const expected = frequencyOf(note);
    const { samples, header } = parseWav(run(`makeWav(${expected})`));
    const cents = centsBetween(measurePitch(samples, header.sampleRate), expected);
    assert.ok(Math.abs(cents) < 1, `${note.label}: ${cents.toFixed(4)} cents off`);
  }
});

test("every copy's fingerprint in index.html matches its file in sounds/", () => {
  const fingerprints = JSON.parse(run("JSON.stringify(COPY_FINGERPRINTS)"));
  const names = [...allNotes.map((note) => note.label), "silence"];
  assert.deepEqual(Object.keys(fingerprints).sort(), names.sort());
  for (const name of names) {
    const bytes = readFileSync(SOUNDS_PATH + name.replace("#", "s") + ".m4a");
    const actual = "sha256-" + createHash("sha256").update(bytes).digest("base64");
    assert.equal(fingerprints[name], actual, `${name}: copy the fingerprints printed by node tools/make-sounds.mjs into index.html`);
  }
});
