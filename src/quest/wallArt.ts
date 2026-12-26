import * as Phaser from 'phaser';
import { hasPicture } from '../pictures';
import type { Theme } from './level';

// Pictures of everything that blocks the way, cut into thin upright strips
export const STRIPS = 128;
const HIGH = 256;
const ORDER = ['#', 'D', 'R', 'X'];

interface Look {
  wall: (pen: Pen) => void;
  sky: [number, number];
  ground: [number, number];
  // Edge and middle of the trail
  trail: [number, number];
  sun: number;
  // Small things that float through the air
  air?: { colors: number[]; fall: number; size: number };
}

export const LOOKS: Record<Theme, Look> = {
  jungle: {
    wall: (pen) => thicket(pen, '#4f9650', ['#7dbb6d', '#8fca7c', '#6fae63'], '#b4dd9c', ['#f28b82', '#f7c81e', '#ffffff']),
    sky: [0xbfe3f5, 0xeaf7fb], ground: [0xb9dca4, 0xd9efc9], trail: [0xdcc48e, 0xf3e3b6], sun: 0xf7c81e,
  },
  picnic: {
    wall: (pen) => thicket(pen, '#5f8f4a', ['#9cc97a', '#8abf68', '#aed68c'], '#c9e6a0', ['#3f62b8', '#ffffff', '#e0524a']),
    sky: [0xc7c2f2, 0xfff0e2], ground: [0xc6d79a, 0xe4ebc0], trail: [0xd3bd96, 0xf6e9cf], sun: 0xf7c81e,
    air: { colors: [0xb39be8, 0xd4c4f5], fall: 45, size: 7 },
  },
  beach: {
    wall: whiteWall,
    sky: [0x8fd6f2, 0xe2f7fd], ground: [0xf2dba0, 0xfaedc6], trail: [0xd08a5c, 0xf0c39a], sun: 0xf7c81e,
  },
  desert: {
    wall: (pen) => bricks(pen, '#b98a45', ['#ecc987', '#e4bd78', '#f2d49a'], hieroglyphs),
    sky: [0xffe3a3, 0xfff6de], ground: [0xf0cf8d, 0xf8e3b5], trail: [0xc99a56, 0xe2bd7f], sun: 0xf28b3c,
  },
  ice: {
    wall: (pen) => bricks(pen, '#6aa9cf', ['#cdeefb', '#b9e4f7', '#def5fd'], icicles),
    sky: [0x6d7fc2, 0xdfeafa], ground: [0xdcecf6, 0xf6fbfe], trail: [0x9fcbe6, 0xc9e6f5], sun: 0xfff6cf,
    air: { colors: [0xffffff], fall: 130, size: 9 },
  },
  volcano: {
    wall: (pen) => bricks(pen, '#4a3038', ['#8a5a5c', '#7b4e52', '#96666a'], chiliSauce),
    sky: [0xf29b7f, 0xffd8b0], ground: [0xa87a72, 0xc79c8f], trail: [0xd9a514, 0xf7d44a], sun: 0xf28b3c,
    air: { colors: [0xf7c81e, 0xf28b3c, 0xffe27a], fall: -150, size: 7 },
  },
  disco: {
    wall: (pen) => thicket(pen, '#3b2f6b', ['#5a4a9c', '#6b58b3', '#4d3f88'], '#8f7ddb', ['#ff6ec7', '#5fe3ff', '#f7e23c']),
    sky: [0x2b2358, 0x6a4f9e], ground: [0x4a3d86, 0x6c5cab], trail: [0xff6ec7, 0x9fefff], sun: 0xfdf6d8,
    air: { colors: [0xff6ec7, 0x5fe3ff, 0xf7e23c], fall: -70, size: 8 },
  },
  japan: {
    wall: tiledWall,
    sky: [0xffd9e4, 0xfff4f2], ground: [0xb7d6a0, 0xdcecc8], trail: [0xc9c2b4, 0xefeade], sun: 0xf4806f,
    air: { colors: [0xf9bfd2, 0xffffff, 0xf59ab8], fall: 75, size: 9 },
  },
  russia: {
    wall: carvedFence,
    sky: [0xa9dcf5, 0xf3fbf2], ground: [0xbfd97a, 0xe2efac], trail: [0xc79a62, 0xe6c391], sun: 0xf7c81e,
    air: { colors: [0xffffff], fall: 28, size: 5 },
  },
  germany: {
    wall: timberWall,
    sky: [0x9fd3f2, 0xeaf6fd], ground: [0x9fcf83, 0xcbe8b2], trail: [0xb9b0a4, 0xdfd8cc], sun: 0xf7c81e,
  },
  italy: {
    wall: (pen) => thicket(pen, '#55803f', ['#86b45c', '#79a852', '#96c06c'], '#bcd98a', ['#e0524a', '#ffffff', '#f7c81e']),
    sky: [0xffd79a, 0xfff5de], ground: [0xc2cf83, 0xe5eab6], trail: [0x5fb5cf, 0xa6e2ee], sun: 0xf59a4a,
  },
  australia: {
    wall: (pen) => thicket(pen, '#8a6a3a', ['#c9a860', '#bb9850', '#d6b872'], '#ead49a', ['#f7c81e', '#e0524a', '#ffffff']),
    sky: [0x7fcaf2, 0xfdebd0], ground: [0xdb8f62, 0xf0bd92], trail: [0xc9774c, 0xf6d8ae], sun: 0xf7c81e,
  },
  usa: {
    wall: picketFence,
    sky: [0x86c5f0, 0xfdf0dc], ground: [0xc9d68c, 0xe9e8b8], trail: [0x6f7582, 0xa7adb8], sun: 0xf7c81e,
  },
  india: {
    wall: palaceWall,
    sky: [0xffc08f, 0xfff1d8], ground: [0xd2d98c, 0xeeedb9], trail: [0xc9705a, 0xf3bfa2], sun: 0xf28b3c,
    // Coloured powder from the festival
    air: { colors: [0xff6ec7, 0xf7c81e, 0x5fd0c0], fall: -40, size: 8 },
  },
  castle: {
    wall: (pen) => bricks(pen, '#6f6385', ['#cfc4dd', '#c2b6d3', '#dad0e6'], banner),
    sky: [0xc9b2e6, 0xf6e4f2], ground: [0xc8c0d4, 0xe0d9ea], trail: [0xd9a514, 0x8f6fd6], sun: 0xf7c81e,
  },
};

