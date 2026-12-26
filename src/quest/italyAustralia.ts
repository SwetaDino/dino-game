import { curve, drawSausageBody, marker, type G, type Point } from '../draw';
import { drawLimbs } from '../pose';
import { COLORS } from '../theme';
import { eyes, filled, NIGHT, oval, plainBody, type Figure } from './figures';

// Noodles and pizza in Italy, and Australia where everything is upside down

const RED = 0xe0524a;
const LEAF = 0x4f9e63;
const NOODLE = 0xf9dd7c;
const NOODLE_LINE = 0xc9962e;
const SALAMI = 0xf0a9a6;
const SALAMI_LINE = 0xb0414f;
const FUR = 0xd09a62;
const FUR_LINE = 0x8a5630;

// ---- Italy

const noodle = (g: G, points: Point[]): void => {
  marker(g, points, 15, NOODLE_LINE);
  marker(g, points, 8, NOODLE);
};

function salami(g: G, thick: number): void {
  plainBody(g, SALAMI_LINE, SALAMI, thick);
  for (const [x, y] of [[-44, -96], [34, -112], [-54, 62], [48, 48], [-30, 108], [18, 126], [52, 98], [-6, 78]]) g.fillStyle(0xfff4ee).fillEllipse(x, y, 14, 10);
}

// Straw hat with a red ribbon
function boater(g: G): void {
  marker(g, curve([56, -104], [104, -96], [116, -52]), 12, RED);
  oval(g, 4, -110, 172, 34, 0xf6dc94);
  filled(g, [[-52, -116], [-48, -168], [58, -168], [62, -116]], 0xf6dc94);
  marker(g, [[-46, -128], [56, -128]], 17, RED);
}

function pizzaHat(g: G): void {
  oval(g, 4, -116, 190, 56, 0xe0a04e);
  g.fillStyle(0xffe08a).fillEllipse(4, -120, 162, 40);
  for (const [x, y] of [[-58, -96], [40, -94]]) marker(g, [[x, y - 8], [x, y + 16]], 17, 0xffe08a);
  for (const [x, y] of [[-46, -122], [-4, -130], [40, -120], [4, -110]]) g.fillStyle(0xd0545a).fillEllipse(x, y, 27, 14);
  for (const [x, y] of [[-24, -114], [22, -130], [62, -124]]) g.fillStyle(LEAF).fillEllipse(x, y, 16, 8);
}

// A pot full of spaghetti, also good as a hat
function pastaPot(g: G, x: number, y: number): void {
  g.save();
  g.translateCanvas(x, y);
  for (const side of [-1, 1]) marker(g, [[side * 78, -44], [side * 104, -44]], 17, COLORS.ink);
  filled(g, [[-80, -66], [-70, 0], [70, 0], [80, -66]], COLORS.steel);
  for (const from of [-52, -26, 0, 26, 52]) noodle(g, curve([from - 22, -62], [from, -104], [from + 24, -62]));
  for (const [from, to] of [[-62, -92], [-40, -34], [48, 34], [64, 94]]) noodle(g, curve([from, -74], [to, -66], [to, 20 + Math.abs(from) * 0.2]));
  g.fillStyle(0xa8643c).fillCircle(-16, -88, 17).fillCircle(22, -86, 15).fillStyle(LEAF).fillEllipse(4, -100, 22, 11);
  g.restore();
}

const mama: Figure = {
  width: 440,
  body: (g) => {
    // The wooden spoon
    marker(g, [[122, 84], [140, -62]], 20, COLORS.ink);
    marker(g, [[122, 84], [140, -62]], 9, 0xd9984a);
    oval(g, 143, -84, 38, 54, 0xd9984a, COLORS.ink, 6);
    salami(g, 34);
    // Apron with a heart
    marker(g, [[-2, 92], [0, 112]], 152, COLORS.ink);
    marker(g, [[-2, 92], [0, 112]], 138, 0xffffff);
    for (const [x, y] of [[-44, 84], [44, 84], [-50, 126], [50, 126], [-20, 150], [20, 150]]) g.fillStyle(LEAF).fillCircle(x, y, 7);
    g.fillStyle(RED).fillCircle(-12, 98, 15).fillCircle(12, 98, 15).fillTriangle(-25, 104, 25, 104, 0, 132);
    marker(g, curve([-78, 30], [0, 58], [78, 30]), 12, 0xffffff);
    for (const x of [-88, 84]) g.fillStyle(COLORS.mustard).fillCircle(x, -8, 11);
  },
  face: [0, -18, 1.05],
};

