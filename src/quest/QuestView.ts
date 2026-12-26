import * as Phaser from 'phaser';
import { PLAYER_FEET } from '../perspective';
import { marker } from '../draw';
import { FULL_WIDTH, HEIGHT, LEFT, RIGHT, WIDTH } from '../theme';
import type { Hit, Maze, Spot } from './Maze';
import type { Theme } from './level';
import { plantOf, smallPlantsOf } from './questArt';
import { isCountry } from './tourArt';
import { LOOKS, prepareWalls, stripName, wallHeight } from './wallArt';

// The world is drawn like in the first 3D games: one upright strip of wall for every few pixels,
// and flat pictures in between. Close things lie on top of distant ones.
const STRIP_WIDTH = 5;
const COLUMNS = FULL_WIDTH / STRIP_WIDTH;
const HORIZON = 500;
const EYE = 0.5;
// Pixels that something one step high has at a distance of one step
export const ZOOM = 1250;
const NEAREST = 0.15;
const FARTHEST = 24;

const layer = (distance: number): number => 0.5 + 8 / (1 + distance);

type Thing = Phaser.GameObjects.Components.AlphaSingle & Phaser.GameObjects.Components.Transform & Phaser.GameObjects.Components.Visible & Phaser.GameObjects.Components.Depth;

export interface Place { x: number; y: number; size: number; distance: number }

// The sea lies all around, with waves that glitter
function addSea(g: Phaser.GameObjects.Graphics): void {
  g.fillGradientStyle(0x2f9bc9, 0x2f9bc9, 0x7fd3e6, 0x7fd3e6).fillRect(LEFT, HORIZON - 62, FULL_WIDTH, 62);
  for (let i = 0; i < 56; i++) {
    const row = i % 4;
    const x = LEFT + ((i * 173) % FULL_WIDTH);
    marker(g, [[x, HORIZON - 52 + row * 14], [x + 22 + row * 12, HORIZON - 52 + row * 14]], 3 + row, 0xffffff);
  }
  g.fillStyle(0xffffff).fillRect(LEFT, HORIZON - 5, FULL_WIDTH, 7);
}

export class QuestView {
  private readonly strips: Phaser.GameObjects.Image[][];
  private readonly hits: Hit[] = [0, 1].map(() => ({ distance: 0, cell: '#', along: 0, shade: false, open: 0 }));
  private readonly trail: Phaser.GameObjects.Graphics;
  private readonly sky: { thing: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image; angle: number }[] = [];
  private readonly trailSpots: Spot[] = [];
  private readonly plants: { image: Phaser.GameObjects.Image; spot: Spot; scale: number; farthest: number }[] = [];
  private readonly flakes: { flake: Phaser.GameObjects.Arc; speed: number }[] = [];
  private heading = 0;
  private eye = EYE;
  private floorOffset = 0;
  private behind = 0;
  private from: Spot = { x: 0, y: 0 };
  private cos = 1;
  private sin = 0;

