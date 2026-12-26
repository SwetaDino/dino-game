import * as Phaser from 'phaser';
import { drawEgg } from '../draw';
import type { DinoId } from '../state';
import { Dino } from './Dino';

// Position of the egg and the classic side view.
const SPOT = { x: 270, y: 870 };

export class WalkingDino {
  private readonly dino: Dino;

  constructor(scene: Phaser.Scene, id: DinoId, classic = false) {
    if (classic) {
      this.dino = new Dino(scene, SPOT.x, SPOT.y, id, true).faceRight();
      const size = this.dino.scaleX * 0.72;
      this.dino.setScale(size).setY(SPOT.y - 134 * size);
    } else this.dino = Dino.followed(scene, id);
    this.dino.setDepth(7);
    this.dino.on('pointerdown', () => this.cheer());
  }

  move(speed: number, delta: number, steering = 0): void {
    this.dino.move(speed, delta, steering);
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

  move(speed: number, delta: number): void {
    this.clock += delta / 1000;
    const jump = Math.sin(this.clock * 11);
    this.egg
      .setPosition(SPOT.x, SPOT.y - 95 - (speed ? Math.abs(jump) * 60 : 0))
      .setAngle(speed ? jump * 9 : Math.sin(this.clock * 3) * 4);
  }

  cheer(): void {
    this.scene.tweens.add({ targets: this.egg, scaleX: 2, scaleY: 1.45, duration: 110, yoyo: true, repeat: 2 });
  }

  destroy(): void {
    this.egg.destroy();
  }
}