const hair = (g: G): void => {
  g.fillStyle(NIGHT).fillEllipse(0, -146, 158, 66).fillCircle(0, -186, 32);
  marker(g, [[-24, -168], [24, -168]], 9, RED);
};

export const ITALY = {
  sausages: {
    // A gondolier. The big one has brought the oar.
    s: { width: 310, body: (g: G) => { drawSausageBody(g); for (const y of [26, 52, 78, 104]) marker(g, curve([-54, y - 4], [0, y + 8], [54, y - 4]), 10, RED); }, top: boater },
    m: { width: 310, body: (g: G) => salami(g, 8), face: [0, -14, 1], top: pizzaHat },
    // A tenor who sings much too loud
    b: {
      width: 310,
      body: (g: G) => {
        plainBody(g, COLORS.sausage, COLORS.sausageFill, 16);
        marker(g, [[-3, 58], [0, 108]], 162, COLORS.ink);
        marker(g, [[-3, 58], [0, 108]], 148, NIGHT);
        g.fillStyle(0xffffff).fillTriangle(-34, -14, 30, -14, -2, 96);
        g.fillStyle(RED).fillTriangle(-2, 14, -34, -2, -34, 32).fillTriangle(-2, 14, 30, -2, 30, 32).fillCircle(-2, 14, 9);
        for (const y of [48, 72]) g.fillStyle(NIGHT).fillCircle(-2, y, 5);
        for (const [x, y] of [[112, -66], [134, -132]]) {
          marker(g, [[x, y], [x, y - 40], [x + 16, y - 32]], 8, NIGHT);
          g.fillStyle(NIGHT).fillEllipse(x - 8, y, 23, 17);
        }
      },
      face: [2, -36, 1],
      top: (g: G) => {
        g.fillStyle(NIGHT).fillEllipse(4, -136, 134, 50);
        marker(g, curve([-54, -128], [-72, -104], [-50, -94]), 13, NIGHT);
      },
    },
  } satisfies Record<'s' | 'm' | 'b', Figure>,
  boss: { ...mama, top: (g: G) => pastaPot(g, 0, -130) } satisfies Figure,
  bald: { ...mama, top: hair } satisfies Figure,
  hat: (g: G): void => pastaPot(g, 0, 62),

  // Spaghetti grows on trees, everybody knows that
  plant: (g: G): void => {
    marker(g, curve([6, 30], [-12, 110], [0, 172]), 36, 0x9c7650);
    const crown = [[-68, -30, 62], [66, -34, 64], [0, -100, 78], [0, -10, 70]];
    g.fillStyle(0x55803f);
    for (const [x, y, r] of crown) g.fillCircle(x, y, r);
    g.fillStyle(0x86b45c);
    for (const [x, y, r] of crown) g.fillCircle(x, y, r - 8);
    // Each strand loops over a branch, with two loose ends of different lengths.
    for (const [x, y, left, right, sway] of [
      [-109, -50, 149, 176, -8], [-76, -42, 181, 133, 9], [-43, -99, 202, 241, -10],
      [-9, -122, 172, 201, 8], [28, -105, 227, 194, -9], [63, -49, 193, 157, 8], [102, -55, 142, 179, -9],
    ]) {
      const end = (start: number, length: number, bend: number): Point[] =>
        Array.from({ length: 33 }, (_, i) => {
          const t = i / 32;
          const curl = Math.max(0, (t - 0.87) / 0.13) ** 2;
          return [start + bend * Math.sin(t * 2 * Math.PI) + sway * t - bend * curl, y + length * t - 8 * curl];
        });
      const strand = [
        ...end(x - 9, left, sway).reverse(),
        ...curve([x - 9, y], [x - 9, y - 14], [x, y - 14], 8).slice(1),
        ...curve([x, y - 14], [x + 9, y - 14], [x + 9, y], 8).slice(1),
        ...end(x + 9, right, sway * 0.7).slice(1),
      ];
      for (const [width, color] of [[8, NOODLE_LINE], [5, NOODLE]]) {
        g.lineStyle(width, color).beginPath().moveTo(...strand[0]);
        for (let i = 1; i < strand.length; i++) g.lineTo(...strand[i]);
        g.strokePath();
        g.fillStyle(color).fillCircle(...strand[0], width / 2).fillCircle(...strand[strand.length - 1], width / 2);
      }
    }
    for (const [x, y] of [[-66, -58], [8, -56], [74, -66], [-18, -146]]) g.fillStyle(0xb8322d).fillCircle(x, y, 17).fillStyle(RED).fillCircle(x, y, 12);
  },

  // A pink palace with washing in front
  house: (g: G): void => {
    g.fillStyle(0x9c5a4a).fillRect(-112, -60, 224, 234).fillStyle(0xf7b79c).fillRect(-102, -50, 204, 214);
    filled(g, [[-132, -52], [-96, -104], [96, -104], [132, -52]], 0xd9734f, 0x8f452f);
    for (const y of [-16, 62]) {
      for (const x of [-62, 0, 62]) {
        g.fillStyle(0x3f7a5a).fillRect(x - 31, y - 16, 14, 50).fillRect(x + 17, y - 16, 14, 50);
        g.fillStyle(0x9c5a4a).fillRoundedRect(x - 17, y - 26, 34, 62, { tl: 17, tr: 17, bl: 0, br: 0 }).fillStyle(0xfff0b0).fillRoundedRect(x - 11, y - 20, 22, 56, { tl: 11, tr: 11, bl: 0, br: 0 });
      }
    }
    marker(g, curve([-104, 104], [0, 122], [104, 104]), 5, NIGHT);
    for (const [x, color] of [[-78, 0xffffff], [-42, RED], [40, 0x8fd0ea], [76, NOODLE]]) g.fillStyle(color).fillRect(x - 13, 112, 26, 30);
    g.fillStyle(0x3f7a5a).fillRoundedRect(-19, 118, 38, 56, { tl: 19, tr: 19, bl: 0, br: 0 });
  },

  // The leaning tower. A sausage tries to hold it.
  horizon: (g: G): void => {
    for (const [x, w, color] of [[-200, 330, 0xa9c98a], [210, 320, 0xb7d49a], [0, 440, 0x98bd7a]]) g.fillStyle(color).fillEllipse(x, 164, w, 110);
    for (const x of [-240, -205, 196, 240]) g.fillStyle(0x5f8f5a).fillEllipse(x, 90, 21, 84);
    marker(g, [[88, 122], [74, 70]], 26, COLORS.sausage);
    marker(g, [[88, 122], [74, 70]], 17, COLORS.sausageFill);
    marker(g, [[72, 86], [42, 62]], 7, COLORS.sausage);
    g.save();
    g.translateCanvas(-30, 124);
    g.rotateCanvas(0.17);
    for (let i = 0; i < 6; i++) {
      const [y, half] = [-i * 38, i === 5 ? 27 : 38];
      g.fillStyle(0xb9ad9c).fillRect(-half, y - 38, half * 2, 38).fillStyle(0xfffaf0).fillRect(-half + 4, y - 32, half * 2 - 8, 32);
      for (let x = -half + 14; x < half - 4; x += 15) g.fillStyle(0xb9ad9c).fillRoundedRect(x - 5, y - 25, 10, 25, { tl: 5, tr: 5, bl: 0, br: 0 });
    }
    g.restore();
  },

  // Somebody sits in the pizza box
  hiding: (g: G): void => {
    filled(g, [[-96, 6], [-74, -92], [74, -92], [96, 6]], 0xf3ead6);
    oval(g, 0, -44, 74, 42, NOODLE, 0xb8322d, 5);
    for (const [x, y] of [[-16, -48], [14, -50], [2, -34]]) g.fillStyle(RED).fillCircle(x, y, 6);
    filled(g, [[-114, 4], [-100, 92], [100, 92], [114, 4]], 0xe6d6b4);
    g.fillStyle(0x7d5230).fillEllipse(0, 42, 122, 48);
    eyes(g, 42);
  },

  thing: (g: G): void => {
    filled(g, [[-50, -34], [50, -34], [4, 60]], 0xffe08a);
    marker(g, [[-50, -40], [50, -40]], 32, COLORS.ink);
    marker(g, [[-50, -40], [50, -40]], 19, 0xd9984a);
    for (const [x, y] of [[-18, -10], [20, -8], [2, 24]]) g.fillStyle(0xb8322d).fillCircle(x, y, 11).fillStyle(RED).fillCircle(x, y, 7);
    g.fillStyle(LEAF).fillEllipse(0, 4, 15, 8);
  },

  tomato: (g: G): void => {
    marker(g, [[0, 58], [0, -42]], 6, 0x9c7650);
    for (const [x, y] of [[-15, 26], [15, 10], [-14, -8], [12, -28]]) g.fillStyle(0x6fa03c).fillEllipse(x, y, 30, 15);
    for (const [x, y] of [[13, 32], [-15, 8], [15, -8], [-8, -30]]) g.fillStyle(0xb8322d).fillCircle(x, y, 10).fillStyle(RED).fillCircle(x, y, 7);
  },

  scooter: (g: G): void => {
    for (const x of [-34, 36]) g.fillStyle(COLORS.ink).fillCircle(x, 34, 16).fillStyle(COLORS.steel).fillCircle(x, 34, 7);
    marker(g, [[36, 30], [26, -24], [14, -28]], 9, COLORS.ink);
    marker(g, [[-34, 14], [-2, 26], [22, 24]], 25, COLORS.ink);
    marker(g, [[-34, 14], [-2, 26], [22, 24]], 16, 0x7fd0c0);
    marker(g, [[31, 12], [27, -8]], 19, 0x7fd0c0);
    marker(g, [[-42, -5], [-12, -5]], 12, 0x7d5230);
    g.fillStyle(NOODLE).fillCircle(31, -20, 7);
  },
};

