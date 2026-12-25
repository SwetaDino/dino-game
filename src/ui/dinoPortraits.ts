import * as Phaser from 'phaser';
import { marker, type G, type Point } from '../draw';
import { dinoSnapshot, drawDino } from '../objects/dinoRigs';
import { drawSeatedHat } from '../objects/hats';
import { bake } from '../objects/islandArt';
import { quest } from '../quest/progress';
import type { DinoId } from '../state';
import { COLORS } from '../theme';

const SIZE = 142;

// The soft background, the point in the middle of the picture and how big the dino is
const PORTRAITS: Record<DinoId, [number, number, number, number]> = {
  microraptor: [0xe6f3fb, -42, -52, 0.62],
  velociraptor: [0xfff2d6, -62, -52, 0.6],
  deinonychus: [0xe3e8fa, -58, -58, 0.58],
  babyGiganotosaurus: [0xf0f7e2, -72, -78, 0.5],
  spinosaurus: [0xf4e8f8, -73, -58, 0.49],
  giganotosaurus: [0xd3ebc9, -81, -66, 0.59],
  tyrannosaurus: [0xfde8da, -81, -66, 0.59],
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
  // The baby takes off its shell for a hat
  const shell = id === 'babyGiganotosaurus' && !quest.wearing[id];
  const key = `portrait-${id}${shell ? '-shell' : ''}`;
  if (!scene.textures.exists(key)) {
    const snapshot = dinoSnapshot?.(scene, id);
    bake(scene, key, SIZE * 2, SIZE * 2, scale * 2, (g) => {
      g.translateCanvas(-x, -y);
      if (!snapshot) drawDino(g, id);
      if (shell) {
        g.translateCanvas(-4, -18);
        drawShell(g);
      }
    });
    if (snapshot) {
      // Copy the shared camera frame once, behind the baby's shell.
      const { canvas, zoom } = snapshot;
      const texture = scene.textures.get(key) as Phaser.Textures.CanvasTexture;
      const ctx = texture.getContext();
      ctx.save();
      ctx.globalCompositeOperation = 'destination-over';
      ctx.translate(SIZE - x * scale * 2, SIZE - y * scale * 2);
      ctx.scale(scale * 2 / zoom, scale * 2 / zoom);
      ctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
      ctx.restore();
      texture.refresh();
    }
  }
  return scene.add.image(0, 0, key).setScale(0.5);
}

// The hat looks out over the edge of the button
export function portraitHat(scene: Phaser.Scene, id: DinoId): Phaser.GameObjects.Graphics[] {
  const hat = quest.wearing[id];
  if (!hat) return [];
  const [, x, y, scale] = PORTRAITS[id];
  const g = scene.add.graphics({ x: -x * scale, y: -y * scale }).setScale(scale);
  if (hat === 'disco' && dinoSnapshot) g.translateCanvas(10, 0);
  drawSeatedHat(g, id, hat);
  return [g];
}

export const dinoWithHat = (scene: Phaser.Scene, id: DinoId): Phaser.GameObjects.Container => scene.add.container(0, 0, [dinoPortrait(scene, id), ...portraitHat(scene, id)]);

export const portraitColor = (id: DinoId): number => PORTRAITS[id][0];
