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

// Wooden posts that tell from the very beginning into which lands you can go on
export function addSignposts(scene: Phaser.Scene, maze: Maze, exits: Exit[], heading: number): Signpost[] {
  const open = exits.filter(({ secret }) => !secret);
  if (open.length === 0) return [];
  const [start] = maze.find('P');
  const [gate] = maze.find('R');
  const far = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);
  // Everything on this side of the red gate
  // Nothing to collect, feed or fight may hide behind a post
  const busy = maze.find('fFrTESxsmbVWCZP');
  const free = maze.find('.').filter((cell) => maze.isFree(cell.x, cell.y, 0.7) && busy.every((thing) => far(cell, thing) > 1.3));
  const places: Spot[] = [];
  const put = (good: (cell: Spot) => number): void => {
    const [best] = free
      .map((cell) => ({ cell, score: good(cell) }))
      .sort((a, b) => a.score - b.score)
      .filter(({ cell }) => places.every((other) => far(cell, other) > 4) && maze.wayTo(start, cell, false));
    if (best) places.push(best.cell);
  };
  // One a bit to the side of the first steps, one in front of the gate and one half way
  const ahead = (side: number): Spot => ({ x: start.x + Math.cos(heading + side) * 3.4, y: start.y + Math.sin(heading + side) * 3.4 });
  put((cell) => Math.min(far(cell, ahead(0.4)), far(cell, ahead(-0.4))) + (maze.sees(start, cell) ? 0 : 5));
  put((cell) => Math.abs(far(cell, gate) - 2.5) + (maze.sees(cell, gate) ? 0 : 5));
  const way = maze.wayTo(start, gate, true);
  if (way) put((cell) => Math.abs(far(cell, way[Math.floor(way.length / 2)]) - 1.2));
  return places.map((spot) => ({ x: spot.x, y: spot.y, ...addPost(scene, open) }));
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
