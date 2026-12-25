import { curve, drawBeret, drawSausageBody, marker, type G, type Point } from '../draw';
import { COLORS } from '../theme';
import { eyes, filled, NIGHT, oval, plainBody, type Figure } from './figures';

// The picnic is in France, the snowy mountains are in Finland

const BLUE = 0x3f62b8;
const RED = 0xe0524a;
const CRUST = 0xd9984a;

function baguette(g: G, from: Point, to: Point): void {
  marker(g, [from, to], 34, 0x8f5a2a);
  marker(g, [from, to], 24, CRUST);
  for (const share of [0.2, 0.5, 0.8]) {
    const [x, y] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
    marker(g, [[x - 7, y - 5], [x + 7, y + 5]], 6, 0xf9dfae);
  }
}

const stripes = (g: G): void => {
  for (const y of [26, 52, 78, 104]) marker(g, curve([-54, y - 4], [0, y + 8], [54, y - 4]), 10, BLUE);
};

export const FRANCE = {
  sausages: {
    // An artist with beret and striped shirt
    s: { width: 310, body: (g: G) => { drawSausageBody(g); stripes(g); }, top: (g: G) => { drawBeret(g, 4, -112); marker(g, curve([-46, 12], [0, 32], [46, 12]), 13, RED); } },
    // A cook
    m: {
      width: 310,
      body: (g: G) => {
        plainBody(g);
        for (const y of [44, 72, 100]) for (const x of [-16, 16]) g.fillStyle(0xffffff).fillCircle(x, y, 8);
        marker(g, [[-54, 14], [54, 14]], 15, 0xffffff);
        g.fillStyle(BLUE).fillTriangle(0, 16, -26, 4, -24, 34).fillTriangle(0, 16, 26, 4, 24, 34);
      },
      face: [0, -24, 1],
      top: (g: G) => {
        g.fillStyle(NIGHT).fillEllipse(2, -152, 160, 82).fillRect(-54, -148, 112, 48);
        g.fillStyle(0xffffff).fillEllipse(2, -152, 144, 66).fillRect(-46, -148, 96, 40);
        for (const x of [-20, 4, 28]) marker(g, [[x, -130], [x, -112]], 4, 0xc9d1da);
      },
    },
    // Carries a baguette and will not share it
    b: { width: 310, holds: true, body: (g: G) => { drawSausageBody(g); stripes(g); baguette(g, [66, 104], [128, -96]); }, top: (g: G) => drawBeret(g, 4, -112) },
  } satisfies Record<'s' | 'm' | 'b', Figure>,

  // A small bakery with a striped awning
  house: (g: G): void => {
    g.fillStyle(0x8b7a9a).fillRect(-112, -46, 224, 220).fillStyle(0xfdf1dc).fillRect(-102, -36, 204, 200);
    filled(g, [[-128, -40], [-92, -122], [92, -122], [128, -40]], 0x7c8fc4, 0x54608c);
    for (const x of [-50, 50]) g.fillStyle(0x54608c).fillRoundedRect(x - 20, -106, 40, 52, 16).fillStyle(0xfff0b0).fillRoundedRect(x - 13, -98, 26, 40, 11);
    for (const x of [-60, 0, 60]) g.fillStyle(0x54608c).fillRect(x - 19, -24, 38, 48).fillStyle(0xbfe3f5).fillRect(x - 12, -17, 24, 34);
    g.fillStyle(0x7b4a3a).fillRect(-90, 74, 104, 74).fillStyle(0xbfe3f5).fillRect(-82, 82, 88, 58);
    for (const x of [-66, -44, -22]) baguette(g, [x, 132], [x + 10, 98]);
    g.fillStyle(BLUE).fillRoundedRect(38, 70, 48, 104, 8).fillStyle(COLORS.mustard).fillCircle(48, 126, 5);
    for (let i = 0; i < 8; i++) {
      g.fillStyle(i % 2 ? 0xffffff : RED).fillRect(-108 + i * 27, 38, 27, 24).fillCircle(-94.5 + i * 27, 62, 13.5);
    }
  },

  // The famous tower and hills full of lavender
  horizon: (g: G): void => {
    for (const [x, w, color] of [[-190, 330, 0xb8a5de], [200, 320, 0xc7b6e8], [0, 420, 0xa893d3]]) g.fillStyle(color).fillEllipse(x, 160, w, 110);
    const steel = 0x8d7c86;
    marker(g, curve([-64, 130], [-20, 40], [-7, -112]), 13, steel);
    marker(g, curve([64, 130], [20, 40], [7, -112]), 13, steel);
    marker(g, [[0, -108], [0, -146]], 6, steel);
    for (const [y, half] of [[66, 42], [0, 25], [-62, 14]]) marker(g, [[-half, y], [half, y]], 10, steel);
    marker(g, curve([-40, 112], [0, 58], [40, 112]), 8, steel);
    for (const [y, half] of [[66, 30], [0, 18]]) {
      marker(g, [[-half, y], [half * 0.6, y - 58]], 4, steel);
      marker(g, [[half, y], [-half * 0.6, y - 58]], 4, steel);
    }
    // Even the tower wears a beret
    g.fillStyle(BLUE).fillEllipse(0, -118, 46, 18);
  },

  // Somebody sits in the bread basket
  hiding: (g: G): void => {
    for (const [x, lean] of [[-66, -24], [-22, -8], [24, 10], [68, 26]]) baguette(g, [x, 20], [x + lean, -92]);
    oval(g, 0, 50, 216, 108, 0xc98f4e, 0x7d5230);
    for (const y of [24, 78]) marker(g, curve([-90, y], [0, y + 12], [90, y]), 7, 0x9c6a34);
    g.fillStyle(0x7d5230).fillEllipse(0, 52, 112, 46);
    eyes(g, 52);
  },

  lavender: (g: G): void => {
    for (const [x, h] of [[-24, 30], [-12, 40], [0, 46], [12, 40], [24, 30]]) {
      marker(g, [[x * 0.4, 38], [x, 38 - h]], 4, 0x7fa860);
      for (let i = 0; i < 4; i++) g.fillStyle(i % 2 ? 0xa57fd9 : 0x8a63c4).fillCircle(x * (1 - i * 0.05), 38 - h + i * 8 - 12, 6.5 - i * 0.4);
    }
  },

  pennants: (g: G): void => {
    for (const x of [-56, 56]) marker(g, [[x, 52], [x, -40]], 6, 0x9c7650);
    const line = curve([-56, -38], [0, -14], [56, -38], 7);
    marker(g, line, 3, NIGHT);
    line.slice(0, -1).forEach(([x, y], i) => g.fillStyle([BLUE, 0xffffff, RED][i % 3]).fillTriangle(x + 1, y, x + 15, y, x + 8, y + 20));
  },
};

