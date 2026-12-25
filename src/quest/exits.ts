import * as Phaser from 'phaser';
import { marker } from '../draw';
import { t } from '../texts';
import { COLORS, FONT } from '../theme';
import { LEVELS, NEIGHBORS, type Theme } from './level';
import { LAND } from './mapArt';
import type { Maze, Spot } from './Maze';
import { castleOpen, quest } from './progress';
import { prepareBossPicture, preparePlant } from './questArt';

// Every level has several ways out, and each one leads to another land. One is hidden, like in the old games.

export interface Exit extends Spot { to: Theme; portal?: boolean; secret: boolean; picture: Phaser.GameObjects.Container }

// The signs show new lands across the border, at most three. The secret exit is a short cut to a land far away.
export function chooseWays(from: Theme): { open: Theme[]; secret?: Theme } {
  const random = Phaser.Math.RND;
  const done = new Set<Theme>([...quest.done, from]);
  // Exits only work once this country's egg is safe.
  const castleReady = castleOpen([...done]);
  const fresh = LEVELS.map(({ theme }) => theme).filter(theme => theme === 'castle' ? castleReady : !done.has(theme));
  const across = random.shuffle(fresh.filter((theme) => NEIGHBORS[from].includes(theme)));
  // When everything around is finished, the way goes on through the lands you know
  const border = random.shuffle(fresh.filter((theme) => NEIGHBORS[theme].some((other) => done.has(other))));
  const known = random.shuffle(NEIGHBORS[from].filter((theme) => theme !== 'castle'));
  const open = across.length > 0 ? across.slice(0, 3) : border.length > 0 ? border.slice(0, 2) : known.slice(0, 2);
  const far = random.shuffle(fresh.filter((theme) => theme !== 'castle' && !open.includes(theme) && !across.includes(theme)));
  return { open, secret: far[0] ?? across[3] ?? known.find((theme) => !open.includes(theme)) };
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
  const to = links[from];
  if (to) {
    // Stay on the player's side of the red gate, away from loot and breakable walls.
    const [start] = maze.find('P');
    const busy = [...maze.find('XDRfFhprTESxsmbVWCZ'), ...exits];
    const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);
    const candidates = maze.find('.').filter(cell => distance(cell, start) > 4 && maze.isFree(cell.x, cell.y, 0.6)
      && busy.every(other => distance(cell, other) > 1.4));
    const at = Phaser.Math.RND.shuffle(candidates).find(cell => maze.wayTo(start, cell, false));
    if (at) exits.push({ ...at, to, portal: true, secret: true, picture: portalPicture(scene, from) });
  }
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

const pairs: [Theme, Theme][] = [
  ['italy', 'japan'], ['jungle', 'disco'], ['ice', 'volcano'], ['germany', 'usa'],
  ['beach', 'australia'], ['picnic', 'russia'], ['desert', 'india'],
];
const links: Partial<Record<Theme, Theme>> = Object.fromEntries(pairs.flatMap(([a, b]) => [[a, b], [b, a]]));

