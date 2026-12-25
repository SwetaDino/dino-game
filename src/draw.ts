import * as Phaser from 'phaser';
import { COLORS } from './theme';

export type G = Phaser.GameObjects.Graphics;
export type Point = [number, number];

// Felt-tip line: overlapping dots give round ends and joints
export function marker(g: G, points: Point[], width: number, color: number): void {
  g.fillStyle(color);
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (width / 6)));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      g.fillCircle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, width / 2);
    }
  }
}

// Points along a quadratic curve
export function curve(a: Point, control: Point, b: Point, steps = 16): Point[] {
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const t = i / steps;
    const u = 1 - t;
    return [
      u * u * a[0] + 2 * u * t * control[0] + t * t * b[0],
      u * u * a[1] + 2 * u * t * control[1] + t * t * b[1],
    ];
  });
}

export function drawSausageBody(g: G): void {
  const c = COLORS.sausage;
  // Legs and arms
  marker(g, [[-12, 120], [-14, 180]], 16, c);
  marker(g, [[24, 120], [26, 180]], 16, c);
  marker(g, curve([-55, 5], [-115, 15], [-80, 65]), 14, c);
  marker(g, curve([50, 5], [110, 0], [100, 65]), 14, c);
  // Tied end on top
  marker(g, [[2, -130], [-32, -178], [-4, -162], [16, -186], [30, -162], [56, -174], [22, -130]], 12, c);
  // Curved body: a wide line with a smaller, lighter one on top
  const spine = curve([12, -85], [-28, 5], [12, 85], 30);
  marker(g, spine, 120, c);
  marker(g, spine, 98, COLORS.sausageFill);
}

// The boss: a thick sausage with a cut end on top and strong arms
export function drawXxlBody(g: G): void {
  const c = COLORS.sausage;
  const f = COLORS.sausageFill;
  marker(g, [[-36, 130], [-38, 178]], 22, c);
  marker(g, [[34, 130], [36, 178]], 22, c);
  for (const side of [-1, 1]) {
    const arm = curve([side * 74, -22], [side * 150, -40], [side * 128, 62]);
    marker(g, arm, 40, c);
    g.fillStyle(c).fillCircle(side * 118, -14, 32);
    g.fillCircle(side * 126, 66, 27);
    marker(g, arm, 20, f);
    g.fillStyle(f).fillCircle(side * 118, -14, 21);
    g.fillCircle(side * 126, 66, 17);
  }
  const spine = curve([10, -88], [-12, 0], [0, 66], 30);
  marker(g, spine, 176, c);
  marker(g, spine, 152, f);
  // Cut end with speckles
  g.fillStyle(c).fillEllipse(18, -124, 132, 100);
  g.fillStyle(0xfff3fa).fillEllipse(18, -124, 110, 78);
  g.fillStyle(c);
  for (const [x, y] of [[-14, -132], [4, -146], [28, -148], [48, -134], [-4, -116], [18, -128], [40, -114], [12, -104], [30, -98], [58, -120]]) {
    g.fillCircle(x, y, 5);
  }
}

// The hotdog knight: bun armour, helmet, mustard and a fork as lance
export function drawKnightBody(g: G): void {
  const c = COLORS.sausage;
  marker(g, [[-28, 120], [-30, 180]], 20, c);
  marker(g, [[30, 120], [32, 180]], 20, c);
  // Fork
  marker(g, [[146, 170], [146, -90]], 12, COLORS.bunLine);
  marker(g, [[120, -150], [120, -104], [146, -90], [172, -104], [172, -150]], 10, COLORS.ink);
  marker(g, [[146, -90], [146, -155]], 10, COLORS.ink);
  // Arms
  marker(g, curve([-80, 5], [-140, 20], [-104, 74]), 18, c);
  marker(g, curve([80, 5], [120, 0], [146, 40]), 18, c);
  // Bun halves left and right
  for (const side of [-1, 1]) {
    const half = curve([side * 60, -70], [side * 98, 20], [side * 48, 112], 24);
    marker(g, half, 72, COLORS.bunLine);
    marker(g, half, 54, COLORS.bun);
  }
  const spine = curve([2, -90], [-6, 0], [0, 100], 30);
  marker(g, spine, 126, c);
  marker(g, spine, 104, COLORS.sausageFill);
  marker(g, [[-34, 58], [-14, 74], [6, 58], [26, 74], [38, 62]], 13, COLORS.mustard);
  marker(g, [[-26, 92], [-8, 108], [12, 92], [30, 106]], 13, COLORS.mustard);
  // Helmet with a ketchup plume
  marker(g, curve([4, -166], [30, -226], [84, -178]), 24, COLORS.hp);
  g.fillStyle(COLORS.ink).fillEllipse(2, -122, 148, 104);
  g.fillStyle(COLORS.steel).fillEllipse(2, -122, 130, 86);
  marker(g, [[-74, -98], [78, -98]], 20, COLORS.ink);
  marker(g, [[-72, -98], [76, -98]], 9, 0xe3e8ed);
}

