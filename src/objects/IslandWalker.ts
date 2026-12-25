import * as Phaser from 'phaser';
import { drawEgg } from '../draw';
import type { DinoId } from '../state';
import { Dino } from './Dino';

const DINO_SCALE = 0.55;

// Puts a dino on the island: smaller, and placed by its feet
export class IslandDino {
  readonly dino: Dino;
  readonly tallness: number;
  private readonly feet: number;

  constructor(scene: Phaser.Scene, id: DinoId, x: number, y: number) {
    this.dino = new Dino(scene, x, y, id);
    this.dino.disableInteractive();
    this.dino.setScale(this.dino.scaleX * DINO_SCALE);
    this.feet = 134 * this.dino.scaleY;
    this.tallness = this.dino.tallness * DINO_SCALE;
    this.place(x, y);
  }

  place(x: number, y: number): void {
    this.dino.setPosition(x, y - this.feet).setDepth(y / 1000);
  }

  move(walking: boolean, direction: number, delta: number): void {
    if (walking && Math.abs(direction) > 0.15) this.dino.face(direction > 0 ? 1 : -1);
    this.dino.pose.walk = Phaser.Math.Linear(this.dino.pose.walk, walking ? 1 : 0, Math.min(1, delta / 90));
  }

  cheer(): void {
    this.dino.showHearts(3);
  }

  destroy(): void {
    this.dino.destroy();
  }
}

// Before the first dino is tamed, the last egg hops around by itself
export class HoppingEgg {
  readonly tallness = 120;
  private readonly egg: Phaser.GameObjects.Graphics;
  private clock = 0;
  private hop = 0;
  private tilt = 0;

  constructor(private readonly scene: Phaser.Scene, x: number, y: number) {
    this.egg = scene.add.graphics();
    drawEgg(this.egg);
    this.place(x, y);
  }

  place(x: number, y: number): void {
    this.egg.setPosition(x, y - 56 - this.hop).setAngle(this.tilt).setDepth(y / 1000);
  }

  move(walking: boolean, direction: number, delta: number): void {
    this.clock += delta / 1000;
    if (!walking) {
      this.hop = 0;
      this.tilt = Math.sin(this.clock * 3) * 4;
      return;
    }
    const jump = Math.sin(this.clock * 11);
    this.hop = Math.abs(jump) * 42;
    this.tilt = direction * 12 + jump * 7;
  }

  cheer(): void {
    this.scene.tweens.add({ targets: this.egg, scaleX: 1.2, scaleY: 0.85, duration: 110, yoyo: true, repeat: 2 });
  }

  destroy(): void {
    this.egg.destroy();
  }
}