// ---- Australia

// A hat with corks against the flies
function corkHat(g: G): void {
  filled(g, [[-54, -112], [-42, -170], [6, -158], [54, -170], [64, -112]], 0xa8743f);
  oval(g, 4, -108, 186, 28, 0xa8743f);
  marker(g, [[-48, -124], [58, -124]], 11, 0x5f4632);
  for (const x of [-84, -58, 66, 92]) {
    marker(g, [[x, -96], [x, -58]], 4, COLORS.ink);
    g.fillStyle(COLORS.ink).fillRect(x - 9, -62, 18, 22).fillStyle(COLORS.bun).fillRect(x - 5, -58, 10, 14);
  }
}

// The sausage in the pouch gets its face later, at about (0, 14)
function kangaroo(g: G): void {
  marker(g, curve([50, 130], [128, 176], [138, 84]), 40, FUR_LINE);
  marker(g, curve([50, 130], [128, 176], [138, 84]), 24, FUR);
  for (const side of [-1, 1]) {
    marker(g, [[side * 42, 174], [side * 78, 178]], 27, FUR_LINE);
    marker(g, [[side * 42, 174], [side * 78, 178]], 14, FUR);
    oval(g, side * 58, 126, 56, 84, FUR, FUR_LINE, 7);
    // Ears
    g.save();
    g.translateCanvas(side * 33, -168);
    g.rotateCanvas(side * 0.35);
    oval(g, 0, 0, 24, 58, FUR, FUR_LINE, 6);
    g.fillStyle(0xf7c6b8).fillEllipse(0, 4, 11, 36);
    g.restore();
  }
  marker(g, [[0, -96], [0, -40]], 74, FUR_LINE);
  oval(g, 0, 52, 164, 206, FUR, FUR_LINE, 8);
  marker(g, [[0, -96], [0, -40]], 58, FUR);
  oval(g, 0, -122, 96, 70, FUR, FUR_LINE, 7);
  g.fillStyle(0xf3dcc0).fillEllipse(0, -106, 60, 36);
  g.fillStyle(COLORS.ink).fillEllipse(0, -116, 24, 15).fillCircle(-25, -134, 7).fillCircle(25, -134, 7);
  g.fillStyle(0xf3dcc0).fillEllipse(0, 66, 128, 160);
  // Only the upper half of the sausage looks out
  marker(g, [[0, -6], [0, 80]], 112, COLORS.sausage);
  marker(g, [[0, -6], [0, 80]], 96, COLORS.sausageFill);
  g.fillStyle(FUR_LINE).fillEllipse(0, 112, 152, 96);
  g.fillStyle(0xe5b988).fillEllipse(0, 114, 138, 84);
  marker(g, curve([-64, 98], [0, 78], [64, 98]), 9, FUR_LINE);
}