// The second boss: a sausage deep inside a baguette, with beret, moustache and scarf
export function drawFrenchdogBody(g: G, withBeret = true): void {
  const c = COLORS.sausage;
  marker(g, [[-30, 130], [-34, 180]], 20, c);
  marker(g, [[30, 130], [34, 180]], 20, c);
  marker(g, curve([-84, 40], [-150, 30], [-118, -30]), 18, c);
  marker(g, curve([84, 40], [150, 60], [112, 100]), 18, c);
  // The sausage looks out at the top
  const spine = curve([4, -120], [-4, -60], [0, 20], 20);
  marker(g, spine, 126, c);
  marker(g, spine, 104, COLORS.sausageFill);
  // Baguette with cuts
  const bread = curve([0, 40], [-8, 70], [0, 100], 16);
  marker(g, bread, 184, COLORS.bunLine);
  marker(g, bread, 162, COLORS.bun);
  for (const y of [66, 104, 142]) marker(g, curve([-44, y + 14], [0, y - 16], [46, y - 12]), 13, 0xfff3d6);
  // Striped scarf
  marker(g, curve([-72, 14], [0, 44], [72, 14]), 34, COLORS.ink);
  marker(g, curve([-72, 14], [0, 44], [72, 14]), 24, 0xffffff);
  for (const x of [-48, -16, 16, 48]) marker(g, [[x, 16 + (1 - Math.abs(x) / 72) * 6], [x, 36 + (1 - Math.abs(x) / 72) * 6]], 11, COLORS.hp);
  if (withBeret) drawBeret(g, -10, -166);
  else for (const lean of [-16, 0, 16]) marker(g, curve([lean / 2, -178], [lean, -196], [lean * 1.8, -204]), 7, COLORS.ink);
}

export function drawBeret(g: G, x = 0, y = 0): void {
  g.fillStyle(COLORS.ink).fillEllipse(x, y, 180, 66);
  g.fillStyle(0x4f6fd0).fillEllipse(x, y, 162, 48);
  marker(g, [[x, y - 24], [x + 6, y - 44]], 11, COLORS.ink);
}

// Dark glasses for the dancing sausage
export function drawGlasses(g: G): void {
  g.fillStyle(COLORS.ink).fillRoundedRect(-54, -62, 48, 36, 12).fillRoundedRect(4, -62, 48, 36, 12);
  marker(g, [[-60, -56], [58, -56]], 9, COLORS.ink);
  marker(g, [[-42, -52], [-34, -38]], 6, 0xffffff);
  marker(g, [[16, -52], [24, -38]], 6, 0xffffff);
}

// Somebody hides in here
export function drawBush(g: G): void {
  const leaves = [[-78, 20, 56], [78, 20, 56], [-36, -34, 60], [40, -30, 58], [0, 26, 70]];
  g.fillStyle(COLORS.grass);
  for (const [x, y, r] of leaves) g.fillCircle(x, y, r);
  g.fillStyle(COLORS.leafDark);
  for (const [x, y, r] of leaves) g.fillCircle(x, y, r - 9);
  g.fillStyle(COLORS.leaf);
  for (const [x, y, r] of [[-60, -4, 20], [50, -52, 20], [84, 14, 16]]) g.fillCircle(x, y, r);
  g.fillStyle(COLORS.ink).fillEllipse(0, 2, 124, 58);
  for (const x of [-28, 28]) {
    g.fillStyle(0xffffff).fillEllipse(x, 2, 42, 38);
    g.fillStyle(COLORS.sausage).fillCircle(x + 4, 4, 11);
  }
}

