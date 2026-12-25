import { curve, marker, type G, type Point } from '../draw';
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

const SKIN = 0xd9a58c;
const SKIN_LINE = 0x8f5a48;
const SUIT = 0x3b4457;
const GRAY = 0xc3c7cc;
const GRAY_LINE = 0x7f868e;

// Thin glasses, `y` is the middle of the lenses
function glasses(g: G, x: number, y: number): void {
  for (const side of [-1, 1]) {
    g.lineStyle(5, COLORS.ink).strokeRoundedRect(x + side * 21 - 17, y - 14, 34, 28, 10);
    marker(g, [[x + side * 38, y - 4], [x + side * 54, y - 8]], 5, COLORS.ink);
  }
  marker(g, curve([x - 5, y - 4], [x, y - 9], [x + 5, y - 4], 6), 5, COLORS.ink);
}

// Tall and thin, with long legs
const liver: Figure = {
  width: 440,
  body: (g) => {
    // The end of the skin is twisted and tied with a string
    for (const lean of [-15, 0, 15]) marker(g, [[0, -168], [lean, -200]], 18, SKIN_LINE);
    for (const lean of [-15, 0, 15]) marker(g, [[0, -168], [lean, -198]], 7, SKIN);
    for (const side of [-1, 1]) {
      marker(g, [[side * 20, 70], [side * 24, 172]], 34, COLORS.ink);
      marker(g, [[side * 20, 70], [side * 24, 172]], 22, SUIT);
      g.fillStyle(COLORS.ink).fillEllipse(side * 34, 183, 54, 20);
    }
    const spine = curve([0, -122], [-3, -60], [0, 0], 24);
    marker(g, spine, 116, SKIN_LINE);
    marker(g, spine, 96, SKIN);
    marker(g, [[-12, -178], [12, -178]], 10, 0xfff3d6);
    // A high forehead, the hair is only left at the sides
    for (const side of [-1, 1]) {
      const hair = curve([side * 36, -160], [side * 60, -140], [side * 56, -98], 12);
      marker(g, hair, 25, GRAY_LINE);
      marker(g, hair, 15, GRAY);
    }
    for (const lift of [0, 8]) marker(g, curve([-28, -158 - lift], [2, -172 - lift], [32, -158 - lift], 10), 4, GRAY_LINE);
    // A very serious suit
    marker(g, [[0, 24], [0, 62]], 124, COLORS.ink);
    marker(g, [[0, 24], [0, 62]], 109, SUIT);
    g.fillStyle(SKIN).fillEllipse(0, -36, 94, 34);
    g.fillStyle(0xffffff).fillTriangle(-29, -26, 29, -26, 0, 58);
    filled(g, [[-8, -18], [8, -18], [12, 38], [0, 52], [-12, 38]], 0x4f86c9, COLORS.ink, 5);
    for (const side of [-1, 1]) filled(g, [[side * 29, -30], [side * 48, -8], [side * 6, 60]], 0x2c3344, COLORS.ink, 5);
    // Arms crossed: not speaking to anybody
    for (const arm of [[[-56, 6], [-94, 62], [26, 56]], [[56, 6], [96, 70], [-26, 78]]] as Point[][]) {
      marker(g, arm, 33, COLORS.ink);
      marker(g, arm, 21, SUIT);
      const [x, y] = arm[2];
      g.fillStyle(SKIN_LINE).fillCircle(x, y, 16).fillStyle(SKIN).fillCircle(x, y, 10);
    }
  },
  face: [2, -64, 0.92],
  topIsFace: true,
  top: (g) => {
    // Red cheeks and a tear
    for (const side of [-1, 1]) g.fillStyle(0xf08a94).fillEllipse(side * 36, -74, 20, 17);
    g.fillStyle(0x4fa7d9).fillTriangle(29, -66, 41, -66, 35, -87).fillCircle(35, -62, 7).fillStyle(0xffffff).fillCircle(33, -64, 3);
  },
};

export const LIVER = {
  boss: { ...liver, top: (g: G) => { liver.top?.(g); glasses(g, 0, -99); } } satisfies Figure,
  bald: liver,
  glasses: (g: G): void => glasses(g, 0, 76),
};
