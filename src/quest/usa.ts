import { curve, drawSausageBody, marker, type G, type Point } from '../draw';
import { COLORS } from '../theme';
import { eyes, filled, NIGHT, plainBody, type Figure } from './figures';

// Burger town: cowboys, skyscrapers, popcorn trees and a very important hotdog

const RED = 0xe0524a;
const BLUE = 0x3a62b0;
const LEATHER = 0x9a6236;
const PATTY = 0x7d4a22;
const LETTUCE = 0x7dc05a;
const COPPER = 0x8fd0b8;
const COPPER_LINE = 0x4f917c;
const GOLD = 0xf7c81e;

const star = (g: G, x: number, y: number, r: number, color: number): void => {
  g.fillStyle(color);
  for (let i = 0; i < 5; i++) {
    const at = (turn: number, far: number): Point => [x + Math.sin(turn) * far, y - Math.cos(turn) * far];
    const angle = i * 1.2566;
    g.fillTriangle(...at(angle, r), ...at(angle + 2.2, r * 0.42), ...at(angle - 2.2, r * 0.42));
  }
};

function cowboyHat(g: G): void {
  filled(g, [[-46, -112], [-40, -172], [-8, -160], [6, -154], [22, -160], [52, -172], [58, -112]], LEATHER);
  const brim = curve([-104, -132], [6, -86], [116, -132], 24);
  marker(g, brim, 34, COLORS.ink);
  marker(g, brim, 19, LEATHER);
  marker(g, curve([-42, -124], [6, -112], [54, -124]), 10, RED);
  star(g, 6, -134, 15, GOLD);
}

function burger(g: G, w: number): void {
  const at = (x: number, y: number): Point => [x * w, y * w];
  marker(g, [at(-0.44, 0.3), at(0.44, 0.3)], w * 0.32, COLORS.bunLine);
  marker(g, [at(-0.44, 0.3), at(0.44, 0.3)], w * 0.22, COLORS.bun);
  marker(g, [at(-0.5, 0.12), at(0.5, 0.12)], w * 0.2, PATTY);
  for (let i = -3; i <= 3; i++) g.fillStyle(LETTUCE).fillCircle(...at(i * 0.17, 0), w * 0.11);
  g.fillStyle(GOLD).fillTriangle(...at(-0.4, 0.02), ...at(0.1, 0.02), ...at(-0.15, 0.22));
  g.fillStyle(COLORS.bunLine).fillEllipse(...at(0, -0.12), w * 1.24, w * 0.72).fillStyle(COLORS.bun).fillEllipse(...at(0, -0.13), w * 1.12, w * 0.6);
  g.fillStyle(LETTUCE).fillRect(-w * 0.56, w * 0.02, w * 1.12, w * 0.09);
  for (const [x, y] of [[-0.3, -0.18], [-0.08, -0.3], [0.16, -0.2], [0.34, -0.12], [-0.1, -0.1]]) g.fillStyle(0xfff3d6).fillEllipse(...at(x, y), w * 0.09, w * 0.05);
}

// His hair is made of mustard
function mustardHair(g: G, x: number, y: number): void {
  g.save();
  g.translateCanvas(x, y);
  const locks: Point[][] = [
    curve([-64, 14], [-86, -34], [-34, -46]),
    curve([70, 8], [64, -44], [-4, -52]),
    curve([66, -14], [10, -72], [-66, -34]),
    curve([62, -26], [0, -92], [-88, -30]),
    [...curve([58, -8], [-10, -52], [-84, -12]), [-104, -20]],
  ];
  for (const lock of locks) marker(g, lock, 40, 0xb97f10);
  for (const lock of locks) marker(g, lock, 27, GOLD);
  for (const lock of locks.slice(2)) marker(g, lock.map(([px, py]): Point => [px, py - 5]), 6, 0xffe98f);
  g.restore();
}

