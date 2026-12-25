import * as Phaser from 'phaser';
import { drawEgg } from '../draw';
import type { DinoId } from '../state';
import { Dino } from './Dino';

// Your friend runs beside you at the left edge of the screen
const SPOT = { x: 270, y: 870 };

export class WalkingDino {
  private readonly dino: Dino;

  constructor(scene: Phaser.Scene, id: DinoId) {
    this.dino = new Dino(scene, SPOT.x, SPOT.y, id).faceRight();
    const size = this.dino.scaleX * 0.72;
    this.dino.setScale(size).setPosition(SPOT.x, SPOT.y - 134 * size).setDepth(7);
    this.dino.on('pointerdown', () => this.cheer());
  }

  move(walking: boolean, delta: number): void {
    this.dino.pose.walk = Phaser.Math.Linear(this.dino.pose.walk, walking ? 1 : 0, Math.min(1, delta / 90));
  }

  cheer(): void {
    this.dino.showHearts(3);
  }

  destroy(): void {
    this.dino.destroy();
  }
}

// Before the first dino is tamed, the last egg hops around with you
export class HoppingEgg {
  private readonly egg: Phaser.GameObjects.Graphics;
  private clock = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.egg = scene.add.graphics().setDepth(7).setScale(1.7);
    drawEgg(this.egg);
    this.egg.setInteractive(new Phaser.Geom.Circle(0, 0, 75), Phaser.Geom.Circle.Contains).on('pointerdown', () => this.cheer());
  }

  move(walking: boolean, delta: number): void {
    this.clock += delta / 1000;
    const jump = Math.sin(this.clock * 11);
    this.egg
      .setPosition(SPOT.x, SPOT.y - 95 - (walking ? Math.abs(jump) * 60 : 0))
      .setAngle(walking ? jump * 9 : Math.sin(this.clock * 3) * 4);
  }

  cheer(): void {
    this.scene.tweens.add({ targets: this.egg, scaleX: 2, scaleY: 1.45, duration: 110, yoyo: true, repeat: 2 });
  }

  destroy(): void {
    this.egg.destroy();
  }
}
