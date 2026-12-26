import * as Phaser from 'phaser';
import {
  curve, drawBeret, drawCrown, drawFrenchdogBody, drawMoustache, drawSausageBody, drawSausageFace, drawXxlBody, marker, type G, type Mood, type Point,
} from '../draw';
import { bake, bakeTree, prepareFigures } from '../objects/islandArt';
import { withPose } from '../pose';
import { COLORS } from '../theme';
import { bodyLine, plainBody, type Figure } from './figures';
import type { Boss, Theme } from './level';
import { SPAIN } from './spain';
import { MOVES } from './moves';
import { tarzan } from './newBosses';
import { COUNTRY_SAUSAGES, HOUSES, isCountry, prepareCountryArt, TOUR_BALD, TOUR_BOSSES, TOUR_HATS, TOUR_PLANTS, TOUR_SMALL, TOUR_THINGS, type Country } from './tourArt';

type Look = Mood | 'back';
const LOOKS: Look[] = ['angry', 'laugh', 'defeated', 'tongue', 'silly', 'back'];

// Body, face and everything in front of the face as one picture for each mood
function bakeFigure(scene: Phaser.Scene, key: string, figure: Figure, looks = LOOKS): void {
  const { width, height = width === 310 ? 405 : 480, body, top, topIsFace } = figure;
  for (const mood of looks) {
    bake(scene, `${key}-${mood}`, width, height, 1, (g) => {
      body(g);
      if (mood === 'back') {
        // Turned round to wiggle its bottom
        marker(g, curve([-40, 78], [-22, 108], [-2, 82]), 8, COLORS.sausage);
        marker(g, curve([-2, 82], [18, 108], [38, 78]), 8, COLORS.sausage);
        if (!topIsFace) top?.(g);
      } else addFace(scene, g, figure, mood);
    });
  }
}

function addFace(scene: Phaser.Scene, g: G, { face = [0, 0, 1], top, ownFace = drawSausageFace }: Figure, mood: Mood): void {
  const front = scene.make.graphics({}, false);
  ownFace(front, mood);
  g.save();
  g.translateCanvas(face[0], face[1]);
  g.scaleCanvas(face[2], face[2]);
  g.commandBuffer.push(...front.commandBuffer);
  g.restore();
  front.destroy();
  top?.(g);
}

// The two pictures for the dance of this place. They are wider, for legs that fly out.
function bakeMoves(scene: Phaser.Scene, key: string, figure: Figure, theme: Theme): void {
  const { poses, mood } = MOVES[theme];
  poses.forEach((pose, i) => {
    bake(scene, `${key}-act${i}`, 420, figure.height ?? 405, 1, (g) => {
      g.translateCanvas(0, pose.drop ?? 0);
      withPose(g, pose, figure.holds ?? false, () => {
        figure.body(g);
        addFace(scene, g, figure, mood);
      });
    });
  });
}

// Something smells: small ones hold their nose and fan the air with the other hand, bosses have a clothes peg
function bakeNose(scene: Phaser.Scene, key: string, figure: Figure, isBoss = false): void {
  const { width, height = width === 310 ? 405 : 480, face = [0, 0, 1], body, holds } = figure;
  const nose: Point = [face[0] - 2, face[1] - 19 * face[2]];
  bake(scene, `${key}-nose`, width, height, 1, (g) => {
    if (isBoss) {
      body(g);
      addFace(scene, g, figure, 'silly');
      for (const [thick, color] of [[25, COLORS.ink], [12, COLORS.bun]]) for (const side of [-1, 1]) marker(g, [[nose[0] + side * 5, nose[1] - 20], [nose[0] + side * 15, nose[1] + 30]], thick, color);
      marker(g, [[nose[0] - 12, nose[1]], [nose[0] + 12, nose[1]]], 8, COLORS.steel);
      return;
    }
    const arms: [Point[], Point[]] = [[[-54, 22], [-112, 52], [nose[0] - 6, nose[1] + 4]], [[54, 4], [112, -26], [104, -104]]];
    // A fist around the nose
    const hands = (to: G, x: number, y: number, side: number): void => {
      const size = side < 0 ? 19 : 15;
      to.fillStyle(COLORS.sausage).fillCircle(x, y, size).fillStyle(0xf7c3d6).fillCircle(x, y, size - 7);
    };
    withPose(g, { arms, hands, legs: [[[-28, 110], [-30, 180]], [[30, 110], [32, 180]]], front: true }, holds ?? false, () => {
      body(g);
      addFace(scene, g, figure, 'defeated');
      // Green in the face
      for (const side of [-1, 1]) g.fillStyle(0x8fc25a, 0.55).fillCircle(nose[0] + side * 42 * face[2], nose[1] + 8, 15);
    });
  });
}

// ---- What the sausages wear in each place