const bigdog: Figure = {
  width: 440,
  body: (g) => {
    for (const x of [-32, 34]) {
      marker(g, [[x, 130], [x, 176]], 36, NIGHT);
      g.fillStyle(COLORS.ink).fillEllipse(x + Math.sign(x) * 8, 184, 54, 22);
    }
    // The bun looks out on both sides
    for (const side of [-1, 1]) {
      const half = curve([side * 58, -98], [side * 100, -30], [side * 78, 60], 24);
      marker(g, half, 70, COLORS.bunLine);
      marker(g, half, 53, COLORS.bun);
    }
    plainBody(g, COLORS.sausage, 0xf9b98f, 6);
    // Suit, much too wide
    marker(g, [[0, 58], [0, 104]], 206, COLORS.ink);
    marker(g, [[0, 58], [0, 104]], 190, 0x34508f);
    g.fillStyle(0xffffff).fillTriangle(-46, -30, 46, -30, 0, 92);
    for (const side of [-1, 1]) {
      filled(g, [[side * 46, -34], [side * 74, 2], [side * 6, 98]], 0x27407a, COLORS.ink, 5);
      const sleeve = curve([side * 88, 22], [side * 158, 24], [side * 128, 84]);
      marker(g, sleeve, 46, COLORS.ink);
      marker(g, sleeve, 32, 0x34508f);
      g.fillStyle(COLORS.sausage).fillCircle(side * 124, 98, 20).fillStyle(0xf9b98f).fillCircle(side * 124, 98, 12);
      // Thumbs up
      marker(g, [[side * 120, 92], [side * 116, 66]], 13, COLORS.sausage);
    }
    // The longest tie in the world
    filled(g, [[-13, -22], [13, -22], [10, 0], [-10, 0]], RED, COLORS.ink, 5);
    filled(g, [[-9, 2], [9, 2], [25, 146], [0, 176], [-25, 146]], RED, COLORS.ink, 5);
    star(g, -52, 34, 13, GOLD);
  },
  face: [2, -56, 0.95],
};

