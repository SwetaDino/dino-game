import * as Phaser from 'phaser';
import { curve, drawSausageBody, drawXxlBody, marker, type G, type Point } from '../draw';
import { bake } from '../objects/islandArt';
import { COLORS } from '../theme';
import { FINLAND, FRANCE } from './franceFinland';
import { AUSTRALIA, ITALY } from './italyAustralia';
import { eyes, filled, NIGHT, oval, plainBody, shape, type Figure } from './figures';
import type { Boss } from './level';
import { SPAIN } from './spain';

// Everything for Japan, Russia and Germany, and the lists of all countries

export type Tour = 'japan' | 'russia' | 'germany' | 'italy' | 'australia';
// Places with their own houses, views and three kinds of sausages
export type Country = Tour | 'picnic' | 'ice' | 'beach';
export type Kind = 's' | 'm' | 'b';

const FELT = 0x3f7a4a;
const WOOD = 0x9a6a3c;

// ---- Japan

const ninja: Figure = {
  width: 310,
  body: (g) => {
    // Two chopsticks instead of swords
    for (const side of [-1, 1]) {
      marker(g, [[side * -52, 60], [side * 96, -150]], 19, COLORS.ink);
      marker(g, [[side * -52, 60], [side * 96, -150]], 9, COLORS.hpSoft);
    }
    drawSausageBody(g);
    marker(g, [[-60, 56], [56, 56]], 27, NIGHT);
    marker(g, [[22, 58], [34, 96]], 15, NIGHT);
    marker(g, [[22, 58], [54, 90]], 15, NIGHT);
  },
  top: (g) => {
    g.fillStyle(NIGHT).fillEllipse(6, -116, 146, 92);
    marker(g, [[-68, -82], [76, -82]], 25, 0x7a63c9);
    // The knot of the headband flutters
    marker(g, curve([74, -82], [104, -104], [126, -86]), 15, 0x7a63c9);
    marker(g, curve([74, -82], [108, -74], [118, -54]), 15, 0x7a63c9);
    g.fillStyle(COLORS.mustard).fillCircle(4, -82, 11);
  },
};

const sumo: Figure = {
  width: 440,
  body: (g) => {
    drawXxlBody(g);
    // His belt
    marker(g, curve([-92, 96], [0, 126], [92, 96]), 44, COLORS.ink);
    marker(g, curve([-92, 96], [0, 126], [92, 96]), 29, 0x4f78d6);
    for (const x of [-46, -16, 16, 46]) marker(g, [[x, 116], [x, 150]], 11, 0x4f78d6);
  },
  face: [0, 30, 1.3],
};

const wig = (g: G, x: number, y: number): void => {
  g.fillStyle(NIGHT).fillEllipse(x, y, 164, 74).fillEllipse(x, y - 48, 34, 44).fillEllipse(x + 8, y - 68, 74, 34);
  marker(g, [[x - 15, y - 42], [x + 15, y - 42]], 9, COLORS.mustard);
};

function sakura(g: G): void {
  marker(g, curve([14, 172], [-26, 90], [6, 20]), 34, 0x7b5346);
  marker(g, curve([-4, 70], [40, 40], [66, 0]), 20, 0x7b5346);
  const crown = [[-74, -14, 60], [70, -22, 62], [0, -96, 78], [0, -4, 70]];
  g.fillStyle(0xd9799c);
  for (const [x, y, r] of crown) g.fillCircle(x, y, r);
  g.fillStyle(0xf9bfd2);
  for (const [x, y, r] of crown) g.fillCircle(x, y, r - 8);
  for (const [x, y] of [[-76, -30], [-24, -118], [38, -92], [76, -36], [-34, 8], [30, 20], [2, -52]]) {
    g.fillStyle(0xffffff);
    for (let i = 0; i < 5; i++) g.fillCircle(x + Math.sin(i * 1.257) * 9, y - Math.cos(i * 1.257) * 9, 7);
    g.fillStyle(0xe8628f).fillCircle(x, y, 5);
  }
}

// A small tea house with a curved roof
function teaHouse(g: G): void {
  g.fillStyle(0x7b4a3a).fillRect(-112, 20, 224, 152).fillStyle(0xfff6e2).fillRect(-101, 30, 202, 134);
  for (const x of [-60, 60]) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillStyle(0xffffff).fillRect(x - 34 + i * 23, 44 + j * 34, 21, 31).lineStyle(3, 0x7b4a3a).strokeRect(x - 34 + i * 23, 44 + j * 34, 22, 32);
  }
  g.fillStyle(0x7b4a3a).fillRect(-18, 60, 36, 104);
  filled(g, [[-150, 30], [-128, 8], [-70, -44], [70, -44], [128, 8], [150, 30]], 0x5c6f9c, NIGHT);
  filled(g, [[-92, -42], [-74, -62], [-34, -102], [34, -102], [74, -62], [92, -42]], 0x5c6f9c, NIGHT);
  for (const side of [-1, 1]) {
    marker(g, [[side * 128, 32], [side * 128, 52]], 5, NIGHT);
    oval(g, side * 128, 74, 28, 34, 0xffb35c, NIGHT, 4);
  }
}