const paws = (g: G): void => {
  const arm = (side: number): Point[] => curve([side * 62, -22], [side * 116, -4], [side * 102, 40]);
  drawLimbs(g, { arms: [arm(-1), arm(1)], legs: [[], []] }, (to, points) => {
    marker(to, points, 27, FUR_LINE);
    marker(to, points, 14, FUR);
  });
};

const shed = (g: G): void => {
  g.fillStyle(0x6f6a66).fillRect(-112, 18, 224, 156).fillStyle(0xe9d3a4).fillRect(-102, 28, 204, 136);
  for (let x = -84; x < 100; x += 28) marker(g, [[x, 30], [x, 162]], 4, 0xcdb07a);
  filled(g, [[-140, 26], [-92, -56], [92, -56], [140, 26]], 0xb9c6cc, 0x6f6a66);
  for (let i = -3; i <= 3; i++) marker(g, [[i * 25, -48], [i * 37, 18]], 5, 0x8b979d);
  for (const x of [-62, 62]) g.fillStyle(0x6f6a66).fillRect(x - 26, 54, 52, 48).fillStyle(0xbfe3f5).fillRect(x - 19, 61, 38, 34);
  g.fillStyle(0xb8653c).fillRect(-21, 78, 42, 92).fillStyle(COLORS.mustard).fillCircle(11, 126, 5);
};