// Pointed red hat with a white edge
function santaHat(g: G, x: number, y: number): void {
  const tip = [...curve([x - 62, y + 4], [x - 40, y - 96], [x + 48, y - 84]), [x + 96, y - 22], [x + 60, y - 32], [x + 64, y + 4]] as Point[];
  filled(g, tip, RED, NIGHT, 9);
  marker(g, [[x - 66, y + 6], [x + 68, y + 6]], 40, NIGHT);
  marker(g, [[x - 66, y + 6], [x + 68, y + 6]], 27, 0xffffff);
  g.fillStyle(NIGHT).fillCircle(x + 92, y - 14, 25).fillStyle(0xffffff).fillCircle(x + 92, y - 14, 18);
}

export const FINLAND = {
  sausages: {
    // Santa's little helpers
    s: { width: 310, body: (g: G) => { drawSausageBody(g); marker(g, curve([-54, 16], [0, 36], [54, 16]), 24, 0x4f9e63); marker(g, [[26, 26], [34, 76]], 20, 0x4f9e63); }, top: (g: G) => santaHat(g, 4, -98) },
    // Straight out of the sauna: towel, felt hat and steam
    m: {
      width: 310,
      holds: true,
      body: (g: G) => {
        plainBody(g, COLORS.sausage, 0xf9b3bd);
        marker(g, [[-2, 82], [0, 112]], 154, 0x8fa3b5);
        marker(g, [[-2, 82], [0, 112]], 142, 0xffffff);
        g.fillStyle(0xf9b3bd).fillRect(-58, 4, 116, 40);
        marker(g, [[-70, 48], [70, 48]], 12, 0x4fb3e8);
        marker(g, [[-66, 132], [66, 132]], 9, 0x4fb3e8);
        // A bunch of birch twigs
        marker(g, [[112, 72], [122, 20]], 11, 0x8a5a30);
        for (const [x, y] of [[104, 2], [122, -18], [142, 0], [112, -30], [136, -34]]) g.fillStyle(0x7fae3e).fillEllipse(x, y, 25, 33);
      },
      face: [0, -20, 1],
      top: (g: G) => {
        filled(g, [...curve([-70, -98], [-56, -186], [4, -188]), ...curve([4, -188], [66, -186], [76, -98])], 0xd8cfc0, 0x8d8577);
        marker(g, [[-72, -96], [78, -96]], 16, 0x8d8577);
        for (const [x, y, r] of [[-112, -110, 14], [-128, -140, 20], [110, -118, 15], [128, -152, 21]]) g.fillStyle(0xffffff).fillCircle(x, y, r);
      },
    },
    // Dressed up as a reindeer
    b: {
      width: 310,
      body: (g: G) => {
        for (const side of [-1, 1]) {
          for (const [width, color] of [[23, NIGHT], [13, 0xb9854f]]) {
            marker(g, curve([side * 26, -116], [side * 60, -150], [side * 74, -188]), width, color);
            marker(g, [[side * 54, -146], [side * 98, -160]], width, color);
          }
        }
        plainBody(g);
        marker(g, [[-4, 62], [0, 104]], 140, NIGHT);
        marker(g, [[-4, 62], [0, 104]], 126, 0x3f8f7f);
        for (let i = 0; i < 6; i++) g.fillStyle(0xffffff).fillTriangle(-58 + i * 20, 92, -38 + i * 20, 92, -48 + i * 20, 74).fillTriangle(-58 + i * 20, 104, -38 + i * 20, 104, -48 + i * 20, 122);
      },
      face: [0, -34, 1],
      topIsFace: true,
      top: (g: G) => g.fillStyle(NIGHT).fillCircle(-2, -46, 17).fillStyle(RED).fillCircle(-2, -46, 12).fillStyle(0xffffff).fillCircle(-6, -50, 4),
    },
  } satisfies Record<'s' | 'm' | 'b', Figure>,

  // A sauna in the snow
  house: (g: G): void => {
    for (const [x, y, r] of [[70, -118, 14], [86, -144, 20], [68, -172, 15]]) g.fillStyle(0xffffff, 0.95).fillCircle(x, y, r);
    g.fillStyle(0x6b4428).fillRect(52, -108, 30, 70).fillRect(-108, 14, 216, 160);
    for (let i = 0; i < 6; i++) marker(g, [[-102, 30 + i * 26], [102, 30 + i * 26]], 18, i % 2 ? 0xb4713c : 0xc4824a);
    filled(g, [[-146, 32], [-6, -88], [146, 32]], 0xb4713c, 0x6b4428);
    filled(g, [[-154, 28], [-6, -100], [154, 28], [118, 28], [-6, -60], [-118, 28]], 0xffffff, 0xa9cbe0);
    g.fillStyle(0x6b4428).fillRoundedRect(-30, 70, 60, 104, 8).fillStyle(0xe0a35c).fillRoundedRect(-22, 78, 44, 96, 6);
    // A heart in the door
    g.fillStyle(0x6b4428).fillCircle(-6, 104, 8).fillCircle(6, 104, 8).fillTriangle(-13, 107, 13, 107, 0, 122);
    for (const x of [-70, 70]) g.fillStyle(0x6b4428).fillRect(x - 21, 62, 42, 42).fillStyle(0xffe08a).fillRect(x - 14, 69, 28, 28);
    g.fillStyle(0xffffff).fillEllipse(-92, 172, 90, 26).fillEllipse(92, 172, 90, 26);
  },

  // Northern lights over the mountains
  horizon: (g: G): void => {
    [0x7fe3b4, 0x6fd0d6, 0xa99be8].forEach((color, i) => {
      const line = [...curve([-330, -60 - i * 26], [-160, -150 - i * 12], [0, -70 - i * 26], 24), ...curve([0, -70 - i * 26], [160, 0 - i * 26], [330, -110 - i * 12], 24)];
      for (const [x, y] of line) g.fillStyle(color, 0.35).fillRoundedRect(x - 9, y, 18, 76, 9);
    });
    for (const [x, half, top] of [[-200, 160, 40], [190, 170, 20], [0, 200, -10]]) {
      g.fillStyle(0x9fc0dc).fillTriangle(x - half, 160, x + half, 160, x, top);
      g.fillStyle(0xffffff).fillTriangle(x - half * 0.36, top + (160 - top) * 0.36, x + half * 0.36, top + (160 - top) * 0.36, x, top);
    }
  },

  // A snowman with somebody else's eyes
  hiding: (g: G): void => {
    oval(g, 0, 52, 176, 116, 0xffffff, 0x8fb8d4);
    oval(g, 0, -34, 126, 106, 0xffffff, 0x8fb8d4);
    marker(g, [[-54, 6], [54, 6]], 19, RED);
    marker(g, [[34, 8], [44, 46]], 17, RED);
    eyes(g, -44);
    g.fillStyle(0xf08a3c).fillTriangle(-4, -28, -4, -14, 44, -16);
  },

  reindeer: (g: G): void => {
    for (const x of [-34, -18, 20, 36]) marker(g, [[x, 30], [x, 76]], 10, 0x8a5a30);
    g.fillStyle(0xb9854f).fillEllipse(0, 20, 100, 52).fillStyle(0xffffff).fillCircle(-50, 8, 9);
    marker(g, [[40, 8], [54, -26]], 24, 0xb9854f);
    g.fillStyle(0xb9854f).fillEllipse(62, -34, 46, 30);
    for (const lean of [-1, 1]) {
      marker(g, curve([50, -46], [50 + lean * 10, -66], [50 + lean * 24, -80]), 6, 0x7d5230);
      marker(g, [[50 + lean * 12, -66], [50 + lean * 4 + 6, -80]], 5, 0x7d5230);
    }
    g.fillStyle(NIGHT).fillCircle(62, -38, 4).fillStyle(RED).fillCircle(84, -34, 8);
    marker(g, [[42, -8], [60, 2]], 9, 0x4f9e63);
  },

  santa: (g: G): void => {
    // His sack
    oval(g, -112, 96, 124, 150, 0xb98a5a, NIGHT);
    marker(g, [[-138, 20], [-90, 24]], 15, COLORS.mustard);
    g.fillStyle(NIGHT).fillEllipse(-34, 202, 74, 34).fillEllipse(44, 202, 74, 34);
    oval(g, 4, 88, 216, 214, RED, NIGHT);
    marker(g, [[4, 14], [4, 188]], 26, 0xffffff);
    marker(g, curve([-98, 110], [4, 130], [106, 110]), 25, NIGHT);
    g.fillStyle(COLORS.mustard).fillRoundedRect(-18, 104, 44, 34, 6).fillStyle(NIGHT).fillRect(-8, 113, 24, 16);
    // One hand waves
    for (const [width, color] of [[52, NIGHT], [36, RED]]) marker(g, curve([92, 40], [150, 30], [148, -34]), width, color);
    g.fillStyle(NIGHT).fillCircle(148, -52, 28).fillStyle(0x4f9e63).fillCircle(148, -52, 20);
    oval(g, 4, -66, 140, 132, 0xf7cfae, NIGHT);
    for (const [x, y, r] of [[-50, -34, 30], [58, -34, 30], [-32, 0, 34], [40, 0, 34], [4, 18, 38], [4, -14, 36]]) g.fillStyle(0xffffff).fillCircle(x, y, r);
    marker(g, curve([-32, -38], [-14, -26], [4, -38]), 15, 0xe6edf2);
    marker(g, curve([4, -38], [22, -26], [40, -38]), 15, 0xe6edf2);
    marker(g, curve([-12, -18], [4, -6], [20, -18]), 7, RED);
    for (const x of [-24, 32]) {
      marker(g, curve([x - 10, -70], [x, -82], [x + 10, -70]), 6, NIGHT);
      g.fillStyle(0xf59a9a).fillCircle(x * 1.7, -52, 12);
    }
    g.fillStyle(0xf2a58a).fillCircle(4, -54, 13);
    santaHat(g, 4, -122);
  },
};
