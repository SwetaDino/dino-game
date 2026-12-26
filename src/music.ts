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
let loading: { song: Song } | undefined;
let context: AudioContext | undefined;
let timer = 0;

// Two players take turns, so the end of a song can overlap its beginning.
// They read the packed file. Unpacked, one song would fill up to 60 MB.
interface Player { element: HTMLAudioElement; gain: GainNode }
let players: Player[] = [];
let playing: { song: Song; player: Player; url: string } | undefined;

export function playMusic(song: Song): void {
  wanted = song;
  void update();
}

// Called with the first tap, before that browsers do not allow music
export function connectMusic(ctx: AudioContext, out: AudioNode): void {
  context = ctx;
  players = [0, 1].map(() => {
    const element = new Audio();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(element).connect(gain).connect(out);
    // Some browsers only let a player start later on when it was used during a tap
    element.load();
    return { element, gain };
  });
  void update();
}

// While the game is in the background
export function pauseMusic(paused: boolean): void {
  if (!playing) return;
  if (paused) for (const { element } of players) element.pause();
  else void playing.player.element.play().catch(() => {});
}

async function update(): Promise<void> {
  if (!context || !wanted || playing?.song === wanted || loading?.song === wanted) return;
  const song = wanted;
  const request = { song };
  loading = request;
  fadeOut();
  let url = '';
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}music/${SONGS[song].file}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const file = await response.blob();
    // The player may have changed the field while the song was loading
    if (loading !== request) return;
    url = URL.createObjectURL(file);
    // The last song may still fade out on the other one
    const player = players.find(({ element }) => element.paused) ?? players[0];
    await start(player, url);
    if (loading !== request) {
      stop(player, url);
      return;
    }
    const { gain } = player.gain;
    gain.setValueAtTime(0, context.currentTime);
    gain.linearRampToValueAtTime(VOLUME, context.currentTime + FADE_SECONDS);
    playing = { song, player, url };
    timer = window.setTimeout(watchEnd, 1000);
  } catch (error) {
    // The game works without music too
    if (url) URL.revokeObjectURL(url);
    console.warn('Music could not be loaded', error);
  } finally {
    if (loading === request) loading = undefined;
  }
}

function start({ element, gain }: Player, url: string): Promise<void> {
  gain.gain.cancelScheduledValues(0);
  gain.gain.value = 0;
  if (element.src !== url) element.src = url;
  element.currentTime = 0;
  return element.play();
}

function stop({ element }: Player, url?: string): void {
  element.pause();
  // Frees the file
  element.removeAttribute('src');
  element.load();
  if (url) URL.revokeObjectURL(url);
}

// Starts the song again on the other player shortly before it ends
function watchEnd(): void {
  if (!playing) return;
  const now = playing;
  const left = SONGS[now.song].end - BLEND_SECONDS - now.player.element.currentTime;
  if (left > 0.02) {
    timer = window.setTimeout(watchEnd, Math.min(1000, left * 1000));
    return;
  }
  if (document.hidden) {
    timer = window.setTimeout(watchEnd, 1000);
    return;
  }
  const other = players.find((player) => player !== now.player)!;
  start(other, now.url).then(() => {
    // Another song was chosen in this moment
    if (playing !== now) {
      if (playing?.player !== other) stop(other);
      return;
    }
    const at = context!.currentTime;
    now.player.gain.gain.cancelScheduledValues(at);
    now.player.gain.gain.setValueCurveAtTime(blend(Math.cos), at, BLEND_SECONDS);
    other.gain.gain.setValueCurveAtTime(blend(Math.sin), at, BLEND_SECONDS);
    playing = { ...now, player: other };
    window.setTimeout(() => {
      if (playing?.player !== now.player) now.player.element.pause();
    }, BLEND_SECONDS * 1000 + 100);
    timer = window.setTimeout(watchEnd, 2000);
  }).catch(() => {
    // The first player simply begins again
    now.player.element.currentTime = 0;
    timer = window.setTimeout(watchEnd, 1000);
  });
}

// Both together always sound equally loud
const blend = (wave: (angle: number) => number): Float32Array =>
  Float32Array.from({ length: 32 }, (_, i) => Math.max(0, wave((i / 31) * (Math.PI / 2))) * VOLUME);

function fadeOut(): void {
  window.clearTimeout(timer);
  if (!playing || !context) return;
  const { url } = playing;
  playing = undefined;
  // In the middle of a blend both are still playing
  for (const player of players) {
    if (player.element.src !== url) continue;
    player.gain.gain.cancelScheduledValues(context.currentTime);
    player.gain.gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS / 4);
    window.setTimeout(() => {
      // The next song may have taken it over already
      if (player.element.src === url) stop(player);
    }, FADE_SECONDS * 1500);
  }
  window.setTimeout(() => URL.revokeObjectURL(url), FADE_SECONDS * 1500 + 100);
}
