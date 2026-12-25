import * as Phaser from 'phaser';
import { PEAS_CHANCE, type Level } from './level';
import { TRYOUT } from './progress';

// Every visit is a bit different: the map can be mirrored, and nearly everything on the meadows is somewhere else.
// Gates, the boss, the egg and the secret room keep their places.
const WALLS = '#=DRX';
// How far apart things of one kind should be, and how far from the start
const APART: Record<string, [number, number]> = { P: [0, 0], h: [6, 3], r: [8, 10], V: [8, 9], x: [7, 5], W: [6, 7], F: [7, 4], p: [5, 8], f: [6, 3], S: [5, 3], C: [5, 5], b: [2.5, 6], m: [2, 5], s: [1.6, 4] };

type Cell = [number, number];

export function shuffled({ rows, theme }: Level): string[] {
  const random = Phaser.Math.RND;
  let cells = rows.map((row) => [...row]);
  if (random.frac() < 0.5) cells = cells.map((row) => row.reverse());
  if (random.frac() < 0.5) cells.reverse();
  const at = (x: number, y: number): string => cells[y]?.[x] ?? '#';
  const wall = (x: number, y: number): boolean => WALLS.includes(at(x, y));

  // Meadows that are separated by gates. Everything stays on its own side.
  const seen = new Set<string>();
  const regions: Cell[][] = [];
  cells.forEach((row, y) => row.forEach((_, x) => {
    if (wall(x, y) || seen.has(`${x},${y}`)) return;
    const region: Cell[] = [[x, y]];
    seen.add(`${x},${y}`);
    for (const [cx, cy] of region) {
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]] as Cell[]) {
        if (wall(nx, ny) || seen.has(`${nx},${ny}`)) continue;
        seen.add(`${nx},${ny}`);
        region.push([nx, ny]);
      }
    }
    regions.push(region);
  }));

  for (const region of regions) {
    // Small rooms and the place of the boss stay as they are
    if (region.length < 60 || region.some(([x, y]) => at(x, y) === 'K')) continue;
    const letters: string[] = [];
    for (const [x, y] of region) {
      if (!(at(x, y) in APART)) continue;
      letters.push(at(x, y));
      cells[y][x] = '.';
    }
    const isStart = letters.includes('P');
    // A rare find, only for trying out it is always there
    if (isStart && (TRYOUT || random.frac() < PEAS_CHANCE)) letters.push('p');
    if (isStart && theme === 'ice') letters.push('C', ...'sssmmmff');
    const gates = cells.flatMap((row, y) => row.flatMap((letter, x) => (letter === 'R' ? [[x, y] as Cell] : [])));
    const free = random.shuffle(region.filter(([x, y]) => at(x, y) === '.' && [-1, 0, 1].every((dx) => [-1, 0, 1].every((dy) => !'DRX'.includes(at(x + dx, y + dy))))));
    const placed: [Cell, string][] = [];
    let start: Cell | undefined;
    for (const letter of Object.keys(APART)) {
      for (let n = letters.filter((other) => other === letter).length; n > 0; n--) {
        const [apart, fromStart] = APART[letter];
        const distance = ([ax, ay]: Cell, [bx, by]: Cell): number => Math.hypot(ax - bx, ay - by);
        // Asks for less and less room until something fits
        for (let ease = 1; ; ease *= 0.85) {
          const spot = free.findIndex((cell) =>
            placed.every(([other, kind]) => distance(cell, other) >= (kind === letter || ('rVx'.includes(kind) && 'rVx'.includes(letter)) ? apart * ease : 1.5 * ease))
            && (!start || distance(cell, start) >= fromStart * ease)
            && (letter !== 'P' || gates.every((gate) => distance(cell, gate) >= 14 * ease)));
          if (spot < 0 && ease > 0.05) continue;
          const [cell] = free.splice(Math.max(0, spot), 1);
          if (!cell) break;
          placed.push([cell, letter]);
          cells[cell[1]][cell[0]] = letter;
          if (letter === 'P') start = cell;
          break;
        }
      }
    }
  }
  return cells.map((row) => row.join(''));
}