const CLOTHES: Record<Exclude<Theme, Country>, ((g: G) => void) | undefined> = {
  jungle: undefined,
  // A turban
  desert: (g) => {
    g.fillStyle(COLORS.bunLine).fillEllipse(8, -108, 152, 74);
    g.fillStyle(0xfff3d6).fillEllipse(8, -108, 136, 58);
    marker(g, curve([-50, -100], [0, -136], [64, -112]), 6, COLORS.bunLine);
    marker(g, curve([-56, -116], [10, -86], [68, -100]), 6, COLORS.bunLine);
    g.fillStyle(0x4fb3e8).fillCircle(8, -118, 11);
  },
  // A fire helmet
  volcano: (g) => {
    g.fillStyle(COLORS.ink).fillEllipse(6, -112, 140, 96);
    g.fillStyle(COLORS.hp).fillEllipse(6, -112, 122, 78);
    marker(g, [[-74, -84], [84, -84]], 20, COLORS.ink);
    marker(g, [[-72, -84], [82, -84]], 9, COLORS.hp);
    g.fillStyle(COLORS.mustard).fillCircle(6, -114, 16);
  },
  disco: headphones,
  // A cooking pot as helmet
  castle: (g) => {
    g.fillStyle(COLORS.ink).fillRoundedRect(-58, -164, 128, 78, 16);
    g.fillStyle(COLORS.steel).fillRoundedRect(-49, -155, 110, 60, 10);
    marker(g, [[70, -134], [120, -146]], 18, COLORS.ink);
    marker(g, [[70, -134], [118, -145]], 7, COLORS.steel);
  },
};

function bobbleHat(g: G, color: number, x: number, y: number, size = 1): void {
  const at = (px: number, py: number): Point => [x + px * size, y + py * size];
  g.fillStyle(COLORS.ink).fillEllipse(...at(0, -14), 152 * size, 118 * size);
  g.fillStyle(color).fillEllipse(...at(0, -14), 132 * size, 98 * size);
  marker(g, [at(-70, 20), at(70, 20)], 40 * size, COLORS.ink);
  marker(g, [at(-70, 20), at(70, 20)], 26 * size, 0xffffff);
  g.fillStyle(COLORS.ink).fillCircle(...at(0, -78), 28 * size).fillStyle(0xffffff).fillCircle(...at(0, -78), 20 * size);
}

function headphones(g: G): void {
  marker(g, curve([-72, -48], [4, -240], [80, -48], 24), 22, COLORS.ink);
  marker(g, curve([-72, -48], [4, -240], [80, -48], 24), 9, 0x5fe3ff);
  for (const x of [-72, 80]) {
    g.fillStyle(COLORS.ink).fillEllipse(x, -38, 46, 70);
    g.fillStyle(0xff6ec7).fillEllipse(x, -38, 28, 50);
  }
}

// ---- Bosses

const king: Figure = {
  width: 440,
  body: (g) => {
    g.fillStyle(COLORS.ink).fillTriangle(4, -170, -204, 176, 204, 176);
    g.fillStyle(COLORS.hp).fillTriangle(4, -152, -186, 167, 186, 167);
    drawXxlBody(g);
  },
  face: [0, 30, 1.3],
};

const frost: Figure = {
  width: 440,
  body: (g) => {
    plainBody(g);
    g.fillStyle(0x5aa9d0).fillRoundedRect(-112, -30, 224, 170, 26);
    g.fillStyle(0xb5e8f5).fillRoundedRect(-101, -19, 202, 148, 18);
    marker(g, bodyLine.slice(12, 28), 100, 0xf3d3e2);
    marker(g, [[-82, 6], [-60, -8]], 9, 0xffffff);
    marker(g, [[-82, 34], [-44, 8]], 9, 0xffffff);
  },
  face: [0, -28, 1],
  topIsFace: true,
  // A drop hangs from where the nose would be
  top: (g) => g.fillStyle(COLORS.battleTab).fillTriangle(-10, -48, 4, -48, -3, -66).fillCircle(-3, -44, 9),
};