// How high each one is, compared with its width
export const wallHeight = (cell: string, theme: Theme): number => (cell === '#' || cell === '=' ? (theme === 'castle' ? 1.35 : LOW) : cell === 'X' ? 0.95 : 0.85);
// Outside only the fence of the boss is left, a low hedge or wall
const LOW = 0.42;

export const stripName = (cell: string, along: number): number => ORDER.indexOf(cell === '=' ? '#' : cell) * STRIPS + Math.min(STRIPS - 1, Math.floor(along * STRIPS));

// Returns the name of the picture
export function prepareWalls(scene: Phaser.Scene, theme: Theme): string {
  const key = `quest-walls-${theme}`;
  if (hasPicture(scene, key)) return key;
  const texture = scene.textures.createCanvas(key, STRIPS * ORDER.length, HIGH);
  if (!texture) return key;
  const pen = texture.getContext();
  const painters = [LOOKS[theme].wall, (p: Pen) => gate(p, '#e9b56b', '#a8672a'), theme === 'japan' ? torii : (p: Pen) => gate(p, '#f28b82', '#b8322d'), rock];
  painters.forEach((paint, i) => {
    pen.save();
    pen.beginPath();
    pen.rect(i * STRIPS, 0, STRIPS, HIGH);
    pen.clip();
    pen.translate(i * STRIPS, 0);
    paint(pen);
    pen.restore();
  });
  texture.refresh();
  // The frames leave out the outermost rows, otherwise the lower edge shines through at the top
  const low = theme !== 'castle';
  for (let i = 0; i < STRIPS * ORDER.length; i++) texture.add(i, 0, i, 2, 1, low && i < STRIPS ? HIGH * (LOW / 1.35) * 1.7 : HIGH - 4);
  return key;
}

type Pen = CanvasRenderingContext2D;

function dot(pen: Pen, x: number, y: number, r: number, color: string): void {
  pen.fillStyle = color;
  // Drawn three times, so the left and right edge fit together
  for (const shift of [-STRIPS, 0, STRIPS]) {
    pen.beginPath();
    pen.arc(x + shift, y, r, 0, Math.PI * 2);
    pen.fill();
  }
}

