import * as Phaser from 'phaser';
import { curve, marker, type G, type Mood, type Point } from '../draw';
import { COLORS } from '../theme';
import { filled, plainBody, type Figure } from './figures';

// The boss of the jungle and the boss of sausage town

// ---- Swings through the trees, if he has not forgotten to tie the vine

const FUR = 0xf2b84b;
const SPOT = 0x7d4a22;
const VINE = 0x5f9e4a;
const HAIR = 0x7a4a26;

export const tarzan: Figure = {
  width: 440,
  body: (g) => {
    // The vine is not tied to anything
    const vine = curve([134, 176], [96, 50], [146, -168], 24);
    marker(g, vine, 19, 0x3f7a3a);
    marker(g, vine, 10, VINE);
    for (const [x, y, side] of [[132, -96, 1], [120, -20, 1], [124, 122, 1]]) g.fillStyle(0x3f7a3a).fillEllipse(x + side * 18, y, 38, 21).fillStyle(0x8fca7c).fillEllipse(x + side * 18, y, 28, 13);
    plainBody(g, COLORS.sausage, COLORS.sausageFill, 16);
    // Leopard skin over one shoulder
    filled(g, [[-66, -22], [-34, -28], [70, 74], [72, 118], [50, 150], [34, 128], [14, 158], [-8, 130], [-30, 156], [-46, 126], [-68, 142], [-72, 60]], FUR);
    for (const [x, y] of [[-48, 4], [-24, 32], [-52, 48], [8, 64], [-20, 78], [44, 90], [-50, 100], [12, 108], [50, 122], [-14, 118]]) g.fillStyle(SPOT).fillEllipse(x, y, 19, 14).fillStyle(FUR).fillEllipse(x + 1, y + 1, 8, 6);
    // A necklace of peanuts
    for (const [x, y] of curve([-58, 0], [0, 46], [60, -6], 7)) g.fillStyle(COLORS.ink).fillCircle(x, y, 10).fillStyle(0xfff3d6).fillCircle(x, y, 6);
  },
  face: [2, -24, 1.05],
  top: (g) => {
    const locks: Point[][] = [[-78, -40], [-66, -92], [-30, -106], [8, -110], [46, -102], [76, -84], [88, -38]].map(([x, y]) => curve([4, -168], [x * 1.25, -158], [x, y]));
    for (const lock of locks) marker(g, lock, 34, COLORS.ink);
    for (const lock of locks) marker(g, lock, 21, HAIR);
    // Headband with leaves
    marker(g, curve([-72, -118], [4, -98], [80, -118]), 15, 0x3f7a3a);
    for (const [x, y, w] of [[-34, -142, 22], [-12, -154, 24], [12, -148, 22]]) g.fillStyle(0x3f7a3a).fillEllipse(x, y, w + 8, 58).fillStyle(0x8fca7c).fillEllipse(x, y, w - 2, 46);
  },
};

// ---- "Die beleidigte Leberwurst" is what Germans call somebody who sulks

const SKIN = 0xf09a7e;
const SKIN_LINE = 0xb0583f;
const SHINE = 0xf7b9a2;
// The suit is only printed on the skin, the sleeves are lighter and darker tones of it
const SUIT = 0x71819f;
const SUIT_LIGHT = 0x93a2bd;
const SUIT_DARK = 0x57657f;

// A pen line through all points, thin at the ends and thick in the middle
function pen(g: G, points: Point[], width: number): void {
  const line = new Phaser.Curves.Spline(points.flat()).getPoints(28);
  for (let i = 1; i < line.length; i++) {
    const press = 0.45 + 0.55 * Math.sin((Math.PI * i) / line.length);
    marker(g, [[line[i - 1].x, line[i - 1].y], [line[i].x, line[i].y]], width * press, COLORS.ink);
  }
}

const smooth = (points: Point[]): Point[] => new Phaser.Curves.Spline(points.flat()).getPoints(20).map(({ x, y }): Point => [x, y]);