const BOSSES: Record<Boss, Figure> = {
  tarzan,
  frenchdog: { width: 440, body: (g) => drawFrenchdogBody(g), face: [2, -82, 0.86], ownFace: (g, mood) => { drawSausageFace(g, mood); drawMoustache(g); } },
  octopus: {
    width: 440,
    body: (g) => {
      for (const [x, y] of [[-190, 120], [-130, 176], [-48, 184], [48, 184], [130, 176], [190, 120]]) {
        const leg = curve([x * 0.25, 50], [x * 0.55, 190], [x, y - 40], 18);
        marker(g, [...leg, [x * 1.06, y - 62]], 40, COLORS.sausage);
        marker(g, leg, 22, COLORS.sausageFill);
        for (const n of [7, 11, 15]) g.fillStyle(0xffffff).fillCircle(leg[n][0], leg[n][1] + 3, 6);
      }
      const spine = curve([4, -80], [-8, -20], [0, 50], 24);
      marker(g, spine, 156, COLORS.sausage);
      marker(g, spine, 132, COLORS.sausageFill);
      // The captain
      g.fillStyle(COLORS.ink).fillEllipse(4, -158, 176, 76).fillStyle(0xffffff).fillEllipse(4, -160, 158, 58);
      marker(g, curve([-70, -130], [4, -108], [78, -130]), 20, COLORS.ink);
      g.fillStyle(COLORS.mustard).fillCircle(4, -156, 14);
    },
    face: [2, -8, 1.1],
  },
  // A sausage in dough is the only real mummy
  mummy: {
    width: 440,
    body: (g) => {
      for (const side of [-1, 1]) {
        const cloth = [[side * 40, -170], [side * 100, -130], [side * 128, 30], [side * 66, 40]].map(([x, y]) => new Phaser.Math.Vector2(x, y));
        g.fillStyle(0x2c5fa8).fillPoints(cloth, true);
        for (const y of [-120, -80, -40, 0]) marker(g, [[side * 66, y], [side * (112 + y * 0.08), y + 6]], 13, COLORS.mustard);
      }
      plainBody(g);
      for (const [y, tilt] of [[26, 12], [54, -10], [82, 12], [112, -8], [140, 8]]) {
        marker(g, [[-60, y + tilt], [60, y - tilt]], 31, COLORS.bunLine);
        marker(g, [[-60, y + tilt], [60, y - tilt]], 21, COLORS.bun);
      }
      marker(g, [[-104, 62], [-118, 78]], 26, COLORS.bun);
      marker(g, [[104, 62], [118, 78]], 26, COLORS.bun);
      g.fillStyle(0x2c5fa8).fillEllipse(2, -146, 150, 62);
      marker(g, [[-64, -124], [70, -124]], 20, COLORS.mustard);
      marker(g, curve([2, -130], [-14, -170], [6, -196]), 13, COLORS.grass);
    },
    face: [2, -34, 1],
  },
  frost: { ...frost, body: (g) => { frost.body(g); bobbleHat(g, COLORS.hp, 2, -132); } },
  chili: {
    width: 440,
    body: (g) => {
      for (const [x, h] of [[-62, 40], [-30, 74], [6, 96], [42, 70], [70, 36]]) {
        g.fillStyle(COLORS.hp).fillTriangle(x - 32, -110, x + 32, -110, x + 8, -132 - h);
        g.fillStyle(COLORS.mustard).fillTriangle(x - 16, -110, x + 16, -110, x + 5, -120 - h * 0.6);
      }
      plainBody(g, 0xb8322d, 0xf79a86);
      for (const [x, y] of [[-32, 60], [24, 44], [6, 92], [-22, 112], [36, 100]]) marker(g, [[x, y], [x + 9, y + 6]], 8, 0xb8322d);
    },
    face: [0, -18, 1.1],
    // Steam comes out of his ears
    top: (g) => {
      for (const side of [-1, 1]) for (const [x, y, r] of [[96, -70, 14], [124, -88, 20], [158, -98, 26]]) g.fillStyle(0xffffff).fillCircle(side * x, y, r);
    },
  },
  dj: {
    width: 440,
    body: (g) => {
      plainBody(g);
      headphones(g);
      marker(g, curve([-54, 34], [0, 92], [56, 34]), 13, COLORS.bunLine);
      marker(g, curve([-54, 34], [0, 92], [56, 34]), 7, COLORS.mustard);
      g.fillStyle(COLORS.bunLine).fillCircle(2, 76, 26).fillStyle(COLORS.mustard).fillCircle(2, 76, 20);
      // His sausage has its own record
      g.fillStyle(COLORS.ink).fillCircle(130, 88, 46).fillStyle(0xff6ec7).fillCircle(130, 88, 17).fillStyle(0xffffff).fillCircle(130, 88, 5);
    },
    face: [2, -8, 1.05],
  },
  king: { ...king, top: drawCrown },
  ...TOUR_BOSSES,
};

// Without the hat, for the moment when it is lost
const BALD: Partial<Record<Boss, Figure>> = {
  frenchdog: { ...BOSSES.frenchdog, body: (g) => drawFrenchdogBody(g, false) },
  frost: { ...frost, body: (g) => { frost.body(g); for (const lean of [-14, 4, 20]) marker(g, curve([lean / 2, -156], [lean, -180], [lean * 2, -186]), 7, COLORS.sausage); } },
  king,
  ...TOUR_BALD,
};

// The map shows everything small, so its pictures are small too
export function prepareMapPictures(scene: Phaser.Scene, theme: Theme, boss: Boss): void {
  const figure = BOSSES[boss];
  const { width, height = width === 310 ? 405 : 480, body } = figure;
  bake(scene, `map-${boss}`, width / 2, height / 2, 0.5, (g) => {
    body(g);
    addFace(scene, g, figure, 'angry');
  });
  const plant = PLANTS[theme];
  if (plant) bake(scene, `map-plant-${theme}`, 150, 190, 0.5, plant);
  if (theme === 'beach') bake(scene, 'map-palm', 150, 190, 0.5, palm);
  if (isCountry(theme)) bake(scene, `map-house-${theme}`, 160, 190, 0.5, HOUSES[theme]);
}

