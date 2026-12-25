import { curve, marker, type G, type Point } from '../draw';
import type { Pose } from '../pose';
import { COLORS } from '../theme';
import type { Theme } from './level';

// Every place has its own funny dance: two pictures that take turns, and how the sausage moves with them

export interface Motion { frame: 0 | 1; flip: boolean; x: number; y: number; angle: number; wide: number }
interface Move { poses: [Pose, Pose]; mood: 'angry' | 'laugh'; motion: (seconds: number) => Motion }

const both = (points: Point[]): [Point[], Point[]] => [points.map(([x, y]): Point => [-x, y]), points];
const still: Motion = { frame: 0, flip: false, x: 0, y: 0, angle: 0, wide: 1 };
// Changes between -1 and 1, `speed` times a second
const swing = (seconds: number, speed: number): number => Math.sin(seconds * speed * Math.PI * 2);
const step = (seconds: number, speed: number, of: number): number => Math.floor(seconds * speed) % of;

const STAND: [Point[], Point[]] = [[[-14, 116], [-20, 182]], [[24, 116], [30, 182]]];
const WIDE: [Point[], Point[]] = [[[-20, 108], [-70, 134], [-66, 182]], [[24, 108], [76, 134], [72, 182]]];
const HIP: Point[] = [[-55, 5], [-116, 32], [-62, 66]];
const OTHER_HIP: Point[] = [[52, 5], [116, 32], [62, 66]];
const FOLDED: [Point[], Point[]] = [[[-58, 2], [-88, 48], [34, 40]], [[58, 2], [90, 54], [-34, 58]]];

// Pinched fingers
const pinch = (g: G, x: number, y: number): void => {
  g.fillStyle(COLORS.sausage).fillCircle(x, y, 17);
  for (const lean of [-9, 0, 9]) marker(g, [[x + lean, y - 6], [x + lean * 0.3, y - 30]], 9, COLORS.sausage);
};

const glove = (g: G, x: number, y: number, side: number): void => {
  g.fillStyle(COLORS.ink).fillCircle(x, y, 31).fillCircle(x - side * 14, y + 14, 17);
  g.fillStyle(COLORS.hp).fillCircle(x, y, 23).fillCircle(x - side * 14, y + 14, 10);
};

