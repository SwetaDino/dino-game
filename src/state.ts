import { DINOS, SAUSAGES, XXL_SAUSAGE } from './config';
import { NEST } from './islandMap';
import { quest, resetQuest, saveQuest, TRYOUT } from './quest/progress';

// What you hold: with the axe you hit yourself, with 'dino' only your dino attacks
export type Slot = 'sausage' | 'axe' | 'dino';
export type DinoId = keyof typeof DINOS;

const SAVE_KEY = TRYOUT ? 'sweta-dino-save-alle' : 'sweta-dino-save';

// Shared by all play fields, so nothing is lost when switching between them
export const state = {
  // The levels and the mini-games share one purse and one group of dinos
  get sausages(): number {
    return quest.sausages;
  },
  set sausages(amount: number) {
    quest.sausages = amount;
  },
  slot: 'axe' as Slot,
  get tamed(): DinoId[] {
    return quest.dinos;
  },
  // The dino that fights with you
  companion: null as DinoId | null,
  // Charge of the dino ability, not saved
  charge: 0,
  introSeen: false,
};

// In front of the nest
const START = { x: NEST.x + 170, y: NEST.y + 70 };

// Your walk on the island. Not saved, a new game day starts at the nest.
export const journey = {
  x: START.x,
  y: START.y,
  // Where you look to, in radians. Unknown means towards the next goal.
  heading: undefined as number | undefined,
  // When each beaten gang comes back, in milliseconds since 1970
  gangsBack: [] as number[],
};

// Playing time since the last XXL sausage, on the island and in fights
let xxlClock = 0;

export function countXxlTime(delta: number): void {
  if (state.companion && DINOS[state.companion].damage > XXL_SAUSAGE.minDinoDamage) xxlClock += delta;
}

export function xxlIsDue(): boolean {
  return xxlClock >= XXL_SAUSAGE.everySeconds * 1000;
}

export function xxlHasCome(): void {
  xxlClock = 0;
}

// The next dino that can be tamed, if there is one left
export function nextDino(): DinoId | undefined {
  return (Object.keys(DINOS) as DinoId[]).find((id) => !state.tamed.includes(id));
}

export function starterSausageHp(): number {
  return state.companion ? DINOS[state.companion].sausageHp : SAUSAGES.starterHp;
}

const readSave = (): Record<string, unknown> => {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}') ?? {};
  } catch {
    // A broken save starts a new game
    return {};
  }
};

// Older saves also hold sausages, dinos and eggs of the first game. They stay untouched.
export function save(): void {
  const { companion, introSeen } = state;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...readSave(), friend: companion, introSeen }));
  } catch {
    // Storage can be blocked, the game then simply runs without saving
  }
  saveQuest();
}

// Forgets everything, the game starts from the very beginning
export function resetProgress(): void {
  resetQuest();
  Object.assign(state, { slot: 'axe', companion: null, charge: 0, introSeen: false });
  Object.assign(journey, { x: START.x, y: START.y, heading: undefined, gangsBack: [] });
  save();
}

// Needs the dinos from loadQuest()
export function load(): void {
  const data = readSave();
  state.introSeen = data.introSeen === true;
  state.companion = state.tamed.find((id) => id === data.friend) ?? state.tamed.at(-1) ?? null;
  if (state.companion) state.slot = 'dino';
}