// The exits only need one picture of the king
export function prepareBossPicture(scene: Phaser.Scene, boss: Boss): void {
  bakeFigure(scene, boss, BOSSES[boss], ['angry']);
}

// The ending needs no fighting pictures, but everybody is ashamed there
export function prepareCourt(scene: Phaser.Scene, boss: Boss): void {
  bakeFigure(scene, boss, BOSSES[boss], ['angry', 'laugh', 'sorry']);
}

export function prepareBoss(scene: Phaser.Scene, boss: Boss): void {
  bakeFigure(scene, boss, BOSSES[boss]);
  bakeNose(scene, boss, BOSSES[boss], true);
  const bald = BALD[boss];
  if (!bald) return;
  bakeFigure(scene, `${boss}-bald`, bald);
  bake(scene, `${boss}-hat`, 260, 220, 1, (g) => {
    const hat = TOUR_HATS[boss];
    if (hat) hat(g);
    else if (boss === 'king') {
      g.translateCanvas(-6, 190);
      drawCrown(g);
    } else if (boss === 'frost') bobbleHat(g, COLORS.hp, 0, 50);
    else drawBeret(g, 0, 60);
  });
}

// ---- Plants

function leafy(g: G, colors: [number, number, number, number]): void {
  const [trunk, line, leaf, shine] = colors;
  marker(g, curve([6, 40], [-10, 110], [0, 172]), 38, trunk);
  const crown = [[-68, -20, 66], [66, -24, 68], [0, -92, 82], [0, 4, 74]];
  g.fillStyle(line);
  for (const [x, y, r] of crown) g.fillCircle(x, y, r);
  g.fillStyle(leaf);
  for (const [x, y, r] of crown) g.fillCircle(x, y, r - 8);
  g.fillStyle(shine);
  for (const [x, y, r] of [[-56, -46, 26], [18, -116, 38], [58, -44, 24]]) g.fillCircle(x, y, r);
}

// Only a few of them stand between the orange trees
function palm(g: G): void {
  const trunk = curve([10, -80], [-34, 40], [14, 174], 20);
  marker(g, trunk, 34, COLORS.bunLine);
  marker(g, trunk, 22, COLORS.bun);
  for (const n of [4, 8, 12, 16]) marker(g, [[trunk[n][0] - 12, trunk[n][1]], [trunk[n][0] + 12, trunk[n][1] + 4]], 5, COLORS.bunLine);
  for (const [x, y] of [[-130, -60], [-104, -138], [-26, -180], [62, -170], [124, -112], [132, -38]]) {
    const leaf = curve([10, -84], [x * 0.6, y - 44], [x, y + 20], 16);
    marker(g, leaf, 38, COLORS.grass);
    marker(g, leaf, 22, COLORS.leafDark);
  }
  for (const [x, y] of [[-8, -66], [26, -62]]) g.fillStyle(COLORS.bunLine).fillCircle(x, y, 19).fillStyle(0xb97b45).fillCircle(x, y, 13);
}

