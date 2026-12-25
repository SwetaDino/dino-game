import { curve, marker, type G, type Point } from '../draw';
import { COLORS } from '../theme';
import { eyes, filled, NIGHT, oval, plainBody, type Figure } from './figures';

// The land of dances and spices: turbans, painted elephants and a prince who cooks far too hot

const PINK = 0xe8628f;
const ORANGE = 0xf28b3c;
const GOLD = 0xf7c81e;
const TEAL = 0x2fa8a0;
const CURRY = 0xe3a21a;
const ROSE = 0xf2a99a;
const ROSE_LINE = 0xb5604f;

const flowers = (g: G, points: Point[], r = 8): void => {
  points.forEach(([x, y], i) => g.fillStyle(i % 2 ? GOLD : ORANGE).fillCircle(x, y, r));
};

// Wound cloth with a jewel and a feather. It stands on (0, 0) and is about 150 wide.
function turban(g: G, color: number, light: number, feather = true): void {
  if (feather) {
    marker(g, curve([10, -60], [20, -98], [48, -108]), 9, COLORS.ink);
    oval(g, 54, -106, 42, 32, 0x3fae8c, COLORS.ink, 6);
    g.fillStyle(GOLD).fillEllipse(55, -105, 26, 19).fillStyle(0x2c5fa8).fillCircle(56, -105, 7);
  }
  g.fillStyle(COLORS.ink).fillEllipse(0, -36, 166, 98).fillStyle(color).fillEllipse(0, -36, 148, 80);
  // Folds that cross in the middle
  marker(g, curve([-66, -14], [-34, -68], [40, -66]), 9, light);
  marker(g, curve([-46, -4], [-6, -44], [66, -40]), 9, light);
  marker(g, curve([66, -14], [34, -34], [0, -22]), 9, light);
  marker(g, curve([-74, -6], [0, 16], [74, -6]), 25, COLORS.ink);
  marker(g, curve([-74, -6], [0, 16], [74, -6]), 13, light);
  oval(g, 2, -34, 20, 26, 0xe0524a, GOLD, 6);
  g.fillStyle(0xffffff).fillCircle(-2, -40, 4);
}

const onHead = (color: number, light: number, x = 2, y = -114, feather = true) => (g: G): void => {
  g.save();
  g.translateCanvas(x, y);
  turban(g, color, light, feather);
  g.restore();
};

// Curled up at both ends
function moustache(g: G, x: number, y: number, size: number): void {
  for (const side of [-1, 1]) {
    const half = curve([x, y], [x + side * 34 * size, y + 20 * size], [x + side * 52 * size, y - 16 * size]);
    marker(g, half, 15 * size, COLORS.ink);
    marker(g, half.slice(-4), 9 * size, COLORS.ink);
  }
}

const raja: Figure = {
  width: 440,
  height: 540,
  body: (g) => {
    for (const x of [-34, 36]) {
      marker(g, [[x, 126], [x, 172]], 38, COLORS.ink);
      marker(g, [[x, 126], [x, 170]], 25, 0xfff3d6);
      // Shoes with curled tips
      const shoe = curve([x - Math.sign(x) * 10, 182], [x + Math.sign(x) * 34, 192], [x + Math.sign(x) * 38, 162]);
      marker(g, shoe, 21, COLORS.ink);
      marker(g, shoe, 10, GOLD);
    }
    plainBody(g, COLORS.sausage, COLORS.sausageFill, 22);
    // A long embroidered coat
    marker(g, [[-1, 56], [0, 72]], 196, COLORS.ink);
    marker(g, [[-1, 56], [0, 72]], 180, 0xa8357d);
    marker(g, [[0, -14], [0, 142]], 34, GOLD);
    for (const y of [14, 42, 70, 140]) g.fillStyle(0xe0524a).fillCircle(0, y, 7);
    for (const side of [-1, 1]) {
      for (const [x, y] of [[52, 20], [66, 62], [44, 78], [50, 134]]) {
        for (let i = 0; i < 4; i++) g.fillStyle(0xf59ac0).fillCircle(side * x + Math.cos(i * 1.571) * 6, y + Math.sin(i * 1.571) * 6, 5);
        g.fillStyle(GOLD).fillCircle(side * x, y, 4);
      }
      const sleeve = curve([side * 90, 20], [side * 162, 34], [side * 116, 92]);
      marker(g, sleeve, 48, COLORS.ink);
      marker(g, sleeve, 33, 0xa8357d);
      g.fillStyle(COLORS.ink).fillCircle(side * 106, 104, 24).fillStyle(COLORS.sausageFill).fillCircle(side * 106, 104, 16);
    }
    marker(g, [[-92, 112], [92, 112]], 27, COLORS.ink);
    marker(g, [[-90, 112], [90, 112]], 15, TEAL);
    // A necklace of chillies, he eats them like sweets
    marker(g, curve([-68, -14], [0, 66], [68, -14]), 7, COLORS.ink);
    for (const [x, y, lean] of [[-44, 12, -8], [-22, 24, -4], [0, 29, 2], [22, 24, 6], [44, 12, 10]]) {
      marker(g, [[x, y], [x + lean, y + 24]], 17, 0xb8322d);
      marker(g, [[x, y], [x + lean * 0.7, y + 18]], 10, 0xf0483e);
      g.fillStyle(0x4f9650).fillCircle(x, y - 5, 6);
    }
  },
  face: [2, -66, 0.95],
  top: (g) => {
    g.save();
    g.translateCanvas(4, -136);
    g.scaleCanvas(1.2, 1.05);
    turban(g, GOLD, 0xffeb9a);
    g.restore();
    // It curls around his mouth and hangs over it a little
    moustache(g, 2, -57, 1.1);
  },
};

