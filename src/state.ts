import { DINOS, SAUSAGES, XXL_SAUSAGE } from './config';
import { NEST } from './islandMap';
import { resetQuest } from './quest/progress';

// What you hold: with the axe you hit yourself, with 'dino' only your dino attacks
export type Slot = 'sausage' | 'axe' | 'dino';
export type DinoId = keyof typeof DINOS;

const SAVE_KEY = 'sweta-dino-save';

// Shared by all play fields, so nothing is lost when switching between them
export const state = {
  sausages: 0,
  slot: 'axe' as Slot,
  tamed: [] as DinoId[],
  // The dino that fights with you
  companion: null as DinoId | null,
  // Dino eggs saved from bosses
  eggs: 0,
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
  // True while you bring a rescued egg home
  carryingEgg: false,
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

export function save(): void {
  const { sausages, tamed, companion, eggs, introSeen } = state;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ sausages, tamed, companion, eggs, introSeen }));
  } catch {
    // Storage can be blocked, the game then simply runs without saving
  }
}

// Forgets everything, the game starts from the very beginning
export function resetProgress(): void {
  Object.assign(state, { sausages: 0, slot: 'axe', tamed: [], companion: null, eggs: 0, charge: 0, introSeen: false });
  Object.assign(journey, { x: START.x, y: START.y, heading: undefined, carryingEgg: false, gangsBack: [] });
  resetQuest();
  save();
}

export function load(): void {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}') ?? {};
    if (Number.isInteger(data.sausages) && data.sausages >= 0) state.sausages = data.sausages;
    if (Number.isInteger(data.eggs) && data.eggs >= 0) state.eggs = data.eggs;
    state.introSeen = data.introSeen === true;
    if (Array.isArray(data.tamed)) {
      state.tamed = data.tamed.filter((id: unknown) => typeof id === 'string' && id in DINOS);
    }
    if (state.tamed.includes(data.companion)) {
      state.companion = data.companion;
      state.slot = 'dino';
    }
  } catch {
    // A broken save starts a new game
  }
}