// Leaves on leaves, with an uneven upper edge
function thicket(pen: Pen, line: string, leaves: string[], shine: string, flowers: string[]): void {
  const tops = [[8, 40, 30], [40, 30, 28], [72, 44, 31], [104, 32, 29]];
  for (const [x, y, r] of tops) dot(pen, x, y, r, line);
  pen.fillStyle = line;
  pen.fillRect(0, 44, STRIPS, HIGH);
  for (const [x, y, r] of tops) dot(pen, x, y + 5, r - 6, leaves[0]);
  for (let i = 0; i < 26; i++) {
    const [x, y] = [(i * 47) % STRIPS, 62 + ((i * 71) % 180)];
    dot(pen, x, y, 21, line);
    dot(pen, x, y + 2, 17, leaves[i % 3]);
    dot(pen, x - 5, y - 3, 6, shine);
  }
  for (const [x, y, color] of [[22, 120, flowers[0]], [90, 170, flowers[1]], [60, 86, flowers[2]]] as const) {
    for (let petal = 0; petal < 5; petal++) dot(pen, x + Math.cos(petal * 1.257) * 5, y + Math.sin(petal * 1.257) * 5, 4, color);
    dot(pen, x, y, 3, '#e9b56b');
  }
}

function box(pen: Pen, x: number, y: number, w: number, h: number, color: string): void {
  pen.fillStyle = color;
  pen.fillRect(x, y, w, h);
}

// Big stones, with battlements on top. `decorate` adds what makes the place special.
function bricks(pen: Pen, line: string, stones: string[], decorate: (pen: Pen) => void): void {
  box(pen, 0, 30, STRIPS, HIGH, line);
  for (const x of [0, 64]) {
    box(pen, x, 0, 44, 40, line);
    box(pen, x + 5, 5, 34, 32, stones[0]);
  }
  for (let row = 0; row < 6; row++) {
    const shift = row % 2 ? -32 : 0;
    for (let i = 0; i < 3; i++) box(pen, shift + i * 64 + 3, 36 + row * 38, 58, 32, stones[(row + i * 2) % 3]);
  }
  decorate(pen);
}

function stroke(pen: Pen, points: number[][], width: number, color: string): void {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pen.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
  pen.stroke();
}

// Ancient sausages, always seen from the side
function hieroglyphs(pen: Pen): void {
  stroke(pen, [[34, 96], [30, 118], [34, 138]], 18, '#a4543c');
  stroke(pen, [[40, 112], [56, 104], [56, 92]], 5, '#a4543c');
  stroke(pen, [[24, 122], [10, 130], [10, 142]], 5, '#a4543c');
  stroke(pen, [[80, 150], [100, 118], [120, 150], [80, 150]], 5, '#a4543c');
  stroke(pen, [[84, 190], [92, 182], [100, 190], [108, 182], [116, 190]], 5, '#a4543c');
}

function icicles(pen: Pen): void {
  pen.fillStyle = '#ffffff';
  pen.fillRect(0, 30, STRIPS, 12);
  for (const [x, long] of [[10, 34], [34, 58], [58, 26], [84, 48], [112, 36]]) {
    pen.beginPath();
    pen.moveTo(x - 11, 40);
    pen.lineTo(x + 11, 40);
    pen.lineTo(x, 40 + long);
    pen.fill();
  }
  for (const [x, y] of [[30, 150], [96, 200]]) stroke(pen, [[x, y], [x + 16, y - 16]], 6, '#ffffff');
}

function chiliSauce(pen: Pen): void {
  pen.fillStyle = '#e8413c';
  pen.fillRect(0, 26, STRIPS, 18);
  for (const [x, long, r] of [[14, 60, 10], [44, 120, 13], [78, 40, 9], [106, 90, 12]]) {
    pen.fillRect(x - r, 40, r * 2, long);
    dot(pen, x, 40 + long, r + 2, '#e8413c');
    dot(pen, x - 3, 36 + long, 3, '#ffc2b8');
  }
}

// The king has his own face hung up everywhere
function banner(pen: Pen): void {
  pen.fillStyle = '#6a4fb0';
  pen.beginPath();
  for (const [x, y] of [[32, 62], [96, 62], [96, 200], [64, 176], [32, 200]]) pen.lineTo(x, y);
  pen.fill();
  stroke(pen, [[28, 62], [100, 62]], 8, '#f7c81e');
  stroke(pen, [[66, 104], [60, 126], [66, 150]], 26, '#f7c6e4');
  stroke(pen, [[50, 88], [54, 76], [64, 86], [74, 76], [78, 88], [50, 88]], 5, '#f7c81e');
  dot(pen, 57, 112, 3, '#e0488a');
  dot(pen, 70, 112, 3, '#e0488a');
}