// ---- Russia

function ushanka(g: G): void {
  for (const x of [-68, 78]) {
    marker(g, [[x, -96], [x + (x < 0 ? -4 : 4), -34]], 44, 0x5f4632);
    marker(g, [[x, -96], [x + (x < 0 ? -4 : 4), -34]], 30, 0xa07c5c);
  }
  oval(g, 5, -126, 134, 78, 0x7f6047, 0x5f4632);
  marker(g, [[-54, -100], [64, -100]], 42, 0x5f4632);
  marker(g, [[-54, -100], [64, -100]], 28, 0xa07c5c);
  // A daisy instead of a badge
  g.fillStyle(0xffffff);
  for (let i = 0; i < 6; i++) g.fillCircle(5 + Math.cos(i * 1.047) * 11, -102 + Math.sin(i * 1.047) * 11, 8);
  g.fillStyle(COLORS.mustard).fillCircle(5, -102, 7);
}

// The old quality mark with "GOST" in it, the standard that every real doctor's sausage has to meet
function drawQualityMark(g: G, x: number, y: number, size: number): void {
  const at = (points: Point[]): Point[] => points.map(([px, py]) => [x + px * size, y + py * size]);
  const fill = (points: Point[]): void => {
    g.fillStyle(COLORS.hp).fillPoints(at(points).map(([px, py]) => new Phaser.Math.Vector2(px, py)), true);
  };
  // A pentagon with round sides
  const corners: Point[] = [[0, -124], [125, -36], [78, 112], [-78, 112], [-125, -36]];
  const frame = corners.flatMap(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % 5];
    return curve([ax, ay], [((ax + bx) / 2) * 1.13, ((ay + by) / 2) * 1.13], [bx, by], 10);
  });
  marker(g, at(frame), 12 * size, COLORS.hp);
  const ring = (cx: number, from: number, to: number): Point[] => Array.from({ length: 17 }, (_, k): Point => {
    const angle = from + ((to - from) * k) / 16;
    return [cx + Math.cos(angle) * 15, -62 + Math.sin(angle) * 20];
  });
  const letters: Point[][] = [[[-66, -42], [-66, -82], [-42, -82]], ring(-19, 0, Math.PI * 2), ring(24, 0.8, 5.5), [[46, -82], [76, -82]], [[61, -82], [61, -42]]];
  for (const letter of letters) marker(g, at(letter), 9.5 * size, COLORS.hp);
  fill([...curve([-104, -26], [0, 0], [104, -26], 12), [0, 20]]);
  fill([[0, 18], [76, 106], [0, 60], [-76, 106]]);
}

// "Doctor's sausage" is a real sausage in Russia: thick and pale pink
const doctor = (mirror: boolean): Figure => ({
  width: 310,
  height: 480,
  body: (g) => {
    plainBody(g, 0xd9628e, 0xf9ccd6, 26);
    // The white coat
    marker(g, [[-3, 52], [0, 104]], 172, 0x8fa3b5);
    marker(g, [[-3, 52], [0, 104]], 158, 0xffffff);
    g.fillStyle(0xf9ccd6).fillTriangle(-28, -22, 24, -22, -2, 40);
    marker(g, [[-30, -24], [-2, 42]], 6, 0x8fa3b5);
    marker(g, [[26, -24], [-2, 42]], 6, 0x8fa3b5);
    marker(g, [[-2, 42], [0, 178]], 5, 0x8fa3b5);
    for (const y of [70, 104, 138]) g.fillStyle(0x4fb3e8).fillCircle(12, y, 6);
    marker(g, [[-54, 100], [-26, 100]], 6, 0x8fa3b5);
    // Stethoscope
    marker(g, curve([-46, 6], [-20, 92], [38, 70]), 9, NIGHT);
    marker(g, curve([42, 6], [48, 40], [38, 70]), 9, NIGHT);
    g.fillStyle(NIGHT).fillCircle(38, 80, 17).fillStyle(COLORS.steel).fillCircle(38, 80, 10);
  },
  face: [2, -28, 1],
  top: (g) => {
    if (mirror) {
      marker(g, curve([-76, -112], [2, -134], [80, -112]), 17, NIGHT);
      g.fillStyle(NIGHT).fillCircle(4, -138, 34).fillStyle(0xdff1fa).fillCircle(4, -138, 25).fillStyle(NIGHT).fillCircle(4, -138, 6);
      return;
    }
    filled(g, [[-64, -114], [-76, -230], [82, -230], [70, -114]], 0xffffff, 0x8fa3b5);
    drawQualityMark(g, 3, -171, 0.42);
  },
});

