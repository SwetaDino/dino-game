import * as Phaser from 'phaser';
import { marker, type G, type Point } from '../draw';
import { drawDino } from '../objects/dinoRigs';
import { bake } from '../objects/islandArt';
import type { DinoId } from '../state';
import { COLORS } from '../theme';

const SIZE = 142;

// The soft background, the point in the middle of the picture and how big the dino is
const PORTRAITS: Record<DinoId, [number, number, number, number]> = {
  microraptor: [0xe6f3fb, -42, -52, 0.62],
  velociraptor: [0xfff2d6, -62, -52, 0.6],
  deinonychus: [0xe3e8fa, -58, -58, 0.58],
  babyGiganotosaurus: [0xf0f7e2, -72, -78, 0.5],
  spinosaurus: [0xf4e8f8, -62, -58, 0.5],
  giganotosaurus: [0xd3ebc9, -78, -66, 0.6],
  tyrannosaurus: [0xfde8da, -76, -66, 0.6],
};

// The baby still wears a piece of its egg, so you can tell it from the big one
function drawShell(g: G): void {
  const edge: Point[] = [[-140, -134], [-122, -118], [-104, -136], [-86, -118], [-68, -136], [-50, -118], [-32, -134]];
  const dome: Point[] = Array.from({ length: 13 }, (_, i) => [-86 + Math.cos((i * Math.PI) / 12) * 54, -134 - Math.sin((i * Math.PI) / 12) * 58]);
  g.fillStyle(0xffffff).fillPoints([...edge, ...dome].map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
  g.fillStyle(COLORS.dino).fillCircle(-104, -162, 10).fillCircle(-70, -170, 8).fillCircle(-60, -146, 8);
  marker(g, [...edge, ...dome], 8, COLORS.ink);
}

// Face and chest of a dino, big enough to recognize it at a glance
export function dinoPortrait(scene: Phaser.Scene, id: DinoId): Phaser.GameObjects.Image {
  const [, x, y, scale] = PORTRAITS[id];
  // Twice as sharp as it is shown
  bake(scene, `portrait-${id}`, SIZE * 2, SIZE * 2, scale * 2, (g) => {
    g.translateCanvas(-x, -y);
    drawDino(g, id);
    if (id === 'babyGiganotosaurus') {
      g.translateCanvas(-4, -18);
      drawShell(g);
    }
  });
  return scene.add.image(0, 0, `portrait-${id}`).setScale(0.5);
}

export const portraitColor = (id: DinoId): number => PORTRAITS[id][0];
