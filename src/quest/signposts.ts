import * as Phaser from 'phaser';
import { marker } from '../draw';
import { t } from '../texts';
import { COLORS, FONT } from '../theme';
import type { Exit } from './exits';
import { LEVELS } from './level';
import { LAND } from './mapArt';
import type { Maze, Spot } from './Maze';

const BOARD = 190;

interface Board { to: Spot; plate: Phaser.GameObjects.Graphics; name: Phaser.GameObjects.Text }
export interface Signpost extends Spot { picture: Phaser.GameObjects.Container; boards: Board[] }

// A wooden post right behind the gate of the boss: from there the ways lead on into the next lands
export function addSignposts(scene: Phaser.Scene, maze: Maze, exits: Exit[]): Signpost[] {
  const open = exits.filter(({ secret }) => !secret);
  const [gate] = maze.find('R');
  const [egg] = maze.find('E');
  const [boss] = maze.find('K');
  if (open.length === 0 || !gate || !egg) return [];
  const far = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);
  // Nothing to collect or fight may hide behind it
  const busy = [...maze.find('fFhrTESxsmbVWCZ'), ...exits];
  const [best] = maze
    .find('.')
    .filter((cell) => maze.isFree(cell.x, cell.y, 0.7) && busy.every((thing) => far(cell, thing) > 1.3) && far(cell, boss) > 1.5 && maze.wayTo(egg, cell, false))
    // Close to the gate, but not in the way
    .map((cell) => ({ cell, score: Math.abs(far(cell, gate) - 3) + (Math.min(Math.abs(cell.x - gate.x), Math.abs(cell.y - gate.y)) < 0.9 ? 1 : 0) }))
    .sort((a, b) => a.score - b.score);
  return best ? [{ x: best.cell.x, y: best.cell.y, ...addPost(scene, open) }] : [];
}

function addPost(scene: Phaser.Scene, exits: Exit[]): Pick<Signpost, 'picture' | 'boards'> {
  const post = scene.add.graphics();
  marker(post, [[0, -400], [0, -8]], 38, COLORS.bunLine);
  marker(post, [[0, -400], [0, -8]], 24, COLORS.bun);
  const boards = exits.map(({ x, y, to }, i): Board => {
    const plate = scene.add.graphics({ y: -350 + i * 92 });
    const shape = (grow: number): Phaser.Math.Vector2[] =>
      [[-BOARD - grow, -34 - grow], [BOARD - 25, -34 - grow], [BOARD + 32 + grow * 1.6, 0], [BOARD - 25, 34 + grow], [-BOARD - grow, 34 + grow]].map(([px, py]) => new Phaser.Math.Vector2(px, py));
    plate.fillStyle(COLORS.bunLine).fillPoints(shape(8), true).fillStyle(0xfff6df).fillPoints(shape(0), true);
    // The color of the land at the end, as on the maps
    plate.fillStyle(LAND[to]).fillRect(-BOARD, -34, 26, 68);
    const name = scene.add
      .text(0, plate.y, t().quest.places[LEVELS.findIndex(({ theme }) => theme === to)], { fontFamily: FONT, fontSize: '50px', color: '#2b2b2b', fontStyle: 'bold' })
      .setOrigin(0.5);
    name.setScale(Math.min(1, 320 / name.width));
    return { to: { x, y }, plate, name };
  });
  return { boards, picture: scene.add.container(0, 0, [post, ...boards.flatMap(({ plate, name }) => [plate, name])]) };
}

// Each board points to the side on which its exit lies, seen from where you stand
export function turnBoards({ boards, x, y }: Signpost, you: Spot): void {
  const view = Math.atan2(y - you.y, x - you.x);
  for (const { to, plate, name } of boards) {
    const side = Math.sin(Math.atan2(to.y - y, to.x - x) - view) < 0 ? -1 : 1;
    plate.setScale(side, 1);
    name.setX(side * 8);
  }
}
