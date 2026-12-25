import * as Phaser from 'phaser';
import { curve, marker, type G, type Mood, type Point } from '../draw';
import { drawLimbs } from '../pose';
import { COLORS } from '../theme';

// `ownFace` replaces the usual sausage face, `height` is only for hats that need more room above, `holds` means that the right hand carries something
export interface Figure { width: number; height?: number; body: (g: G) => void; face?: [number, number, number]; top?: (g: G) => void; topIsFace?: boolean; holds?: boolean; ownFace?: (g: G, mood: Mood) => void }

export const bodyLine = curve([2, -90], [-6, 0], [0, 100], 30);

// `thick` makes it wider
export function plainBody(g: G, line = COLORS.sausage, fill = COLORS.sausageFill, thick = 0): void {
  const usual = {
    legs: [[[-28, 110], [-30, 180]], [[30, 110], [32, 180]]] as [Point[], Point[]],
    arms: [curve([-60, 5], [-140, 0], [-112, 70]), curve([60, 5], [140, 0], [112, 70])] as [Point[], Point[]],
  };
  drawLimbs(g, usual, (to, points) => marker(to, points, 19, line));
  marker(g, bodyLine, 140 + thick, line);
  marker(g, bodyLine, 118 + thick, fill);
}

export const NIGHT = 0x2f3547;

export const shape = (points: Point[]): Phaser.Math.Vector2[] => points.map(([x, y]) => new Phaser.Math.Vector2(x, y));

export function filled(g: G, points: Point[], color: number, line = COLORS.ink, width = 8): void {
  g.fillStyle(color).fillPoints(shape(points), true);
  g.lineStyle(width, line).strokePoints(shape(points), true, true);
}

export function oval(g: G, x: number, y: number, w: number, h: number, color: number, line = COLORS.ink, width = 9): void {
  g.fillStyle(line).fillEllipse(x, y, w + width * 2, h + width * 2).fillStyle(color).fillEllipse(x, y, w, h);
}

// Two eyes that look out of the hiding place
export function eyes(g: G, y: number): void {
  for (const x of [-22, 22]) g.fillStyle(COLORS.ink).fillCircle(x, y, 19).fillStyle(0xffffff).fillCircle(x, y, 14).fillStyle(COLORS.ink).fillCircle(x + 3, y + 2, 6);
}