const matryoshka: Figure = {
  width: 440,
  body: (g) => {
    marker(g, [[-40, 150], [-42, 184]], 22, COLORS.sausage);
    marker(g, [[40, 150], [42, 184]], 22, COLORS.sausage);
    oval(g, 0, 64, 250, 220, 0x4fa7c9);
    oval(g, 0, -92, 196, 190, COLORS.mustard);
    // The seam where she opens
    marker(g, curve([-122, 52], [0, 76], [122, 52]), 9, COLORS.ink);
    g.fillStyle(0xffffff).fillEllipse(0, 118, 136, 92);
    for (const [x, y, r] of [[0, 112, 15], [-36, 122, 11], [36, 122, 11]]) {
      g.fillStyle(0xe8628f);
      for (let i = 0; i < 6; i++) g.fillCircle(x + Math.cos(i * 1.047) * r, y + Math.sin(i * 1.047) * r, r * 0.6);
      g.fillStyle(COLORS.mustard).fillCircle(x, y, r * 0.6);
    }
    for (const [x, y] of [[-76, -130], [76, -130], [-88, -78], [88, -78], [-40, -168], [40, -168], [0, -180]]) g.fillStyle(0xe8628f).fillCircle(x, y, 9);
    oval(g, 0, -84, 138, 128, COLORS.sausageFill, COLORS.sausage, 7);
    // The knot of her scarf
    g.fillStyle(COLORS.ink).fillTriangle(0, 2, -58, -14, -46, 38).fillTriangle(0, 2, 58, -14, 46, 38);
    g.fillStyle(COLORS.mustard).fillTriangle(-6, 2, -48, -5, -40, 27).fillTriangle(6, 2, 48, -5, 40, 27);
    for (const x of [-46, 46]) g.fillStyle(0xf59ac0).fillCircle(x, -66, 13);
  },
  face: [2, -48, 0.9],
};

function birch(g: G): void {
  const trunk = curve([-6, -110], [10, 40], [0, 174], 20);
  marker(g, trunk, 36, 0x8e8a86);
  marker(g, trunk, 25, 0xfbf8f2);
  for (const [i, side] of [[8, -1], [10, 1], [12, -1], [14, 1], [16, -1], [18, 1]]) marker(g, [[trunk[i][0] + side * 11, trunk[i][1]], [trunk[i][0] + side * 1, trunk[i][1] + 2]], 7, COLORS.ink);
  const crown = [[-46, -60, 54], [50, -72, 56], [-4, -128, 58], [2, -30, 52]];
  g.fillStyle(0x7fae3e);
  for (const [x, y, r] of crown) g.fillCircle(x, y, r);
  g.fillStyle(0xb5d968);
  for (const [x, y, r] of crown) g.fillCircle(x, y, r - 8);
  // Hanging twigs
  for (const [x, y] of [[-84, -40], [-58, -14], [60, -22], [90, -50]]) marker(g, curve([x, y], [x - 4, y + 34], [x + 2, y + 62]), 13, 0x9cc650);
  g.fillStyle(0xe0f0a8);
  for (const [x, y, r] of [[-54, -80, 18], [8, -148, 22], [58, -92, 17]]) g.fillCircle(x, y, r);
}

// A log house with carved windows
function izba(g: G): void {
  g.fillStyle(0x7d5230).fillRect(-116, 14, 232, 160);
  for (let i = 0; i < 6; i++) {
    marker(g, [[-112, 30 + i * 26], [112, 30 + i * 26]], 24, 0x7d5230);
    marker(g, [[-112, 30 + i * 26], [112, 30 + i * 26]], 17, 0xd39a5a);
    for (const x of [-112, 112]) g.fillStyle(0xf0c98d).fillCircle(x, 30 + i * 26, 9);
  }
  filled(g, [[-146, 26], [0, -112], [146, 26]], 0x6fa06a, 0x3d6b45);
  marker(g, [[-136, 24], [0, -104], [136, 24]], 9, 0xffffff);
  for (let i = -4; i <= 4; i++) g.fillStyle(0xffffff).fillCircle(i * 28, 24, 8);
  for (const x of [-56, 56]) {
    g.fillStyle(0x4f86c9).fillRect(x - 36, 48, 72, 78).fillTriangle(x - 40, 50, x + 40, 50, x, 26);
    g.fillStyle(0xfff0b0).fillRect(x - 22, 60, 44, 54);
    marker(g, [[x, 60], [x, 114]], 5, 0xffffff);
    marker(g, [[x - 22, 84], [x + 22, 84]], 5, 0xffffff);
    g.fillStyle(0xffffff).fillCircle(x, 42, 5);
  }
}

// ---- Germany

const seppel = (g: G, feather: number): void => {
  filled(g, [[-46, -124], [-34, -178], [40, -184], [58, -124]], FELT);
  marker(g, [[-74, -118], [86, -118]], 27, COLORS.ink);
  marker(g, [[-74, -118], [86, -118]], 14, FELT);
  marker(g, [[-40, -138], [52, -138]], 10, COLORS.mustard);
  marker(g, curve([46, -138], [82, -160], [84, -192]), 15, COLORS.ink);
  marker(g, curve([46, -138], [82, -160], [84, -192]), 7, feather);
};

