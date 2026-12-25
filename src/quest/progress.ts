import { DINOS } from '../config';
import type { DinoId } from '../state';
import { CASTLE_AFTER, LEVELS, NEIGHBORS, type Theme } from './level';

export type Weapon = 'axe' | DinoId;

// For trying things out: with ?alle in the address every level is open. It has its own save, so the real one stays as it is.
export const TRYOUT = new URLSearchParams(location.search).has('alle');
const KEY = TRYOUT ? 'sweta-dino-quest-alle' : 'sweta-dino-quest';
export const MOST_HEARTS = 3;
const isTheme = (theme: unknown): theme is Theme => LEVELS.some((level) => level.theme === theme);

// What you keep from level to level
export const quest = {
  dinos: [] as DinoId[],
  weapon: 'axe' as Weapon,
  sausages: 0,
  // With a dino: look through its eyes, or see it run beside you
  ownEyes: true,
  // The finished levels in the order in which you came through them
  done: [] as Theme[],
  // Where the exit you took leads to
  next: 'jungle' as Theme,
  // Spare energy from the hotdog knight. In a level a heart fills the bar as soon as it is empty.
  hearts: 0,
  // Sausages a wild dino has already eaten
  fed: {} as Partial<Record<DinoId, number>>,
  // The hat of each dino, named after the place where its boss lives
  wearing: {} as Partial<Record<DinoId, Theme>>,
};

// Every finished level brought one back to the nest
export const eggsHome = (): number => quest.done.length;

// The king only opens when enough eggs are back
export const castleOpen = (): boolean => quest.done.filter((theme) => theme !== 'castle').length >= CASTLE_AFTER;

export const isOpen = (theme: Theme): boolean => TRYOUT || quest.done.includes(theme) || quest.next === theme || (theme === 'castle' && castleOpen());

// The boss leaves its hat behind when its egg is rescued
export const ownsHat = (theme: Theme): boolean => TRYOUT || quest.done.includes(theme);

export const unfinished = (): Theme[] => LEVELS.map(({ theme }) => theme).filter((theme) => theme !== 'castle' && !quest.done.includes(theme));

export function saveQuest(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(quest));
  } catch {
    // Without storage the game runs without saving
  }
}

export function resetQuest(): void {
  Object.assign(quest, { dinos: [], weapon: 'axe', sausages: 0, done: [], next: 'jungle', hearts: 0, fed: {}, wearing: {} });
  saveQuest();
}

export function loadQuest(): void {
  try {
    const fresh = TRYOUT ? { dinos: Object.keys(DINOS), weapon: 'velociraptor', sausages: 200 } : {};
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? fresh;
    if (Array.isArray(data.dinos)) quest.dinos = data.dinos.filter((id: unknown) => typeof id === 'string' && id in DINOS);
    if (quest.dinos.includes(data.weapon)) quest.weapon = data.weapon;
    quest.ownEyes = data.ownEyes !== false;
    if (data.fed && typeof data.fed === 'object') quest.fed = data.fed;
    if (data.wearing && typeof data.wearing === 'object') {
      quest.wearing = Object.fromEntries(Object.entries(data.wearing).filter(([id, theme]) => id in DINOS && isTheme(theme)));
    }
    for (const key of ['sausages', 'hearts'] as const) if (Number.isInteger(data[key]) && data[key] >= 0) quest[key] = data[key];
    // Older saves only counted the first eight levels and had a list of journeys
    const first = Number.isInteger(data.done) ? LEVELS.slice(0, Math.min(8, Math.max(0, data.done))).map(({ theme }) => theme) : [];
    const done = Array.isArray(data.done) ? data.done : [...first, ...(Array.isArray(data.tours) ? data.tours : [])];
    quest.done = [...new Set<Theme>(done.filter(isTheme))];
    quest.next = isTheme(data.next) ? data.next : (unfinished().find((theme) => NEIGHBORS[theme].some((other) => quest.done.includes(other))) ?? unfinished()[0] ?? 'castle');
  } catch {
    // A broken save starts a new game
  }
}
