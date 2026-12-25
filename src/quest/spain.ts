import { curve, drawSausageBody, marker, type G, type Point } from '../draw';
import { COLORS } from '../theme';
import { eyes, filled, NIGHT, oval, plainBody, type Figure } from './figures';

// The beach is in Spain: the sea, white houses, orange trees, flamenco and a guitar

const RED = 0xe0524a;
const WALL = 0xfffaf0;
const TILE = 0xd9734f;
const TILE_LINE = 0x8f452f;
const BLUE = 0x3f7fc4;
const SEA = 0x4fb3d9;

const rose = (g: G, x: number, y: number, r: number): void => {
  g.fillStyle(0x4f9e63).fillEllipse(x + r, y + r * 0.7, r * 1.5, r * 0.8);
  g.fillStyle(0xb8322d).fillCircle(x, y, r).fillStyle(RED).fillCircle(x, y, r * 0.78);
  marker(g, curve([x - r * 0.4, y], [x, y - r * 0.6], [x + r * 0.4, y + r * 0.1], 8), 4, 0xb8322d);
};

export const SPAIN = {
  sausages: {
    // On holiday: swimming ring and sunglasses on the forehead
    s: {
      width: 310,
      body: (g: G) => {
        drawSausageBody(g);
        marker(g, curve([-82, 48], [-6, 92], [82, 48]), 42, COLORS.ink);
        marker(g, curve([-82, 48], [-6, 92], [82, 48]), 32, 0xffffff);
        for (const [x, y] of [[-62, 58], [-6, 70], [58, 58]]) marker(g, [[x - 8, y], [x + 8, y]], 28, COLORS.hp);
      },
      top: (g: G) => {
        marker(g, [[-50, -96], [66, -96]], 7, COLORS.ink);
        for (const x of [-22, 36]) g.fillStyle(COLORS.ink).fillEllipse(x, -92, 46, 32).fillStyle(0x7a63c9).fillEllipse(x, -92, 34, 21).fillStyle(0xffffff).fillEllipse(x - 7, -96, 10, 5);
      },
    },
    // A flamenco dancer in a dress with dots
    m: {
      width: 310,
      body: (g: G) => {
        plainBody(g);
        filled(g, [[-68, 22], [68, 22], [62, 78], [-62, 78]], RED);
        filled(g, [[-62, 76], [62, 76], [112, 168], [-112, 168]], RED);
        for (const [y, half] of [[112, 78], [142, 96], [168, 112]]) {
          const n = Math.round(half / 13);
          for (let i = 0; i <= n; i++) g.fillStyle(COLORS.ink).fillCircle(-half + (i * half * 2) / n, y, 14);
          for (let i = 0; i <= n; i++) g.fillStyle(0xffd3df).fillCircle(-half + (i * half * 2) / n, y - 2, 9);
        }
        for (const [x, y] of [[-40, 38], [0, 34], [40, 38], [-22, 60], [22, 60], [-40, 92], [0, 90], [40, 92], [-52, 126], [-18, 126], [18, 126], [52, 126]]) g.fillStyle(0xffffff).fillCircle(x, y, 6);
      },
      face: [0, -28, 1],
      top: (g: G) => {
        // Black hair with a rose
        g.fillStyle(NIGHT).fillEllipse(2, -142, 140, 54).fillCircle(-10, -170, 25);
        for (const side of [-1, 1]) marker(g, curve([side * 60, -134], [side * 74, -100], [side * 54, -92]), 13, NIGHT);
        rose(g, 50, -138, 22);
      },
    },
    // Plays the guitar all day long
    b: {
      width: 310,
      body: (g: G) => {
        plainBody(g, COLORS.sausage, COLORS.sausageFill, 10);
        marker(g, [[-3, 60], [0, 104]], 152, COLORS.ink);
        marker(g, [[-3, 60], [0, 104]], 138, 0xffffff);
        marker(g, [[-62, 30], [-66, 130]], 26, NIGHT);
        marker(g, [[62, 30], [66, 130]], 26, NIGHT);
        g.save();
        g.translateCanvas(-8, 96);
        g.rotateCanvas(-0.42);
        marker(g, [[30, 0], [132, 0]], 20, COLORS.ink);
        marker(g, [[30, 0], [132, 0]], 9, 0x7d4a22);
        marker(g, [[132, 0], [146, 0]], 27, COLORS.ink);
        oval(g, -40, 0, 78, 86, 0xe0a04e, COLORS.ink, 8);
        oval(g, 14, 0, 58, 64, 0xe0a04e, COLORS.ink, 8);
        g.fillStyle(0xe0a04e).fillRect(-24, -22, 32, 44).fillStyle(0x6b3a1e).fillCircle(2, 0, 14);
        marker(g, [[-54, -16], [-54, 16]], 8, 0x6b3a1e);
        for (const y of [-5, 0, 5]) marker(g, [[-54, y], [136, y]], 2, 0xffffff);
        g.restore();
      },
      face: [0, -32, 1],
      top: (g: G) => {
        // A flat black hat with a red ribbon
        oval(g, 4, -108, 184, 26, NIGHT, COLORS.ink, 5);
        filled(g, [[-50, -112], [-46, -160], [54, -160], [58, -112]], NIGHT);
        marker(g, [[-44, -122], [52, -122]], 13, RED);
      },
    },
  } satisfies Record<'s' | 'm' | 'b', Figure>,

  // An orange tree
  plant: (g: G): void => {
    marker(g, curve([4, 40], [-6, 110], [0, 172]), 32, 0x9c7650);
    const crown = [[-60, -24, 60], [60, -26, 62], [0, -92, 74], [0, -6, 66]];
    g.fillStyle(0x3f8a4c);
    for (const [x, y, r] of crown) g.fillCircle(x, y, r);
    g.fillStyle(0x63b06a);
    for (const [x, y, r] of crown) g.fillCircle(x, y, r - 8);
    g.fillStyle(0x94cf8c);
    for (const [x, y, r] of [[-50, -52, 22], [14, -120, 30], [58, -50, 20]]) g.fillCircle(x, y, r);
    for (const [x, y] of [[-78, -12], [-38, 18], [-22, -56], [18, -10], [44, -84], [84, -14], [-30, -124], [50, 24]]) {
      g.fillStyle(0xc96a14).fillCircle(x, y, 18).fillStyle(0xf7952e).fillCircle(x, y, 13).fillStyle(0xffd09a).fillCircle(x - 4, y - 5, 4);
    }
  },

  // A white house with a tiled roof, blue door and flower pots on the wall
  house: (g: G): void => {
    g.fillStyle(0xb9ad9c).fillRect(-114, -22, 228, 196).fillStyle(WALL).fillRect(-105, -14, 210, 180);
    filled(g, [[-134, -14], [-100, -74], [100, -74], [134, -14]], TILE, TILE_LINE);
    for (let i = -4; i <= 4; i++) {
      marker(g, [[i * 23, -66], [i * 29, -20]], 5, TILE_LINE);
      g.fillStyle(TILE_LINE).fillCircle(i * 29, -12, 13).fillStyle(0xf09a70).fillCircle(i * 29, -13, 8);
    }
    g.fillStyle(BLUE).fillRoundedRect(-27, 66, 54, 108, { tl: 27, tr: 27, bl: 0, br: 0 }).fillStyle(0x7fb0e6).fillRoundedRect(-18, 76, 36, 98, { tl: 18, tr: 18, bl: 0, br: 0 });
    g.fillStyle(COLORS.mustard).fillCircle(10, 126, 5);
    for (const x of [-70, 70]) {
      g.fillStyle(BLUE).fillRoundedRect(x - 23, 28, 46, 62, { tl: 23, tr: 23, bl: 0, br: 0 }).fillStyle(0xfff0b0).fillRoundedRect(x - 15, 37, 30, 53, { tl: 15, tr: 15, bl: 0, br: 0 });
      for (const y of [37, 60]) marker(g, [[x - 15, y + 8], [x + 15, y + 8]], 3, BLUE);
      // Geraniums
      g.fillStyle(0x63b06a).fillEllipse(x, 102, 50, 22);
      for (const [dx, color] of [[-16, RED], [0, 0xff7ea8], [16, RED]]) g.fillStyle(color).fillCircle(x + dx, 97, 8);
      g.fillStyle(TILE).fillRect(x - 19, 106, 38, 17);
    }
    for (const [x, color] of [[-34, 0xff7ea8], [34, RED]]) {
      g.fillStyle(TILE).fillTriangle(x - 11, 38, x + 11, 38, x, 56);
      g.fillStyle(color).fillCircle(x - 6, 32, 7).fillCircle(x + 6, 32, 7).fillCircle(x, 26, 7);
    }
  },

  // White windmills on a hill above the sea, and sailing boats
  horizon: (g: G): void => {
    g.fillStyle(0xd9c08a).fillEllipse(-170, 160, 330, 170).fillStyle(0xc9d08a).fillEllipse(-190, 164, 260, 130);
    for (const [x, y, size] of [[-246, 84, 0.75], [-160, 72, 1]]) {
      g.fillStyle(0xb9ad9c).fillRect(x - 24 * size, y - 62 * size, 48 * size, 74 * size).fillStyle(WALL).fillRect(x - 20 * size, y - 58 * size, 40 * size, 68 * size);
      g.fillStyle(NIGHT).fillTriangle(x - 29 * size, y - 58 * size, x + 29 * size, y - 58 * size, x, y - 98 * size);
      for (let i = 0; i < 4; i++) {
        const angle = 0.5 + i * 1.571;
        const end: Point = [x + Math.cos(angle) * 62 * size, y - 58 * size + Math.sin(angle) * 62 * size];
        marker(g, [[x, y - 58 * size], end], 13 * size, 0xb9ad9c);
        marker(g, [[x, y - 58 * size], end], 7 * size, 0xffffff);
      }
      g.fillStyle(0x7d4a22).fillCircle(x, y - 58 * size, 6 * size).fillRect(x - 7 * size, y - 12 * size, 14 * size, 24 * size);
    }
    for (const [x, y, size, sail] of [[90, 112, 1, RED], [230, 104, 0.7, 0xf7c23c]]) {
      marker(g, [[x, y], [x, y - 84 * size]], 6, 0x7d4a22);
      g.fillStyle(sail).fillTriangle(x + 6, y - 82 * size, x + 6, y - 14 * size, x + 52 * size, y - 14 * size);
      g.fillStyle(0xffffff).fillTriangle(x - 6, y - 70 * size, x - 6, y - 14 * size, x - 40 * size, y - 14 * size);
      filled(g, [[x - 50 * size, y - 6], [x + 58 * size, y - 6], [x + 38 * size, y + 18 * size], [x - 34 * size, y + 18 * size]], 0xffffff, NIGHT, 5);
    }
  },

  // Somebody sits in a small fishing boat under the striped canvas
  hiding: (g: G): void => {
    for (let i = 0; i < 6; i++) g.fillStyle(i % 2 ? 0xffffff : BLUE).fillRect(-90 + i * 30, -66, 30, 32).fillCircle(-75 + i * 30, -34, 15);
    marker(g, [[-90, -66], [90, -66]], 9, COLORS.ink);
    for (const x of [-88, 88]) marker(g, [[x, -62], [x, 20]], 8, 0x9c7650);
    g.fillStyle(NIGHT).fillRect(-82, -20, 164, 44);
    eyes(g, 0);
    filled(g, [[-132, 6], [132, 6], [92, 88], [-92, 88]], 0xffffff);
    g.fillStyle(BLUE).fillRect(-112, 34, 224, 18);
    marker(g, [[-132, 8], [132, 8]], 15, COLORS.ink);
    marker(g, [[-130, 8], [130, 8]], 6, RED);
    marker(g, curve([-120, 94], [-60, 78], [0, 94]), 9, SEA);
    marker(g, curve([0, 94], [60, 78], [120, 94]), 9, SEA);
  },

  parasol: (g: G): void => {
    marker(g, [[0, -52], [0, 66]], 7, 0x9c7650);
    for (let i = 0; i < 6; i++) {
      const at = (n: number): number => -66 + n * 22;
      g.fillStyle(i % 2 ? 0xffffff : RED).fillTriangle(0, -76, at(i), -28, at(i + 1), -28).fillCircle(at(i) + 11, -28, 11);
    }
    g.fillStyle(COLORS.mustard).fillCircle(0, -76, 6);
    marker(g, [[14, 62], [50, 62]], 13, SEA);
    marker(g, [[20, 62], [44, 62]], 4, 0xffffff);
  },

  sandcastle: (g: G): void => {
    const dark = 0xb98a45;
    for (const [x, y, w, h] of [[-32, -6, 24, 40], [32, -6, 24, 40], [0, -22, 32, 56]]) {
      g.fillStyle(dark).fillRect(x - w / 2 - 3, y - 3, w + 6, h + 3).fillStyle(0xf0c878).fillRect(x - w / 2, y, w, h);
      for (const dx of [-0.36, 0, 0.36]) g.fillStyle(dark).fillRect(x + dx * w - 5, y - 9, 10, 10).fillStyle(0xf0c878).fillRect(x + dx * w - 3, y - 7, 6, 10);
    }
    g.fillStyle(dark).fillCircle(0, 22, 8).fillRect(-8, 22, 16, 12).fillEllipse(0, 35, 104, 10);
    marker(g, [[0, -30], [0, -54]], 3, NIGHT);
    g.fillStyle(RED).fillTriangle(0, -54, 22, -46, 0, -38);
  },
};
