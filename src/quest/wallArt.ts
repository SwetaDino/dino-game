import * as Phaser from 'phaser';

// Pictures of everything that blocks the way, cut into thin upright strips
export const WALL_KEY = 'quest-walls';
export const STRIPS = 128;
const HIGH = 256;
const ORDER = ['#', 'D', 'R', 'X'];

// How high each one is, compared with its width
export const WALL_HEIGHT: Record<string, number> = { '#': 1.35, D: 1, R: 1, X: 1.2 };

export const stripName = (cell: string, along: number): number => ORDER.indexOf(cell) * STRIPS + Math.min(STRIPS - 1, Math.floor(along * STRIPS));

export function prepareWalls(scene: Phaser.Scene): void {
  if (scene.textures.exists(WALL_KEY)) return;
  const texture = scene.textures.createCanvas(WALL_KEY, STRIPS * ORDER.length, HIGH);
  if (!texture) return;
  const pen = texture.getContext();
  const painters = [thicket, (p: Pen) => gate(p, '#e9b56b', '#a8672a'), (p: Pen) => gate(p, '#f28b82', '#b8322d', true), rock];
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
  for (let i = 0; i < STRIPS * ORDER.length; i++) texture.add(i, 0, i, 2, 1, HIGH - 4);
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
function thicket(pen: Pen): void {
  const tops = [[8, 40, 30], [40, 30, 28], [72, 44, 31], [104, 32, 29]];
  for (const [x, y, r] of tops) dot(pen, x, y, r, '#4f9650');
  pen.fillStyle = '#4f9650';
  pen.fillRect(0, 44, STRIPS, HIGH);
  for (const [x, y, r] of tops) dot(pen, x, y + 5, r - 6, '#7dbb6d');
  for (let i = 0; i < 26; i++) {
    const [x, y] = [(i * 47) % STRIPS, 62 + ((i * 71) % 180)];
    dot(pen, x, y, 21, '#4f9650');
    dot(pen, x, y + 2, 17, ['#7dbb6d', '#8fca7c', '#6fae63'][i % 3]);
    dot(pen, x - 5, y - 3, 6, '#b4dd9c');
  }
  for (const [x, y, color] of [[22, 120, '#f28b82'], [90, 170, '#f7c81e'], [60, 86, '#ffffff']] as const) {
    for (let petal = 0; petal < 5; petal++) dot(pen, x + Math.cos(petal * 1.257) * 5, y + Math.sin(petal * 1.257) * 5, 4, color);
    dot(pen, x, y, 3, '#e9b56b');
  }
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