export const USA = {
  sausages: {
    s: {
      width: 310,
      body: (g: G) => {
        drawSausageBody(g);
        filled(g, [[-56, 20], [56, 16], [2, 66]], RED);
        for (const [x, y] of [[-26, 28], [2, 30], [28, 27], [2, 48]]) g.fillStyle(0xffffff).fillCircle(x, y, 5);
        marker(g, [[-50, 98], [52, 98]], 14, LEATHER);
        g.fillStyle(GOLD).fillCircle(0, 98, 12);
      },
      top: cowboyHat,
    },
    // A cheerleader with one huge pompom
    m: {
      width: 310,
      holds: true,
      body: (g: G) => {
        plainBody(g);
        marker(g, [[-1, 66], [0, 80]], 148, COLORS.ink);
        marker(g, [[-1, 66], [0, 80]], 134, 0xffffff);
        star(g, 0, 60, 30, RED);
        filled(g, [[-66, 98], [66, 98], [98, 152], [-98, 152]], BLUE);
        for (const x of [-60, -20, 20, 60]) g.fillStyle(0xffffff).fillTriangle(x * 0.8, 102, x - 12, 148, x + 12, 148);
        for (const [r, color] of [[17, COLORS.ink], [12, RED]]) {
          for (let i = 0; i < 12; i++) g.fillStyle(color === RED && i % 2 ? 0xffffff : color).fillCircle(112 + Math.cos(i * 0.524) * 23, 60 + Math.sin(i * 0.524) * 23, r);
          g.fillStyle(color).fillCircle(112, 60, 21);
        }
      },
      face: [0, -32, 1],
      top: (g: G) => {
        // Blond ponytail with a ribbon
        marker(g, curve([52, -140], [128, -150], [112, -66]), 38, 0xc9962e);
        marker(g, curve([52, -140], [128, -150], [112, -66]), 25, 0xffe08a);
        g.fillStyle(0xc9962e).fillEllipse(2, -138, 146, 62).fillStyle(0xffe08a).fillEllipse(2, -140, 128, 46);
        for (const side of [-1, 1]) g.fillStyle(RED).fillTriangle(56, -148, 56 + side * 32, -170, 56 + side * 32, -132);
        g.fillStyle(0xffffff).fillCircle(56, -150, 9);
      },
    },
    // A rapper with a golden hotdog on his chain
    b: {
      width: 310,
      body: (g: G) => {
        plainBody(g, COLORS.sausage, COLORS.sausageFill, 14);
        marker(g, [[-2, 66], [0, 114]], 164, COLORS.ink);
        marker(g, [[-2, 66], [0, 114]], 150, 0x7a4fc0);
        marker(g, [[-70, 134], [70, 134]], 15, GOLD);
        const chain = curve([-58, 2], [0, 128], [58, 2], 16);
        marker(g, chain, 15, 0xb97f10);
        for (const [x, y] of chain) g.fillStyle(GOLD).fillCircle(x, y, 7);
        marker(g, [[-30, 84], [30, 84]], 48, 0xb97f10);
        marker(g, [[-30, 84], [30, 84]], 37, GOLD);
        marker(g, [[-36, 82], [36, 82]], 17, 0xd9534a);
        marker(g, [[-28, 80], [-14, 86], [0, 80], [14, 86], [28, 80]], 5, 0xffe98f);
      },
      face: [0, -34, 1],
      top: (g: G) => {
        // The cap sits sideways
        marker(g, [[46, -122], [112, -112]], 26, COLORS.ink);
        marker(g, [[46, -122], [112, -112]], 13, RED);
        g.fillStyle(COLORS.ink).fillEllipse(2, -136, 156, 78).fillStyle(BLUE).fillEllipse(2, -138, 138, 61);
        marker(g, [[-68, -118], [70, -118]], 14, RED);
        star(g, 2, -144, 20, 0xffffff);
      },
    },
  } satisfies Record<'s' | 'm' | 'b', Figure>,

  boss: { ...bigdog, top: (g: G) => mustardHair(g, 6, -132) } satisfies Figure,
  // Three hairs are left
  bald: { ...bigdog, top: (g: G) => { for (const lean of [-14, 4, 20]) marker(g, curve([lean / 2, -158], [lean, -180], [lean * 2, -186]), 7, 0xb97f10); } } satisfies Figure,
  hair: (g: G): void => mustardHair(g, 6, 50),

  // Popcorn grows in a striped bucket
  plant: (g: G): void => {
    filled(g, [[-62, 24], [62, 24], [42, 172], [-42, 172]], 0xffffff, 0xb8322d);
    for (const x of [-40, 0, 40]) filled(g, [[x - 10, 28], [x + 10, 28], [x * 0.7 + 7, 168], [x * 0.7 - 7, 168]], RED, RED, 1);
    const puffs = [[-66, 6, 34], [-24, 16, 36], [24, 16, 36], [66, 6, 34], [-86, -42, 38], [86, -42, 38], [-40, -44, 46], [40, -44, 46], [-60, -94, 38], [60, -94, 38], [0, -86, 48], [-22, -134, 34], [26, -132, 34]];
    g.fillStyle(0xc9962e);
    for (const [x, y, r] of puffs) g.fillCircle(x, y, r);
    g.fillStyle(0xfff6d8);
    for (const [x, y, r] of puffs) g.fillCircle(x, y, r - 7);
    for (const [x, y, r] of puffs) {
      g.fillStyle(0xffe38a).fillCircle(x + r * 0.2, y + r * 0.25, r * 0.38);
      marker(g, curve([x - r * 0.45, y - r * 0.05], [x - r * 0.2, y - r * 0.5], [x + r * 0.25, y - r * 0.4], 8), 5, 0xffffff);
    }
  },

  // A diner with a burger on its roof
  house: (g: G): void => {
    marker(g, [[0, -58], [0, -20]], 22, 0x8b979d);
    g.save();
    g.translateCanvas(0, -96);
    burger(g, 128);
    g.restore();
    g.fillStyle(0x8b979d).fillRect(-122, -14, 244, 188).fillStyle(0xeef3f5).fillRect(-112, -4, 224, 168);
    g.fillStyle(RED).fillRect(-122, -18, 244, 24).fillRect(-112, 118, 224, 14);
    for (let i = 0; i < 8; i++) g.fillStyle(i % 2 ? 0xffffff : RED).fillRect(-112 + i * 28, 6, 28, 22).fillCircle(-98 + i * 28, 28, 14);
    for (const x of [-72, 72]) g.fillStyle(0x8b979d).fillRoundedRect(x - 33, 48, 66, 58, 10).fillStyle(0xfff0b0).fillRoundedRect(x - 26, 55, 52, 44, 6);
    g.fillStyle(0x3a62b0).fillRoundedRect(-27, 56, 54, 118, 8).fillStyle(0xbfe3f5).fillRoundedRect(-18, 66, 36, 46, 5);
    g.fillStyle(GOLD).fillCircle(16, 126, 5);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) g.fillStyle((i + j) % 2 ? NIGHT : 0xffffff).fillRect(-112 + j * 28, 140 + i * 12, 28, 12);
    g.fillStyle(BLUE).fillRect(-27, 112, 54, 62).fillStyle(GOLD).fillCircle(16, 126, 5);
  },

  // Skyscrapers, and the famous statue. She holds up a hotdog.
  horizon: (g: G): void => {
    for (const [x, w, h, color] of [[-300, 62, 150, 0xa9bdd6], [-236, 54, 206, 0x93abc9], [-176, 66, 128, 0xb7c8dd], [-112, 56, 232, 0xa0b5d1], [-52, 58, 164, 0x93abc9], [2, 50, 112, 0xb7c8dd], [268, 60, 122, 0xa9bdd6], [318, 54, 178, 0x93abc9]]) {
      g.fillStyle(color).fillRect(x - w / 2, 150 - h, w, h);
      for (let wy = 166 - h; wy < 130; wy += 20) for (let wx = x - w / 2 + 10; wx < x + w / 2 - 8; wx += 14) g.fillStyle((wx * 7 + wy * 3) % 5 < 2 ? 0xfff0b0 : 0xdfe9f3).fillRect(wx, wy, 7, 10);
    }
    marker(g, [[-112, -82], [-112, -128]], 7, 0xa0b5d1);
    g.fillStyle(0x93abc9).fillTriangle(-262, -56, -210, -56, -236, -104);
    // The statue
    g.fillStyle(0xb9ad9c).fillRect(108, 96, 96, 54).fillStyle(0xd8cdbb).fillRect(116, 88, 80, 56);
    marker(g, curve([178, -8], [204, -38], [200, -82]), 21, COPPER_LINE);
    marker(g, curve([178, -8], [204, -38], [200, -82]), 12, COPPER);
    filled(g, [[132, -14], [180, -14], [196, 90], [116, 90]], COPPER, COPPER_LINE, 5);
    for (const x of [140, 156, 172]) marker(g, [[x, 14], [156 + (x - 156) * 1.5, 82]], 4, COPPER_LINE);
    marker(g, [[156, -20], [156, -46]], 46, COPPER_LINE);
    marker(g, [[156, -20], [156, -46]], 36, COPPER);
    for (let i = -3; i <= 3; i++) {
      const angle = i * 0.42;
      g.fillStyle(COPPER_LINE).fillTriangle(156 + Math.sin(angle) * 52, -58 - Math.cos(angle) * 40, 156 + Math.sin(angle - 0.2) * 22, -58 - Math.cos(angle - 0.2) * 14, 156 + Math.sin(angle + 0.2) * 22, -58 - Math.cos(angle + 0.2) * 14);
    }
    marker(g, [[134, -60], [178, -60]], 9, COPPER_LINE);
    for (const x of [148, 164]) g.fillStyle(NIGHT).fillCircle(x, -46, 3);
    marker(g, curve([148, -36], [156, -28], [164, -36], 8), 3, NIGHT);
    filled(g, [[120, 14], [140, 8], [146, 40], [126, 46]], 0xd3efe4, COPPER_LINE, 4);
    marker(g, [[200, -92], [200, -124]], 34, COLORS.bunLine);
    marker(g, [[200, -92], [200, -124]], 25, COLORS.bun);
    marker(g, [[200, -90], [200, -130]], 13, COLORS.sausage);
    marker(g, [[197, -94], [203, -102], [197, -110], [203, -118], [198, -126]], 4, GOLD);
  },

  // Somebody sits in the box of fries
  hiding: (g: G): void => {
    for (const [x, top, lean] of [[-74, -62, -10], [-50, -92, -5], [-26, -74, -4], [-2, -100, 2], [22, -80, 3], [46, -96, 6], [72, -64, 11]]) {
      marker(g, [[x + lean, top], [x, 20]], 27, 0xc9962e);
      marker(g, [[x + lean, top], [x, 20]], 17, 0xffe08a);
    }
    filled(g, [[-104, -16], [-52, 4], [52, 4], [104, -16], [80, 94], [-80, 94]], RED);
    g.fillStyle(NIGHT).fillEllipse(0, 38, 122, 48);
    eyes(g, 38);
    for (const x of [-26, 0, 26]) star(g, x, 78, 10, 0xffffff);
  },

  thing: (g: G): void => burger(g, 104),

  hydrant: (g: G): void => {
    marker(g, [[-22, 6], [22, 6]], 19, COLORS.ink);
    marker(g, [[-22, 6], [22, 6]], 11, GOLD);
    marker(g, [[0, -14], [0, 38]], 38, COLORS.ink);
    marker(g, [[0, -14], [0, 38]], 29, RED);
    marker(g, [[-20, 54], [20, 54]], 13, COLORS.ink);
    marker(g, [[-20, -16], [20, -16]], 11, COLORS.ink);
    g.fillStyle(GOLD).fillCircle(0, -38, 7).fillCircle(0, 8, 8);
  },

  taxi: (g: G): void => {
    filled(g, [[-30, -8], [-20, -32], [22, -32], [36, -8]], 0xbfe3f5, COLORS.ink, 6);
    marker(g, [[-46, 8], [48, 8]], 34, COLORS.ink);
    marker(g, [[-46, 8], [48, 8]], 25, GOLD);
    for (let i = 0; i < 9; i++) g.fillStyle(i % 2 ? COLORS.ink : 0xffffff).fillRect(-46 + i * 10.5, 6, 10.5, 7);
    marker(g, [[2, -30], [2, -10]], 5, COLORS.ink);
    g.fillStyle(COLORS.ink).fillRect(-12, -43, 28, 12).fillStyle(0xffffff).fillRect(-8, -40, 20, 6);
    for (const x of [-32, 34]) g.fillStyle(COLORS.ink).fillCircle(x, 26, 13).fillStyle(COLORS.steel).fillCircle(x, 26, 5);
  },
};