// Checked shirt, leather trousers and braces
function lederhosen(g: G, checks: number): void {
  marker(g, [[-3, 66], [0, 100]], 134, COLORS.ink);
  marker(g, [[-3, 66], [0, 100]], 120, 0xffffff);
  for (const y of [28, 48, 68]) marker(g, [[y < 40 ? -40 : -54, y], [y < 40 ? 36 : 52, y]], 6, checks);
  for (const x of [-38, -13, 12, 37]) marker(g, [[x, Math.abs(x) > 20 ? 26 : 14], [x, 84]], 6, checks);
  g.fillStyle(COLORS.ink).fillRoundedRect(-72, 78, 144, 96, { tl: 6, tr: 6, bl: 54, br: 54 });
  g.fillStyle(WOOD).fillRoundedRect(-64, 86, 128, 80, { tl: 2, tr: 2, bl: 47, br: 47 });
  // The flap with two buttons
  marker(g, curve([-32, 92], [0, 142], [32, 92]), 5, 0x6b4428);
  for (const side of [-1, 1]) {
    marker(g, [[side * 38, 92], [side * 44, 18]], 17, COLORS.ink);
    marker(g, [[side * 38, 92], [side * 44, 18]], 8, FELT);
    g.fillStyle(COLORS.mustard).fillCircle(side * 38, 94, 7);
  }
  marker(g, [[-40, 54], [40, 54]], 21, COLORS.ink);
  marker(g, [[-40, 54], [40, 54]], 12, FELT);
  g.fillStyle(0xffffff);
  for (let i = 0; i < 6; i++) g.fillCircle(Math.cos(i * 1.047) * 8, 54 + Math.sin(i * 1.047) * 8, 5);
  g.fillStyle(COLORS.mustard).fillCircle(0, 54, 5);
}

const heart = (g: G, x: number, y: number, r: number, color: number): void => {
  g.fillStyle(color).fillCircle(x - r * 0.9, y, r).fillCircle(x + r * 0.9, y, r).fillTriangle(x - r * 1.8, y + r * 0.42, x + r * 1.8, y + r * 0.42, x, y + r * 2.3);
};

// Dressed up for the big folk festival
const GERMAN: Record<Kind, Figure> = {
  // Bratwurst from the grill in leather trousers
  s: {
    width: 310,
    body: (g) => {
      plainBody(g, 0x8f5427, 0xdf9f60);
      lederhosen(g, COLORS.hp);
    },
    face: [0, -30, 1],
    top: (g) => seppel(g, 0xffffff),
  },
  // The white one from Bavaria in a dirndl, with plaits and a pretzel
  m: {
    width: 310,
    body: (g) => {
      for (const side of [-1, 1]) for (const y of [-52, -26, 0]) oval(g, side * 82, y, 25, 26, 0xf2c14e, COLORS.ink, 5);
      plainBody(g, 0x9aa0a0, 0xf8f5ea, 14);
      for (const side of [-1, 1]) oval(g, side * 70, 20, 44, 38, 0xffffff, COLORS.ink, 6);
      filled(g, [[-68, 14], [68, 14], [64, 80], [-64, 80]], 0xc23a5a);
      filled(g, [[-66, 78], [66, 78], [116, 174], [-116, 174]], 0x4f86c9);
      filled(g, [[-34, 80], [34, 80], [54, 167], [-54, 167]], 0xffd3df, COLORS.ink, 6);
      for (const [x, y] of [[-90, 158], [90, 158], [-76, 126], [76, 126]]) g.fillStyle(0xffffff).fillCircle(x, y, 6);
      g.save();
      g.translateCanvas(0, 48);
      g.scaleCanvas(0.52, 0.52);
      pretzel(g);
      g.restore();
    },
    face: [0, -34, 1],
    top: (g) => {
      // A wreath of flowers
      marker(g, curve([-66, -106], [2, -136], [74, -106]), 19, FELT);
      [[-62, -108], [-32, -120], [2, -124], [38, -120], [70, -108]].forEach(([x, y], i) => {
        g.fillStyle([0xffffff, 0xe8628f, COLORS.mustard][i % 3]);
        for (let petal = 0; petal < 5; petal++) g.fillCircle(x + Math.cos(petal * 1.257) * 10, y + Math.sin(petal * 1.257) * 10, 8);
        g.fillStyle(i % 3 === 2 ? 0xffffff : COLORS.mustard).fillCircle(x, y, 6);
      });
    },
  },
  // Currywurst: sauce like a hairdo, a little fork and a gingerbread heart
  b: {
    width: 310,
    holds: true,
    body: (g) => {
      plainBody(g, 0x8f5427, 0xc98048, 12);
      lederhosen(g, 0x4f86c9);
      marker(g, curve([-52, 14], [-30, 70], [0, 84]), 7, COLORS.hp);
      marker(g, curve([52, 14], [30, 70], [0, 84]), 7, COLORS.hp);
      heart(g, 0, 88, 25, COLORS.ink);
      heart(g, 0, 88, 20, 0xb0692f);
      heart(g, 0, 90, 14, 0xffffff);
      heart(g, 0, 91, 10, 0xe8628f);
      marker(g, [[116, 70], [126, -30]], 13, COLORS.ink);
      marker(g, [[116, 70], [126, -30]], 6, COLORS.bun);
      for (const x of [114, 128, 142]) marker(g, [[126, -34], [x, -66]], 7, COLORS.bun);
    },
    face: [0, -30, 1],
    top: (g) => {
      g.fillStyle(0xd98a14).fillEllipse(4, -132, 150, 70);
      for (const [x, y] of [[-58, -98], [-20, -92], [24, -90], [62, -100]]) marker(g, [[x, -126], [x, y]], 30, 0xd98a14);
      g.fillStyle(0xf5b52e).fillEllipse(4, -136, 128, 50);
      for (const [x, y] of [[-34, -138], [-8, -148], [22, -132], [44, -144], [4, -126]]) g.fillStyle(0xb8661a).fillCircle(x, y, 5);
    },
  },
};