const PLANTS: Partial<Record<Theme, (g: G) => void>> = {
  ...TOUR_PLANTS,
  picnic: (g) => {
    leafy(g, [0x9c7650, 0x5f8f4a, 0x9cc97a, 0xc9e6a0]);
    // Croissants grow on the trees here
    for (const [x, y, turn] of [[-72, 2, -0.3], [36, -100, 0.4], [76, -12, 0.2], [-14, -44, -0.5], [10, 34, 0.1]]) {
      g.save();
      g.translateCanvas(x, y);
      g.rotateCanvas(turn);
      const moon = curve([-24, 12], [0, -26], [24, 12], 12);
      marker(g, moon, 27, 0x8f5a2a);
      marker(g, moon.slice(2, -2), 24, 0x8f5a2a);
      marker(g, moon, 17, 0xe0a04e);
      for (const n of [3, 6, 9]) marker(g, [[moon[n][0] - (n - 6) * 1.2, moon[n][1] - 8], [moon[n][0] + (n - 6) * 1.2, moon[n][1] + 8]], 4, 0x9c6430);
      g.restore();
    }
  },
  beach: SPAIN.plant,
  desert: (g) => {
    const parts = [[[0, -110], [0, 172]], [[0, 60], [-84, 60], [-84, -20]], [[0, 20], [82, 20], [82, -64]]] as Point[][];
    for (const [width, color] of [[66, COLORS.grass], [48, COLORS.leafDark]]) for (const part of parts) marker(g, part, width, color);
    for (const [x, y] of [[-8, -80], [10, -30], [-8, 20], [10, 80], [-6, 130], [-84, 10], [82, -20]]) marker(g, [[x, y], [x + 6, y + 12]], 5, 0xffffff);
    for (let i = 0; i < 5; i++) g.fillStyle(COLORS.hpSoft).fillCircle(Math.cos(i * 1.257) * 15, -146 + Math.sin(i * 1.257) * 15, 13);
    g.fillStyle(COLORS.mustard).fillCircle(0, -146, 9);
  },
  ice: (g) => {
    marker(g, [[0, 110], [0, 172]], 34, 0xa8713c);
    for (const [y, half] of [[130, 120], [50, 98], [-26, 72]]) {
      g.fillStyle(0x3f7f74).fillTriangle(-half, y, half, y, 0, y - 150);
      g.fillStyle(0x6fb3a2).fillTriangle(-half + 14, y - 8, half - 14, y - 8, 0, y - 132);
      g.fillStyle(0xffffff).fillTriangle(-half * 0.45, y - 82, half * 0.45, y - 82, 0, y - 150);
    }
  },
  // Small volcanoes that spit chili peppers
  volcano: (g) => {
    const hill = (grow: number): Phaser.Math.Vector2[] => [[-128, 174], [-44, -40], [44, -40], [128, 174]].map(([x, y]) => new Phaser.Math.Vector2(x * grow, y));
    g.fillStyle(0x4a3038).fillPoints(hill(1), true).fillStyle(0x8a5a5c).fillPoints(hill(0.87), true);
    g.fillStyle(COLORS.hp).fillEllipse(0, -38, 90, 32);
    for (const [x, y] of [[-26, 50], [6, 104], [30, 26]]) marker(g, [[x, -34], [x * 1.4, y]], 21, COLORS.hp);
    for (const side of [-1, 1]) {
      const y = side < 0 ? -127 : -97;
      const pepper = curve([side * 60, y], [side * 55, y + 35], [side * 12, y + 39]);
      marker(g, [[side * 60, y], [side * 65, y - 16], [side * 78, y - 20]], 10, 0x398343);
      pepper.forEach(([x, py], i) => g.fillStyle(COLORS.hp).fillCircle(x, py, 17 - i * 15 / (pepper.length - 1)));
      marker(g, [[side * 65, y + 1], [side * 62, y + 10]], 5, 0xffbaa1);
    }
  },
  disco: (g) => {
    leafy(g, [0x3b2f6b, 0x3b2f6b, 0x7a63c9, 0xa893ee]);
    const lamps = curve([-120, -50], [0, 40], [120, -56], 8);
    marker(g, lamps, 5, 0x2b2358);
    lamps.forEach(([x, y], i) => g.fillStyle([0xff6ec7, 0x5fe3ff, 0xf7e23c][i % 3]).fillCircle(x, y + 8, 13));
  },
};

const SMALL: Record<Theme, string[]> = {
  ...TOUR_SMALL,
  jungle: ['tuft', 'tuft', 'flower-0', 'flower-1', 'flower-2', 'flower-3'],
  picnic: ['lavender', 'lavender', 'lavender', 'tuft', 'flower-0', 'lavender', 'pennants'],
  beach: ['starfish', 'pebble', 'parasol', 'starfish', 'paella', 'sandcastle', 'tuft', 'starfish'],
  desert: ['pebble', 'tuft', 'pebble'],
  ice: ['mound', 'mound', 'pebble', 'mound', 'mound', 'reindeer'],
  volcano: ['pebble', 'splash'],
  disco: ['flower-0', 'flower-2', 'flower-3'],
  castle: [],
};

export const plantOf = (theme: Theme): string | undefined => (theme === 'castle' ? undefined : theme === 'jungle' ? 'tree-big' : `plant-${theme}`);
export const smallPlantsOf = (theme: Theme): string[] => SMALL[theme];

