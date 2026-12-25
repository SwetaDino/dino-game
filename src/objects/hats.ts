import { curve, drawBeret, drawCrown, marker, type G, type Point } from '../draw';
import { filled, oval } from '../quest/figures';
import { ITALY } from '../quest/italyAustralia';
import type { Theme } from '../quest/level';
import { LIVER } from '../quest/newBosses';
import { INDIA } from '../quest/india';
import { USA } from '../quest/usa';
import type { DinoId } from '../state';
import { COLORS } from '../theme';

// Every beaten boss leaves something behind that your dinos can wear on their heads.
// All hats stand on (0, 0) and are about 140 wide.

function moved(g: G, x: number, y: number, scale: number, draw: (g: G) => void): void {
  g.save();
  g.translateCanvas(x, y);
  g.scaleCanvas(scale, scale);
  draw(g);
  g.restore();
}

export const HATS: Record<Theme, (g: G) => void> = {
  // Wild hair with a band of leaves
  jungle: (g) => {
    const locks: Point[][] = [[[-54, 14], [-50, -34]], [[-28, 6], [-24, -52]], [[4, 2], [4, -58]], [[34, 6], [30, -50]], [[60, 26], [54, -30]]];
    for (const lock of locks) marker(g, lock, 44, COLORS.ink);
    for (const lock of locks) marker(g, lock, 31, 0x7a4a26);
    marker(g, curve([-66, -14], [0, -30], [68, -10]), 14, 0x3f7a35);
    for (const [x, lean] of [[-26, -8], [0, 0], [26, 8]]) {
      g.fillStyle(0x3f7a35).fillEllipse(x + lean, -46, 27, 50).fillStyle(0x8fce72).fillEllipse(x + lean, -46, 16, 38);
    }
  },
  picnic: (g) => moved(g, 0, -12, 0.85, (h) => drawBeret(h)),
  // The cap of a captain
  beach: (g) => {
    oval(g, 0, -44, 150, 54, 0xffffff);
    marker(g, [[-54, -16], [54, -16]], 34, COLORS.ink);
    marker(g, [[-54, -18], [54, -18]], 20, 0x2c5fa8);
    marker(g, curve([-66, 2], [-92, 6], [-112, 16]), 15, COLORS.ink);
    g.fillStyle(COLORS.mustard).fillCircle(-8, -36, 15).fillStyle(COLORS.ink).fillCircle(-8, -36, 5);
  },
  // The striped cloth of a pharaoh
  desert: (g) => {
    filled(g, [[-56, 4], [-46, -48], [0, -66], [48, -46], [66, 10], [84, 92], [36, 88], [30, 4]], 0x2c5fa8);
    for (const line of [[[-46, -34], [48, -34]], [[36, 24], [66, 20]], [[38, 48], [73, 44]], [[40, 72], [79, 68]]] as Point[][]) marker(g, line, 11, COLORS.mustard);
    marker(g, [[-58, -4], [40, -4]], 17, COLORS.mustard);
    marker(g, curve([-44, -8], [-64, -44], [-42, -60]), 12, COLORS.grass);
  },
  ice: (g) => {
    g.fillStyle(COLORS.ink).fillEllipse(0, -34, 134, 104).fillStyle(COLORS.hp).fillEllipse(0, -34, 116, 86);
    marker(g, [[-56, -4], [56, -4]], 38, COLORS.ink);
    marker(g, [[-56, -4], [56, -4]], 25, 0xffffff);
    g.fillStyle(COLORS.ink).fillCircle(0, -92, 27).fillStyle(0xffffff).fillCircle(0, -92, 19);
  },
  // Hair of fire
  volcano: (g) => {
    for (const [x, high] of [[-50, 48], [-26, 84], [4, 112], [34, 80], [56, 44]]) {
      g.fillStyle(COLORS.hp).fillTriangle(x - 30, 10, x + 30, 10, x + 10, -high);
    }
    for (const [x, high] of [[-46, 24], [-22, 54], [6, 78], [34, 50], [54, 20]]) {
      g.fillStyle(COLORS.mustard).fillTriangle(x - 16, 10, x + 16, 10, x + 6, -high);
    }
  },
  // Big headphones, turned a little so that both sides show
  disco: (g) => {
    const bow = curve([-52, 14], [6, -104], [62, 20], 20);
    g.fillStyle(COLORS.ink).fillEllipse(-54, 20, 34, 58).fillStyle(0xff6ec7).fillEllipse(-54, 20, 18, 40);
    marker(g, bow, 24, COLORS.ink);
    marker(g, bow, 11, 0x5fe3ff);
    g.fillStyle(COLORS.ink).fillEllipse(62, 26, 62, 76).fillStyle(0xff6ec7).fillEllipse(62, 26, 44, 58).fillStyle(0xffffff).fillCircle(62, 26, 10);
  },
  castle: (g) => moved(g, -5, 114, 0.9, drawCrown),
  // The bun of a sumo wrestler
  japan: (g) => {
    g.fillStyle(COLORS.ink).fillEllipse(4, -8, 126, 58).fillEllipse(14, -52, 72, 50);
    marker(g, [[-10, -34], [36, -34]], 12, COLORS.hp);
    marker(g, curve([-34, -14], [-10, -28], [14, -26]), 5, 0x7d8794);
  },
  // A kokoshnik with pearls
  russia: (g) => {
    filled(g, [[-74, 6], [-70, -44], [-40, -78], [0, -112], [40, -78], [70, -44], [74, 6]], 0xc8372f);
    for (const [x, y] of [[-60, -40], [-34, -68], [0, -94], [34, -68], [60, -40]]) g.fillStyle(0xfff3d6).fillCircle(x, y, 7);
    g.fillStyle(COLORS.mustard);
    for (const [x, y] of [[0, -62], [16, -46], [-16, -46], [10, -28], [-10, -28]]) g.fillCircle(x, y, 11);
    g.fillStyle(0xffffff).fillCircle(0, -44, 9);
    marker(g, [[-68, 0], [68, 0]], 20, COLORS.mustard);
    for (const x of [-50, -25, 0, 25, 50]) g.fillStyle(0xffffff).fillCircle(x, 0, 6);
  },
  germany: (g) => moved(g, 0, -108, 1.25, LIVER.clip),
  italy: (g) => moved(g, 0, -44, 0.78, ITALY.hat),
  // Corks against the flies
  australia: (g) => {
    filled(g, [[-50, -8], [-40, -66], [2, -54], [46, -66], [54, -8]], 0xa8743f);
    oval(g, 0, -4, 172, 22, 0xa8743f);
    marker(g, [[-44, -20], [48, -20]], 11, 0x5f4632);
    for (const x of [-80, -52, 58, 82]) {
      marker(g, [[x, 8], [x, 40]], 4, COLORS.ink);
      g.fillStyle(COLORS.ink).fillRect(x - 9, 36, 18, 22).fillStyle(COLORS.bun).fillRect(x - 5, 40, 10, 14);
    }
  },
  usa: (g) => moved(g, 0, -44, 0.85, USA.hair),
  india: (g) => moved(g, 0, 4, 0.86, INDIA.turban),
};

// Where a hat sits on each dino and how big it is
export const HAT_SEATS: Record<DinoId, [x: number, y: number, scale: number]> = {
  microraptor: [-66, -128, 0.86],
  velociraptor: [-86, -126, 0.82],
  deinonychus: [-86, -126, 0.82],
  babyGiganotosaurus: [-92, -146, 1],
  spinosaurus: [-78, -122, 0.9],
  giganotosaurus: [-92, -146, 1],
  tyrannosaurus: [-92, -146, 1],
};

export function drawSeatedHat(g: G, id: DinoId, hat: Theme): void {
  const [x, y, scale] = HAT_SEATS[id];
  moved(g, x, y, scale, HATS[hat]);
}