export function drawBananaPeel(g: G): void {
  const flaps = [curve([0, -34], [-90, -40], [-140, 26]), curve([0, -34], [90, -40], [140, 26]), curve([0, -34], [-30, 0], [-34, 34]), curve([0, -34], [44, 0], [48, 32])];
  for (const [width, color] of [[36, COLORS.bunLine], [22, COLORS.mustard]]) for (const flap of flaps) marker(g, flap, width, color);
  marker(g, [[0, -34], [6, -48]], 16, COLORS.bunLine);
}

// Drawn on top of the face
export function drawMoustache(g: G): void {
  for (const side of [-1, 1]) marker(g, curve([-2, -22], [side * 30 - 2, -4], [side * 52 - 2, -36]), 11, COLORS.ink);
}

export function drawBerries(g: G): void {
  marker(g, curve([0, -20], [8, -50], [30, -58]), 8, COLORS.grass);
  g.fillStyle(COLORS.grass).fillEllipse(30, -56, 44, 24);
  for (const [x, y] of [[-26, 2], [24, 4], [0, -16], [0, 26]]) {
    g.fillStyle(0xb8322d).fillCircle(x, y, 27);
    g.fillStyle(COLORS.hpSoft).fillCircle(x, y, 20);
    g.fillStyle(0xffffff).fillCircle(x - 7, y - 7, 6);
  }
}

// A drumstick
export function drawMeal(g: G): void {
  for (const [width, color] of [[30, COLORS.ink], [18, 0xffffff]]) {
    marker(g, [[20, 20], [62, 56]], width, color);
    g.fillStyle(color).fillCircle(70, 48, width / 2 + 3).fillCircle(56, 66, width / 2 + 3);
  }
  g.fillStyle(COLORS.bunLine).fillEllipse(-14, -10, 116, 100);
  g.fillStyle(0xd98b4a).fillEllipse(-14, -10, 98, 82);
  g.fillStyle(0xf3c08c).fillEllipse(-34, -28, 34, 20);
}

export function drawBone(g: G): void {
  for (const [width, color] of [[38, COLORS.ink], [24, COLORS.hp]]) {
    marker(g, [[-46, 0], [46, 0]], width, color);
    for (const [x, y] of [[-54, -15], [-54, 15], [54, -15], [54, 15]]) g.fillStyle(color).fillCircle(x, y, width / 2 + 3);
  }
}

export function drawChest(g: G): void {
  g.fillStyle(COLORS.ink).fillRoundedRect(-70, -52, 140, 104, 24);
  g.fillStyle(COLORS.bun).fillRoundedRect(-62, -44, 124, 88, 18);
  g.fillStyle(COLORS.ink).fillRect(-66, -10, 132, 8);
  g.fillStyle(COLORS.ink).fillRoundedRect(-20, -26, 40, 44, 8);
  g.fillStyle(COLORS.mustard).fillRoundedRect(-13, -19, 26, 30, 5);
}

// The closed bun he hides in, only the eyes peek out
export function drawBunShield(g: G): void {
  g.fillStyle(COLORS.bunLine).fillEllipse(0, 0, 300, 350);
  g.fillStyle(COLORS.bun).fillEllipse(0, 0, 278, 328);
  for (const [x, y] of [[-60, -110], [0, -130], [58, -106], [-88, 30], [84, 20], [-50, 80], [10, 60], [56, 96], [-6, 120]]) {
    g.fillStyle(0xfff3d6).fillEllipse(x, y, 20, 12);
  }
  g.fillStyle(COLORS.ink).fillEllipse(0, -40, 170, 56);
  g.fillStyle(0xffffff);
  g.fillEllipse(-32, -40, 34, 26);
  g.fillEllipse(32, -40, 34, 26);
  g.fillStyle(COLORS.sausage);
  g.fillCircle(-28, -40, 8);
  g.fillCircle(28, -40, 8);
}

