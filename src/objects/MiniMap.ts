import * as Phaser from 'phaser';
import { MAP } from '../islandMap';
import { COLORS, WIDTH } from '../theme';

const SCALE = 0.085;
const LEFT = WIDTH - 35 - MAP.width * SCALE;
const TOP = 160;

interface Spot { x: number; y: number }

// The whole island small in the corner
export class MiniMap {
  private readonly dots: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    const [width, height] = [MAP.width * SCALE, MAP.height * SCALE];
    scene.add.image(LEFT, TOP, 'ground').setOrigin(0).setDisplaySize(width, height).setDepth(10).setInteractive();
    scene.add.graphics().setDepth(10.2).lineStyle(8, COLORS.ink).strokeRoundedRect(LEFT - 3, TOP - 3, width + 6, height + 6, 12);
    this.dots = scene.add.graphics().setDepth(10.1);
  }

  draw(you: Spot, heading: number, places: { spot: Spot; color: number; size: number }[]): void {
    const g = this.dots.clear();
    for (const { spot, color, size } of places) {
      g.fillStyle(COLORS.ink).fillCircle(LEFT + spot.x * SCALE, TOP + spot.y * SCALE, size + 3);
      g.fillStyle(color).fillCircle(LEFT + spot.x * SCALE, TOP + spot.y * SCALE, size);
    }
    const tip = (turn: number, length: number): Phaser.Math.Vector2 =>
      new Phaser.Math.Vector2(LEFT + you.x * SCALE + Math.cos(heading + turn) * length, TOP + you.y * SCALE + Math.sin(heading + turn) * length);
    const shape = [tip(0, 22), tip(2.5, 16), tip(Math.PI, 6), tip(-2.5, 16)];
    g.fillStyle(COLORS.hp).fillPoints(shape, true).lineStyle(4, COLORS.ink).strokePoints(shape, true, true);
  }
}
