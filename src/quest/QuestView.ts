import * as Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../theme';
import type { Hit, Maze, Spot } from './Maze';
import { prepareWalls, stripName, WALL_HEIGHT, WALL_KEY } from './wallArt';

// The world is drawn like in the first 3D games: one upright strip of wall for every few pixels,
// and flat pictures in between. Close things lie on top of distant ones.
const STRIP_WIDTH = 5;
const COLUMNS = WIDTH / STRIP_WIDTH;
const HORIZON = 500;
const EYE = 0.5;
// Pixels that something one step high has at a distance of one step
export const ZOOM = 1250;
const NEAREST = 0.15;
const FARTHEST = 13;

const layer = (distance: number): number => 0.5 + 8 / (1 + distance);

type Thing = Phaser.GameObjects.Components.Transform & Phaser.GameObjects.Components.Visible & Phaser.GameObjects.Components.Depth;

export interface Place { x: number; y: number; size: number; distance: number }

export class QuestView {
  private readonly strips: Phaser.GameObjects.Image[][];
  private readonly hits: Hit[] = [0, 1].map(() => ({ distance: 0, cell: '#', along: 0, shade: false, open: 0 }));
  private readonly trail: Phaser.GameObjects.Graphics;
  private readonly sky: { thing: Phaser.GameObjects.Graphics; angle: number }[] = [];
  private readonly trailSpots: Spot[] = [];
  private from: Spot = { x: 0, y: 0 };
  private cos = 1;
  private sin = 0;

  constructor(scene: Phaser.Scene, private readonly maze: Maze, trails: [number, number][][]) {
    prepareWalls(scene);
    const back = scene.add.graphics();
    back.fillGradientStyle(0xbfe3f5, 0xbfe3f5, 0xeaf7fb, 0xeaf7fb).fillRect(0, 0, WIDTH, HORIZON);
    back.fillGradientStyle(0xb9dca4, 0xb9dca4, 0xd9efc9, 0xd9efc9).fillRect(0, HORIZON, WIDTH, HEIGHT - HORIZON);
    this.addSky(scene);
    this.trail = scene.add.graphics().setDepth(0.2);
    for (const corners of trails) {
      for (let i = 1; i < corners.length; i++) {
        const [[x0, y0], [x1, y1]] = [corners[i - 1], corners[i]];
        const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.3);
        for (let s = 0; s < steps; s++) this.trailSpots.push({ x: x0 + ((x1 - x0) * s) / steps, y: y0 + ((y1 - y0) * s) / steps });
      }
    }
    this.strips = [0, 1].map(() =>
      Array.from({ length: COLUMNS }, (_, i) => scene.add.image(i * STRIP_WIDTH, 0, WALL_KEY, 0).setOrigin(0, 1).setVisible(false)),
    );
  }

  // Draws the ground and the thicket as seen from this place
  look(from: Spot, heading: number): void {
    this.from = from;
    this.cos = Math.cos(heading);
    this.sin = Math.sin(heading);
    for (const { thing, angle } of this.sky) {
      const turn = Phaser.Math.Angle.Wrap(angle - heading);
      thing.setVisible(Math.abs(turn) < 1.15);
      if (thing.visible) thing.x = WIDTH / 2 + Math.tan(turn) * ZOOM;
    }
    this.drawTrail();
    for (let i = 0; i < COLUMNS; i++) {
      const side = ((i + 0.5) * STRIP_WIDTH - WIDTH / 2) / ZOOM;
      const found = this.maze.look(from, this.cos - this.sin * side, this.sin + this.cos * side, this.hits);
      for (let n = 0; n < 2; n++) {
        const strip = this.strips[n][i];
        strip.setVisible(n < found);
        if (n >= found) continue;
        const { distance, cell, along, shade, open } = this.hits[n];
        const size = ZOOM / distance;
        const light = Math.round((shade ? 222 : 255) * (1 - Math.min(0.16, distance * 0.014)));
        strip
          .setFrame(stripName(cell, along))
          .setY(HORIZON + EYE * size)
          // An opening gate sinks into the ground
          .setScale(STRIP_WIDTH, (WALL_HEIGHT[cell] * size * (1 - open)) / 252)
          .setTint((light << 16) | (light << 8) | light)
          .setDepth(layer(distance));
      }
    }
  }

  // Where something stands on the screen. Undefined when it is behind you or too far away.
  find({ x, y }: Spot): Place | undefined {
    const [dx, dy] = [x - this.from.x, y - this.from.y];
    const distance = dx * this.cos + dy * this.sin;
    if (distance < NEAREST || distance > FARTHEST) return undefined;
    const size = ZOOM / distance;
    const screenX = WIDTH / 2 + (dy * this.cos - dx * this.sin) * size;
    if (screenX < -size || screenX > WIDTH + size) return undefined;
    return { x: screenX, y: HORIZON + EYE * size, size, distance };
  }

  // `scale` is the scale of the thing at a distance of one step, `lift` its height above the ground
  place(thing: Thing, spot: Spot, scale: number, lift = 0): Place | undefined {
    const place = this.find(spot);
    thing.setVisible(place !== undefined);
    if (place) thing.setPosition(place.x, place.y - lift * place.size).setScale((scale * place.size) / ZOOM).setDepth(layer(place.distance));
    return place;
  }

  private drawTrail(): void {
    this.trail.clear();
    const spots = this.trailSpots.flatMap((spot) => {
      const place = this.find(spot);
      return place && place.distance < 9 ? [place] : [];
    });
    for (const [radius, color] of [[0.34, 0xdcc48e], [0.29, 0xf3e3b6]]) {
      this.trail.fillStyle(color);
      for (const { x, distance, size } of spots) {
        const near = Math.max(NEAREST, distance - radius);
        const [top, bottom] = [(EYE * ZOOM) / (distance + radius), (EYE * ZOOM) / near];
        this.trail.fillEllipse(x, HORIZON + (top + bottom) / 2, radius * 2 * size, bottom - top, 20);
      }
    }
  }

  private addSky(scene: Phaser.Scene): void {
    const sun = scene.add.graphics({ y: 130 }).fillStyle(0xf7c81e).fillCircle(0, 0, 78);
    this.sky.push({ thing: sun, angle: 0.5 });
    for (let i = 0; i < 9; i++) {
      const cloud = scene.add.graphics({ y: 90 + ((i * 67) % 170) }).setScale(0.8 + (i % 3) * 0.25).fillStyle(0xffffff, 0.95);
      for (const [x, y, r] of [[-60, 0, 38], [-15, -20, 50], [40, -6, 42], [80, 6, 28]]) cloud.fillCircle(x, y, r);
      this.sky.push({ thing: cloud, angle: i * 0.7 });
    }
  }
}
