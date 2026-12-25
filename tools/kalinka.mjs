// Renders the folk song "Kalinka" (Ivan Larionov, 1860, free of copyright) for the pancake kingdom.
// Balalaika, accordion, bass and tambourine are computed here, no recording is used. The quiet middle part is our own.
// Usage: node tools/kalinka.mjs out.wav, then: afconvert -f m4af -d aac -b 128000 out.wav public/music/russia.m4a
import { writeFileSync } from 'node:fs';

const RATE = 44100;
let seed = 7;
const noise = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1;
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, 'G#': 8, A: 9, B: 11 };
const hz = (note) => 440 * 2 ** ((NAMES[note.slice(0, -1)] + 12 * (Number(note.at(-1)) + 1) - 69) / 12);

// Note and length in beats
const tune = (text) => text.trim().split(/\s+/).map((part) => part.split(':')).map(([note, length]) => [note, Number(length)]);
const REFRAIN = tune(`D5:1 B4:.5 C5:.5 D5:1 B4:.5 C5:.5 D5:1 C5:.5 B4:.5 A4:1 E5:.5 E5:.5
  D5:1 B4:.5 C5:.5 D5:1 B4:.5 C5:.5 D5:1 C5:.5 B4:.5 A4:1 E5:1`);
const REFRAIN_CHORDS = ['E', 'E', 'E', 'Am', 'E', 'E', 'E', 'Am'];
const MIDDLE = tune(`E5:1 G5:1 G5:.5 F5:.5 E5:1 D5:1 F5:1 F5:.5 E5:.5 D5:1
  C5:1 E5:1 E5:.5 D5:.5 C5:1 B4:1 D5:.5 C5:.5 A4:1 E5:1`);
const MIDDLE_CHORDS = ['C', 'C', 'G', 'G', 'Am', 'Am', 'E', 'Am'];
const CHORDS = { Am: ['A2', 'E2', ['A3', 'C4', 'E4']], E: ['E2', 'B2', ['G#3', 'B3', 'D4']], C: ['C3', 'G2', ['G3', 'C4', 'E4']], G: ['G2', 'D3', ['G3', 'B3', 'F4']] };

const mix = new Float64Array(RATE * 130);
let now = 0.05;

function add(at, sound, volume) {
  const start = Math.round(at * RATE);
  for (let i = 0; i < sound.length; i++) mix[start + i] += sound[i] * volume;
}

// A plucked string: noise that runs around in a loop and gets softer
function pluck(freq, seconds, bright) {
  const out = new Float64Array(Math.round(RATE * seconds));
  // The softening filter delays by 0.28 of a sample
  const period = RATE / freq - 0.28;
  const size = Math.floor(period);
  const share = period - size;
  let last = 0;
  for (let i = 0; i < size; i++) out[i] = last = bright * noise() + (1 - bright) * last;
  const mean = out.subarray(0, size).reduce((sum, x) => sum + x, 0) / size;
  for (let i = 0; i < size; i++) out[i] -= mean;
  const at = (i) => (i < 0 ? 0 : out[i]);
  const late = (i) => at(i - size) * (1 - share) + at(i - size - 1) * share;
  for (let i = size; i < out.length; i++) out[i] = 0.996 * (0.72 * late(i) + 0.28 * late(i - 1));
  for (let i = 0; i < 400; i++) out[out.length - 1 - i] *= i / 400;
  return out;
}

// An accordion: two reeds that are slightly out of tune
function reed(freq, seconds) {
  const out = new Float64Array(Math.round(RATE * seconds));
  for (const detune of [0.9975, 1.0025]) {
    for (let k = 1; k < 13 && freq * k < 9000; k++) {
      const turn = (2 * Math.PI * freq * detune * k) / RATE;
      const loud = (k % 2 ? 1 : 0.7) / k ** 1.25 / 4;
      for (let i = 0; i < out.length; i++) out[i] += Math.sin(turn * i + k) * loud;
    }
  }
  const edge = Math.min(900, Math.floor(out.length / 3));
  for (let i = 0; i < edge; i++) {
    out[i] *= i / edge;
    out[out.length - 1 - i] *= i / edge;
  }
  return out;
}

