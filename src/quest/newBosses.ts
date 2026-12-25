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
const SUIT = 0x3b4457;

// A pen line through all points, thin at the ends and thick in the middle
function pen(g: G, points: Point[], width: number): void {
  const line = new Phaser.Curves.Spline(points.flat()).getPoints(28);
  for (let i = 1; i < line.length; i++) {
    const press = 0.45 + 0.55 * Math.sin((Math.PI * i) / line.length);
    marker(g, [[line[i - 1].x, line[i - 1].y], [line[i].x, line[i].y]], width * press, COLORS.ink);
  }
}

// The offended face from the photo: heavy lids, black brows, a huge pouting lip and a chin
function sulk(g: G, mood: Mood): void {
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
    g.fillStyle(COLORS.ink).fillEllipse(0, 34, 52, 40).fillStyle(COLORS.hp).fillEllipse(0, 43, 32, 16);
    return;
  }
  // The frown
  pen(g, [[-28, 11], [-3, -1], [24, 8]], 8);
  if (mood === 'tongue' || mood === 'silly') {
    marker(g, [[6, 46], [8, 66]], 27, COLORS.ink);
    marker(g, [[6, 46], [8, 65]], 18, COLORS.hp);
  }
  // The mouth, with the fold in its corner
  pen(g, [[-30, 34], [-2, 42], [20, 55], [33, 43], [36, 26]], 6);
  pen(g, [[9, 47], [19, 39], [29, 42]], 5);
  // The big lower lip and the chin
  if (mood !== 'tongue' && mood !== 'silly') pen(g, [[-39, 10], [-36, 36], [-21, 52], [2, 66], [19, 77], [31, 67], [37, 52]], 8);
  pen(g, [[-42, 46], [-34, 67], [-10, 72]], 5);
}

// The end of the skin looks out of a metal clip
function clip(g: G): void {
  for (const lean of [-13, -4, 5, 13]) marker(g, [[lean * 0.5, -190], [lean, -214]], 13, 0xc9a877);
  for (const lean of [-13, -4, 5, 13]) marker(g, [[lean * 0.5, -190], [lean, -213]], 8, 0xfff3d8);
  marker(g, [[-15, -188], [15, -188]], 21, COLORS.ink);
  marker(g, [[-15, -188], [15, -188]], 13, COLORS.steel);
  marker(g, [[-14, -190], [2, -190]], 4, 0xffffff);
}

// Tall and thin, with long legs
const liver: Figure = {
  width: 440,
  body: (g) => {
    for (const side of [-1, 1]) {
      marker(g, [[side * 21, 96], [side * 25, 172]], 34, COLORS.ink);
      marker(g, [[side * 21, 96], [side * 25, 172]], 22, SUIT);
      g.fillStyle(COLORS.ink).fillEllipse(side * 35, 183, 54, 20);
    }
    marker(g, [[0, -122], [0, 30]], 120, SKIN_LINE);
    marker(g, [[0, -122], [0, 30]], 108, SKIN);
    // Straight, smooth sides
    g.fillStyle(SKIN_LINE).fillRect(-60, -122, 120, 150).fillStyle(SKIN).fillRect(-54, -122, 108, 150);
    marker(g, curve([-43, -132], [-40, -158], [-22, -166], 10), 7, SHINE);
    // Folds below the clip
    for (const lean of [-2, -1, 0, 1, 2]) marker(g, [[lean * 6, -176], [lean * 11, -160 + Math.abs(lean) * 2]], 3, SKIN_LINE);
    // A very serious suit
    marker(g, [[0, 58], [0, 80]], 126, COLORS.ink);
    marker(g, [[0, 58], [0, 80]], 111, SUIT);
    g.fillStyle(SKIN).fillRect(-54, -10, 108, 14).fillEllipse(0, 4, 108, 24);
    g.fillStyle(0xffffff).fillTriangle(-30, 13, 30, 13, 0, 84);
    filled(g, [[-8, 17], [8, 17], [12, 62], [0, 76], [-12, 62]], 0x4f86c9, COLORS.ink, 5);
    for (const side of [-1, 1]) filled(g, [[side * 30, 9], [side * 50, 26], [side * 6, 86]], 0x2c3344, COLORS.ink, 5);
    // Arms crossed: not speaking to anybody
    for (const arm of [[[-57, 34], [-96, 84], [26, 80]], [[57, 34], [98, 92], [-26, 102]]] as Point[][]) {
      marker(g, arm, 33, COLORS.ink);
      marker(g, arm, 21, SUIT);
      const [x, y] = arm[2];
      g.fillStyle(SKIN_LINE).fillCircle(x, y, 16).fillStyle(SKIN).fillCircle(x, y, 10);
    }
  },
  face: [0, -78, 1],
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