export const AUSTRALIA = {
  sausages: {
    s: { width: 310, body: drawSausageBody, top: corkHat },
    // A surfer
    m: {
      width: 310,
      body: (g: G) => {
        g.save();
        g.translateCanvas(76, -16);
        g.rotateCanvas(0.14);
        oval(g, 0, 0, 76, 322, NOODLE, COLORS.ink, 8);
        marker(g, [[0, -136], [0, 136]], 9, RED);
        g.restore();
        plainBody(g);
        marker(g, [[-2, 104], [0, 116]], 146, COLORS.ink);
        marker(g, [[-2, 104], [0, 116]], 132, 0x4fb3e8);
        g.fillStyle(COLORS.sausageFill).fillRect(-58, 20, 116, 46);
        marker(g, [[-68, 70], [68, 70]], 9, 0xffffff);
        for (const [x, y] of [[-36, 104], [30, 98], [-4, 136]]) for (let i = 0; i < 5; i++) g.fillStyle(i ? 0xffffff : NOODLE).fillCircle(x + (i ? Math.cos(i * 1.571) * 9 : 0), y + (i ? Math.sin(i * 1.571) * 9 : 0), 7);
      },
      face: [0, -20, 1],
      top: (g: G) => {
        for (const [x, y] of [[-54, -88], [-26, -98], [6, -100], [38, -94], [64, -80]]) marker(g, curve([4, -156], [x * 1.3, -150], [x, y]), 29, 0xd9a83c);
        for (const [x, y] of [[-50, -94], [-24, -104], [6, -106], [36, -100], [60, -86]]) marker(g, curve([4, -156], [x * 1.3, -150], [x, y]), 14, 0xffe99a);
      },
    },
    // It sits in the pouch and lets itself be carried
    b: { width: 310, body: (g: G) => { kangaroo(g); paws(g); }, face: [0, 26, 0.72] },
  } satisfies Record<'s' | 'm' | 'b', Figure>,

  boss: {
    width: 440,
    body: (g: G) => {
      g.save();
      g.translateCanvas(0, -14);
      g.scaleCanvas(1.12, 1.12);
      kangaroo(g);
      // The belt of a champion
      marker(g, curve([-66, 112], [0, 130], [66, 112]), 26, COLORS.ink);
      marker(g, curve([-66, 112], [0, 130], [66, 112]), 15, 0x4f78d6);
      oval(g, 0, 122, 50, 38, COLORS.mustard, COLORS.ink, 6);
      // Boxing gloves
      for (const side of [-1, 1]) {
        marker(g, curve([side * 62, -22], [side * 118, 24], [side * 132, -26]), 29, FUR_LINE);
        marker(g, curve([side * 62, -22], [side * 118, 24], [side * 132, -26]), 15, FUR);
        g.fillStyle(COLORS.ink).fillCircle(side * 134, -58, 42).fillCircle(side * 104, -44, 21).fillStyle(RED).fillCircle(side * 134, -58, 33).fillCircle(side * 104, -44, 13);
        marker(g, [[side * 116, -22], [side * 148, -22]], 22, COLORS.ink);
        marker(g, [[side * 116, -22], [side * 148, -22]], 11, 0xffffff);
      }
      g.restore();
    },
    face: [0, 14, 0.82],
  } satisfies Figure,

  // A eucalyptus with a koala that never wakes up
  plant: (g: G): void => {
    const trunk = curve([18, -90], [-26, 40], [6, 174], 20);
    marker(g, trunk, 38, 0xa89a88);
    marker(g, trunk, 26, 0xf3ead6);
    marker(g, curve([-6, 24], [50, -10], [70, -56]), 18, 0xd3c6b0);
    const crown = [[-62, -76, 52], [70, -84, 56], [6, -132, 60], [4, -60, 46]];
    g.fillStyle(0x5f8a76);
    for (const [x, y, r] of crown) g.fillCircle(x, y, r);
    g.fillStyle(0x93bda2);
    for (const [x, y, r] of crown) g.fillCircle(x, y, r - 8);
    g.fillStyle(0xbfdcc4);
    for (const [x, y] of [[-74, -92], [-40, -60], [-6, -152], [34, -124], [78, -104], [92, -66]]) g.fillEllipse(x, y, 34, 13);
    const gray = 0x9aa3ad;
    g.fillStyle(COLORS.ink).fillEllipse(-10, 76, 88, 98).fillCircle(-12, 14, 41).fillCircle(-52, -10, 24).fillCircle(28, -10, 24);
    g.fillStyle(gray).fillEllipse(-10, 76, 74, 84).fillCircle(-12, 14, 34).fillCircle(-52, -10, 17).fillCircle(28, -10, 17);
    g.fillStyle(0xf7d7dc).fillCircle(-52, -10, 9).fillCircle(28, -10, 9);
    g.fillStyle(COLORS.ink).fillEllipse(-12, 20, 16, 24);
    for (const x of [-30, 6]) marker(g, curve([x - 7, 8], [x, 15], [x + 7, 8]), 5, COLORS.ink);
    for (const y of [56, 102]) marker(g, [[-44, y], [6, y + 6]], 17, 0x7f8893);
  },

  // The houses stand on their roofs
  house: (g: G): void => {
    g.save();
    g.translateCanvas(0, 118);
    g.scaleCanvas(1, -1);
    shed(g);
    g.restore();
  },

  // A big red rock
  horizon: (g: G): void => {
    g.fillStyle(0xe8b478).fillEllipse(0, 166, 690, 70);
    const rockLine: Point[] = [[-280, 150], ...curve([-268, 90], [-230, 2], [-120, -6]), ...curve([-60, -22], [60, -26], [140, -6]), ...curve([210, 6], [262, 60], [280, 150])];
    marker(g, rockLine, 10, 0xb9563a);
    filled(g, rockLine, 0xdd7a52, 0xb9563a, 8);
    for (const x of [-190, -120, -50, 20, 90, 170]) marker(g, curve([x, 26], [x - 12, 80], [x + 4, 132]), 9, 0xc4633f);
    marker(g, curve([-200, 14], [-90, 0], [90, 0]), 9, 0xf2a27a);
  },

  // A termite hill with somebody inside
  hiding: (g: G): void => {
    const hill = (grow: number, color: number): void => {
      g.fillStyle(color).fillEllipse(0, 72, 200 + grow, 74 + grow).fillEllipse(-26, 24, 124 + grow, 150 + grow).fillEllipse(40, 34, 110 + grow, 120 + grow).fillEllipse(-14, -46, 66 + grow, 110 + grow);
    };
    hill(18, 0x8f4a30);
    hill(0, 0xcf7a50);
    for (const [x, y] of [[-46, -20], [30, 0], [-20, -70], [62, 58], [-66, 74]]) g.fillStyle(0x8f4a30).fillEllipse(x, y, 13, 9);
    g.fillStyle(0x5d2f20).fillEllipse(4, 42, 116, 50);
    eyes(g, 42);
  },

  thing: (g: G): void => {
    const wood: Point[] = [[-46, 34], ...curve([-34, 4], [0, -72], [34, 4]), [46, 34]];
    marker(g, wood, 38, COLORS.ink);
    marker(g, wood, 24, 0xd9984a);
    for (const side of [-1, 1]) {
      marker(g, [[side * 46 - 9, 20], [side * 46 + 9, 14]], 6, RED);
      g.fillStyle(0xffffff).fillCircle(side * 27, -8, 5);
    }
    g.fillStyle(0xffffff).fillCircle(0, -34, 6);
  },

  // Watch out for hopping sausages
  sign: (g: G): void => {
    marker(g, [[0, 58], [0, -6]], 8, 0x8b979d);
    filled(g, [[0, -62], [40, -22], [0, 18], [-40, -22]], 0xf7c81e, COLORS.ink, 5);
    marker(g, curve([-6, -40], [4, -26], [-2, -10]), 14, COLORS.ink);
    for (const x of [-8, 5]) marker(g, [[-2, -8], [x, 2]], 4, COLORS.ink);
    marker(g, curve([6, -14], [20, -8], [18, -24]), 5, COLORS.ink);
  },
};
