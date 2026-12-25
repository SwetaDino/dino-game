import * as Phaser from 'phaser';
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
    wall: (pen) => thicket(pen, '#c46a2c', ['#f0a24e', '#f6b966', '#e88d43'], '#ffdf9c', ['#e8413c', '#ffffff', '#e8413c']),
    sky: [0xffd9b0, 0xfff3dc], ground: [0xd3d08a, 0xe9e6b4], trail: [0xe8413c, 0xfff3f0], sun: 0xf79a3c,
    air: { colors: [0xf0a24e, 0xe88d43, 0xf7c81e], fall: 90, size: 11 },
  },
  beach: {
    wall: bamboo,
    sky: [0x8fd6f2, 0xe2f7fd], ground: [0xf2dba0, 0xfaedc6], trail: [0x6cc4e0, 0xb5e8f5], sun: 0xf7c81e,
  },
  desert: {
    wall: (pen) => bricks(pen, '#b98a45', ['#ecc987', '#e4bd78', '#f2d49a'], hieroglyphs),
    sky: [0xffe3a3, 0xfff6de], ground: [0xf0cf8d, 0xf8e3b5], trail: [0xc99a56, 0xe2bd7f], sun: 0xf28b3c,
  },
  ice: {
    wall: (pen) => bricks(pen, '#6aa9cf', ['#cdeefb', '#b9e4f7', '#def5fd'], icicles),
    sky: [0xa9c9ea, 0xe4f1fb], ground: [0xdcecf6, 0xf6fbfe], trail: [0x9fcbe6, 0xc9e6f5], sun: 0xfff6cf,
    air: { colors: [0xffffff], fall: 130, size: 9 },
  },
  volcano: {
    wall: (pen) => bricks(pen, '#4a3038', ['#8a5a5c', '#7b4e52', '#96666a'], ketchup),
    sky: [0xf29b7f, 0xffd8b0], ground: [0xa87a72, 0xc79c8f], trail: [0xd9a514, 0xf7d44a], sun: 0xf28b3c,
    air: { colors: [0xf7c81e, 0xf28b3c, 0xffe27a], fall: -150, size: 7 },
  },
  disco: {
    wall: (pen) => thicket(pen, '#3b2f6b', ['#5a4a9c', '#6b58b3', '#4d3f88'], '#8f7ddb', ['#ff6ec7', '#5fe3ff', '#f7e23c']),
    sky: [0x2b2358, 0x6a4f9e], ground: [0x4a3d86, 0x6c5cab], trail: [0xff6ec7, 0x9fefff], sun: 0xfdf6d8,
    air: { colors: [0xff6ec7, 0x5fe3ff, 0xf7e23c], fall: -70, size: 8 },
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
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, STRIPS * ORDER.length, HIGH);
  if (!texture) return key;
  const pen = texture.getContext();
  const painters = [LOOKS[theme].wall, (p: Pen) => gate(p, '#e9b56b', '#a8672a'), (p: Pen) => gate(p, '#f28b82', '#b8322d', true), rock];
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

function ketchup(pen: Pen): void {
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

function bamboo(pen: Pen): void {
  for (let i = 0; i < 4; i++) {
    const top = 14 + ((i * 23) % 34);
    box(pen, i * 32, top, 32, HIGH, '#7d8f3a');
    box(pen, i * 32 + 4, top + 4, 24, HIGH, i % 2 ? '#c4cf73' : '#d3dc88');
    box(pen, i * 32 + 8, top + 8, 6, HIGH, '#eef2b8');
    for (let y = top + 44 + i * 9; y < HIGH; y += 62) box(pen, i * 32, y, 32, 7, '#7d8f3a');
  }
  for (const y of [84, 196]) {
    stroke(pen, [[0, y], [STRIPS, y]], 15, '#a8672a');
    stroke(pen, [[0, y], [STRIPS, y]], 7, '#e9b56b');
  }
  // A starfish
  for (let i = 0; i < 5; i++) stroke(pen, [[80, 140], [80 + Math.sin(i * 1.257) * 17, 140 - Math.cos(i * 1.257) * 17]], 11, '#f28b82');
}

function gate(pen: Pen, wood: string, line: string, withBone = false): void {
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
  if (!withBone) return;
  pen.strokeStyle = '#2b2b2b';
  pen.lineWidth = 26;
  pen.lineCap = 'round';
  for (const [width, color] of [[24, '#2b2b2b'], [14, '#ffffff']] as const) {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.beginPath();
    pen.moveTo(42, 142);
    pen.lineTo(86, 142);
    pen.stroke();
    for (const [x, y] of [[38, 132], [38, 152], [90, 132], [90, 152]]) dot(pen, x, y, width / 2 + 2, color);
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
