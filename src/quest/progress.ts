import { DINOS } from '../config';
import type { DinoId } from '../state';
import { ALL_OPEN } from '../secret';
import { COUNTRIES, LEVELS, NEIGHBORS, type Theme } from './level';

export type Weapon = 'axe' | DinoId;

// For trying things out: every level is open, see secret.ts. It has its own save, so the real one stays as it is.
export const TRYOUT = ALL_OPEN;
const KEY = TRYOUT ? 'sweta-dino-quest-alle' : 'sweta-dino-quest';
export const MOST_HEARTS = 3;
const isTheme = (theme: unknown): theme is Theme => LEVELS.some((level) => level.theme === theme);

export interface Photo {
  theme: Theme;
  gag: number;
  dinos: DinoId[];
  wearing: Partial<Record<DinoId, Theme>>;
}

export function takePhoto(theme: Theme): void {
  const count = theme === 'picnic' ? 4 : 3;
  const previous = quest.photos.slice().reverse().find((photo) => photo.theme === theme);
  const gag = previous ? (previous.gag + 1) % count : theme === 'picnic' ? 3 : quest.photos.length % 3;
  quest.photos.push({ theme, gag, dinos: [...quest.dinos], wearing: { ...quest.wearing } });
  saveQuest();
}

export const furniture = ['bed', 'ball', 'trampoline', 'pool'] as const;
export type Furniture = typeof furniture[number];

// What you keep from level to level
export const quest = {
  drawn: true,
  furniture: [] as Furniture[],
  photos: [] as Photo[],
  dinos: [] as DinoId[],
  weapon: 'axe' as Weapon,
  sausages: 0,
  peas: 0,
  socks: 0,
  ownEyes: true,
  flatDinos: false,
  // The finished levels in the order in which you came through them
  done: [] as Theme[],
  // Where the exit you took leads to
  next: 'jungle' as Theme,
  // Spare energy from treasure chests and the island knight. In a level a heart fills the bar as soon as it is empty.
  hearts: 0,
  // Sausages a wild dino has already eaten
  fed: {} as Partial<Record<DinoId, number>>,
  // The hat of each dino, named after the place where its boss lives
  wearing: {} as Partial<Record<DinoId, Theme>>,
};

export function addHeart(): boolean {
  if (quest.hearts >= MOST_HEARTS) return false;
  quest.hearts++;
  return true;
}

// Every finished level brought one back to the nest
export const eggsHome = (): number => quest.done.length;

export const castleOpen = (done: readonly Theme[] = quest.done): boolean => COUNTRIES.every(theme => done.includes(theme));

export const isOpen = (theme: Theme): boolean =>
  TRYOUT || (theme === 'castle' ? castleOpen() : quest.done.includes(theme) || quest.next === theme);

// The boss leaves its hat behind when its egg is rescued
export const ownsHat = (theme: Theme): boolean => TRYOUT || quest.done.includes(theme);

export const unfinished = (): Theme[] => COUNTRIES.filter(theme => !quest.done.includes(theme));

export function saveQuest(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(quest));
  } catch {
    // Without storage the game runs without saving
  }
}

// The levels and hats are open anyway, see isOpen and ownsHat
function openEverything(): void {
  quest.dinos = Object.keys(DINOS) as DinoId[];
  quest.furniture = [...furniture];
  quest.sausages = Math.max(quest.sausages, 200);
  quest.hearts = MOST_HEARTS;
}

export function resetQuest(): void {
  Object.assign(quest, { furniture: [], photos: [], dinos: [], weapon: 'axe', sausages: 0, peas: 0, socks: 0, done: [], next: 'jungle', hearts: 0, fed: {}, wearing: {} });
  if (TRYOUT) openEverything();
  saveQuest();
}

export function loadQuest(): void {
  try {
    const fresh = TRYOUT ? { dinos: Object.keys(DINOS), weapon: 'velociraptor' } : {};
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? fresh;
    quest.drawn = data.drawn !== false;
    quest.furniture = furniture.filter(item => Array.isArray(data.furniture) && data.furniture.includes(item));
    if (Array.isArray(data.photos)) {
      quest.photos = data.photos.filter((p: Photo) => p && isTheme(p.theme) &&
        Number.isInteger(p.gag) && p.gag >= 0 && p.gag <= (p.theme === 'picnic' ? 3 : 2) &&
        Array.isArray(p.dinos) && p.dinos.length <= Object.keys(DINOS).length && p.wearing &&
        p.dinos.every(id => Object.keys(DINOS).includes(id) && (!p.wearing[id] || isTheme(p.wearing[id]))));
    }
    if (Array.isArray(data.dinos)) quest.dinos = data.dinos.filter((id: unknown) => typeof id === 'string' && id in DINOS);
    if (quest.dinos.includes(data.weapon)) quest.weapon = data.weapon;
    // Version 1.72 stored the camera and drawing style as one choice.
    quest.ownEyes = data.ownEyes ?? (data.view === undefined || data.view === 'ownEyes');
    quest.flatDinos = data.flatDinos ?? (data.view === 'classic');
    if (data.fed && typeof data.fed === 'object') quest.fed = data.fed;
    if (data.wearing && typeof data.wearing === 'object') {
      quest.wearing = Object.fromEntries(Object.entries(data.wearing).filter(([id, theme]) => id in DINOS && isTheme(theme)));
    }
    for (const key of ['peas', 'socks'] as const) quest[key] = Number.isSafeInteger(data[key]) && data[key] > 0 ? data[key] : 0;
    for (const key of ['sausages', 'hearts'] as const) if (Number.isInteger(data[key]) && data[key] >= 0) quest[key] = data[key];
    // Older saves only counted the first eight levels and had a list of journeys
    const first = Number.isInteger(data.done) ? LEVELS.slice(0, Math.min(8, Math.max(0, data.done))).map(({ theme }) => theme) : [];
    const done = Array.isArray(data.done) ? data.done : [...first, ...(Array.isArray(data.tours) ? data.tours : [])];
    quest.done = [...new Set<Theme>(done.filter(isTheme))];
    // Old saves could point to the castle after only seven countries.
    const remaining = unfinished();
    const next = isTheme(data.next) && (data.next !== 'castle' || castleOpen()) ? data.next : undefined;
    quest.next = next ?? remaining.find(theme => NEIGHBORS[theme].some(other => quest.done.includes(other))) ?? remaining[0] ?? 'castle';
  } catch {
    // A broken save starts a new game
  }
  if (TRYOUT) openEverything();
}