const grayHat = (g: G, x: number, y: number): void => {
  g.save();
  g.translateCanvas(x, y);
  g.scaleCanvas(1.18, 1.18);
  seppel(g, 0x8fd0ea);
  g.restore();
};

// The most important sausage in the office
const mayor: Figure = {
  width: 440,
  body: (g) => {
    plainBody(g, 0x8f5427, 0xe5ab6d, 24);
    // Leather trousers with braces
    marker(g, [[-2, 104], [0, 112]], 166, COLORS.ink);
    marker(g, [[-2, 104], [0, 112]], 150, WOOD);
    g.fillStyle(0xe5ab6d).fillRect(-72, 16, 144, 52);
    marker(g, [[-72, 70], [72, 70]], 9, COLORS.ink);
    for (const x of [-42, 42]) marker(g, [[x, 72], [x * 1.1, 4]], 15, WOOD);
    marker(g, [[-42, 38], [42, 38]], 13, WOOD);
    g.fillStyle(0xffffff).fillCircle(0, 38, 13).fillStyle(0x4f86c9).fillCircle(0, 38, 7);
    // His clipboard with a form
    g.fillStyle(COLORS.ink).fillRoundedRect(82, 34, 84, 104, 8).fillStyle(COLORS.bun).fillRoundedRect(90, 42, 68, 88, 5).fillStyle(0xffffff).fillRect(97, 56, 54, 68);
    for (const y of [70, 84, 98, 112]) marker(g, [[104, y], [142, y]], 4, 0x8fa3b5);
  },
  face: [0, -30, 1.05],
  topIsFace: true,
  top: (g) => {
    for (const side of [-1, 1]) {
      marker(g, [...curve([0, -34], [side * 30, -50], [side * 52, -30]), [side * 66, -46]], 20, 0x5c3a1e);
    }
  },
};

function fir(g: G): void {
  marker(g, [[0, 110], [0, 172]], 34, 0x8a5a30);
  for (const [y, half] of [[134, 118], [60, 98], [-16, 74]]) {
    g.fillStyle(0x2f6b45).fillTriangle(-half, y, half, y, 0, y - 156);
    g.fillStyle(0x5a9e68).fillTriangle(-half + 14, y - 8, half - 14, y - 8, 0, y - 136);
    g.fillStyle(0x86c184).fillTriangle(-half * 0.5, y - 52, -half * 0.1, y - 52, -4, y - 112);
  }
}

// A half-timbered house with flowers and a white and blue flag
function timbered(g: G): void {
  g.fillStyle(0x6b4428).fillRect(-108, 4, 216, 170).fillStyle(0xfdf4df).fillRect(-98, 14, 196, 150);
  for (const beam of [[[-104, 84], [104, 84]], [[-36, 10], [-36, 168]], [[36, 10], [36, 168]], [[-98, 160], [-40, 90]], [[98, 160], [40, 90]]] as Point[][]) marker(g, beam, 11, 0x6b4428);
  filled(g, [[-140, 16], [0, -122], [140, 16]], 0xc9684a, 0x7d3a2a);
  g.fillStyle(0xfdf4df).fillTriangle(-58, 0, 58, 0, 0, -62);
  marker(g, [[0, -58], [0, 0]], 9, 0x6b4428);
  for (const x of [-68, 68]) {
    g.fillStyle(0x6b4428).fillRect(x - 21, 28, 42, 46).fillStyle(0xbfe3f5).fillRect(x - 14, 34, 28, 34);
    for (let i = 0; i < 4; i++) g.fillStyle([0xe8628f, 0xffffff][i % 2]).fillCircle(x - 18 + i * 12, 80, 8);
  }
  g.fillStyle(0x4f7a4a).fillRoundedRect(-22, 100, 44, 70, 12).fillStyle(COLORS.mustard).fillCircle(12, 138, 4);
  marker(g, [[0, -122], [0, -182]], 7, 0x6b4428);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillStyle((i + j) % 2 ? 0xffffff : 0x5aa9e6).fillRect(4 + i * 16, -180 + j * 13, 16, 13);
}

// ---- Collected for the levels

