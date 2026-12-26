// All sound effects are made by the browser itself, only the music comes from files

import { connectMusic, pauseMusic } from './music';

const MUTE_KEY = 'sweta-dino-muted';

let context: AudioContext | undefined;
let output: GainNode | undefined;
let noise: AudioBuffer | undefined;
let muted = readMuted();

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  if (output) output.gain.value = muted ? 0 : 1;
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Without storage the choice is simply forgotten
  }
}

export function isSoundUnlocked(): boolean {
  return context !== undefined;
}

// Browsers only allow sound after the first tap
export function unlockSound(): void {
  if (!context) {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = muted ? 0 : 1;
    output.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    connectMusic(context, output);
  }
  if (context.state !== 'running') void context.resume();
}

// No music while the game is in the background
document.addEventListener('visibilitychange', () => {
  if (!context) return;
  pauseMusic(document.hidden);
  if (document.hidden) void context.suspend();
  else void context.resume();
});

interface Shape {
  // Start in seconds from now
  at?: number;
  length: number;
  volume: number;
  attack?: number;
}

function envelope(ctx: AudioContext, target: AudioNode, { at = 0, length, volume, attack = 0.008 }: Shape): GainNode {
  const start = ctx.currentTime + at;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(target);
  return gain;
}

function ready(): { ctx: AudioContext; out: GainNode } | undefined {
  return context && output && !muted && context.state === 'running' ? { ctx: context, out: output } : undefined;
}

function tone(type: OscillatorType, from: number, to: number, shape: Shape): void {
  const audio = ready();
  if (!audio) return;
  const { ctx, out } = audio;
  const start = ctx.currentTime + (shape.at ?? 0);
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + shape.length);
  osc.connect(envelope(ctx, out, shape));
  osc.start(start);
  osc.stop(start + shape.length);
}

function hiss(filter: BiquadFilterType, from: number, to: number, shape: Shape): void {
  const audio = ready();
  if (!audio || !noise) return;
  const { ctx, out } = audio;
  const start = ctx.currentTime + (shape.at ?? 0);
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = filter;
  band.frequency.setValueAtTime(from, start);
  band.frequency.exponentialRampToValueAtTime(to, start + shape.length);
  source.connect(band).connect(envelope(ctx, out, shape));
  source.start(start);
  source.stop(start + shape.length);
}

// One "HA": a buzzing voice through two filters that shape the vowel A
function ha(at: number, pitch: number, volume: number): void {
  const audio = ready();
  if (!audio) return;
  const { ctx, out } = audio;
  const start = ctx.currentTime + at;
  const voice = ctx.createOscillator();
  voice.type = 'sawtooth';
  voice.frequency.setValueAtTime(pitch * 1.15, start);
  voice.frequency.exponentialRampToValueAtTime(pitch * 0.85, start + 0.13);
  const gain = envelope(ctx, out, { at, length: 0.14, volume, attack: 0.02 });
  for (const vowel of [850, 1300]) {
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = vowel;
    band.Q.value = 5;
    voice.connect(band).connect(gain);
  }
  voice.start(start);
  voice.stop(start + 0.15);
  hiss('highpass', 1800, 1500, { at, length: 0.04, volume: volume * 0.25 });
}