export function portalPicture(scene: Phaser.Scene, theme: Theme, question = true): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  const ink = COLORS.ink;
  const pair = pairs.find(p => p.includes(theme))?.[0];
  switch (pair) {
    case 'italy':
      kitchen(g, theme);
      break;
    case 'jungle':
      for (const x of [-104, 104]) marker(g, [[x, -24], [x, -195], [0, -247]], 75, COLORS.bunLine);
      for (const x of [-128, 0, 128]) {
        g.fillStyle(COLORS.grass).fillCircle(x, x ? -235 : -284, 87);
        g.fillStyle(COLORS.leaf).fillCircle(x - 14, x ? -250 : -299, 59);
      }
      break;
    case 'ice':
      g.fillStyle(ink).fillEllipse(0, -60, 364, 133).fillStyle(0x87e1fa).fillEllipse(0, -65, 328, 102);
      for (const x of [-96, 0, 96]) marker(g, [[x, -92], [x + 25, -171], [x - 10, -235], [x + 8, -302]], 27, 0xffffff);
      break;
    case 'germany':
      for (const [width, color] of [[164, ink], [143, COLORS.bun], [82, 0xcb483d]]) marker(g, [[-130, -110], [130, -110]], width, color);
      marker(g, Array.from({length: 9}, (_, i) => [i * 34 - 136, i % 2 ? -86 : -134]), 17, COLORS.mustard);
      break;
    case 'beach':
      g.lineStyle(78, ink).strokeCircle(0, -175, 137);
      g.lineStyle(62, 0xffffff).strokeCircle(0, -175, 137);
      for (let i = 0; i < 4; i++) g.lineStyle(62, COLORS.hp).beginPath().arc(0, -175, 137, i * Math.PI / 2 - 0.32, i * Math.PI / 2 + 0.32).strokePath();
      break;
    case 'picnic':
      for (let y = -50; y >= -210; y -= 40) {
        g.fillStyle(COLORS.bunLine).fillEllipse(0, y, 350, 110).fillStyle(0xffda82).fillEllipse(0, y - 10, 328, 88);
      }
      g.fillStyle(0xd23856).fillEllipse(0, -223, 188, 54).fillCircle(-40, -246, 30).fillCircle(34, -249, 28);
      break;
    case 'desert':
      for (const x of [-166, 166]) for (let i = 0; i < 5; i++) marker(g, [[x, -155 + i * 32], [x * 1.25, -112 + i * 32]], 12, COLORS.mustard);
      g.fillStyle(0xa73566).fillRoundedRect(-177, -208, 354, 188, 12).lineStyle(12, COLORS.mustard).strokeRect(-152, -184, 304, 140);
      marker(g, [[-98, -114], [0, -162], [98, -114], [0, -66], [-98, -114]], 16, 0x7de2d1);
      break;
  }
  const portal = scene.add.container(0, 0, [g]);
  if (question) {
    const mark = scene.add.text(0, -430, '?', { fontFamily: FONT, fontSize: '116px', color: '#ffda54', stroke: '#322038', strokeThickness: 12 }).setOrigin(0.5);
    portal.add(mark);
    scene.tweens.add({ targets: mark, y: -470, duration: 720, yoyo: true, repeat: -1 });
  }
  return portal;
}

function kitchen(g: Phaser.GameObjects.Graphics, theme: Theme): void {
  const pot = theme === 'italy';
  const rim = pot ? 0x417588 : 0xcc4840;
  if (pot) {
    for (const x of [-159, 159]) g.lineStyle(18, COLORS.ink).strokeRoundedRect(x - 43, -154, 86, 62, 18);
    g.fillStyle(COLORS.ink).fillRoundedRect(-160, -192, 320, 192, 35);
    g.fillStyle(rim).fillRoundedRect(-149, -184, 298, 173, 26);
    g.fillStyle(0x9bdce5).fillRoundedRect(-125, -112, 26, 82, 12);
  } else {
    g.fillStyle(COLORS.ink).fillRoundedRect(-77, -46, 154, 46, 12).fillEllipse(0, -170, 348, 302);
    g.fillStyle(rim).fillEllipse(0, -170, 326, 280);
    g.fillStyle(0xfff1de).fillEllipse(0, -189, 323, 236);
    for (const x of [65, 103]) marker(g, [[x, -163], [x + 80, -346]], 13, COLORS.bunLine);
  }
  g.fillStyle(COLORS.ink).fillEllipse(0, -188, 360, 144).fillStyle(0xfff0d7).fillEllipse(0, -188, 340, 122);
  g.fillStyle(pot ? 0xe75d39 : 0xe7a746).fillEllipse(0, -180, 314, 95);
  for (let i = 0; i < 5; i++) {
    const x = -103 + 47 * i;
    marker(g, [[x, -191], [x + 10, -166], [x + 22, -187]], 10, 0xffe496);
    g.fillStyle(COLORS.grass).fillCircle(x + 24, -202 + i % 2 * 36, 9);
  }
  if (!pot) g.fillStyle(0xffffff).fillEllipse(-68, -178, 77, 49).fillStyle(COLORS.mustard).fillCircle(-69, -177, 17);
  for (const x of [-85, -28, 29]) marker(g, [[x, -260], [x + 17, -290], [x, -326]], 12, 0xffffff);
}