function dome(g: G, x: number, y: number, w: number, color: number, line: number): void {
  const right: Point[] = [...curve([x + w * 0.4, y], [x + w * 0.66, y - w * 0.36], [x + w * 0.24, y - w * 0.68], 8), [x, y - w * 0.94]];
  filled(g, [...right, ...right.slice(0, -1).reverse().map(([px, py]): Point => [2 * x - px, py])], color, line, 5);
  marker(g, [[x, y - w * 0.94], [x, y - w * 1.14]], 5, GOLD);
  g.fillStyle(GOLD).fillCircle(x, y - w * 1.14, 5);
}

function arch(g: G, x: number, bottom: number, w: number, h: number, color: number): void {
  g.fillStyle(color).fillRect(x - w / 2, bottom - h * 0.6, w, h * 0.6);
  g.fillTriangle(x - w / 2, bottom - h * 0.6, x + w / 2, bottom - h * 0.6, x, bottom - h).fillEllipse(x, bottom - h * 0.6, w, h * 0.44);
}

export const INDIA = {
  sausages: {
    s: {
      width: 310,
      height: 490,
      body: (g: G) => {
        plainBody(g);
        // An open waistcoat
        for (const side of [-1, 1]) filled(g, [[side * 66, -22], [side * 26, -22], [side * 38, 62], [side * 70, 66]], TEAL, COLORS.ink, 6);
        for (const side of [-1, 1]) flowers(g, [[side * 34, -8], [side * 38, 12], [side * 42, 32], [side * 45, 50]], 5);
        marker(g, [[-60, 92], [62, 92]], 22, ORANGE);
        marker(g, [[40, 96], [48, 132]], 15, ORANGE);
      },
      face: [0, -44, 0.95],
      top: (g: G) => {
        onHead(ORANGE, 0xffc27a)(g);
        moustache(g, 0, -27, 0.72);
      },
    },
    // A film star in a sari
    m: {
      width: 310,
      height: 490,
      body: (g: G) => {
        plainBody(g);
        marker(g, [[-1, 70], [0, 108]], 156, COLORS.ink);
        marker(g, [[-1, 70], [0, 108]], 142, PINK);
        filled(g, [[-68, 104], [68, 104], [88, 164], [-88, 164]], PINK, COLORS.ink, 7);
        marker(g, [[-84, 158], [84, 158]], 12, GOLD);
        marker(g, curve([-68, 90], [0, 60], [62, -18]), 46, COLORS.ink);
        marker(g, curve([-68, 90], [0, 60], [62, -18]), 33, 0xf7a1c0);
        marker(g, curve([-62, 100], [8, 72], [70, -4]), 8, GOLD);
      },
      face: [0, -46, 0.95],
      top: (g: G) => {
        onHead(PINK, 0xffc1d8, 2, -114, false)(g);
        // Flowers on both sides
        for (const side of [-1, 1]) flowers(g, [[side * 76, -112], [side * 80, -94], [side * 79, -76], [side * 75, -60]], 10);
      },
    },
    // Plays a drum that is bigger than his belly
    b: {
      width: 310,
      height: 490,
      body: (g: G) => {
        plainBody(g, COLORS.sausage, COLORS.sausageFill, 12);
        marker(g, [[-2, 82], [0, 116]], 160, COLORS.ink);
        marker(g, [[-2, 82], [0, 116]], 146, 0xfff3d6);
        marker(g, curve([-54, -10], [20, 20], [66, 54]), 13, ORANGE);
        marker(g, [[-66, 72], [66, 72]], 92, COLORS.ink);
        marker(g, [[-66, 72], [66, 72]], 77, 0xc0622f);
        for (let i = 0; i < 5; i++) marker(g, [[-60 + i * 26, 38], [-47 + i * 26, 106], [-34 + i * 26, 38]], 5, 0xffe3a3);
        for (const side of [-1, 1]) oval(g, side * 88, 72, 34, 84, 0xfff3d6, COLORS.ink, 7);
        for (const side of [-1, 1]) g.fillStyle(NIGHT).fillEllipse(side * 88, 72, 14, 34);
      },
      face: [0, -46, 0.95],
      top: onHead(0x3f7fd0, 0xa9cdf5),
    },
  } satisfies Record<'s' | 'm' | 'b', Figure>,

  boss: raja,
  turban: (g: G): void => turban(g, GOLD, 0xffeb9a),

  // A mango tree, decorated for a party
  plant: (g: G): void => {
    const trunk = curve([-6, 170], [10, 90], [0, 10]);
    marker(g, trunk, 46, 0x8a5a36);
    marker(g, trunk, 31, 0xb98254);
    const crown = [[-78, -10, 58], [78, -10, 58], [-52, -76, 62], [52, -76, 62], [0, -20, 66], [0, -116, 58]];
    g.fillStyle(0x3f8a4e);
    for (const [x, y, r] of crown) g.fillCircle(x, y, r);
    g.fillStyle(0x74b867);
    for (const [x, y, r] of crown) g.fillCircle(x, y, r - 9);
    g.fillStyle(0xa3d58c);
    for (const [x, y, r] of crown) g.fillCircle(x - r * 0.25, y - r * 0.32, r * 0.3);
    for (const [x, y] of [[-88, 6], [-34, -56], [40, -92], [84, -4], [16, 6]]) {
      g.fillStyle(0xc9671f).fillEllipse(x, y, 34, 44).fillStyle(0xffb53d).fillEllipse(x, y, 24, 34).fillStyle(0xf28b5c).fillEllipse(x + 5, y - 6, 11, 16);
    }
    flowers(g, curve([-126, -30], [0, 66], [126, -30], 22), 10);
    flowers(g, curve([-98, -96], [0, -10], [98, -96], 18), 9);
  },

  // A little pink palace
  house: (g: G): void => {
    dome(g, 0, -40, 108, 0xfff3d6, ROSE_LINE);
    for (const side of [-1, 1]) dome(g, side * 96, 0, 56, TEAL, ROSE_LINE);
    g.fillStyle(ROSE_LINE).fillRect(-128, -4, 256, 180).fillRect(-66, -46, 132, 60);
    g.fillStyle(ROSE).fillRect(-120, 4, 240, 166).fillRect(-58, -38, 116, 60);
    marker(g, [[-124, 28], [124, 28]], 11, 0xfff3d6);
    for (const x of [-32, 0, 32]) arch(g, x, 14, 22, 40, NIGHT);
    for (const side of [-1, 1]) {
      arch(g, side * 86, 106, 44, 62, 0xfff3d6);
      arch(g, side * 86, 102, 31, 50, 0x3f8f97);
    }
    arch(g, 0, 174, 86, 134, 0xfff3d6);
    arch(g, 0, 174, 66, 114, 0x9c4a6c);
    marker(g, [[0, 70], [0, 172]], 4, GOLD);
    for (const x of [-10, 10]) g.fillStyle(GOLD).fillCircle(x, 126, 5);
    flowers(g, curve([-120, 34], [-60, 66], [0, 38], 12), 7);
    flowers(g, curve([0, 38], [60, 66], [120, 34], 12), 7);
  },

  // A white palace that mirrors itself in the water
  horizon: (g: G): void => {
    const [white, shade] = [0xfffaf0, 0xd9c3b8];
    for (const x of [-250, 250, -176, 176]) {
      const top = Math.abs(x) > 200 ? -58 : -28;
      g.fillStyle(shade).fillRect(x - 12, top, 24, 170 - top).fillStyle(white).fillRect(x - 8, top, 16, 170 - top);
      for (const y of [top + 4, top + 58]) g.fillStyle(shade).fillRect(x - 17, y, 34, 7);
      dome(g, x, top, 32, white, shade);
    }
    dome(g, 0, 6, 138, white, shade);
    for (const side of [-1, 1]) dome(g, side * 82, 22, 50, white, shade);
    g.fillStyle(shade).fillRect(-126, 16, 252, 124).fillStyle(white).fillRect(-119, 23, 238, 112);
    arch(g, 0, 136, 70, 100, shade);
    arch(g, 0, 136, 52, 82, 0xb89aa6);
    for (const x of [-88, 88]) for (const y of [76, 132]) arch(g, x, y, 32, 42, shade);
    g.fillStyle(0x9fd8e2).fillRect(-290, 138, 580, 22);
    for (const x of [-210, -80, 60, 190]) marker(g, [[x - 24, 148], [x + 24, 148]], 4, 0xffffff);
  },

  // Somebody sits in the curry
  hiding: (g: G): void => {
    for (const [x, lean] of [[-58, -12], [0, 14], [58, -10]]) marker(g, curve([x, -62], [x + lean * 2, -84], [x + lean * 0.4, -108]), 9, 0xffffff);
    g.fillStyle(COLORS.ink).fillEllipse(0, 42, 234, 128).fillStyle(0xc0793a).fillEllipse(0, 42, 214, 108);
    g.fillStyle(0xe3a66a).fillEllipse(-60, 44, 32, 56);
    for (const side of [-1, 1]) marker(g, curve([side * 108, 14], [side * 146, 22], [side * 110, 50]), 12, COLORS.ink);
    g.fillStyle(COLORS.ink).fillEllipse(0, -10, 222, 78).fillStyle(CURRY).fillEllipse(0, -8, 198, 58);
    for (const [x, y, color] of [[-72, -12, 0xe0524a], [70, -16, 0x5fa04e], [-48, 8, 0x5fa04e], [54, 8, 0xf0483e]]) g.fillStyle(color).fillEllipse(x, y, 24, 12);
    eyes(g, -14);
    marker(g, [[-84, 66], [84, 66]], 7, GOLD);
  },

  // A mango
  thing: (g: G): void => {
    oval(g, 0, 8, 84, 98, 0xffb53d, COLORS.ink, 8);
    g.fillStyle(0xf28b5c).fillEllipse(17, -8, 40, 58).fillStyle(0xffd88a).fillEllipse(-22, 4, 13, 38);
    marker(g, [[2, -46], [8, -62]], 9, 0x7d4a22);
    filled(g, curve([8, -58], [34, -86], [58, -62], 8).concat(curve([58, -62], [34, -48], [8, -58], 8)), 0x74b867, COLORS.ink, 6);
  },

  // A baby elephant, painted for the parade
  elephant: (g: G): void => {
    const [line, skin] = [0x5d7488, 0x9fb7c9];
    marker(g, curve([54, -8], [72, 4], [68, 24]), 6, line);
    for (const x of [-20, 2, 24, 42]) {
      marker(g, [[x, 24], [x, 54]], 23, line);
      marker(g, [[x, 24], [x, 52]], 14, skin);
    }
    oval(g, 14, 2, 86, 66, skin, line, 5);
    marker(g, curve([-46, -20], [-82, 6], [-66, 36]), 22, line);
    marker(g, curve([-46, -20], [-82, 6], [-66, 36]), 13, skin);
    oval(g, -36, -22, 54, 50, skin, line, 5);
    oval(g, -16, -20, 30, 42, 0xc6d6e2, line, 5);
    g.fillStyle(COLORS.ink).fillCircle(-46, -24, 4);
    // The blanket
    filled(g, [[-2, -31], [38, -30], [44, 14], [-6, 14]], PINK, 0xa8357d, 4);
    marker(g, [[-4, 10], [42, 10]], 7, GOLD);
    g.fillStyle(GOLD).fillCircle(18, -10, 8).fillStyle(TEAL).fillCircle(18, -10, 4);
    flowers(g, [[-54, -42], [-44, -47], [-33, -48], [-22, -45]], 5);
  },

  // Bowls with heaps of spices
  spices: (g: G): void => {
    for (const [x, y, color, line] of [[-30, 0, 0xe0524a, 0xa83730], [30, 0, 0xf7c81e, 0xb98a10], [0, 18, 0x5fb06a, 0x3c7a48]]) {
      filled(g, [[x - 23, y], [x, y - 36], [x + 23, y]], color, line, 4);
      filled(g, [[x - 29, y], [x + 29, y], [x + 17, y + 21], [x - 17, y + 21]], 0xc0793a, 0x7d4a22, 4);
    }
  },
};
