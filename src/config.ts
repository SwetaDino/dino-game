// All numbers of the game live here. Change one, save, and watch what happens!

export const AXE = {
  damage: 5,
  // Shortest time between two hits, in milliseconds
  cooldownMs: 200,
  // The dino needs longer, it has to run there and back
  dinoCooldownMs: 450,
};

export const SAUSAGES = {
  // HP of a normal starter sausage
  starterHp: 20,
  // How many sausages stand on the field at the same time
  onField: 3,
  // Pause until a new sausage appears, in milliseconds
  respawnMs: 900,
  // Each sausage laughs after a random pause between these two values
  laughMinMs: 2500,
  laughMaxMs: 6000,
  // hp and size are multipliers, chance is the share out of 1
  kinds: [
    { hp: 0.75, size: 0.8, chance: 0.25 }, // small
    { hp: 1, size: 1, chance: 0.5 }, // normal
    { hp: 1.5, size: 1.2, chance: 0.25 }, // big
  ],
};

export interface DinoInfo {
  article: string;
  name: string;
  // Sausages needed to tame it
  cost: number;
  damage: number;
  // HP of a normal sausage while this dino fights with you
  sausageHp: number;
  // Each hit of the ability does `power` times the dino's damage
  ability: { kind: 'flight' | 'combo' | 'slash' | 'stomp' | 'wave' | 'roar'; name: string; power: number; hits: number };
}

// Axe hits needed to charge the ability
export const ABILITY_CHARGE = 8;
// After the T-Rex roar all hits count double for this long, in milliseconds
export const RAGE_MS = 6000;

// The dinos visit the jungle in this order
export const DINOS = {
  microraptor: {
    article: 'Der',
    name: 'Microraptor',
    cost: 10,
    damage: 10,
    sausageHp: 60,
    ability: { kind: 'flight', name: 'Sturzflug', power: 3, hits: 1 },
  },
  velociraptor: {
    article: 'Der',
    name: 'Velociraptor',
    cost: 15,
    damage: 20,
    sausageHp: 100,
    ability: { kind: 'combo', name: 'Blitzbisse', power: 1.5, hits: 5 },
  },
  deinonychus: {
    article: 'Der',
    name: 'Deinonychus',
    cost: 30,
    damage: 40,
    sausageHp: 180,
    ability: { kind: 'slash', name: 'Sichelkralle', power: 8, hits: 1 },
  },
  babyGiganotosaurus: {
    article: 'Das',
    name: 'Baby Giganotosaurus',
    cost: 50,
    damage: 60,
    sausageHp: 260,
    ability: { kind: 'stomp', name: 'Wutanfall', power: 1.2, hits: 3 },
  },
  spinosaurus: {
    article: 'Der',
    name: 'Spinosaurus',
    cost: 70,
    damage: 101,
    sausageHp: 425,
    ability: { kind: 'wave', name: 'Riesenwelle', power: 3, hits: 1 },
  },
  giganotosaurus: {
    article: 'Der',
    name: 'Giganotosaurus',
    cost: 100,
    damage: 120,
    sausageHp: 500,
    ability: { kind: 'stomp', name: 'Erdbeben', power: 4, hits: 1 },
  },
  tyrannosaurus: {
    article: 'Der',
    name: 'Tyrannosaurus Rex',
    cost: 115,
    damage: 150,
    sausageHp: 620,
    ability: { kind: 'roar', name: 'Gebrüll', power: 2, hits: 1 },
  },
} satisfies Record<string, DinoInfo>;

export const XXL_SAUSAGE = {
  hp: 999,
  // It only dares to come when your dino does more damage than this
  minDinoDamage: 100,
  // Fighting time between two XXL sausages, in seconds
  everySeconds: 120,
  // It counts as this many normal sausages
  reward: 10,
  size: 1.3,
};

// The first boss guards a stolen dino egg
export const BOSS = {
  name: 'Hotdog-Ritter',
  // Tamed dinos needed before you can visit him
  dinosNeeded: 2,
  // His HP grow with your dino, so he always takes about this many hits
  hitsNeeded: 30,
  // He hides in his bun when his HP fall to these shares
  shieldAt: [2 / 3, 1 / 3],
  // Axe hits that break the bun. A dino ability breaks it at once.
  shieldHits: 10,
  reward: 20,
  size: 1.35,
};

// The island you walk around on
export const ISLAND = {
  // Steps per second, in pixels
  speed: 560,
  // Sausages in one gang. Beat them all to get back to the island.
  gangSize: 5,
  // A beaten gang comes back after this many seconds
  gangReturns: 40,
};

// The first-person fight. Distances: 1 is right in front of you, bigger is further away.
export const FIGHT = {
  startDistance: 4.6,
  // The axe reaches sausages up to this distance
  axeReach: 2.8,
  // Here they stop and laugh into your face
  stopDistance: 1.15,
  bossStopDistance: 1.35,
  // Distance walked per second
  speed: 1,
  // How long they stand in front of you before they run back, in milliseconds
  teaseMs: 2600,
  backDistance: 3.2,
  // How far an axe hit pushes a normal sausage back
  push: 0.12,
};