export const MOVES: Record<Theme, Move> = {
  // The chicken dance
  jungle: {
    mood: 'laugh',
    poses: [
      { arms: both([[52, 0], [128, -42], [66, 26]]), legs: WIDE },
      { arms: both([[52, 5], [112, 56], [62, 34]]), legs: WIDE, drop: 14 },
    ],
    motion: (s) => ({ ...still, frame: step(s, 6, 2) as 0 | 1, x: swing(s, 0.6) * 46, angle: swing(s, 1.5) * 9 }),
  },
  // Can-can
  picnic: {
    mood: 'laugh',
    poses: [
      { arms: [HIP, OTHER_HIP], legs: [STAND[0], [[26, 108], [84, 92], [80, 150]]] },
      { arms: [HIP, OTHER_HIP], legs: [STAND[0], [[26, 108], [104, 64], [168, -34], [188, -26]]] },
    ],
    motion: (s) => ({ ...still, frame: step(s, 4, 2) as 0 | 1, flip: step(s, 2, 2) === 1, y: -Math.abs(swing(s, 2)) * 26, angle: swing(s, 1) * 5 }),
  },
  // Flamenco
  beach: {
    mood: 'angry',
    poses: [
      { arms: [curve([-52, -8], [-170, -60], [-84, -172]), curve([52, 5], [150, 30], [36, 62])], legs: [STAND[0], [[26, 112], [82, 118], [58, 164]]], front: true },
      { arms: [curve([-52, -8], [-170, -60], [-84, -172]), curve([52, 5], [150, 30], [36, 62])], legs: STAND, front: true },
    ],
    motion: (s) => ({ ...still, frame: step(s, 8, 2) as 0 | 1, flip: step(s, 1, 2) === 1, angle: step(s, 1, 2) === 1 ? 7 : -7 }),
  },
  // Like the people on the old walls, always from the side
  desert: {
    mood: 'angry',
    poses: [
      { arms: [[[-54, 0], [-122, 0], [-122, -70], [-164, -70]], [[52, 0], [118, 0], [118, 66], [160, 66]]], legs: [[[-16, 112], [-54, 180], [-24, 182]], [[24, 112], [60, 180], [92, 182]]] },
      { arms: [[[-54, 0], [-122, 0], [-122, 66], [-164, 66]], [[52, 0], [118, 0], [118, -70], [160, -70]]], legs: [[[-16, 112], [-10, 180], [20, 182]], [[24, 112], [20, 180], [52, 182]]] },
    ],
    motion: (s) => ({ ...still, frame: step(s, 3, 2) as 0 | 1, flip: step(s, 0.9, 2) === 1, x: swing(s, 0.45) * -80 }),
  },
  // A pirouette on the ice
  ice: {
    mood: 'laugh',
    poses: [
      { arms: both([[50, -8], [112, -86], [70, -178]]), legs: [[[0, 116], [2, 182]], [[24, 108], [94, 132], [14, 160]]], front: true },
      { arms: both([[52, 0], [110, -10], [166, -34]]), legs: [[[-2, 116], [0, 182]], [[24, 108], [100, 104], [168, 84]]] },
    ],
    motion: (s) => {
      if (s % 2.3 > 1.6) return { ...still, frame: 1, x: Math.sin((s % 2.3) * 9) * 50, angle: -12 };
      const turn = Math.cos(s * 13);
      return { ...still, wide: Math.sign(turn) * Math.max(0.14, Math.abs(turn)) };
    },
  },
  // The ground is much too hot
  volcano: {
    mood: 'laugh',
    poses: [
      { arms: both([[52, 0], [118, -30], [132, -96]]), legs: [STAND[0], [[24, 108], [88, 104], [84, 156]]] },
      { arms: both([[52, 0], [126, -10], [160, -62]]), legs: [STAND[0], [[24, 108], [96, 92], [104, 142]]] },
    ],
    motion: (s) => ({ ...still, frame: step(s, 7, 2) as 0 | 1, flip: step(s, 5, 2) === 1, y: -Math.abs(swing(s, 2.5)) * 46, angle: step(s, 5, 2) === 1 ? 8 : -8 }),
  },
  // One finger up, one finger down
  disco: {
    mood: 'laugh',
    poses: [
      { arms: [HIP, [[52, 0], [104, -66], [160, -146]]], legs: WIDE },
      { arms: [HIP, [[56, 0], [84, 40], [-84, 104]]], legs: WIDE, front: true, drop: 10 },
    ],
    motion: (s) => ({ ...still, frame: step(s, 4, 2) as 0 | 1, flip: step(s, 1, 2) === 1, x: swing(s, 1) * 26, angle: swing(s, 2) * 6 }),
  },
  // Guards who march, and mix up left and right
  castle: {
    mood: 'angry',
    poses: [
      { arms: [[[-54, 0], [-84, 60], [-74, 112]], [[52, 0], [126, -24], [66, -82]]], legs: [STAND[0], [[24, 108], [82, 96], [80, 154]]], front: true },
      { arms: [[[-54, 0], [-84, 60], [-74, 112]], [[52, 0], [126, -24], [66, -82]]], legs: STAND, front: true },
    ],
    motion: (s) => ({ ...still, frame: step(s, 5, 2) as 0 | 1, flip: step(s, 2.5, 2) === 1, y: step(s, 5, 2) === 0 ? -14 : 0 }),
  },
  // Karate: on guard, then a kick
  japan: {
    mood: 'angry',
    poses: [
      { arms: [[[-54, 5], [-112, 10], [-104, -58]], [[52, 5], [92, 40], [148, 6]]], legs: WIDE, drop: 12, front: true },
      { arms: [[[-54, 0], [-112, -44], [-158, -82]], [[52, 0], [104, -28], [92, -88]]], legs: [[[-10, 116], [-24, 182]], [[26, 104], [104, 66], [184, 22], [192, -4]]] },
    ],
    motion: (s) => {
      const beat = s % 0.95;
      const flip = step(s, 1 / 0.95, 2) === 1;
      if (beat < 0.5) return { ...still, flip, y: -Math.abs(Math.sin(beat * 12.6)) * 12 };
      const kick = Math.sin(((beat - 0.5) / 0.45) * Math.PI);
      return { ...still, frame: 1, flip, x: (flip ? -1 : 1) * kick * 46, y: -kick * 74, angle: (flip ? 1 : -1) * kick * 17 };
    },
  },
  // Squatting with folded arms, one leg after the other flies out
  russia: {
    mood: 'laugh',
    poses: [
      { arms: FOLDED, legs: [[[-18, 112], [-92, 134], [-158, 138], [-168, 112]], [[24, 112], [72, 118], [58, 154]]], front: true, drop: 27 },
      { arms: FOLDED, legs: [[[-18, 112], [-68, 118], [-54, 154]], [[24, 112], [96, 134], [162, 138], [172, 112]]], front: true, drop: 27 },
    ],
    motion: (s) => ({ ...still, frame: step(s, 4, 2) as 0 | 1, x: swing(s, 2) * 12, y: -Math.abs(swing(s, 2)) * 58, angle: swing(s, 1) * 5 }),
  },
  // The Bavarian dance where you slap your own shoes
  germany: {
    mood: 'laugh',
    poses: [
      { arms: [[[-54, 5], [-122, 10], [-112, 70]], [[52, 0], [112, -36], [102, -104]]], legs: [[[-18, 108], [-62, 128], [-112, 82]], STAND[1]] },
      { arms: [[[-54, 0], [-118, -40], [-104, -108]], [[52, 0], [112, -36], [102, -104]]], legs: [[[-18, 108], [-78, 118], [-64, 164]], STAND[1]] },
    ],
    motion: (s) => ({ ...still, frame: step(s, 6, 2) as 0 | 1, flip: step(s, 1.5, 2) === 1, y: -Math.abs(swing(s, 1.5)) * 38, angle: step(s, 1.5, 2) === 1 ? -6 : 6 }),
  },
  // Talks with both hands
  italy: {
    mood: 'laugh',
    poses: [
      { arms: both([[52, 5], [122, 40], [116, -46]]), legs: STAND, hands: pinch },
      { arms: both([[52, 5], [116, 62], [106, 14]]), legs: STAND, hands: pinch },
    ],
    motion: (s) => ({ ...still, frame: step(s, 6, 2) as 0 | 1, x: swing(s, 0.7) * 22, angle: swing(s, 1.4) * 9 }),
  },
  // Boxes like a kangaroo
  australia: {
    mood: 'angry',
    poses: [
      { arms: [[[-54, 0], [-108, 32], [-92, -34]], [[52, 0], [98, 32], [100, -36]]], legs: WIDE, front: true, hands: glove },
      { arms: [[[-54, 0], [-108, 32], [-92, -34]], [[52, 0], [108, -10], [176, -30]]], legs: WIDE, front: true, hands: glove },
    ],
    motion: (s) => ({ ...still, frame: step(s, 6, 2) as 0 | 1, flip: step(s, 1.5, 2) === 1, x: swing(s, 1.5) * 34, y: -Math.abs(swing(s, 3)) * 22 }),
  },
  // Like in the films: screw in a light bulb with one hand and pat a dog with the other
  india: {
    mood: 'laugh',
    poses: [
      { arms: [[[-54, 5], [-112, 34], [-132, 76]], [[52, 0], [118, -34], [104, -112]]], legs: [STAND[0], [[24, 108], [74, 134], [54, 182]]], hands: pinch },
      { arms: [[[-54, 0], [-118, -34], [-104, -112]], [[52, 5], [112, 34], [132, 76]]], legs: [[[-18, 108], [-70, 134], [-50, 182]], STAND[1]], hands: pinch, drop: 10 },
    ],
    motion: (s) => ({ ...still, frame: step(s, 4, 2) as 0 | 1, x: swing(s, 1) * 44, y: -Math.abs(swing(s, 2)) * 24, angle: swing(s, 2) * 10 }),
  },
  // Line dance: one hand at the hat, the heels in front
  usa: {
    mood: 'laugh',
    poses: [
      { arms: [HIP, [[52, 0], [126, -40], [72, -112]]], legs: [STAND[0], [[24, 108], [70, 140], [112, 160], [122, 138]]], front: true },
      { arms: [HIP, [[52, 0], [126, -40], [72, -112]]], legs: [[[-14, 108], [36, 140], [28, 182]], [[24, 108], [-16, 142], [-28, 182]]], front: true, drop: 8 },
    ],
    motion: (s) => ({ ...still, frame: step(s, 4, 2) as 0 | 1, flip: step(s, 1, 2) === 1, x: swing(s, 0.5) * 52, y: -Math.abs(swing(s, 2)) * 20 }),
  },
};