  constructor(scene: Phaser.Scene, private readonly maze: Maze, private readonly theme: Theme, trails: Spot[][]) {
    const walls = prepareWalls(scene, theme);
    const { sky, ground, sun, air } = LOOKS[theme];
    const back = scene.add.graphics();
    back.fillGradientStyle(sky[0], sky[0], sky[1], sky[1]).fillRect(LEFT, 0, FULL_WIDTH, HORIZON);
    back.fillGradientStyle(ground[0], ground[0], ground[1], ground[1]).fillRect(LEFT, HORIZON, FULL_WIDTH, HEIGHT - HORIZON);
    if (theme === 'beach') addSea(back);
    this.addSky(scene, sun);
    if (isCountry(theme)) this.sky.push({ thing: scene.add.image(0, HORIZON - 125, `horizon-${theme}`).setScale(0.9), angle: 2.4 }, { thing: scene.add.image(0, HORIZON - 125, `horizon-${theme}`).setScale(0.9), angle: -0.75 });
    for (let i = 0; air && i < 26; i++) {
      const flake = scene.add.circle(LEFT + Math.random() * FULL_WIDTH, Math.random() * HEIGHT, air.size * (0.6 + Math.random() * 0.8), air.colors[i % air.colors.length], 0.85);
      this.flakes.push({ flake: flake.setDepth(8.8), speed: air.fall * (0.6 + Math.random() * 0.8) });
    }
    this.trail = scene.add.graphics().setDepth(0.2);
    for (const corners of trails) {
      for (let i = 1; i < corners.length; i++) {
        const [{ x: x0, y: y0 }, { x: x1, y: y1 }] = [corners[i - 1], corners[i]];
        const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.3);
        for (let s = 0; s < steps; s++) this.trailSpots.push({ x: x0 + ((x1 - x0) * s) / steps, y: y0 + ((y1 - y0) * s) / steps });
      }
    }
    this.strips = [0, 1].map(() =>
      Array.from({ length: COLUMNS }, (_, i) => scene.add.image(LEFT + i * STRIP_WIDTH, 0, walls, 0).setOrigin(0, 1).setVisible(false)),
    );
  }

  // Trees like on the island make up the woods, grass and flowers beside the trail
  addPlants(scene: Phaser.Scene, theme: Theme): void {
    const random = new Phaser.Math.RandomDataGenerator([theme]);
    const add = (key: string, spot: Spot, scale: number, farthest: number): void => {
      this.plants.push({ image: scene.add.image(0, 0, key).setOrigin(0.5, 0.95).setFlipX(random.frac() < 0.5), spot, scale, farthest });
    };
    const tree = plantOf(theme);
    const small = smallPlantsOf(theme);
    for (let y = 0; y < this.maze.height; y++) {
      for (let x = 0; x < this.maze.width; x++) {
        const cell = this.maze.at(x, y);
        if (cell === '#') {
          const atTheWay = [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => this.maze.at(x + dx, y + dy) !== '#'));
          if (!tree || (!atTheWay && random.frac() < 0.5)) continue;
          // Not next to a gate, it would hide it
          const gate = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => 'DRX'.includes(this.maze.at(x + dx, y + dy)));
          // Now and then a house stands between the trees
          const house = isCountry(theme) && atTheWay && !gate && random.frac() < 0.09;
          add(house ? `house-${theme}` : theme === 'beach' && random.frac() < 0.14 ? 'palm' : tree, { x: x + 0.5 + random.realInRange(-0.12, 0.12), y: y + 0.5 + random.realInRange(-0.12, 0.12) }, random.realInRange(gate ? 1.5 : 1.7, gate ? 1.65 : 2.35), FARTHEST);
        } else if (small.length > 0 && cell === '.') {
          if (random.frac() < 0.75) add(random.pick(small), { x: x + random.frac(), y: y + random.frac() }, random.realInRange(1.1, 1.7), 10);
        }
      }
    }
  }

  // Draws the ground and the thicket as seen from this place
  look(player: Spot, heading: number, delta: number, follow = false): void {
    // Retract at walls immediately, ease back out when the path clears.
    const from = { ...player };
    this.eye = follow ? 0.62 : EYE;
    if (follow) {
      const dx = Math.cos(heading), dy = Math.sin(heading);
      let room = 0;
      for (let n = 1; n <= 16; n++) {
        const d = n * 0.05;
        if (!this.maze.isFree(player.x - dx * d, player.y - dy * d, 0.13)) break;
        room = d;
      }
      this.behind = Math.min(room, this.behind + delta * 0.003);
      from.x -= dx * this.behind;
      from.y -= dy * this.behind;
    } else this.behind = 0;
    // The avatar stays at a fixed screen height even if a wall pushes the
    // camera forward. Anchor the ground projection to its feet in either case.
    this.floorOffset = follow ? this.eye * ZOOM / (PLAYER_FEET - HORIZON) - this.behind : 0;
    const drift = Phaser.Math.Angle.Wrap(this.heading - heading) * ZOOM * 0.8;
    this.heading = heading;
    for (const { flake, speed } of this.flakes) {
      const moved = flake.y + (speed * delta) / 1000;
      flake.setPosition(Phaser.Math.Wrap(flake.x + drift + Math.sin(moved / 60), LEFT, RIGHT), Phaser.Math.Wrap(moved, -20, HEIGHT + 20));
    }
    this.from = from;
    this.cos = Math.cos(heading);
    this.sin = Math.sin(heading);
    for (const { thing, angle } of this.sky) {
      const turn = Phaser.Math.Angle.Wrap(angle - heading);
      thing.setVisible(Math.abs(turn) < 1.15);
      if (thing.visible) thing.x = WIDTH / 2 + Math.tan(turn) * ZOOM;
    }
    this.drawTrail();
    for (const { image, spot, scale, farthest } of this.plants) {
      const place = this.find(spot);
      image.setVisible(place !== undefined && place.distance < farthest);
      if (place && image.visible) image.setPosition(place.x, place.y).setScale((scale * place.size) / ZOOM).setDepth(layer(place.distance));
    }
    for (let i = 0; i < COLUMNS; i++) {
      const side = (LEFT + (i + 0.5) * STRIP_WIDTH - WIDTH / 2) / ZOOM;
      const found = this.maze.look(from, this.cos - this.sin * side, this.sin + this.cos * side, this.hits, this.theme === 'castle');
      for (let n = 0; n < 2; n++) {
        const strip = this.strips[n][i];
        strip.setVisible(n < found);
        if (n >= found) continue;
        const { distance, cell, along, shade, open } = this.hits[n];
        const size = ZOOM / distance;
        const light = Math.round((shade ? 222 : 255) * (1 - Math.min(0.16, distance * 0.014)));
        strip
          .setFrame(stripName(cell, along))
          .setY(this.groundY(distance))
          // An opening gate sinks into the ground
          .setDisplaySize(STRIP_WIDTH, Math.max(0.01, wallHeight(cell, this.theme) * size * (1 - open)))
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
    if (screenX < LEFT - size || screenX > RIGHT + size) return undefined;
    return { x: screenX, y: this.groundY(distance), size, distance };
  }

  // `scale` is the scale of the thing at a distance of one step, `lift` its height above the ground
  place(thing: Thing, spot: Spot, scale: number, lift = 0, actor = false): Place | undefined {
    const place = this.find(spot);
    if (place && actor && this.floorOffset) {
      // Keep approaching foes in front of the player and leave room for their HP
      // when the camera is pushed in by a wall.
      if (place.distance <= this.behind) {
        thing.setVisible(false);
        return undefined;
      }
      place.size = Math.min(place.size, ZOOM / 2.1);
    }
    // You can look between the trees, but what stands behind a wood stays a surprise
    if (this.theme !== 'castle') {
      const seen = place !== undefined && this.maze.sees(this.from, spot);
      thing.setAlpha(Phaser.Math.Clamp(thing.alpha + (seen ? 0.12 : -0.12), 0, 1));
    }
    thing.setVisible(place !== undefined && thing.alpha > 0);
    if (place) thing.setPosition(place.x, place.y - lift * place.size).setScale((scale * place.size) / ZOOM).setDepth(layer(place.distance));
    return place;
  }

  private groundY(distance: number): number {
    // Between camera and player the ground still has to reach the bottom edge.
    const offset = this.floorOffset * Math.min(1, distance / Math.max(NEAREST, this.behind));
    return HORIZON + this.eye * ZOOM / (distance + offset);
  }

  private drawTrail(): void {
    this.trail.clear();
    const spots = this.trailSpots.flatMap((spot) => {
      const place = this.find(spot);
      return place && place.distance < 16 ? [place] : [];
    });
    for (const [radius, color] of [[0.34, LOOKS[this.theme].trail[0]], [0.29, LOOKS[this.theme].trail[1]]]) {
      this.trail.fillStyle(color);
      for (const { x, distance, size } of spots) {
        const near = Math.max(NEAREST, distance - radius);
        const top = this.groundY(distance + radius), bottom = this.groundY(near);
        this.trail.fillEllipse(x, (top + bottom) / 2, radius * 2 * size, bottom - top, 20);
      }
    }
  }

  private addSky(scene: Phaser.Scene, color: number): void {
    const sun = scene.add.graphics({ y: 130 }).fillStyle(color).fillCircle(0, 0, 78);
    this.sky.push({ thing: sun, angle: 0.5 });
    for (let i = 0; i < 9; i++) {
      const cloud = scene.add.graphics({ y: 90 + ((i * 67) % 170) }).setScale(0.8 + (i % 3) * 0.25).fillStyle(0xffffff, 0.95);
      for (const [x, y, r] of [[-60, 0, 38], [-15, -20, 50], [40, -6, 42], [80, 6, 28]]) cloud.fillCircle(x, y, r);
      this.sky.push({ thing: cloud, angle: i * 0.7 });
    }
  }
}
