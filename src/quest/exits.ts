import * as Phaser from 'phaser';
import { marker } from '../draw';
import { t } from '../texts';
import { COLORS, FONT } from '../theme';
import { CASTLE_AFTER, LEVELS, type Theme } from './level';
import { LAND } from './mapArt';
import type { Maze, Spot } from './Maze';
import { quest } from './progress';
import { prepareBossPicture, preparePlant } from './questArt';

// Every level has several ways out, and each one leads to another land. One is hidden, like in the old games.

export interface Exit extends Spot { to: Theme; secret: boolean; picture: Phaser.GameObjects.Container }

// Different every time. New lands come first.
export function chooseWays(from: Theme): { open: Theme[]; secret?: Theme } {
  const random = Phaser.Math.RND;
  const others = LEVELS.map(({ theme }) => theme).filter((theme) => theme !== from && theme !== 'castle');
  const fresh = random.shuffle(others.filter((theme) => !quest.done.includes(theme)));
  const known = random.shuffle(others.filter((theme) => quest.done.includes(theme)));
  const eggs = new Set([...quest.done, from].filter((theme) => theme !== 'castle')).size;
  const open = fresh.splice(0, 2);
  if (eggs >= CASTLE_AFTER && !quest.done.includes('castle')) open.push('castle');
  while (open.length < 2 && known.length > 0) open.push(known.pop()!);
  return { open, secret: fresh[0] ?? known.pop() };
}

// They stand apart from each other, but all can be seen from the place of the egg
const FARTHEST = 9;

function placesFor(maze: Maze, amount: number): Spot[] {
  const [egg] = maze.find('E');
  const [boss] = maze.find('K');
  const gates = maze.find('R');
  const far = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);
  const all = maze.find('.').filter((cell) => maze.isFree(cell.x, cell.y, 1.2) && far(cell, egg) >= 3 && far(cell, boss) >= 2 && gates.every((gate) => far(cell, gate) >= 3) && maze.wayTo(egg, cell, false));
  const near = all.filter((cell) => far(cell, egg) <= FARTHEST && maze.sees(egg, cell));
  const free = near.length >= 20 ? near : all;
  const places: Spot[] = [];
  while (places.length < amount && free.length > 0) {
    const room = (cell: Spot): number => Math.min(...[egg, ...places].map((other) => far(cell, other)));
    places.push(free.reduce((best, cell) => (room(cell) > room(best) ? cell : best)));
  }
  return places;
}

export function addExits(scene: Phaser.Scene, maze: Maze, from: Theme): Exit[] {
  const { open, secret } = chooseWays(from);
  const places = placesFor(maze, open.length);
  const exits = places.map((spot, i): Exit => ({ x: spot.x, y: spot.y, to: open[i], secret: false, picture: archway(scene, open[i]) }));
  const [hidden] = maze.find('Q');
  if (secret && hidden) exits.push({ x: hidden.x, y: hidden.y, to: secret, secret: true, picture: archway(scene) });
  return exits;
}

// A gate through which you already see a bit of the next land. Nobody knows where the secret one leads.
function archway(scene: Phaser.Scene, to?: Theme): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  const line = to ? COLORS.bunLine : 0x5b626c;
  const post = to ? COLORS.bun : 0xb3bac4;
  g.fillStyle(to ? 0xbfe6f5 : 0x3a3357).fillRect(-125, -330, 250, 330);
  if (to) g.fillStyle(LAND[to]).fillEllipse(0, -30, 250, 150).fillRect(-125, -30, 250, 30);
  const parts: Phaser.GameObjects.GameObject[] = [g];
  if (to === 'castle') {
    prepareBossPicture(scene, 'king');
    parts.push(scene.add.image(0, -140, 'king-angry').setScale(0.5));
  } else if (to) {
    preparePlant(scene, to);
    parts.push(scene.add.image(0, -20, to === 'jungle' ? 'tree-big' : `plant-${to}`).setOrigin(0.5, 0.95).setScale(0.36));
  } else parts.push(scene.add.text(0, -150, '?', { fontFamily: FONT, fontSize: '230px', color: '#f7c81e', fontStyle: 'bold' }).setOrigin(0.5));
  const front = scene.add.graphics();
  for (const x of [-138, 138]) {
    marker(front, [[x, -330], [x, -8]], 44, line);
    marker(front, [[x, -330], [x, -8]], 28, post);
  }
  front.fillStyle(line).fillRoundedRect(-215, -430, 430, 122, 26).fillStyle(0xfff6df).fillRoundedRect(-203, -418, 406, 98, 18);
  const name = scene.add.text(0, -369, to ? t().quest.places[LEVELS.findIndex(({ theme }) => theme === to)] : '???', { fontFamily: FONT, fontSize: '66px', color: '#2b2b2b', fontStyle: 'bold' }).setOrigin(0.5);
  name.setScale(Math.min(1, 380 / name.width));
  parts.push(front, name);
  return scene.add.container(0, 0, parts);
}