// What you have to find in each place, drawn about 120 wide
const THINGS_TO_FIND: Record<Theme, (g: G) => void> = {
  ...TOUR_THINGS,
  // A cream-colored bone with a red bow, like a present for a dog
  jungle: (g) => {
    const bone = (grow: number, color: number): void => {
      g.fillStyle(color).fillRect(-42, -13 - grow, 84, 26 + grow * 2);
      for (const x of [-48, 48]) for (const y of [-15, 15]) g.fillCircle(x, y, 18 + grow);
    };
    g.save();
    g.rotateCanvas(-0.42);
    bone(6, COLORS.ink);
    bone(0, 0xfff6dc);
    marker(g, [[-46, 24], [-30, 9], [30, 9], [46, 24]], 5, 0xe6d3a3);
    g.fillStyle(0xffffff).fillEllipse(-50, -19, 14, 9).fillEllipse(47, -19, 14, 9);
    g.fillStyle(COLORS.ink).fillTriangle(4, 0, -36, -33, -36, 25).fillTriangle(-4, 0, 36, -33, 36, 25).fillCircle(0, -3, 15);
    g.fillStyle(COLORS.hp).fillTriangle(-3, -3, -29, -22, -29, 14).fillTriangle(3, -3, 29, -22, 29, 14);
    g.fillStyle(COLORS.hpSoft).fillCircle(0, -3, 9);
    g.restore();
  },
  picnic: (g) => {
    g.fillStyle(COLORS.ink).fillTriangle(-70, 12, 66, -52, 66, 12).fillRoundedRect(-70, 6, 136, 48, 6);
    g.fillStyle(0xffe38a).fillTriangle(-50, 8, 58, -40, 58, 8).fillStyle(COLORS.mustard).fillRect(-61, 14, 119, 31);
    g.fillStyle(0xd99a1c);
    for (const [x, y, r] of [[-34, 30, 9], [4, 24, 7], [34, 34, 10], [36, -10, 8]]) g.fillCircle(x, y, r);
  },
  beach: (g) => {
    const fan = (r: number): Phaser.Math.Vector2[] => [new Phaser.Math.Vector2(0, 48 - (62 - r) * 0.6), ...Array.from({ length: 25 }, (_, i) => {
      const angle = Math.PI * (1.08 + (i / 24) * 0.84);
      const wave = r + Math.abs(Math.sin(i * 0.785)) * 9;
      return new Phaser.Math.Vector2(Math.cos(angle) * wave, 20 + Math.sin(angle) * wave);
    })];
    g.fillStyle(COLORS.ink).fillRoundedRect(-24, 32, 48, 26, 8).fillPoints(fan(64), true);
    g.fillStyle(0xf7b7c8).fillRoundedRect(-16, 38, 32, 13, 5).fillPoints(fan(54), true);
    for (const x of [-34, -12, 12, 34]) marker(g, [[x * 0.25, 30], [x, -18 + Math.abs(x) * 0.4]], 6, 0xd9708f);
  },
  desert: (g) => {
    g.fillStyle(COLORS.ink).fillCircle(0, 0, 58).fillStyle(0xd99a1c).fillCircle(0, 0, 50).fillStyle(COLORS.mustard).fillCircle(0, 0, 40);
    g.fillStyle(COLORS.ink).fillTriangle(-26, 20, 26, 20, 0, -26).fillStyle(0xfff3b0).fillTriangle(-15, 14, 15, 14, 0, -13);
  },
  ice: (g) => {
    marker(g, [[0, 34], [0, 62]], 22, COLORS.ink);
    marker(g, [[0, 34], [0, 61]], 11, COLORS.bun);
    g.fillStyle(COLORS.ink).fillRoundedRect(-37, -66, 74, 108, 34).fillStyle(0xf59ac0).fillRoundedRect(-28, -57, 56, 90, 27);
    g.fillStyle(0x8fd0ea).fillRect(-28, -10, 56, 22).fillStyle(0xffffff, 0.8).fillRoundedRect(-17, -44, 11, 32, 5);
  },
  volcano: (g) => {
    marker(g, curve([-46, -28], [0, -100], [46, -28]), 9, COLORS.ink);
    const bucket = (d: number): Phaser.Math.Vector2[] => [[-54 + d, -26 + d], [54 - d, -26 + d], [38 - d, 52 - d], [-38 + d, 52 - d]].map(([x, y]) => new Phaser.Math.Vector2(x, y));
    g.fillStyle(COLORS.ink).fillPoints(bucket(0), true).fillStyle(COLORS.steel).fillPoints(bucket(9), true);
    g.fillStyle(COLORS.ink).fillEllipse(0, -26, 110, 34).fillStyle(0x4fb3e8).fillEllipse(0, -26, 92, 20);
  },
  disco: (g) => {
    g.fillStyle(0xffffff).fillCircle(0, 0, 62).fillStyle(COLORS.ink).fillCircle(0, 0, 57);
    g.lineStyle(3, 0x6d6d78).strokeCircle(0, 0, 46).strokeCircle(0, 0, 36).fillStyle(0xf06fc0).fillCircle(0, 0, 24).fillStyle(0xffffff).fillCircle(0, 0, 6);
  },
  castle: (g) => {
    for (const [width, color] of [[24, COLORS.ink], [10, COLORS.mustard]]) {
      g.lineStyle(width, color).strokeCircle(-34, 0, 22);
      marker(g, [[-10, 0], [56, 0]], width, color);
      marker(g, [[34, 0], [34, 24]], width, color);
      marker(g, [[56, 0], [56, 28]], width, color);
    }
  },
};

