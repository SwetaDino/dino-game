import { DINOS } from '../config';
import type { DinoId } from '../state';

export type Weapon = 'axe' | DinoId;

const KEY = 'sweta-dino-quest';
export const MOST_HEARTS = 3;

// What you keep from level to level
export const quest = {
  dinos: [] as DinoId[],
  weapon: 'axe' as Weapon,
  sausages: 0,
  // With a dino: look through its eyes, or see it run beside you
  ownEyes: true,
  // Levels finished in a row
  done: 0,
  // Spare energy from the hotdog knight. In a level a heart fills the bar as soon as it is empty.
  hearts: 0,
};

export function saveQuest(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(quest));
  } catch {
    // Without storage the game runs without saving
  }
}

export function resetQuest(): void {
  Object.assign(quest, { dinos: [], weapon: 'axe', sausages: 0, done: 0, hearts: 0 });
  saveQuest();
}

export function loadQuest(): void {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
    if (Array.isArray(data.dinos)) quest.dinos = data.dinos.filter((id: unknown) => typeof id === 'string' && id in DINOS);
    if (quest.dinos.includes(data.weapon)) quest.weapon = data.weapon;
    quest.ownEyes = data.ownEyes !== false;
    for (const key of ['sausages', 'done', 'hearts'] as const) if (Number.isInteger(data[key]) && data[key] >= 0) quest[key] = data[key];
  } catch {
    // A broken save starts a new game
  }
}
