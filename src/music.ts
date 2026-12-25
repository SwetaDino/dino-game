// Background music: one song per play field, repeated without a gap

const SONGS = {
  // end: where the song is cut before its quiet ending, in seconds
  intro: { file: 'intro.mp3', end: 71.9 },
  jungle: { file: 'jungle.mp3', end: 88.2 },
  battle: { file: 'battle.mp3', end: 88.8 },
  boss: { file: 'boss.mp3', end: 87.4 },
  picnic: { file: 'picnic.mp3', end: 44.2 },
  beach: { file: 'beach.mp3', end: 44.9 },
  desert: { file: 'desert.mp3', end: 42.6 },
  ice: { file: 'ice.mp3', end: 41.1 },
  volcano: { file: 'volcano.mp3', end: 44.9 },
  disco: { file: 'disco.mp3', end: 40.5 },
  castle: { file: 'castle.mp3', end: 44.3 },
  japan: { file: 'japan.mp3', end: 42.9 },
  // Chosen by the family. The silence at the beginning is already cut off.
  russia: { file: 'russia.m4a', end: 167 },
  germany: { file: 'germany.mp3', end: 43.7 },
  italy: { file: 'italy.mp3', end: 43.8 },
  australia: { file: 'australia.mp3', end: 41.9 },
  usa: { file: 'usa.mp3', end: 42.7 },
  india: { file: 'india.mp3', end: 42.1 },
};

export type Song = keyof typeof SONGS;

// Quieter than the sound effects
const VOLUME = 0.22;
// The end of the song is blended into its beginning for this long
const BLEND_SECONDS = 1.2;
const FADE_SECONDS = 0.8;

let wanted: Song | undefined;
let playing: { song: Song; source: AudioBufferSourceNode; gain: GainNode } | undefined;
let loading: { song: Song } | undefined;
let audio: { ctx: AudioContext; out: AudioNode } | undefined;

export function playMusic(song: Song): void {
  wanted = song;
  void update();
}

// Called with the first tap, before that browsers do not allow music
export function connectMusic(ctx: AudioContext, out: AudioNode): void {
  audio = { ctx, out };
  void update();
}

async function update(): Promise<void> {
  if (!audio || !wanted || playing?.song === wanted || loading?.song === wanted) return;
  const { ctx, out } = audio;
  const song = wanted;
  const request = { song };
  loading = request;
  fadeOut(ctx);
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}music/${SONGS[song].file}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = makeLoop(ctx, await ctx.decodeAudioData(await response.arrayBuffer()), SONGS[song].end);
    // The player may have changed the field while the song was loading
    if (loading !== request) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + FADE_SECONDS);
    source.connect(gain).connect(out);
    source.start();
    playing = { song, source, gain };
  } catch (error) {
    // The game works without music too
    console.warn('Music could not be loaded', error);
  } finally {
    if (loading === request) loading = undefined;
  }
}

function fadeOut(ctx: AudioContext): void {
  if (!playing) return;
  const { source, gain } = playing;
  playing = undefined;
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setTargetAtTime(0, ctx.currentTime, FADE_SECONDS / 4);
  source.stop(ctx.currentTime + FADE_SECONDS * 1.5);
}

function makeLoop(ctx: AudioContext, song: AudioBuffer, end: number): AudioBuffer {
  const blend = Math.floor(BLEND_SECONDS * song.sampleRate);
  const length = Math.min(song.length, Math.floor(end * song.sampleRate)) - blend;
  const loop = ctx.createBuffer(song.numberOfChannels, length, song.sampleRate);
  for (let channel = 0; channel < song.numberOfChannels; channel++) {
    const from = song.getChannelData(channel);
    const to = loop.getChannelData(channel);
    to.set(from.subarray(0, length));
    for (let i = 0; i < blend; i++) {
      const angle = (i / blend) * (Math.PI / 2);
      to[i] = from[i] * Math.sin(angle) + from[length + i] * Math.cos(angle);
    }
  }
  return loop;
}
