import type { DinoId } from '../state';

// A level seen from above. Every letter is one step wide:
// # thicket   . path   P start   D gate   R red gate   r red bone   X cracked rock   T treasure
// s m b small, middle and big sausages   1-5 wild dinos   K boss   E stolen egg   Z dancer   f berries   F big meal
export interface Level {
  boss: 'knight' | 'frenchdog';
  // Multiplies the HP of all sausages
  strength: number;
  rows: string[];
  // The trail of sand on the ground, from corner to corner
  trails: [number, number][][];
}

export const LEVELS: Level[] = [
  {
    boss: 'knight',
    strength: 1,
    rows: [
      '########################',
      '###..f#####....####..f##',
      '##.....###..s.s.##..m..#',
      '##P....D.....1...D....2#',
      '##.....###..s.s.##..m..#',
      '###...#####....####...##',
      '############D########D##',
      '#####......m......m...f#',
      '###...####R########.####',
      '##f.m..##...#####.....##',
      '##.....#..b..b.#..m....#',
      '##..r..#.......#....4..#',
      '##.m...#...K...#..m....#',
      '###...##F.....F##..f..##',
      '########...E..#####X####',
      '#########....#####.TZT##',
      '########################',
    ],
    trails: [
      [[3, 3.5], [8, 3.5], [12.5, 3.6], [17.5, 3.5], [20.5, 3.4], [21.5, 5], [21.4, 7.3], [16, 7.6], [10.6, 7.4], [10.5, 9], [11.4, 12]],
      [[12.5, 4], [12.5, 7.4]],
      [[10.5, 7.5], [5.6, 7.6], [4.6, 9], [4.4, 11]],
      [[19.5, 7.5], [19.5, 9.5], [20, 11]],
    ],
  },
  {
    boss: 'frenchdog',
    strength: 2,
    rows: [
      '########################',
      '#######......###########',
      '######..m..m..####.TZT##',
      '######....5...####..F.##',
      '#######..m...######X####',
      '##########D######..m..##',
      '###...####.####......b##',
      '##..b..###.###...m....##',
      '##.r...D.....D....3..f##',
      '##..b..###.###...m....##',
      '###.f.####.####......b##',
      '##########D######R######',
      '####..s...s..##F....F###',
      '####.....f...##...K...##',
      '#####..P....###.......##',
      '########..#####...E..###',
      '########################',
    ],
    trails: [
      [[7.5, 14], [10.4, 12.5], [10.5, 8.5], [10.5, 4.5], [10.4, 3]],
      [[3.6, 8.5], [10.5, 8.5], [17.4, 8.4], [17.5, 11.5], [18, 13]],
    ],
  },
];

export const SAUSAGE_HP = { s: 20, m: 40, b: 80, K: 700 };

export const WILD: Record<string, { id: DinoId; cost: number }> = {
  1: { id: 'microraptor', cost: 3 },
  2: { id: 'velociraptor', cost: 4 },
  3: { id: 'deinonychus', cost: 5 },
  4: { id: 'babyGiganotosaurus', cost: 4 },
  5: { id: 'spinosaurus', cost: 6 },
};

// Sausages never hurt you, but fighting them makes you tired.
// You cannot lose: without energy you only hit half as hard until you eat.
export const ENERGY = {
  full: 100,
  // Used up by every hit
  hit: {
    axe: 1, microraptor: 2, velociraptor: 2, deinonychus: 4, babyGiganotosaurus: 5, spinosaurus: 5, giganotosaurus: 7, tyrannosaurus: 7,
  },
  food: { f: 30, F: 70 },
  // Food grows again after this many seconds
  growsAgain: 45,
};

export const AXE_DAMAGE = 10;
export const TREASURE_SAUSAGES = 5;

// After this many hits the superpower is ready. It hits every sausage you can see.
export const SUPER = { hits: 8, power: 3, range: 10 };

// Every dino fights in its own way, like the different weapons in other games.
// single: one sausage, arc: all next to each other, stomp: all around you, wave: all in front of you
export interface Attack {
  kind: 'single' | 'arc' | 'stomp' | 'wave';
  range: number;
  // Pause until the next attack, in milliseconds
  pauseMs: number;
}

export const AXE_ATTACK: Attack = { kind: 'single', range: 2, pauseMs: 330 };

export const DINO_ATTACKS: Record<DinoId, Attack> = {
  microraptor: { kind: 'single', range: 9, pauseMs: 520 },
  velociraptor: { kind: 'single', range: 4, pauseMs: 300 },
  deinonychus: { kind: 'arc', range: 4, pauseMs: 800 },
  babyGiganotosaurus: { kind: 'stomp', range: 3.6, pauseMs: 1100 },
  spinosaurus: { kind: 'wave', range: 9, pauseMs: 1300 },
  giganotosaurus: { kind: 'stomp', range: 7, pauseMs: 1700 },
  tyrannosaurus: { kind: 'arc', range: 6, pauseMs: 1000 },
};

// Dinos with at least this much damage break cracked rocks
export const ROCK_BREAKER_DAMAGE = 60;
