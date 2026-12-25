import * as Phaser from 'phaser';
import { curve, type Point } from './draw';
import type { DinoId } from './state';

// Where everything is on the island, in pixels from the top left
export const MAP = { width: 4000, height: 2400 };

const MIDDLE = { x: 2000, y: 1220, rx: 1800, ry: 1000 };

export const NEST = { x: 620, y: 1180 };
export const CASTLE = { x: 3380, y: 1130 };
export const CASTLE_GATE = { x: 3380, y: 1240 };

export const DINO_PLACES: Record<DinoId, { x: number; y: number }> = {
  microraptor: { x: 1250, y: 620 },
  velociraptor: { x: 1450, y: 1850 },
  deinonychus: { x: 2300, y: 560 },
  babyGiganotosaurus: { x: 2300, y: 1950 },
  spinosaurus: { x: 3000, y: 1780 },
  giganotosaurus: { x: 2900, y: 640 },
  tyrannosaurus: { x: 2050, y: 1000 },
};

export const GANG_PLACES = [
  { x: 1150, y: 1330 },
  { x: 1780, y: 640 },
  { x: 1900, y: 1620 },
  { x: 2560, y: 1130 },
  { x: 2850, y: 1420 },
];

// The sausage king ran along here with the stolen eggs
export const PATH: Point[] = [
  ...curve([NEST.x, NEST.y + 60], [1200, 820], [1750, 1180], 40),
  ...curve([1750, 1180], [2350, 1560], [CASTLE_GATE.x, CASTLE_GATE.y], 60),
];

// Edge of the island, share 1 is the beach
export function shore(angle: number, share: number): { x: number; y: number } {
  const wobble = share * (1 + 0.045 * Math.sin(3 * angle + 1) + 0.03 * Math.sin(7 * angle + 2));
  return { x: MIDDLE.x + Math.cos(angle) * MIDDLE.rx * wobble, y: MIDDLE.y + Math.sin(angle) * MIDDLE.ry * wobble };
}

export function isLand(x: number, y: number): boolean {
  const dx = (x - MIDDLE.x) / MIDDLE.rx;
  const dy = (y - MIDDLE.y) / MIDDLE.ry;
  const angle = Math.atan2(dy, dx);
  const edge = shore(angle, 0.97);
  return Math.hypot(dx, dy) < Math.hypot((edge.x - MIDDLE.x) / MIDDLE.rx, (edge.y - MIDDLE.y) / MIDDLE.ry);
}

// Trees stand in the same places every time and never in the way
export function treePlaces(): { x: number; y: number; size: number }[] {
  const random = new Phaser.Math.RandomDataGenerator(['dino-island']);
  const free: [{ x: number; y: number }, number][] = [
    [NEST, 260], [CASTLE, 430], [CASTLE_GATE, 330],
    ...Object.values(DINO_PLACES).map((place): [typeof place, number] => [place, 250]),
    ...GANG_PLACES.map((place): [typeof place, number] => [place, 230]),
    ...PATH.map(([x, y]): [{ x: number; y: number }, number] => [{ x, y }, 130]),
  ];
  const trees: { x: number; y: number; size: number }[] = [];
  for (let i = 0; i < 1500 && trees.length < 60; i++) {
    const x = random.between(250, MAP.width - 250);
    const y = random.between(300, MAP.height - 200);
    const size = random.realInRange(0.6, 0.85);
    // Neither the trunk nor the crown may cover a place
    const covers = ([place, room]: (typeof free)[number]): boolean =>
      Math.hypot(place.x - x, place.y - y) < room || Math.hypot(place.x - x, place.y - 60 - (y - 230 * size)) < room * 0.8;
    if (!isLand(x, y + 60) || free.some(covers)) continue;
    if (trees.some((tree) => Math.hypot(tree.x - x, tree.y - y) < 150)) continue;
    trees.push({ x, y, size });
  }
  return trees;
}
