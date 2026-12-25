import type { DinoId } from '../state';

export type Theme = 'jungle' | 'picnic' | 'beach' | 'desert' | 'ice' | 'volcano' | 'disco' | 'castle';
export type Boss = 'knight' | 'frenchdog' | 'octopus' | 'mummy' | 'frost' | 'chili' | 'dj' | 'king';

// A level seen from above. Every letter is one step wide:
// # wall   . path   P start   D gate   R red gate   r red bone   X cracked rock   T treasure   S sign with a joke
// s m b small, middle and big sausages   1-7 wild dinos   K boss   E stolen egg   Z dancer   f berries   F big meal
export interface Level {
  theme: Theme;
  boss: Boss;
  // What happens to the boss when half of his HP are gone: he loses his hat, slips or has to dance
  goof: 'hat' | 'slip' | 'dance';
  // Multiplies the HP of all sausages
  strength: number;
  rows: string[];
}

export const LEVELS: Level[] = [
  {
    theme: 'jungle',
    boss: 'knight',
    goof: 'slip',
    strength: 1,
    rows: [
      '########################',
      '###..f#####....####..f##',
      '##.....###..s.s.##..m..#',
      '##P.S..D.....1...D....2#',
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
  },
  {
    theme: 'picnic',
    boss: 'frenchdog',
    goof: 'hat',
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
      '#####..P..S.###.......##',
      '########..#####...E..###',
      '########################',
    ],
  },
  {
    theme: 'beach',
    boss: 'octopus',
    goof: 'slip',
    strength: 3,
    rows: [
      '########################',
      '##......####...s...#####',
      '##.P.S..D......m....f.##',
      '##......####...s...#####',
      '###D########.......#####',
      '##..m..#######D#########',
      '##.s.s..X.TZ##....b...##',
      '##..f..#######..m...m.##',
      '###D##########.......F##',
      '##......m.......########',
      '##.b.........r..########',
      '##......m.......########',
      '#####R##################',
      '###........F...#########',
      '###....K......E.########',
      '###............#########',
      '########################',
    ],
  },
  {
    theme: 'desert',
    boss: 'mummy',
    goof: 'dance',
    strength: 3.5,
    rows: [
      '########################',
      '####...m...#####..T.Z.##',
      '####.s...s.#####......##',
      '##P..S.....D...X..T...##',
      '####.s...s.##.m.########',
      '####...m...##...########',
      '######D######.m.....b.##',
      '#####...####...f....6.##',
      '####..b..D....###...b.##',
      '#####...####..##########',
      '######D######D##########',
      '##..m.r..f...m..b..F..##',
      '####R######....b......##',
      '##.......###############',
      '##..F.K...E.############',
      '##.......###############',
      '########################',
    ],
  },
  {
    theme: 'ice',
    boss: 'frost',
    goof: 'hat',
    strength: 4.5,
    rows: [
      '########################',
      '##.....###....m...######',
      '##..P..D...s....s.###..#',
      '##..S..###....m...D..b.#',
      '##.....#####D########..#',
      '###X######...s...####f.#',
      '##...#####.......####..#',
      '##TZT#####..m..m.####D##',
      '##########...f...###...#',
      '#################....m.#',
      '###......D....m......r.#',
      '###.b..b.##########..m.#',
      '#####R##################',
      '###..........F..########',
      '###....K.......E########',
      '###.............########',
      '########################',
    ],
  },
  {
    theme: 'volcano',
    boss: 'chili',
    goof: 'slip',
    strength: 5,
    rows: [
      '########################',
      '#####.....m....#########',
      '##P.S..s.....s.D......##',
      '#####.....m....###.b..##',
      '########D#########.7..##',
      '###...........####.b..##',
      '###.m..###..m.####....##',
      '###....###....#####D####',
      '###.m..###..m.XTZT#...##',
      '###...........####.f.m##',
      '######D###########....##',
      '##.s....s..#####......##',
      '##....r....D.......b..##',
      '##.s....s..######.....##',
      '####R###################',
      '##.........#############',
      '##..F.K....E.###########',
      '##.........#############',
      '########################',
    ],
  },
  {
    theme: 'disco',
    boss: 'dj',
    goof: 'dance',
    strength: 6,
    rows: [
      '########################',
      '########...m...#########',
      '##..m..D..s.s..D..m...##',
      '##.....###.f.###...b..##',
      '##..m..###...###..m...##',
      '####D#####...#####D#####',
      '####.######P######.#####',
      '####.######S######.#####',
      '##.....####D####......##',
      '##..b..D.......D...b..##',
      '##..r..####m####...F..##',
      '##..b..####.####X#######',
      '###########.####.TZT####',
      '###########R############',
      '######...........#######',
      '######.F..K....E.#######',
      '######...........#######',
      '########################',
    ],
  },
  {
    theme: 'castle',
    boss: 'king',
    goof: 'hat',
    strength: 7,
    rows: [
      '########################',
      '##..m...######...m....##',
      '##P.S...D..s..D....b..##',
      '##..m...######...m....##',
      '####D#########.....f..##',
      '####.#########D#########',
      '##......m...........####',
      '##..b...........b...D.F#',
      '##......m...........####',
      '####D#########D#########',
      '##.....#######...m..b.##',
      '##..r..X.TZT##......f.##',
      '##..b..#######...m..b.##',
      '################R#######',
      '######..............####',
      '######..F....K......E.##',
      '######..............####',
      '########################',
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
  6: { id: 'giganotosaurus', cost: 8 },
  7: { id: 'tyrannosaurus', cost: 10 },
};

// Sausages never hurt you, but fighting them makes you tired.
// You cannot lose: without energy you only hit half as hard until you eat.
export const ENERGY = {
  full: 100,
  // Used up by every hit
  hit: {
    axe: 0.5, microraptor: 1, velociraptor: 1, deinonychus: 2, babyGiganotosaurus: 2.5, spinosaurus: 2.5, giganotosaurus: 3, tyrannosaurus: 3,
  },
  food: { f: 40, F: 100 },
  // Food grows again after this many seconds
  growsAgain: 30,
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