// A pod with three cheeky peas
function drawPeas(g: G): void {
  g.scaleCanvas(0.8, 0.8);
  const pod = curve([-70, -20], [0, 70], [70, -20], 20);
  marker(g, pod, 62, COLORS.ink);
  marker(g, pod, 46, 0x5fa04e);
  marker(g, pod, 26, 0x3f7a35);
  for (const [x, y] of [[-42, -4], [0, 18], [42, -4]]) {
    g.fillStyle(COLORS.ink).fillCircle(x, y, 27).fillStyle(0xa3d95f).fillCircle(x, y, 20).fillStyle(0xe0f5b0).fillCircle(x - 8, y - 9, 5);
    for (const side of [-1, 1]) g.fillStyle(COLORS.ink).fillCircle(x + side * 7, y - 2, 3);
    marker(g, curve([x - 6, y + 6], [x, y + 13], [x + 6, y + 6], 6), 3, COLORS.ink);
  }
  marker(g, curve([72, -24], [84, -44], [70, -60]), 9, 0x3f7a35);
}

export function preparePlant(scene: Phaser.Scene, theme: Theme): void {
  const plant = PLANTS[theme];
  if (plant) bake(scene, `plant-${theme}`, 600, 760, 2, plant);
  if (theme === 'beach') bake(scene, 'palm', 600, 760, 2, palm);
}

// The dance stage only needs the resting pose and two dance poses, without the level scenery.
export function prepareDancer(scene: Phaser.Scene, theme: Theme): string {
  const key = isCountry(theme) ? `sausage-${theme}-m` : `sausage-${theme}`;
  const figure = isCountry(theme) ? COUNTRY_SAUSAGES[theme].m : { width: 310, body: drawSausageBody, top: CLOTHES[theme] };
  bakeFigure(scene, key, figure, ['laugh']);
  bakeMoves(scene, key, figure, theme);
  return key;
}