export const COUNTRY_SAUSAGES: Record<Country, Record<Kind, Figure>> = {
  picnic: FRANCE.sausages,
  ice: FINLAND.sausages,
  beach: SPAIN.sausages,
  japan: { s: ninja, m: ninja, b: ninja },
  russia: { s: { width: 310, body: drawSausageBody, top: ushanka }, m: doctor(false), b: doctor(true) },
  germany: GERMAN,
  italy: ITALY.sausages,
  australia: AUSTRALIA.sausages,
};

export const TOUR_BOSSES: Record<Extract<Boss, 'sumo' | 'matryoshka' | 'mayor' | 'mama' | 'kangaroo'>, Figure> = {
  sumo: { ...sumo, top: (g) => wig(g, 6, -138) },
  matryoshka,
  mayor: { ...mayor, body: (g) => { mayor.body(g); grayHat(g, 0, -14); } },
  mama: ITALY.boss,
  kangaroo: AUSTRALIA.boss,
};
export const TOUR_BALD: Partial<Record<Boss, Figure>> = { sumo, mayor, mama: ITALY.bald };
export const TOUR_HATS: Partial<Record<Boss, (g: G) => void>> = { sumo: (g) => wig(g, 0, 50), mayor: (g) => grayHat(g, 0, 215), mama: ITALY.hat };

export const TOUR_PLANTS: Record<Tour, (g: G) => void> = { japan: sakura, russia: birch, germany: fir, italy: ITALY.plant, australia: AUSTRALIA.plant };
const HOUSES: Record<Country, (g: G) => void> = { picnic: FRANCE.house, ice: FINLAND.house, beach: SPAIN.house, japan: teaHouse, russia: izba, germany: timbered, italy: ITALY.house, australia: AUSTRALIA.house };

function pretzel(g: G): void {
  const dough: Point[] = [...curve([-38, 40], [20, 10], [48, -22]), ...curve([48, -22], [46, -62], [4, -34]), ...curve([4, -34], [-46, -62], [-48, -22]), ...curve([-48, -22], [-20, 10], [38, 40])];
  marker(g, dough, 30, COLORS.ink);
  marker(g, dough, 18, 0xc07a34);
  for (const [x, y] of [[-44, -30], [-26, -48], [26, -48], [44, -30], [0, 14], [-24, 32], [24, 32]]) g.fillStyle(0xffffff).fillCircle(x, y, 4);
}

export const TOUR_THINGS: Record<Tour, (g: G) => void> = {
  // A rice ball with a sleepy face
  japan: (g) => {
    marker(g, [[0, -32], [38, 32], [-38, 32], [0, -32]], 58, COLORS.ink);
    marker(g, [[0, -32], [38, 32], [-38, 32], [0, -32]], 42, 0xffffff);
    g.fillStyle(0xffffff).fillTriangle(0, -36, 40, 34, -40, 34);
    g.fillStyle(NIGHT).fillRoundedRect(-22, 22, 44, 32, 5);
    for (const x of [-16, 16]) marker(g, curve([x - 7, -4], [x, 3], [x + 7, -4]), 5, COLORS.ink);
    for (const x of [-27, 27]) g.fillStyle(0xf9bfd2).fillCircle(x, 8, 6);
  },
  // A samovar for tea
  russia: (g) => {
    for (const side of [-1, 1]) marker(g, curve([side * 34, -20], [side * 66, -14], [side * 40, 14]), 10, COLORS.ink);
    marker(g, [[-20, 56], [20, 56]], 24, COLORS.ink);
    marker(g, [[-20, 56], [20, 56]], 11, 0xd99a1c);
    oval(g, 0, 4, 72, 82, COLORS.mustard, COLORS.ink, 8);
    marker(g, [[-20, -46], [20, -46]], 20, COLORS.ink);
    marker(g, [[-20, -46], [20, -46]], 9, 0xd99a1c);
    oval(g, 0, -60, 24, 14, 0x4fa7c9, COLORS.ink, 6);
    g.fillStyle(0xfff3b0).fillEllipse(-18, -8, 12, 38);
    marker(g, [[0, 26], [0, 40]], 14, COLORS.ink);
    g.fillStyle(0x4fa7c9).fillCircle(0, 24, 5);
  },
  germany: (g) => {
    g.save();
    g.scaleCanvas(1.08, 1.08);
    pretzel(g);
    g.restore();
  },
  italy: ITALY.thing,
  australia: AUSTRALIA.thing,
};