// White with green dots and a thin black line, like in the drawing
const EGG_DOTS = [[-25, -42, 12], [22, -35, 14.5], [-16, 3, 14], [22, 36, 15], [-41, 33, 8]];

export function drawEgg(g: G): void {
  // An even egg shape, a bit narrower at the top
  const shape = new Phaser.Geom.Polygon(
    Array.from({ length: 97 }, (_, i) => {
      const angle = (i / 96) * Math.PI * 2;
      return new Phaser.Math.Vector2(45 * Math.sin(angle) * (1 - 0.17 * Math.cos(angle)), -59 * Math.cos(angle));
    }),
  );
  g.fillStyle(0xffffff).fillPoints(shape.points, true);
  g.fillStyle(0x14903c);
  for (const [x, y, r] of EGG_DOTS) {
    // Dots at the edge end at the outline
    const dot = Array.from({ length: 48 }, (_, i) => {
      const angle = (i / 48) * Math.PI * 2;
      let reach = r;
      while (reach > 0 && !shape.contains(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach)) reach -= 0.5;
      return new Phaser.Math.Vector2(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    });
    g.fillPoints(dot, true);
  }
  marker(g, shape.points.map(({ x, y }): Point => [x, y]), 4, COLORS.ink);
}

// 'tongue' and 'silly' are for teasing
export type Mood = 'angry' | 'laugh' | 'defeated' | 'tongue' | 'silly';

export function drawSausageFace(g: G, mood: Mood): void {
  const c = COLORS.sausage;
  g.clear();
  if (mood === 'defeated') {
    for (const x of [-24, 20]) {
      marker(g, [[x - 11, -56], [x + 11, -34]], 8, c);
      marker(g, [[x + 11, -56], [x - 11, -34]], 8, c);
    }
    marker(g, curve([-18, 2], [-2, -16], [14, 2]), 8, c);
    return;
  }
  if (mood === 'tongue') {
    // One eye squeezed shut, the other wide open, tongue out
    marker(g, [[-36, -46], [-16, -38], [-36, -30]], 8, c);
    g.fillStyle(c).fillCircle(20, -40, 17).fillStyle(0xffffff).fillCircle(20, -40, 11).fillStyle(c).fillCircle(18, -38, 6);
    marker(g, curve([6, -66], [20, -78], [36, -64]), 8, c);
    marker(g, curve([-26, -12], [-2, 4], [22, -12]), 9, c);
    marker(g, [[2, 2], [4, 26]], 28, c);
    marker(g, [[2, 0], [4, 25]], 17, COLORS.hp);
    marker(g, [[3, 4], [4, 20]], 4, c);
    return;
  }
  if (mood === 'silly') {
    // Cross-eyed with a crooked tongue
    for (const [x, look] of [[-22, 6], [18, -6]]) {
      g.fillStyle(c).fillCircle(x, -42, 19).fillStyle(0xffffff).fillCircle(x, -42, 13).fillStyle(c).fillCircle(x + look, -39, 6);
    }
    marker(g, curve([-28, -8], [-14, 6], [-2, -8], 8), 8, c);
    marker(g, curve([-2, -8], [10, 6], [24, -8], 8), 8, c);
    marker(g, curve([12, 0], [18, 20], [32, 22]), 25, c);
    marker(g, curve([12, -1], [18, 18], [31, 21]), 14, COLORS.hp);
    return;
  }
  // Angry eyebrows
  marker(g, [[-36, -72], [-14, -58]], 9, c);
  marker(g, [[32, -72], [10, -58]], 9, c);
  if (mood === 'laugh') {
    marker(g, curve([-34, -34], [-24, -52], [-14, -34]), 7, c);
    marker(g, curve([10, -34], [20, -52], [30, -34]), 7, c);
    g.fillStyle(c);
    g.fillEllipse(-4, -2, 48, 40);
    g.fillStyle(COLORS.hp);
    g.fillEllipse(-4, 8, 26, 14);
    return;
  }
  g.fillStyle(c);
  g.fillCircle(-24, -38, 8);
  g.fillCircle(20, -38, 8);
  marker(g, curve([-18, 2], [-2, -14], [14, 2]), 8, c);
}

// Traced from the sketch: a flared blade with a double line along the edge, the handle comes out below.
// The head sits around (0, 0), the handle points straight down.
export function drawAxe(g: G, handleLength: number, line: number): void {
  const handle = curve([4, -10], [12, handleLength / 2], [0, handleLength], 24);
  marker(g, handle, 40 + line, COLORS.ink);
  marker(g, handle, 40 - line, 0xa8713c);
  const head: Point[] = [
    ...curve([-135, -192], [-50, -118], [51, -144], 14),
    [86, -123], [81, 20], [-9, 6],
    ...curve([-9, 6], [-62, 28], [-110, 115], 14),
    ...curve([-110, 115], [-215, -10], [-135, -192], 24),
  ];
  g.fillStyle(0xe3e8ed).fillPoints(head.map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
  marker(g, head, line, COLORS.ink);
  marker(g, curve([-103, -166], [-166, -20], [-88, 84], 24), line * 0.8, COLORS.ink);
}

export function drawDinoHead(g: G): void {
  const c = COLORS.dino;
  g.fillStyle(c);
  g.fillRoundedRect(-38, -34, 72, 46, 20);
  g.fillRoundedRect(-4, -30, 38, 80, 12);
  g.fillStyle(COLORS.dinoEye);
  g.fillCircle(-3, -18, 6);
  marker(g, [[-34, 0], [-26, -6], [-18, 0], [-10, -6], [-2, 0]], 4, COLORS.ink);
}

// Line that gets thinner (or thicker) towards its end
export function taper(g: G, points: Point[], from: number, to: number, color: number): void {
  points.slice(1).forEach((point, i) => {
    marker(g, [points[i], point], from + ((to - from) * (i + 1)) / (points.length - 1), color);
  });
}

export function drawHeart(g: G): void {
  g.fillStyle(COLORS.hp);
  g.fillCircle(-15, -10, 18);
  g.fillCircle(15, -10, 18);
  g.fillTriangle(-31, -1, 31, -1, 0, 34);
}

// Castle of the boss, its feet stand at y = 850
export function drawCastle(g: G, withGate = false): void {
  g.fillStyle(COLORS.castle);
  g.fillRect(620, 430, 1000, 420);
  for (const [x, top] of [[560, 300], [1000, 220], [1520, 300]]) {
    g.fillRect(x, top, 170, 550);
    for (const tooth of [0, 65, 130]) g.fillRect(x + tooth, top - 36, 40, 40);
    g.lineStyle(8, COLORS.ink, 0.35).lineBetween(x + 85, top - 36, x + 85, top - 120);
    g.fillStyle(COLORS.hpSoft).fillTriangle(x + 88, top - 120, x + 88, top - 70, x + 160, top - 95);
    g.fillStyle(COLORS.castle);
  }
  for (let x = 740; x < 1500; x += 90) g.fillRect(x, 396, 46, 40);
  if (!withGate) return;
  g.fillStyle(COLORS.bunLine).fillCircle(1085, 680, 105).fillRect(980, 680, 210, 170);
  g.fillStyle(COLORS.bun).fillCircle(1085, 680, 88).fillRect(997, 680, 176, 170);
  g.lineStyle(8, COLORS.bunLine).lineBetween(1085, 592, 1085, 850);
}

// The nest under the eggs
export function drawStraw(g: G): void {
  for (const [y, half] of [[10, 78], [26, 70], [40, 54]]) marker(g, curve([-half, y - 8], [0, y + 16], [half, y - 8]), 17, COLORS.bun);
}

// Sits on the tied end of a sausage
export function drawCrown(g: G): void {
  const crown: Point[] = [[-62, -128], [-70, -212], [-32, -172], [8, -226], [44, -172], [84, -212], [74, -128], [-62, -128]];
  g.fillStyle(COLORS.mustard).fillPoints(crown.map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
  marker(g, crown, 9, COLORS.bunLine);
  g.fillStyle(COLORS.hp).fillCircle(6, -152, 11);
}