export function prepareQuestArt(scene: Phaser.Scene, theme: Theme): void {
  prepareFigures(scene);
  if (isCountry(theme)) {
    // Small, middle and big ones look different here
    for (const kind of ['s', 'm', 'b'] as const) {
      const figure = COUNTRY_SAUSAGES[theme][kind];
      bakeFigure(scene, `sausage-${theme}-${kind}`, figure);
      bakeMoves(scene, `sausage-${theme}-${kind}`, figure, theme);
      bakeNose(scene, `sausage-${theme}-${kind}`, figure);
    }
    prepareCountryArt(scene, theme);
  } else {
    const figure = { width: 310, body: drawSausageBody, top: CLOTHES[theme] };
    bakeFigure(scene, `sausage-${theme}`, figure);
    bakeMoves(scene, `sausage-${theme}`, figure, theme);
    bakeNose(scene, `sausage-${theme}`, figure);
  }
  bake(scene, 'puff', 120, 120, 1, (g) => g.fillStyle(0xc9d1da).fillCircle(0, 0, 56).fillStyle(0xffffff).fillCircle(-4, -6, 46));
  bakeTree(scene, 'tree-big', 2);
  preparePlant(scene, theme);
  // The thief wears a mask
  const thief: Figure = {
    width: 310, body: drawSausageBody, topIsFace: true,
    top: (g) => {
      marker(g, [[-52, -44], [48, -44]], 36, COLORS.ink);
      marker(g, [[50, -44], [78, -62]], 12, COLORS.ink);
      marker(g, [[50, -44], [80, -34]], 12, COLORS.ink);
      for (const x of [-24, 18]) g.fillStyle(0xffffff).fillCircle(x, -44, 12).fillStyle(COLORS.ink).fillCircle(x + 3, -42, 6);
    },
  };
  bakeFigure(scene, 'sausage-thief', thief);
  bakeNose(scene, 'sausage-thief', thief);
  if (theme === 'volcano') bake(scene, 'item-h', 210, 220, 1, g => {
    marker(g, [[38, -41], [45, -78], [70, -89]], 22, COLORS.grass);
    const pepper = curve([37, -34], [46, 44], [-78, 76], 32);
    for (const border of [7, 0]) pepper.forEach(([x, y], i) =>
      g.fillStyle(border ? COLORS.ink : COLORS.hp).fillCircle(x, y, 42 - i * 1.21 + border));
    marker(g, curve([20, -48], [5, -31], [12, -14]), 10, 0xffc7aa);
    marker(g, [[22, -72], [44, -68], [62, -60]], 14, COLORS.grass);
  });
  bake(scene, 'item-p', 180, 180, 1, drawPeas);
  bake(scene, 'stink', 240, 200, 1, (g) => {
    const puffs = [[-52, 14, 40], [50, 16, 42], [-22, -24, 46], [30, -26, 42], [0, 22, 48]];
    for (const [x, y, r] of puffs) g.fillStyle(0x7fa83e).fillCircle(x, y, r + 7);
    for (const [x, y, r] of puffs) g.fillStyle(0xbfdc7a).fillCircle(x, y, r);
    for (const x of [-34, 6, 44]) marker(g, curve([x - 14, 6], [x, -14], [x + 14, 6], 8), 7, 0x9cc256);
  });
  bake(scene, `thing-${theme}`, 150, 150, 1, THINGS_TO_FIND[theme]);
  bake(scene, 'dig', 260, 130, 2, (g) => {
    g.fillStyle(0x7d5230).fillEllipse(0, 0, 118, 52).fillStyle(0xa8743f).fillEllipse(0, -3, 104, 42);
    marker(g, [[-26, -14], [26, 9]], 11, 0xfff3d6);
    marker(g, [[26, -14], [-26, 9]], 11, 0xfff3d6);
  });
  bake(scene, 'dug', 260, 130, 2, (g) => {
    g.fillStyle(0xa8743f).fillEllipse(0, 0, 118, 52).fillStyle(0x5d3b22).fillEllipse(0, 2, 88, 32);
  });
  bake(scene, 'junk-sock', 180, 200, 1, (g) => {
    for (const [width, color] of [[62, COLORS.ink], [46, 0x8fd0ea]]) marker(g, [[18, -58], [18, 34], [-36, 48]], width, color);
    for (const y of [-52, -26, 0]) marker(g, [[0, y], [36, y]], 10, 0xffffff);
    g.fillStyle(COLORS.hpSoft).fillCircle(-44, 46, 11);
  });
  bake(scene, 'junk-duck', 200, 200, 1, (g) => {
    g.fillStyle(COLORS.ink).fillEllipse(8, 30, 144, 90).fillCircle(-26, -28, 46).fillStyle(COLORS.mustard).fillEllipse(8, 30, 126, 72).fillCircle(-26, -28, 37);
    g.fillStyle(COLORS.ink).fillEllipse(-72, -20, 44, 26).fillStyle(0xf08a3c).fillEllipse(-72, -20, 30, 14).fillStyle(COLORS.ink).fillCircle(-36, -38, 6);
    marker(g, curve([6, 24], [34, 48], [56, 18]), 8, 0xd99a1c);
  });
  bake(scene, 'pebble', 120, 90, 2, (g) => {
    g.fillStyle(0x8d8577).fillEllipse(0, 6, 48, 28).fillStyle(0xc9c1b2).fillEllipse(0, 5, 40, 21).fillStyle(0xe9e3d6).fillEllipse(-7, 1, 13, 6);
  });
  bake(scene, 'mound', 220, 90, 2, (g) => g.fillStyle(0xb9d9ec).fillEllipse(0, 14, 104, 38).fillStyle(0xffffff).fillEllipse(0, 11, 96, 31));
  bake(scene, 'splash', 160, 70, 2, (g) => g.fillStyle(COLORS.mustard).fillEllipse(0, 6, 66, 16).fillCircle(-32, 0, 5).fillCircle(34, 10, 4));
  bake(scene, 'starfish', 120, 100, 2, (g) => {
    for (const [width, color] of [[17, 0xc9574f], [10, COLORS.hpSoft]]) for (let i = 0; i < 5; i++) marker(g, [[0, 4], [Math.sin(i * 1.257) * 20, 4 - Math.cos(i * 1.257) * 14]], width, color);
  });
  // A pan of paella with shrimps
  bake(scene, 'paella', 230, 110, 2, (g) => {
    for (const x of [-43, 43]) marker(g, [[x, 0], [x + Math.sign(x) * 3, 0]], 11, COLORS.ink);
    g.fillStyle(COLORS.ink).fillEllipse(0, 3, 84, 38).fillStyle(0xf7c23c).fillEllipse(0, 0, 72, 27);
    for (const [x, y] of [[-20, -4], [4, 5], [22, -3]]) marker(g, curve([x - 7, y + 2], [x, y - 8], [x + 7, y + 2]), 5, 0xf0705c);
    for (const [x, y] of [[-8, -6], [12, -7], [-14, 6], [18, 6]]) g.fillStyle(0x6fa03c).fillCircle(x, y, 2.5);
  });
  bake(scene, 'item-S', 260, 240, 1, (g) => {
    marker(g, [[0, 0], [0, 110]], 24, COLORS.bunLine);
    g.fillStyle(COLORS.bunLine).fillRoundedRect(-118, -104, 236, 120, 14).fillStyle(COLORS.bun).fillRoundedRect(-107, -93, 214, 98, 8);
    for (const [y, half] of [[-66, 76], [-44, 62], [-22, 80]]) marker(g, [[-half, y], [half, y]], 8, COLORS.bunLine);
  });
}

// An album page only needs the pose caught by the camera.
export function preparePhoto(scene: Phaser.Scene, boss: Boss, gag: number): string {
  const mood: Mood = gag === 0 ? 'blink' : gag === 1 ? 'tongue' : 'silly';
  const bald = gag === 3 && BALD[boss];
  const key = bald ? boss + '-bald' : boss;
  bakeFigure(scene, key, bald || BOSSES[boss], [mood]);
  return key + '-' + mood;
}