export const sounds = {
  shutter: () => {
    hiss('highpass', 2400, 900, { length: 0.045, volume: 0.42 });
    hiss('bandpass', 3000, 600, { at: 0.09, length: 0.075, volume: 0.5 });
  },
  // First the belly rumbles, then it happens
  rumble: () => {
    for (let i = 0; i < 5; i++) tone('sine', 70 + (i % 2) * 25, 55, { at: i * 0.15, length: 0.16, volume: 0.4, attack: 0.04 });
  },
  fart: () => {
    for (let i = 0; i < 16; i++) {
      const pitch = 150 - i * 4 + (i % 2) * 26;
      tone('sawtooth', pitch, pitch * 0.72, { at: i * 0.043, length: 0.055, volume: 0.34 });
    }
    tone('sawtooth', 120, 260, { at: 0.72, length: 0.16, volume: 0.22 });
    hiss('lowpass', 700, 250, { length: 0.75, volume: 0.22, attack: 0.03 });
  },
  // A kettle that boils
  kettle: () => {
    hiss('bandpass', 1800, 3600, { length: 1.6, volume: 0.16, attack: 0.3 });
    hiss('bandpass', 2600, 4200, { length: 2.2, volume: 0.1, attack: 0.9 });
  },
  whoosh: () => hiss('bandpass', 500, 2200, { length: 0.16, volume: 0.25, attack: 0.05 }),
  // A frying pan on a sausage
  bong: () => {
    const pitch = 0.94 + Math.random() * 0.12;
    [[330, 0.4, 1.1], [523, 0.24, 0.8], [871, 0.2, 0.55], [1390, 0.12, 0.35]].forEach(([note, volume, length]) => tone('sine', note * pitch, note * pitch * 0.985, { length, volume, attack: 0.003 }));
    hiss('bandpass', 2400, 900, { length: 0.05, volume: 0.4 });
  },
  chop: () => {
    tone('triangle', 260, 70, { length: 0.12, volume: 0.45 });
    hiss('lowpass', 2600, 400, { length: 0.08, volume: 0.35 });
  },
  bite: () => {
    hiss('bandpass', 1500, 500, { length: 0.06, volume: 0.5 });
    hiss('bandpass', 1100, 400, { at: 0.07, length: 0.07, volume: 0.4 });
  },
  munch: () => {
    for (let i = 0; i < 6; i++) hiss('bandpass', 900 + (i % 2) * 400, 500, { at: i * 0.21, length: 0.09, volume: 0.35 });
  },
  laugh: (deep: boolean) => {
    const pitch = (deep ? 130 : 290) * (0.92 + Math.random() * 0.16);
    for (let i = 0; i < 5; i++) ha(i * 0.17, pitch * (1.1 - i * 0.05), 0.4);
  },
  // Small dinos chirp, big ones roar
  roar: (damage: number, loud: boolean) => {
    const pitch = Math.max(52, 380 - damage * 3.2);
    const length = loud ? 1.1 : 0.45;
    const volume = loud ? 0.4 : 0.09;
    tone('sawtooth', pitch * 1.5, pitch * 0.7, { length, volume, attack: 0.06 });
    tone('square', pitch * 1.12, pitch * 0.55, { length, volume: volume * 0.45, attack: 0.09 });
    hiss('lowpass', pitch * 9, pitch * 3, { length, volume: volume * 0.8, attack: 0.05 });
  },
  boo: () => {
    tone('sawtooth', 180, 420, { length: 0.28, volume: 0.22, attack: 0.03 });
    hiss('highpass', 1500, 3000, { length: 0.2, volume: 0.2 });
  },
  // Na-na-na-na-na!
  tease: (deep: boolean) => {
    [392, 330, 440, 392, 330].forEach((pitch, i) => {
      const at = [0, 0.17, 0.34, 0.51, 0.68][i];
      tone('square', pitch * (deep ? 0.5 : 1.5), pitch * (deep ? 0.49 : 1.47), { at, length: 0.15, volume: 0.09 });
    });
  },
  slip: () => {
    tone('sine', 300, 1300, { length: 0.28, volume: 0.25 });
    hiss('lowpass', 900, 200, { at: 0.34, length: 0.2, volume: 0.5 });
  },
  burp: () => {
    for (let i = 0; i < 9; i++) tone('sawtooth', 95 + (i % 3) * 16, 70, { at: i * 0.07, length: 0.09, volume: 0.35 });
  },
  collect: () => {
    tone('sine', 520, 780, { length: 0.09, volume: 0.25 });
    tone('sine', 780, 1170, { at: 0.08, length: 0.12, volume: 0.25 });
  },
  shield: () => tone('triangle', 1250, 900, { length: 0.22, volume: 0.3 }),
  crack: () => {
    for (let i = 0; i < 5; i++) hiss('highpass', 1200 + i * 300, 900, { at: i * 0.045, length: 0.06, volume: 0.45 });
  },
  boss: () => {
    tone('sawtooth', 98, 92, { length: 0.4, volume: 0.35 });
    tone('sawtooth', 98, 92, { at: 0.45, length: 0.25, volume: 0.35 });
    tone('sawtooth', 73, 66, { at: 0.72, length: 0.9, volume: 0.4 });
  },
  win: () => {
    [523, 659, 784, 1047].forEach((note, i) => tone('triangle', note, note * 1.001, { at: i * 0.14, length: i === 3 ? 0.7 : 0.2, volume: 0.35 }));
  },
};
