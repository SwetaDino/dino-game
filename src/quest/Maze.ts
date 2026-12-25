export interface Spot { x: number; y: number }

export interface Hit {
  // Straight distance, without the fish-eye effect
  distance: number;
  cell: string;
  // Where on the wall, from 0 to 1
  along: number;
  // True on the sides that lie in the shade
  shade: boolean;
  open: number;
}

const WALLS = '#=DRX';

// The map with its gates. Knows where you can walk and what you can see.
export class Maze {
  readonly width: number;
  readonly height: number;
  readonly seen = new Set<number>();
  private readonly cells: string[][];
  // How far each gate is open, from 0 to 1
  private readonly gates = new Map<number, number>();

  constructor(rows: string[]) {
    this.cells = rows.map((row) => [...row]);
    this.width = rows[0].length;
    this.height = rows.length;
  }

  at(x: number, y: number): string {
    return this.cells[Math.floor(y)]?.[Math.floor(x)] ?? '#';
  }

  key(x: number, y: number): number {
    return Math.floor(y) * this.width + Math.floor(x);
  }

  // Every cell with one of these letters, as the point in its middle
  find(letters: string): (Spot & { letter: string })[] {
    return this.cells.flatMap((row, y) => row.flatMap((letter, x) => (letters.includes(letter) ? [{ x: x + 0.5, y: y + 0.5, letter }] : [])));
  }

  isWall(x: number, y: number): boolean {
    return WALLS.includes(this.at(x, y));
  }

  openness(x: number, y: number): number {
    return this.gates.get(this.key(x, y)) ?? 0;
  }

  setOpenness(x: number, y: number, value: number): void {
    this.gates.set(this.key(x, y), value);
  }

  blocks(x: number, y: number): boolean {
    return this.isWall(x, y) && this.openness(x, y) < 0.7;
  }

  // Room for a round thing with this radius
  isFree(x: number, y: number, radius: number): boolean {
    return [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([dx, dy]) => !this.blocks(x + dx * radius, y + dy * radius));
  }

  // Slides along the thicket instead of getting stuck. Returns false when there is no way at all.
  walk(who: Spot, dx: number, dy: number, radius: number): boolean {
    let moved = false;
    const [startX, startY] = [who.x, who.y];
    if (this.isFree(who.x + dx, who.y, radius)) {
      who.x += dx;
      moved = dx !== 0;
    }
    if (this.isFree(who.x, who.y + dy, radius)) {
      who.y += dy;
      moved ||= dy !== 0;
    }
    // Helps around the corner of a wood when only a shoulder is in the way
    const length = Math.hypot(dx, dy);
    const stuck = Math.abs(dx) > Math.abs(dy) ? who.x === startX : who.y === startY;
    if (stuck && length > 0) {
      const sideways = Math.abs(dx) > Math.abs(dy);
      for (const side of [-1, 1]) {
        const [shiftX, shiftY] = sideways ? [0, side * 0.3] : [side * 0.3, 0];
        if (!this.isFree(who.x + dx + shiftX, who.y + dy + shiftY, radius)) continue;
        const [nx, ny] = [who.x + (shiftX / 0.3) * length, who.y + (shiftY / 0.3) * length];
        if (!this.isFree(nx, ny, radius)) continue;
        who.x = nx;
        who.y = ny;
        return true;
      }
    }
    return moved;
  }

  sees(from: Spot, to: Spot): boolean {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.ceil(length * 8);
    for (let i = 1; i < steps; i++) {
      if (this.blocks(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps)) return false;
    }
    return true;
  }

  // The way to a place, step by step. Undefined when a closed gate or rock is in between.
  wayTo(from: Spot, to: Spot, withBone: boolean): Spot[] | undefined {
    const goal = this.key(to.x, to.y);
    const cameFrom = new Map<number, number>([[this.key(from.x, from.y), -1]]);
    const queue = [...cameFrom.keys()];
    for (const cell of queue) {
      if (cell === goal) {
        const way: Spot[] = [];
        for (let at = cell; at !== -1; at = cameFrom.get(at)!) way.unshift({ x: (at % this.width) + 0.5, y: Math.floor(at / this.width) + 0.5 });
        return way;
      }
      const [x, y] = [cell % this.width, Math.floor(cell / this.width)];
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        const next = this.key(nx, ny);
        const letter = this.at(nx, ny);
        const passable = !this.isWall(nx, ny) || this.openness(nx, ny) >= 0.7 || letter === 'D' || (letter === 'R' && withBone);
        if (!passable || cameFrom.has(next)) continue;
        cameFrom.set(next, cell);
        queue.push(next);
      }
    }
    return undefined;
  }

  // The same way without corners, for walking across open meadows. Closed gates stay points on the way.
  straightWay(from: Spot, to: Spot, withBone: boolean): Spot[] | undefined {
    const way = this.wayTo(from, to, withBone);
    if (!way) return undefined;
    const points = [way[0]];
    for (let at = 0; at < way.length - 1; ) {
      let next = at + 1;
      for (let i = way.length - 1; i > next; i--) {
        if (!this.hasRoom(way[at], way[i])) continue;
        next = i;
        break;
      }
      points.push(way[next]);
      at = next;
    }
    return points;
  }

  private hasRoom(from: Spot, to: Spot): boolean {
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) * 5);
    for (let i = 0; i <= steps; i++) {
      if (!this.isFree(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps, 0.45)) return false;
    }
    return true;
  }

  // What you see in one direction: up to two hits, because you look over a gate that is just opening
  // Without `solid` the woods only consist of trees, so you look through between them.
  look(from: Spot, dirX: number, dirY: number, into: Hit[], solid: boolean): number {
    let [cellX, cellY] = [Math.floor(from.x), Math.floor(from.y)];
    const stepX = dirX < 0 ? -1 : 1;
    const stepY = dirY < 0 ? -1 : 1;
    const [deltaX, deltaY] = [Math.abs(1 / (dirX || 1e-9)), Math.abs(1 / (dirY || 1e-9))];
    let nextX = (dirX < 0 ? from.x - cellX : cellX + 1 - from.x) * deltaX;
    let nextY = (dirY < 0 ? from.y - cellY : cellY + 1 - from.y) * deltaY;
    let found = 0;
    let inWoods = false;
    for (let i = 0; i < 60 && found < into.length; i++) {
      const shade = nextX >= nextY;
      const distance = shade ? nextY : nextX;
      if (shade) {
        nextY += deltaY;
        cellY += stepY;
      } else {
        nextX += deltaX;
        cellX += stepX;
      }
      if (cellX < 0 || cellY < 0 || cellX >= this.width || cellY >= this.height) break;
      if (!inWoods) this.seen.add(this.key(cellX, cellY));
      if (!this.isWall(cellX, cellY)) continue;
      if (!solid && this.at(cellX, cellY) === '#') {
        inWoods = true;
        continue;
      }
      const open = this.openness(cellX, cellY);
      if (open >= 1) continue;
      const position = shade ? from.x + dirX * distance : from.y + dirY * distance;
      Object.assign(into[found++], { distance: Math.max(0.05, distance), cell: this.at(cellX, cellY), along: position - Math.floor(position), shade, open });
      if (open === 0) break;
    }
    return found;
  }
}