// Nobody hides in a bush here: there are giant sushi rolls, cabbages and picnic baskets
const HIDING: Record<Country, (g: G) => void> = {
  picnic: FRANCE.hiding,
  ice: FINLAND.hiding,
  beach: SPAIN.hiding,
  japan: (g) => {
    g.fillStyle(NIGHT).fillEllipse(0, 72, 220, 70).fillRect(-110, -38, 220, 110);
    g.fillStyle(NIGHT).fillEllipse(0, -38, 220, 92).fillStyle(0xffffff).fillEllipse(0, -40, 198, 74);
    g.fillStyle(0xf28b5c).fillEllipse(-12, -42, 74, 32).fillStyle(0x8fca7c).fillEllipse(34, -36, 44, 22);
    eyes(g, 38);
  },
  russia: (g) => {
    oval(g, 0, 20, 216, 166, 0xb5d968, 0x5f8f3a);
    for (const side of [-1, 1]) {
      marker(g, curve([0, 96], [side * 70, 60], [side * 84, -14]), 8, 0x7fae3e);
      marker(g, curve([0, 96], [side * 34, 20], [side * 22, -52]), 8, 0x7fae3e);
      marker(g, [[side * 58, 58], [side * 88, 50]], 6, 0x7fae3e);
    }
    g.fillStyle(0xe0f0a8).fillEllipse(0, 24, 116, 58);
    eyes(g, 24);
  },
  // A basket full of pretzels with a blue and white cloth
  germany: (g) => {
    for (const [x, y, turn] of [[-70, -50, -0.35], [70, -50, 0.35], [0, -66, 0]]) {
      g.save();
      g.translateCanvas(x, y);
      g.rotateCanvas(turn);
      g.scaleCanvas(0.78, 0.78);
      pretzel(g);
      g.restore();
    }
    g.fillStyle(NIGHT).fillRoundedRect(-96, -38, 192, 60, 20);
    eyes(g, -10);
    filled(g, [[-116, 14], [116, 14], [92, 94], [-92, 94]], 0xf0cd8a, 0x9c6a34);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * (29 - row * 2) + (row % 2 ? 0 : 7);
        marker(g, [[x - 8, 40 + row * 20], [x + 8, 40 + row * 20]], 9, i % 2 === row % 2 ? 0xd9a856 : 0xf9e2b0);
      }
    }
    // Lozenges like on the flag of Bavaria
    for (let i = 0; i < 9; i++) {
      const x = -104 + i * 26;
      g.fillStyle(0xffffff).fillRect(x - 13, 10, 26, 18).fillTriangle(x - 13, 27, x + 13, 27, x, 42);
      g.fillStyle(0x4f86c9).fillTriangle(x - 9, 19, x + 9, 19, x, 9).fillTriangle(x - 9, 19, x + 9, 19, x, 29);
    }
    marker(g, [[-116, 10], [116, 10]], 7, 0x4f86c9);
  },
  italy: ITALY.hiding,
  australia: AUSTRALIA.hiding,
};

// Seen far away behind the trees
const HORIZONS: Record<Country, (g: G) => void> = {
  picnic: FRANCE.horizon,
  ice: FINLAND.horizon,
  beach: SPAIN.horizon,
  // The holy mountain
  japan: (g) => {
    g.fillStyle(0x9db6e0).fillPoints(shape([...curve([-330, 150], [-110, 90], [-52, -120]), [52, -120], ...curve([52, -120], [110, 90], [330, 150])]), true);
    g.fillStyle(0xffffff).fillPoints(shape([[-52, -120], [52, -120], [84, -34], [52, -58], [26, -22], [0, -56], [-28, -20], [-54, -56], [-84, -34]]), true);
  },
  // A colourful palace out of a fairy tale
  russia: (g) => {
    for (const [x, h, w, color] of [[-150, 60, 62, 0x7ac4e0], [150, 60, 62, 0x9bd08a], [-76, 10, 70, 0xf59ac0], [76, 10, 70, 0xf7d44a], [0, -50, 84, 0x9b8fe0]]) {
      g.fillStyle(0xfbeedb).fillRect(x - w / 2, h, w, 160 - h).fillStyle(0xe3c9a8).fillRect(x - w / 2, h, w, 9);
      g.fillStyle(0x9c7f66).fillRoundedRect(x - 8, h + 28, 16, 28, 8);
      const dome = [...curve([x, h - w * 1.3], [x - w * 0.12, h - w * 0.75], [x - w * 0.5, h - w * 0.5], 10), ...curve([x - w * 0.62, h - w * 0.3], [x - w * 0.6, h], [x - w * 0.34, h], 8), ...curve([x + w * 0.34, h], [x + w * 0.6, h], [x + w * 0.62, h - w * 0.3], 8), ...curve([x + w * 0.5, h - w * 0.5], [x + w * 0.12, h - w * 0.75], [x, h - w * 1.3], 10)];
      g.fillStyle(color).fillPoints(shape(dome), true);
      marker(g, curve([x - w * 0.3, h - 6], [x - w * 0.3, h - w * 0.5], [x, h - w * 0.95]), 6, 0xffffff);
      g.fillStyle(COLORS.mustard).fillCircle(x, h - w * 1.3, 6);
    }
  },
  // The Alps
  germany: (g) => {
    for (const [x, half, top] of [[-190, 170, -20], [170, 190, -50], [0, 210, -120]]) {
      g.fillStyle(0x9fb6cf).fillTriangle(x - half, 150, x + half, 150, x, top);
      const [w, h] = [half * 0.3, (150 - top) * 0.3];
      g.fillStyle(0xffffff).fillPoints(shape([[x, top], [x + w, top + h], [x + w * 0.4, top + h * 0.75], [x, top + h * 1.15], [x - w * 0.45, top + h * 0.75], [x - w, top + h]]), true);
    }
  },
  italy: ITALY.horizon,
  australia: AUSTRALIA.horizon,
};