// White plaster with a roof of dark tiles
function tiledWall(pen: Pen): void {
  box(pen, 0, 40, STRIPS, HIGH, '#fbf6ea');
  for (const y of [86, 200]) box(pen, 0, y, STRIPS, 8, '#8a5a48');
  box(pen, 58, 40, 12, HIGH, '#8a5a48');
  for (const x of [28, 100]) {
    dot(pen, x, 124, 14, '#8a5a48');
    dot(pen, x, 124, 9, '#f9bfd2');
  }
  box(pen, 0, 12, STRIPS, 36, '#2f3547');
  for (let i = 0; i < 4; i++) {
    dot(pen, i * 32 + 16, 46, 14, '#2f3547');
    dot(pen, i * 32 + 16, 46, 8, '#7f8fb5');
    box(pen, i * 32 + 6, 16, 20, 24, '#5c6f9c');
  }
}

// Boards with carved tops, painted in bright colours
function carvedFence(pen: Pen): void {
  for (let i = 0; i < 4; i++) {
    const [x, color] = [i * 32 + 16, i % 2 ? '#7ac4e0' : '#fff3d6'];
    dot(pen, x, 24, 15, '#6b4a2b');
    box(pen, x - 14, 34, 28, HIGH, '#6b4a2b');
    dot(pen, x, 24, 11, color);
    box(pen, x - 10, 38, 20, HIGH, color);
    dot(pen, x, 24, 4, '#6b4a2b');
    dot(pen, x, 112, 6, '#e8628f');
  }
  for (const y of [66, 150]) {
    box(pen, 0, y - 4, STRIPS, 24, '#6b4a2b');
    box(pen, 0, y, STRIPS, 16, '#e0a860');
  }
}

// Beams and plaster, with flowers on top
function timberWall(pen: Pen): void {
  box(pen, 0, 34, STRIPS, HIGH, '#fdf4df');
  for (const y of [40, 150]) box(pen, 0, y, STRIPS, 14, '#6b4428');
  for (const x of [0, 64]) box(pen, x, 40, 13, HIGH, '#6b4428');
  stroke(pen, [[16, 144], [60, 58]], 11, '#6b4428');
  stroke(pen, [[122, 144], [80, 58]], 11, '#6b4428');
  for (let i = 0; i < 8; i++) {
    dot(pen, i * 16 + 8, 28, 13, '#5a9e68');
    dot(pen, i * 16 + 8, 22 + (i % 2) * 8, 6, ['#e8628f', '#ffffff', '#f7c81e'][i % 3]);
  }
}

// A red shrine gate, closed with boards
function torii(pen: Pen): void {
  box(pen, 14, 60, 100, HIGH, '#8f3527');
  for (let i = 0; i < 4; i++) box(pen, 18 + i * 24, 66, 20, HIGH, i % 2 ? '#f3dcc0' : '#ead0b0');
  for (const x of [10, 98]) {
    box(pen, x - 3, 30, 26, HIGH, '#8f3527');
    box(pen, x + 1, 30, 18, HIGH, '#ee6a4d');
  }
  box(pen, 0, 58, STRIPS, 22, '#8f3527');
  box(pen, 0, 62, STRIPS, 14, '#ee6a4d');
  stroke(pen, [[0, 14], [40, 24], [88, 24], [128, 14]], 24, '#2f3547');
  stroke(pen, [[0, 26], [40, 36], [88, 36], [128, 26]], 12, '#ee6a4d');
  dot(pen, 64, 150, 26, '#2f3547');
  dot(pen, 64, 150, 20, '#ffffff');
  dot(pen, 57, 146, 3, '#2f3547');
  dot(pen, 71, 146, 3, '#2f3547');
  stroke(pen, [[57, 156], [64, 161], [71, 156]], 3, '#2f3547');
}

// Rose coloured stone with pointed windows and a garland
function palaceWall(pen: Pen): void {
  box(pen, 0, 30, STRIPS, HIGH, '#b5604f');
  for (const x of [0, 64]) {
    dot(pen, x + 32, 28, 26, '#b5604f');
    dot(pen, x + 32, 30, 20, '#f7cbb8');
  }
  box(pen, 0, 42, STRIPS, HIGH, '#f2a99a');
  box(pen, 0, 42, STRIPS, 10, '#fff3d6');
  for (const x of [32, 96]) {
    dot(pen, x, 124, 21, '#fff3d6');
    box(pen, x - 21, 124, 42, 60, '#fff3d6');
    dot(pen, x, 126, 14, '#3f8f97');
    box(pen, x - 14, 126, 28, 54, '#3f8f97');
  }
  for (let i = 0; i < 16; i++) dot(pen, i * 8 + 4, 62 + Math.sin((i / 16) * Math.PI) * 22, 6, i % 2 ? '#f7c81e' : '#f28b3c');
}