function rattle(seconds) {
  const out = new Float64Array(Math.round(RATE * seconds));
  let last = 0;
  for (let i = 0; i < out.length; i++) {
    const next = noise();
    out[i] = (next - last) * Math.exp((-6 * i) / out.length);
    last = next;
  }
  return out;
}

// tempo: beats per minute at the start and at the end
function part(notes, chords, [slow, fast], lead, busy) {
  const beats = chords.length * 2;
  const grid = [now];
  for (let i = 0; i < beats * 8; i++) grid.push(grid[i] + 60 / (slow + ((fast - slow) * i) / 8 / beats) / 8);
  const when = (beat) => grid[Math.round(beat * 8)];
  let beat = 0;
  for (const [note, length] of notes) {
    const long = (when(beat + length) - when(beat)) * 0.95;
    // Long notes are played as a tremolo
    if (lead.includes('balalaika')) for (let i = 0; i < length * 4; i++) add(when(beat + i / 4), pluck(hz(note), Math.min(0.45, when(beat + length) - when(beat + i / 4) + 0.05), 0.75), i ? 0.7 : 1.1);
    if (lead.includes('accordion')) {
      add(when(beat), reed(hz(note), long), 0.27);
      if (busy > 1) add(when(beat), reed(hz(note) / 2, long), 0.12);
    }
    beat += length;
  }
  chords.forEach((chord, bar) => {
    const [low, other, tones] = CHORDS[chord];
    [low, other].forEach((bass, i) => {
      const at = bar * 2 + i;
      add(when(at), pluck(hz(bass), 0.5, 0.35), 0.6);
      for (const tone of tones) {
        add(when(at + 0.5), pluck(hz(tone), 0.2, 0.6), 0.17);
        if (!busy) add(when(at), reed(hz(tone), 0.9 * (when(at + 1) - when(at))), 0.05);
      }
      if (busy) add(when(at + 0.5), rattle(0.07), 0.12);
      if (busy > 1) add(when(at), rattle(0.04), 0.07);
    });
  });
  now = grid.at(-1);
}

// The famous part: slow at first, then faster and faster
function faster(from, to, times, quiet = 0) {
  for (let i = 0; i < times; i++) {
    const tempo = [i, i + 1].map((n) => from + ((to - from) * n) / times);
    part(REFRAIN, REFRAIN_CHORDS, tempo, i ? ['balalaika', 'accordion'] : ['balalaika'], Math.min(2, i + 1 - quiet));
  }
}

add(now, reed(hz('E5'), 0.6), 0.2);
now += 0.65;
faster(88, 150, 3, 1);
part(MIDDLE, MIDDLE_CHORDS, [88, 88], ['accordion'], 0);
faster(96, 172, 4);
part(MIDDLE, MIDDLE_CHORDS, [92, 88], ['balalaika', 'accordion'], 0);
faster(104, 180, 3);

const song = mix.slice(0, Math.round(now * RATE));
// A little room around it
for (const [delay, volume] of [[0.031, 0.22], [0.047, 0.17], [0.083, 0.12]]) {
  const shift = Math.round(delay * RATE);
  for (let i = song.length - 1; i >= shift; i--) song[i] += song[i - shift] * volume;
}
const loud = Math.sqrt(song.reduce((sum, x) => sum + x * x, 0) / song.length);
const file = Buffer.alloc(44 + song.length * 2);
file.write('RIFF', 0);
file.writeUInt32LE(36 + song.length * 2, 4);
file.write('WAVEfmt ', 8);
[[16, 4], [1, 2], [1, 2], [RATE, 4], [RATE * 2, 4], [2, 2], [16, 2]].reduce((at, [value, bytes]) => file.writeUIntLE(value, at, bytes), 16);
file.write('data', 36);
file.writeUInt32LE(song.length * 2, 40);
song.forEach((x, i) => file.writeInt16LE(Math.round(Math.tanh((x / loud) * 0.17) * 32000), 44 + i * 2));
writeFileSync(process.argv[2], file);
console.log((song.length / RATE).toFixed(2), 'seconds');