function patch(g: G, points: Point[], color: number): void {
  g.fillStyle(color).fillPoints(points.map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
}

// The lines of the crossed arms: the upper one with its hand, the lower one, and the elbow behind
const ARM_TOP: Point[] = [[-30, 42], [-2, 50], [20, 63], [33, 51], [36, 34]];
const HAND: Point[] = [[9, 55], [19, 47], [29, 50]];
const ARM_BOTTOM: Point[] = [[-39, 18], [-36, 44], [-21, 60], [2, 74], [19, 85], [31, 75], [37, 60]];
const ELBOW: Point[] = [[-42, 54], [-34, 75], [-10, 80]];

// Shirt, tie and lapels, and the tones of the sleeves
function suitPrint(g: G): void {
  patch(g, [[-24, 25], [0, 31], [24, 25], [0, 116]], 0xffffff);
  patch(g, [[-6, 32], [6, 32], [10, 92], [0, 106], [-10, 92]], 0x4f86c9);
  patch(g, [[-24, 22], [-41, 44], [-30, 58], [0, 122], [-3, 104]], SUIT_DARK);
  patch(g, [[24, 22], [41, 44], [30, 58], [0, 122], [3, 104]], SUIT_DARK);
  for (const y of [130, 148]) g.fillStyle(SUIT_DARK).fillCircle(0, y, 4);
  patch(g, [...smooth(ELBOW), ...smooth(ARM_BOTTOM).slice(0, 12).reverse()], SUIT_DARK);
  patch(g, [...smooth(ARM_BOTTOM), ...smooth(ARM_TOP).reverse()], SUIT_LIGHT);
  patch(g, [...smooth(HAND), [32, 52], [20, 63]], SKIN);
}

// The offended face from the photo: heavy lids, black brows, a frown, and the crossed arms drawn on the skin
function sulk(g: G, mood: Mood): void {
  suitPrint(g);
  const eyes: [x: number, y: number, wide: number, high: number, pupilX: number, pupilY: number][] = [
    [-20, -40, 25, 45, -18, -27],
    [23, -33, 24, 40, 23, -22],
  ];
  for (const [x, y, wide, high, pupilX, pupilY] of eyes) {
    if (mood === 'laugh' || mood === 'defeated') {
      // Eyes shut: up when laughing, down when beaten
      pen(g, [[x - 12, y + 4], [x, y + (mood === 'laugh' ? -8 : 14)], [x + 12, y + 4]], 6);
      continue;
    }
    g.fillStyle(COLORS.ink).fillEllipse(x, y, wide + 4, high + 4).fillStyle(0xffffff).fillEllipse(x, y, wide, high);
    if (mood === 'silly') {
      g.fillStyle(COLORS.ink).fillCircle(x - Math.sign(x) * 5, y + 4, 9);
      continue;
    }
    // The lid covers the upper half of the eye
    const lid = Array.from({ length: 13 }, (_, i): Point => [x - (Math.cos((Math.PI * i) / 12) * wide) / 2, y - (Math.sin((Math.PI * i) / 12) * high) / 2]);
    g.fillStyle(SKIN).fillPoints(lid.map(([px, py]) => new Phaser.Math.Vector2(px, py)), true);
    marker(g, [[x - wide / 2, y - 1], [x + wide / 2, y + 1]], 4, COLORS.ink);
    g.fillStyle(COLORS.ink).fillCircle(pupilX, pupilY, 9);
  }
  pen(g, [[-37, -77], [-21, -69], [-6, -51]], 8);
  pen(g, [[9, -45], [19, -57], [35, -62]], 8);
  if (mood === 'laugh') {
    g.fillStyle(COLORS.ink).fillEllipse(-2, 2, 40, 30).fillStyle(COLORS.hp).fillEllipse(-2, 8, 24, 12);
  } else {
    if (mood === 'tongue' || mood === 'silly') {
      marker(g, [[0, 6], [2, 22]], 23, COLORS.ink);
      marker(g, [[0, 6], [2, 21]], 14, COLORS.hp);
    }
    pen(g, [[-28, 11], [-3, -1], [24, 8]], 8);
  }
  pen(g, ARM_TOP, 6);
  pen(g, HAND, 5);
  pen(g, ARM_BOTTOM, 8);
  pen(g, ELBOW, 5);
}

// The end of the skin looks out of a metal clip
function clip(g: G): void {
  for (const lean of [-13, -4, 5, 13]) marker(g, [[lean * 0.5, -190], [lean, -214]], 13, 0xc9a877);
  for (const lean of [-13, -4, 5, 13]) marker(g, [[lean * 0.5, -190], [lean, -213]], 8, 0xfff3d8);
  marker(g, [[-15, -188], [15, -188]], 21, COLORS.ink);
  marker(g, [[-15, -188], [15, -188]], 13, COLORS.steel);
  marker(g, [[-14, -190], [2, -190]], 4, 0xffffff);
}

// A long sausage, its only arms are the drawn ones
const liver: Figure = {
  width: 440,
  body: (g) => {
    for (const side of [-1, 1]) {
      marker(g, [[side * 24, 120], [side * 27, 174]], 22, SUIT_DARK);
      g.fillStyle(COLORS.ink).fillEllipse(side * 34, 180, 42, 18);
    }
    marker(g, [[0, -122], [0, 88]], 120, SKIN_LINE);
    marker(g, [[0, -122], [0, 88]], 108, SKIN);
    // Straight, smooth sides
    g.fillStyle(SKIN_LINE).fillRect(-60, -122, 120, 210).fillStyle(SKIN).fillRect(-54, -122, 108, 210);
    // The printed jacket and trousers follow the round shape
    const neck = curve([-54, -58], [0, -40], [54, -58]);
    const hem = curve([54, 84], [0, 100], [-54, 84]);
    const round = Array.from({ length: 25 }, (_, i): Point => [Math.cos((Math.PI * i) / 24) * 54, 88 + Math.sin((Math.PI * i) / 24) * 54]);
    patch(g, [...neck, ...round], SUIT_DARK);
    patch(g, [...neck, ...hem], SUIT);
    for (const x of [-44, -30, -15, 15, 30, 44]) g.fillStyle(SUIT_LIGHT, 0.6).fillRect(x - 1, -44, 2, 134);
    marker(g, [[0, 98], [0, 138]], 3, COLORS.ink);
    marker(g, curve([-43, -132], [-40, -158], [-22, -166], 10), 7, SHINE);
    // Folds below the clip
    for (const lean of [-2, -1, 0, 1, 2]) marker(g, [[lean * 6, -176], [lean * 11, -160 + Math.abs(lean) * 2]], 3, SKIN_LINE);
  },
  face: [0, -74, 1],
  ownFace: sulk,
};

export const LIVER = {
  boss: { ...liver, top: clip } satisfies Figure,
  bald: liver,
  // It lies on the ground when it has come off
  clip: (g: G): void => {
    g.save();
    g.translateCanvas(0, 360);
    g.scaleCanvas(1.5, 1.5);
    clip(g);
    g.restore();
  },
};