// White boards with a garland of stars
function picketFence(pen: Pen): void {
  box(pen, 0, 92, STRIPS, 14, '#b9c3cc');
  for (let i = 0; i < 4; i++) {
    pen.fillStyle = '#8b98a5';
    pen.beginPath();
    pen.moveTo(i * 32 + 2, HIGH);
    pen.lineTo(i * 32 + 2, 40);
    pen.lineTo(i * 32 + 16, 16);
    pen.lineTo(i * 32 + 30, 40);
    pen.lineTo(i * 32 + 30, HIGH);
    pen.fill();
    pen.fillStyle = '#ffffff';
    pen.beginPath();
    pen.moveTo(i * 32 + 6, HIGH);
    pen.lineTo(i * 32 + 6, 42);
    pen.lineTo(i * 32 + 16, 25);
    pen.lineTo(i * 32 + 26, 42);
    pen.lineTo(i * 32 + 26, HIGH);
    pen.fill();
  }
  for (const [x, color] of [[0, '#e0524a'], [64, '#3a62b0']] as const) {
    dot(pen, x + 32, 62, 30, color);
    dot(pen, x + 32, 62, 20, '#ffffff');
    dot(pen, x + 32, 62, 11, color);
  }
}

// Whitewashed, with a row of painted tiles and flowers on top
function whiteWall(pen: Pen): void {
  box(pen, 0, 30, STRIPS, HIGH, '#fffaf0');
  for (let i = 0; i < 4; i++) {
    dot(pen, i * 32 + 16, 34, 18, '#8f452f');
    dot(pen, i * 32 + 16, 34, 12, '#d9734f');
    // Tiles
    box(pen, i * 32, 104, 32, 34, '#3f7fc4');
    box(pen, i * 32 + 3, 107, 26, 28, i % 2 ? '#ffffff' : '#fbe6a2');
    for (const [x, y] of [[8, 113], [24, 113], [8, 129], [24, 129]]) dot(pen, i * 32 + x, y, 4, '#3f7fc4');
    dot(pen, i * 32 + 16, 121, 5, i % 2 ? '#d9734f' : '#3f7fc4');
  }
  box(pen, 0, 44, STRIPS, 6, '#8f452f');
  for (const [x, y] of [[20, 66], [34, 78], [12, 82], [88, 62], [102, 74], [80, 80]]) dot(pen, x, y, 10, '#63b06a');
  for (const [x, y] of [[22, 60], [30, 74], [14, 76], [90, 58], [100, 70], [84, 76]]) dot(pen, x, y, 6, '#ff5f98');
}

function gate(pen: Pen, wood: string, line: string): void {
  for (let i = 0; i < 4; i++) {
    pen.fillStyle = line;
    pen.beginPath();
    pen.moveTo(i * 32, HIGH);
    pen.lineTo(i * 32, 26);
    pen.lineTo(i * 32 + 16, 4);
    pen.lineTo(i * 32 + 32, 26);
    pen.lineTo(i * 32 + 32, HIGH);
    pen.fill();
    pen.fillStyle = wood;
    pen.beginPath();
    pen.moveTo(i * 32 + 3, HIGH);
    pen.lineTo(i * 32 + 3, 28);
    pen.lineTo(i * 32 + 16, 10);
    pen.lineTo(i * 32 + 29, 28);
    pen.lineTo(i * 32 + 29, HIGH);
    pen.fill();
  }
  for (const y of [70, 200]) {
    pen.fillStyle = line;
    pen.fillRect(0, y - 4, STRIPS, 28);
    pen.fillStyle = wood;
    pen.fillRect(0, y, STRIPS, 20);
  }
}

function rock(pen: Pen): void {
  pen.fillStyle = '#7d8590';
  pen.beginPath();
  pen.moveTo(0, HIGH);
  for (const [x, y] of [[0, 40], [22, 14], [58, 22], [92, 8], [128, 40], [128, HIGH]]) pen.lineTo(x, y);
  pen.fill();
  pen.fillStyle = '#b9c2cc';
  pen.beginPath();
  pen.moveTo(5, HIGH);
  for (const [x, y] of [[5, 46], [25, 22], [58, 30], [90, 17], [123, 46], [123, HIGH]]) pen.lineTo(x, y);
  pen.fill();
  pen.strokeStyle = '#2b2b2b';
  pen.lineWidth = 6;
  pen.lineJoin = 'round';
  for (const crack of [[[60, 30], [48, 80], [74, 118], [52, 168], [66, 220]], [[74, 118], [104, 140], [98, 176]], [[48, 80], [20, 104]], [[52, 168], [26, 190]]]) {
    pen.beginPath();
    crack.forEach(([x, y], i) => (i === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
    pen.stroke();
  }
}
