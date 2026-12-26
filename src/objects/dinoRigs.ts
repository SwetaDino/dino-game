import * as Phaser from 'phaser';
import { curve, marker, taper, type G, type Point } from '../draw';
import type { DinoId } from '../state';
import type { Theme } from '../quest/level';
import { COLORS } from '../theme';
import { drawSeatedHat, HAT_SEATS, HATS } from './hats';

// All dinos are drawn facing left, feet at y = 130
export type Part = 'body' | 'tail' | 'nearLeg' | 'farLeg' | 'head' | 'jaw' | 'eye' | 'wing' | 'arm';

interface Rig {
  size: number;
  // How far the mouth opens, in degrees
  jawAngle: number;
  // The point each part turns around
  pivots: Partial<Record<Part, Point>>;
  // Drawn in this order. Outlines come before fills, so no line shows where two parts meet.
  layers: [Part, (g: G) => void][];
}

const MOUTH = 0xc23b45;

function polygon(g: G, color: number, points: Point[]): void {
  g.fillStyle(color).fillPoints(points.map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
}

// The famous big claw, one on each foot. Only Velociraptor and Deinonychus have it.
function claw(g: G, toeX: number): void {
  marker(g, curve([toeX + 4, 116], [toeX - 8, 108], [toeX - 6, 96]), 6, COLORS.ink);
}

// The same pen paths define the flat drawings and the 3D figures in the house.
export const profiles = {
  microraptor: {
    feathers: [
      curve([70, 40], [130, 10], [185, 35]),
      curve([70, 45], [130, 35], [175, 75]),
      curve([70, 50], [115, 60], [140, 100]),
    ],
    body: curve([-62, -88], [-70, 70], [62, 42], 30),
    snout: [[-66, -98], [-112, -88]] as Point[],
    jaw: [[-72, -66], [-108, -62]] as Point[],
    wing: [[-22, 16], [20, 2], [92, 0], [82, 28], [56, 32], [46, 54], [20, 52], [4, 64], [-16, 46], [-22, 16]] as Point[],
  },
  raptor: {
    tail: curve([50, 5], [140, 0], [225, 45], 30),
    neck: curve([-72, -92], [-78, 20], [45, 15], 30),
    snout: [[-78, -102], [-134, -98]] as Point[],
    jaw: [[-84, -72], [-128, -68]] as Point[],
    thigh: curve([45, 25], [30, 60], [62, 84]),
  },
  giganotosaurus: {
    // One long arc from the nose over the crown and into the neck.
    head: [
      ...curve([-174, -83], [-169, -144], [-104, -144]),
      ...curve([-104, -144], [-39, -144], [-4, -43]).slice(1),
      [-55, -42], [-91, -67],
      ...curve([-158, -67], [-175, -67], [-174, -83], 6).slice(0, -1),
    ] as Point[],
    teeth: Array.from({ length: 11 }, (_, i): Point => [-169 + 10 * i, i % 2 ? -81 : -74]),
  },
  giant: {
    tail: curve([50, 15], [135, 20], [205, 62], 30),
    body: curve([-48, -70], [-40, 35], [48, 25], 30),
    thigh: curve([45, 35], [32, 66], [60, 88]),
    shin: [[58, 88], [52, 120], [12, 122]] as Point[],
  },
  spinosaurus: {
    tail: curve([50, 8], [140, 5], [230, 55], 30),
    neck: curve([-70, -88], [-74, 22], [46, 18], 30),
    snout: [[-74, -98], [-186, -92]] as Point[],
    jaw: [[-82, -74], [-178, -68]] as Point[],
    thigh: curve([45, 28], [30, 60], [62, 86]),
    sail: [
      [-20, -20], [-26, -72], [-8, -112], [6, -106], [22, -136], [38, -124], [58, -134], [70, -108], [90, -98], [96, -66], [112, -50], [110, 0],
    ] as Point[],
  },
};

function microraptor(): Rig {
  const line = COLORS.microraptor;
  const fill = COLORS.microraptorFill;
  const { feathers, body, snout, jaw, wing } = profiles.microraptor;
  const drawWing = (g: G): void => {
    polygon(g, fill, wing);
    marker(g, wing, 11, line);
  };
  return {
    size: 1.1,
    jawAngle: 38,
    pivots: { tail: [66, 44], nearLeg: [46, 60], farLeg: [0, 60], head: [-62, -88], jaw: [-66, -70], eye: [-66, -100], wing: [-14, 14] },
    layers: [
      // The far wing hides behind the body until the dino flaps
      ['wing', drawWing],
      ['farLeg', (g) => {
        marker(g, [[0, 60], [-4, 124], [-24, 128]], 14, line);
      }],
      ['nearLeg', (g) => {
        marker(g, [[46, 60], [50, 124], [30, 128]], 14, line);
      }],
      ['tail', (g) => feathers.forEach((feather) => marker(g, feather, 36, line))],
      ['head', (g) => marker(g, [[-50, -138], [-14, -132], [-26, -112], [2, -98], [-20, -84], [2, -62], [-24, -56]], 14, line)],
      ['jaw', (g) => {
        polygon(g, MOUTH, [[-64, -68], [-106, -66], [-106, -96]]);
        marker(g, jaw, 28, line);
        marker(g, jaw, 10, fill);
      }],
      ['head', (g) => marker(g, snout, 50, line)],
      ['body', (g) => marker(g, body, 92, line)],
      ['tail', (g) => feathers.forEach((feather) => marker(g, feather, 16, fill))],
      ['body', (g) => marker(g, body, 72, fill)],
      ['head', (g) => {
        marker(g, snout, 32, fill);
        g.fillStyle(COLORS.ink).fillCircle(-114, -96, 4);
        marker(g, [[-130, -72], [-119, -79], [-108, -71], [-97, -78], [-86, -70]], 5, COLORS.ink);
      }],
      ['eye', (g) => g.fillStyle(COLORS.dinoEye).fillCircle(-66, -100, 11)],
      ['wing', drawWing],
    ],
  };
}

// Slim hunters with the big claw: Velociraptor and Deinonychus
function raptor(line: number, fill: number, size: number, extra: Rig['layers'] = []): Rig {
  const { tail, neck, snout, jaw, thigh } = profiles.raptor;
  return {
    size,
    jawAngle: 34,
    pivots: { tail: [50, 8], nearLeg: [45, 25], farLeg: [4, 40], head: [-72, -92], jaw: [-78, -76], eye: [-84, -108], arm: [-42, 18] },
    layers: [
      ...extra,
      ['farLeg', (g) => {
        marker(g, [[4, 40], [2, 88], [-16, 122], [-42, 124]], 18, line);
        claw(g, -42);
      }],
      ['tail', (g) => taper(g, tail, 78, 12, line)],
      ['jaw', (g) => {
        polygon(g, MOUTH, [[-76, -74], [-126, -74], [-126, -108]]);
        marker(g, jaw, 28, line);
        marker(g, jaw, 10, fill);
      }],
      ['head', (g) => marker(g, snout, 54, line)],
      ['body', (g) => marker(g, neck, 84, line)],
      ['nearLeg', (g) => {
        taper(g, thigh, 82, 36, line);
        marker(g, [[62, 84], [58, 122], [28, 124]], 20, line);
      }],
      ['tail', (g) => taper(g, tail, 58, 2, fill)],
      ['body', (g) => marker(g, neck, 64, fill)],
      ['head', (g) => {
        marker(g, snout, 36, fill);
        g.fillStyle(COLORS.ink).fillCircle(-148, -106, 4);
        marker(g, [[-154, -78], [-142, -86], [-130, -78], [-118, -86], [-106, -78], [-94, -86]], 5, COLORS.ink);
      }],
      ['eye', (g) => g.fillStyle(COLORS.dinoEye).fillCircle(-84, -108, 12)],
      ['nearLeg', (g) => {
        taper(g, thigh, 62, 16, fill);
        claw(g, 28);
      }],
      ['arm', (g) => {
        marker(g, [[-42, 18], [-62, 46], [-92, 40]], 13, line);
        marker(g, [[-90, 40], [-104, 48]], 7, line);
        marker(g, [[-90, 40], [-106, 34]], 7, line);
      }],
    ],
  };
}

// Heavy hunters with a big head: both Giganotosaurus and the T-Rex
function giant(line: number, fill: number, size: number, extra: Rig['layers'] = []): Rig {
  const { tail, body, thigh, shin } = profiles.giant;
  const green = line === COLORS.giganotosaurus;
  const skull = profiles.giganotosaurus;
  return {
    size,
    jawAngle: 26,
    pivots: { tail: [50, 18], nearLeg: [45, 35], farLeg: [2, 50], head: [-48, -78], jaw: [-50, -80], eye: green ? [-96, -109] : [-85, -116], arm: [-62, 14] },
    layers: [
      ['farLeg', (g) => {
        marker(g, [[2, 50], [8, 122], [-22, 124]], 26, line);
      }],
      ['tail', (g) => taper(g, tail, 104, 12, line)],
      ['jaw', (g) => {
        polygon(g, MOUTH, [[-48, -76], [-154, -78], [-154, -134]]);
        g.fillStyle(line).fillRoundedRect(-168, -90, 134, 44, 18);
        g.fillStyle(fill).fillRoundedRect(-158, -80, 120, 24, 10);
      }],
      ['head', (g) => {
        if (green) marker(g, [...skull.head.slice(-6), ...skull.head.slice(0, -8)], 20, line);
        else g.fillStyle(line).fillRoundedRect(-178, -150, 160, 76, 30);
      }],
      ['body', (g) => marker(g, body, 112, line)],
      ['nearLeg', (g) => {
        taper(g, thigh, 96, 50, line);
        marker(g, shin, 32, line);
      }],
      ['tail', (g) => taper(g, tail, 84, 2, fill)],
      ['body', (g) => marker(g, body, 92, fill)],
      ['head', (g) => {
        if (green) {
          polygon(g, fill, skull.head);
          marker(g, [[-153, -73], [-82, -73]], 19, fill);
          marker(g, skull.teeth, 5, COLORS.ink);
          g.fillStyle(COLORS.ink).fillCircle(-153, -102, 4);
          return;
        }
        g.fillStyle(fill).fillRoundedRect(-168, -140, 146, 58, 22);
        const teeth: Point[] = [[-172, -78], [-158, -90], [-144, -78], [-130, -90], [-116, -78], [-102, -90], [-88, -78], [-76, -88]];
        marker(g, teeth, 8, line);
        g.fillStyle(COLORS.ink).fillCircle(-154, -122, 5);
      }],
      ['eye', (g) => {
        if (green) g.fillStyle(COLORS.dinoEye).fillEllipse(-96, -109, 18, 29);
        else g.fillStyle(COLORS.dinoEye).fillRoundedRect(-94, -132, 18, 32, 6);
      }],
      ['nearLeg', (g) => {
        taper(g, thigh, 76, 30, fill);
        marker(g, shin, 12, fill);
      }],
      ['arm', (g) => {
        marker(g, [[-62, 14], [-88, 32], [-106, 24]], 14, line);
        marker(g, [[-104, 24], [-116, 34]], 7, line);
        marker(g, [[-104, 24], [-118, 16]], 7, line);
      }],
      ...extra,
    ],
  };
}

function spinosaurus(): Rig {
  const line = COLORS.spinosaurus;
  const fill = COLORS.spinosaurusFill;
  const navy = COLORS.sail;
  const { tail, neck, snout, jaw, thigh, sail } = profiles.spinosaurus;
  return {
    size: 1.35,
    jawAngle: 24,
    pivots: { tail: [50, 10], nearLeg: [45, 28], farLeg: [4, 42], head: [-70, -88], jaw: [-78, -78], eye: [-74, -102], arm: [-44, 18] },
    layers: [
      ['body', (g) => {
        polygon(g, COLORS.sailFill, sail);
        marker(g, sail, 10, navy);
        for (const [x, y] of [[4, -80], [28, -92], [54, -88], [76, -62]]) marker(g, [[x, y], [x - 4, y + 30]], 7, navy);
      }],
      ['farLeg', (g) => {
        marker(g, [[4, 42], [4, 90], [-12, 122], [-40, 124]], 20, line);
      }],
      // Small zigzag along the tail
      ['tail', (g) => marker(g, [[92, -44], [112, -20], [122, -34], [136, -8], [148, -20], [160, 4], [172, -6], [186, 20], [198, 12], [212, 38]], 9, navy)],
      ['tail', (g) => taper(g, tail, 78, 12, line)],
      ['jaw', (g) => {
        polygon(g, MOUTH, [[-76, -76], [-176, -76], [-176, -104]]);
        marker(g, jaw, 26, line);
        marker(g, jaw, 9, fill);
      }],
      ['head', (g) => {
        polygon(g, navy, [[-92, -112], [-84, -150], [-58, -160], [-62, -142], [-34, -136], [-40, -104]]);
        marker(g, snout, 40, line);
      }],
      ['body', (g) => marker(g, neck, 84, line)],
      ['nearLeg', (g) => {
        taper(g, thigh, 84, 38, line);
        marker(g, [[62, 86], [56, 122], [22, 124]], 24, line);
      }],
      ['tail', (g) => taper(g, tail, 58, 2, fill)],
      ['body', (g) => marker(g, neck, 64, fill)],
      ['head', (g) => {
        marker(g, snout, 22, fill);
        g.fillStyle(COLORS.ink).fillCircle(-190, -98, 4);
        const teeth = Array.from({ length: 10 }, (_, i): Point => [-196 + i * 12, i % 2 ? -84 : -76]);
        marker(g, teeth, 5, COLORS.ink);
      }],
      ['eye', (g) => g.fillStyle(COLORS.dinoEye).fillCircle(-74, -102, 11)],
      ['nearLeg', (g) => {
        taper(g, thigh, 64, 18, fill);
      }],
      ['arm', (g) => {
        marker(g, [[-44, 18], [-70, 54], [-116, 42]], 16, line);
        for (const y of [28, 42, 56]) marker(g, [[-114, 42], [-134, y]], 7, line);
      }],
    ],
  };
}

const deinonychusFeathers: Rig['layers'] = [
  ['head', (g) => marker(g, [[-56, -134], [-22, -134], [-32, -112], [-4, -106], [-22, -90], [-2, -76], [-26, -66]], 13, COLORS.deinonychus)],
];

const spots = (g: G, points: Point[][]): void => {
  for (const spot of points) marker(g, spot, 17, COLORS.tyrannosaurusSpots);
};
const tyrannosaurusSpots: Rig['layers'] = [
  ['head', (g) => spots(g, [[[-136, -140], [-120, -140]], [[-62, -140], [-44, -138]]])],
  ['body', (g) => spots(g, [[[0, -78], [0, -62]], [[8, -40], [22, -32]]])],
  ['tail', (g) => spots(g, [[[66, -26], [84, -20]], [[116, -6], [130, 2]], [[164, 26], [174, 34]]])],
];

export const RIGS: Record<DinoId, Rig> = {
  microraptor: microraptor(),
  velociraptor: raptor(COLORS.velociraptor, COLORS.velociraptorFill, 1.15),
  deinonychus: raptor(COLORS.deinonychus, COLORS.deinonychusFill, 1.25, deinonychusFeathers),
  babyGiganotosaurus: giant(COLORS.giganotosaurus, COLORS.giganotosaurusFill, 1.1),
  spinosaurus: spinosaurus(),
  giganotosaurus: giant(COLORS.giganotosaurus, COLORS.giganotosaurusFill, 1.4),
  tyrannosaurus: giant(COLORS.tyrannosaurus, COLORS.tyrannosaurusFill, 1.45, tyrannosaurusSpots),
};

// The whole dino at rest, for pictures
export function drawDino(g: G, id: DinoId): void {
  for (const [, draw] of RIGS[id].layers) draw(g);
}

// These parts move along when the head turns
const ON_HEAD: Part[] = ['jaw', 'eye'];

type ModelFactory = (figure: DinoFigure, id: DinoId) => Pick<DinoFigure, 'turn' | 'stride'> & { orient(yaw: number): void; headphones(show: boolean): void } | undefined;
let makeModel: ModelFactory | undefined;
type Snapshot = (scene: Phaser.Scene, id: DinoId) => { canvas: HTMLCanvasElement; zoom: number } | undefined;
export let dinoSnapshot: Snapshot | undefined;
export function useDinoModels(factory: ModelFactory, snapshot: Snapshot): void {
  dinoSnapshot = snapshot;
  makeModel = factory;
}

// A dino picture whose parts can be turned one by one
export class DinoFigure extends Phaser.GameObjects.Container {
  readonly size: number;
  readonly jawAngle: number;
  private readonly pivots: Rig['pivots'];
  private depthTurn = 0;
  private hat?: Phaser.GameObjects.Graphics;
  private readonly model?: ReturnType<ModelFactory>;
  private readonly pieces: { part: Part; box: Phaser.GameObjects.Container }[];

  constructor(scene: Phaser.Scene, private readonly id: DinoId, classic = false) {
    super(scene, 0, 0);
    const { size, jawAngle, pivots, layers } = RIGS[id];
    this.size = size;
    this.jawAngle = jawAngle;
    this.pivots = pivots;
    this.model = classic ? undefined : makeModel?.(this, id);
    this.pieces = this.model ? [] : layers.map(([part, draw]) => {
      const [x, y] = pivots[part] ?? [0, 0];
      const g = scene.add.graphics({ x: -x, y: -y });
      draw(g);
      return { part, box: scene.add.container(x, y, [g]) };
    });
    this.add(this.pieces.map(({ box }) => box));
  }

  // The hat is one more part of the head, so it moves along
  wear(hat: Theme | undefined): this {
    if (!hat) return this;
    if (this.model) {
      this.hat?.destroy();
      this.hat = undefined;
      this.model.headphones(hat === 'disco');
      if (hat === 'disco') return this;
      this.hat = this.scene.add.graphics().setScale(HAT_SEATS[this.id][2]);
      HATS[hat](this.hat);
      this.add(this.hat);
      return this;
    }
    const [x, y] = this.pivots.head ?? [0, 0];
    const g = this.scene.add.graphics({ x: -x, y: -y });
    drawSeatedHat(g, this.id, hat);
    const box = this.scene.add.container(x, y, [g]);
    this.pieces.push({ part: 'head', box });
    this.add(box);
    return this;
  }

  get isModel(): boolean {
    return !!this.model;
  }

  orient(yaw: number): void {
    this.model?.orient(yaw);
  }

  placeHat(x: number, y: number, angle: number): void {
    this.hat?.setPosition(x, y).setRotation(angle);
  }

  // The drawing swings whole legs. The model bends the knees and plants the feet.
  stride(phase: number, walk: number, hop: number, depthTurn = 0): number {
    if (this.model) return this.model.stride(phase, walk, hop);
    this.depthTurn = depthTurn;
    const step = Math.sin(phase);
    this.turn('nearLeg', step * 30 * walk - hop * 22);
    this.turn('farLeg', -step * 30 * walk + hop * 22);
    return Math.abs(step) * 9 * walk;
  }

  // Angles in degrees
  turn(part: Part, angle: number, scaleY = 1, headAngle = 0): void {
    const pivot = this.pivots[part];
    if (!pivot) return;
    this.model?.turn(part, angle, scaleY);
    if (!this.pieces.length) return;
    let [x, y] = pivot;
    let scaleX = 1;
    // Shift the two legs past each other and let the eye lead the turn.
    if (this.depthTurn) {
      if (part === 'nearLeg') x -= 9 * this.depthTurn;
      if (part === 'farLeg') {
        x += 9 * this.depthTurn;
        scaleY *= 1 - 0.065 * Math.abs(this.depthTurn);
      }
      // Looking down the path brings the tail towards us and hides part of the face.
      const away = Math.max(0, this.depthTurn);
      if (part === 'tail') scaleX -= 0.36 * away;
      if (part === 'eye') x -= (this.id === 'microraptor' ? 12 : 18) * this.depthTurn;
      if (part === 'arm' || part === 'wing') x -= 6 * this.depthTurn;
    }
    if (ON_HEAD.includes(part)) {
      const [hx, hy] = this.pivots.head ?? [0, 0];
      const r = Phaser.Math.DegToRad(headAngle);
      const [dx, dy] = [x - hx, y - hy];
      x = hx + dx * Math.cos(r) - dy * Math.sin(r);
      y = hy + dx * Math.sin(r) + dy * Math.cos(r);
      angle += headAngle;
    }
    for (const piece of this.pieces) {
      if (piece.part === part) piece.box.setPosition(x, y).setAngle(angle).setScale(scaleX, scaleY);
    }
  }
}