export function prepareCountryArt(scene: Phaser.Scene, tour: Country): void {
  bake(scene, `hide-${tour}`, 300, 240, 1, HIDING[tour]);
  bake(scene, `horizon-${tour}`, 720, 320, 1, HORIZONS[tour]);
  bake(scene, `house-${tour}`, 640, 760, 2, HOUSES[tour]);
  if (tour === 'picnic') {
    bake(scene, 'lavender', 170, 170, 2, FRANCE.lavender);
    bake(scene, 'pennants', 260, 240, 2, FRANCE.pennants);
  } else if (tour === 'ice') {
    bake(scene, 'reindeer', 400, 340, 2, FINLAND.reindeer);
    bake(scene, 'santa', 420, 480, 1, FINLAND.santa);
  } else if (tour === 'beach') {
    bake(scene, 'parasol', 180, 200, 1.2, SPAIN.parasol);
    bake(scene, 'sandcastle', 260, 220, 2, SPAIN.sandcastle);
  } else if (tour === 'japan') {
    // A stone lantern
    bake(scene, 'lantern', 150, 240, 2, (g) => {
      marker(g, [[0, 14], [0, 50]], 17, 0x8d8577);
      g.fillStyle(0x8d8577).fillRect(-25, 44, 50, 11).fillRect(-22, -14, 44, 32).fillStyle(0xffd66b).fillRect(-14, -8, 28, 21);
      filled(g, [[-34, -13], [-15, -34], [15, -34], [34, -13]], 0xb9b1a2, 0x8d8577, 4);
      g.fillStyle(0x8d8577).fillCircle(0, -40, 7);
    });
  } else if (tour === 'russia') {
    bake(scene, 'sunflower', 140, 260, 2, (g) => {
      marker(g, curve([0, 60], [5, 20], [0, -20]), 7, 0x6fa03c);
      g.fillStyle(0x7fae3e).fillEllipse(-14, 30, 26, 13).fillEllipse(15, 16, 26, 13);
      for (let i = 0; i < 12; i++) g.fillStyle(i % 2 ? 0xf7c81e : 0xf2a91e).fillCircle(Math.cos(i * 0.524) * 19, -30 + Math.sin(i * 0.524) * 19, 8);
      g.fillStyle(0x7d4a22).fillCircle(0, -30, 14);
    });
    bake(scene, 'mushroom', 110, 110, 2, (g) => {
      marker(g, [[0, 0], [0, 20]], 14, 0xf3ead6);
      g.fillStyle(0xd98a3c).fillEllipse(0, -6, 44, 27).fillStyle(0xf3b46b).fillEllipse(-6, -10, 20, 9);
    });
  } else if (tour === 'italy') {
    bake(scene, 'tomato', 150, 250, 2, ITALY.tomato);
    bake(scene, 'scooter', 260, 230, 2, ITALY.scooter);
  } else if (tour === 'australia') bake(scene, 'road-sign', 190, 270, 2, AUSTRALIA.sign);
  else {
    // A garden gnome
    bake(scene, 'gnome', 140, 220, 2, (g) => {
      g.fillStyle(0x4f86c9).fillEllipse(0, 28, 40, 44).fillStyle(COLORS.ink).fillEllipse(-10, 50, 18, 9).fillEllipse(10, 50, 18, 9);
      g.fillStyle(0xf7cfae).fillCircle(0, -4, 15).fillStyle(0xffffff).fillTriangle(-16, 0, 16, 0, 0, 32).fillCircle(0, 4, 10);
      g.fillStyle(0x3f7a4a).fillTriangle(-19, -10, 19, -10, 3, -50).fillStyle(0xf2a58a).fillCircle(0, -3, 5);
      g.fillStyle(COLORS.ink).fillCircle(-6, -8, 2).fillCircle(6, -8, 2);
    });
  }
}

export const TOUR_SMALL: Record<Tour, string[]> = {
  japan: ['tuft', 'flower-2', 'pebble', 'tuft', 'lantern', 'flower-1'],
  russia: ['tuft', 'sunflower', 'tuft', 'mushroom', 'flower-2', 'sunflower'],
  germany: ['tuft', 'flower-0', 'tuft', 'flower-3', 'gnome', 'tuft', 'flower-1'],
  italy: ['tuft', 'tomato', 'flower-0', 'tuft', 'tomato', 'scooter', 'flower-1'],
  australia: ['tuft', 'pebble', 'road-sign', 'pebble', 'tuft'],
};

export const isCountry = (theme: string): theme is Country => theme === 'picnic' || theme === 'ice' || theme === 'beach' || isTour(theme);
export const isTour = (theme: string): theme is Tour => theme in TOUR_SMALL;
