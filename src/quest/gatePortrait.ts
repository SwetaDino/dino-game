import * as Phaser from 'phaser';
import { t } from '../texts';
import { COLORS, FONT } from '../theme';
import type { Boss } from './level';
import type { Maze, Spot } from './Maze';

// On the red gate hangs a picture of the boss who lives behind it
export interface GatePortrait { picture: Phaser.GameObjects.Container; gate: Spot; alongX: boolean }

export function addGatePortrait(scene: Phaser.Scene, maze: Maze, boss: Boss): GatePortrait | undefined {
  const [gate] = maze.find('R');
  if (!gate) return undefined;
  const board = scene.add.graphics();
  board.fillStyle(COLORS.ink).fillRoundedRect(-112, -132, 224, 264, 22);
  board.fillStyle(COLORS.mustard).fillRoundedRect(-105, -125, 210, 250, 18);
  board.fillStyle(COLORS.ink).fillRoundedRect(-91, -111, 182, 172, 12);
  board.fillStyle(0xfff6df).fillRoundedRect(-85, -105, 170, 160, 9);
  const image = scene.add.image(0, -24, `${boss}-angry`);
  image.setScale(Math.min(162 / image.width, 156 / image.height));
  const word = scene.add.text(0, 91, t().quest.bossWord, { fontFamily: FONT, fontSize: '56px', color: '#2b2b2b', fontStyle: 'bold' }).setOrigin(0.5);
  word.setScale(Math.min(1, 180 / word.width));
  // You walk through the gate from left to right, or from top to bottom
  return { picture: scene.add.container(0, 0, [board, image, word]), gate, alongX: !maze.isWall(gate.x - 1, gate.y) && !maze.isWall(gate.x + 1, gate.y) };
}

// The point on the side of the gate that you are looking at
export function portraitSpot({ gate, alongX }: GatePortrait, you: Spot): Spot {
  const out = 0.54;
  return alongX ? { x: gate.x + Math.sign(you.x - gate.x) * out, y: gate.y } : { x: gate.x, y: gate.y + Math.sign(you.y - gate.y) * out };
}
