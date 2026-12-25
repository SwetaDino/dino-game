import * as Phaser from 'phaser';
import { usingRemote } from '../inputMode';
import { COLORS } from '../theme';

// A hand that shows where to touch. The finger tip is at its position.
// With a remote it is the yellow frame instead.
export class HintHand {
  private readonly hand: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene, x: number, y: number) {
    this.hand = scene.add.graphics({ x, y }).setDepth(30);
    if (usingRemote()) {
      for (const [width, color] of [[18, COLORS.ink], [10, COLORS.mustard]]) {
        this.hand.lineStyle(width, color).strokeRoundedRect(-100, -100, 200, 200, 30);
      }
      return;
    }
    this.hand.setAngle(-14).setScale(1.15);
    // Outline first, then a slightly smaller white hand on top
    for (const [grow, color] of [[7, COLORS.ink], [0, 0xffffff]]) {
      this.hand.fillStyle(color);
      this.hand.fillRoundedRect(-17 - grow, -grow, 34 + grow * 2, 110 + grow * 2, 17 + grow);
      for (const [x0, y0] of [[17, 62], [47, 70], [75, 82]]) this.hand.fillRoundedRect(x0 - grow, y0 - grow, 32 + grow * 2, 60 + grow * 2, 15 + grow);
      this.hand.fillRoundedRect(-52 - grow, 86 - grow, 40 + grow * 2, 62 + grow * 2, 18 + grow);
      this.hand.fillRoundedRect(-30 - grow, 98 - grow, 137 + grow * 2, 82 + grow * 2, 30 + grow);
    }
  }

  moveTo(x: number, y: number, duration = 450): void {
    this.scene.tweens.add({ targets: this.hand, x, y, duration, ease: 'Sine.InOut' });
  }

  // Follows something without delay
  setAt(x: number, y: number): void {
    this.hand.setPosition(x, y);
  }

  hide(): void {
    this.hand.setVisible(false);
  }

  tap(): void {
    this.ripple();
    this.scene.tweens.add({ targets: this.hand, scale: this.hand.scale * 0.83, duration: 90, yoyo: true });
  }

  ripple(): void {
    if (!this.hand.visible) return;
    const ring = this.scene.add.graphics({ x: this.hand.x, y: this.hand.y }).setDepth(29);
    ring.lineStyle(9, COLORS.mustard).strokeCircle(0, 0, 34);
    this.scene.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: 520, onComplete: () => ring.destroy() });
  }
}
