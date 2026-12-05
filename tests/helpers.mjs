// Shared helpers for the tests. Nothing here is part of the piano itself.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

export const PAGE_PATH = fileURLToPath(new URL("../index.html", import.meta.url));
export const DOCS_PATH = fileURLToPath(new URL("../EXPLAINED.md", import.meta.url));
export const SOUNDS_PATH = fileURLToPath(new URL("../sounds/", import.meta.url));

// The page's text, and the pieces the security policy protects.
export function pageParts() {
  const html = readFileSync(PAGE_PATH, "utf8");
  const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const policy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/)[1];
  return { html, style, script, policy };
}

// Runs the page's script in Node, with a stand-in for the browser, so its
// sound functions can be called directly. Returns a function that evaluates
// an expression inside the script's world.
export function loadProgram() {
  const standIn = new Proxy(function () {}, {
    get: (target, property) => {
      if (property === Symbol.toPrimitive) return () => "";
      if (property === "then") return undefined;
      return standIn;
    },
    set: () => true,
    apply: () => standIn,
    construct: () => standIn,
  });
  const context = vm.createContext({
    document: standIn,
    URL: standIn,
    Blob: standIn,
    Audio: standIn,
    setTimeout: () => {},
  });
  vm.runInContext(pageParts().script, context);
  return (expression) => vm.runInContext(expression, context);
}

// Reads a WAV file's header fields and samples, following the published
// layout of a 44-byte PCM WAV header (independently of the page's code).
export function parseWav(arrayBuffer) {
  const bytes = Buffer.from(arrayBuffer);
  const text = (start) => bytes.toString("latin1", start, start + 4);
  const header = {
    riff: text(0),
    riffSize: bytes.readUInt32LE(4),
    wave: text(8),
    fmt: text(12),
    fmtSize: bytes.readUInt32LE(16),
    audioFormat: bytes.readUInt16LE(20),
    channels: bytes.readUInt16LE(22),
    sampleRate: bytes.readUInt32LE(24),
    byteRate: bytes.readUInt32LE(28),
    blockAlign: bytes.readUInt16LE(32),
    bitsPerSample: bytes.readUInt16LE(34),
    data: text(36),
    dataSize: bytes.readUInt32LE(40),
  };
  const samples = new Int16Array(header.dataSize / 2);
  for (let i = 0; i < samples.length; i++) samples[i] = bytes.readInt16LE(44 + 2 * i);
  return { header, samples, totalBytes: bytes.length };
}

// Measures the pitch of a recording by timing its upward zero crossings
// between 0.05 s and 0.9 s, with straight-line interpolation between samples.
export function measurePitch(samples, sampleRate) {
  const from = Math.round(0.05 * sampleRate);
  const to = Math.round(0.9 * sampleRate);
  const crossings = [];
  for (let i = from + 1; i < to; i++) {
    const before = samples[i - 1];
    const after = samples[i];
    if (before < 0 && after >= 0) crossings.push(i - 1 + before / (before - after));
  }
  const cycles = crossings.length - 1;
  const seconds = (crossings[crossings.length - 1] - crossings[0]) / sampleRate;
  return cycles / seconds;
}

// How far apart two pitches are, in cents (hundredths of a semitone).
export function centsBetween(measured, expected) {
  return 1200 * Math.log2(measured / expected);
}

// Equal-tempered note frequencies as printed in standard tuning tables
// (A4 = 440 Hz), written out by hand rather than computed.
export const REFERENCE_FREQUENCIES = {
  C1: 32.703, A1: 55.0, C2: 65.406, C3: 130.81, "F#3": 185.0, C4: 261.63,
  "C#4": 277.18, E4: 329.63, A4: 440.0, B4: 493.88, C5: 523.25, C6: 1046.5,
  C7: 2093.0, A7: 3520.0, B7: 3951.1,
};
