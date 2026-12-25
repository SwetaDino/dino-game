import * as Phaser from 'phaser';
import { drawAxe } from '../draw';
import { state } from '../state';
import { HEIGHT } from '../theme';

// Resting place of the axe
const REST = { x: 1330, y: HEIGHT - 110, angle: 10, scale: 1.05 };

// The big axe in front of the screen, as if you were holding it yourself
export class FirstPersonAxe {
  private readonly holder: Phaser.GameObjects.Container;
  private readonly picture: Phaser.GameObjects.Graphics;
  private clock = 0;
  private lowered = 0;

  constructor(private readonly scene: Phaser.Scene, x = REST.x) {
    this.picture = scene.add.graphics();
    // The handle is long enough to reach out of the picture even when you hit something high up
    drawAxe(this.picture, 1100, 9);
    this.holder = scene.add.container(x, REST.y, [this.picture]).setAngle(REST.angle).setScale(REST.scale).setDepth(9);
  }

  update(delta: number): void {
    this.clock += delta / 1000;
    // Without the axe in your hand it sinks out of the picture
    this.lowered = Phaser.Math.Linear(this.lowered, state.slot === 'axe' ? 0 : 1, Math.min(1, delta / 110));
    this.picture.setPosition(Math.sin(this.clock * 1.7) * 13, Math.abs(Math.cos(this.clock * 1.7)) * 11 + this.lowered * 500);
  }

  // Swings the blade onto the tapped point, smaller when the target is far away
  swing(x: number, y: number, size = 1): void {
    const angle = -38;
    const scale = Phaser.Math.Clamp(size, 0.55, 1.1);
    // The middle of the blade edge lands on the point
    const edge = new Phaser.Math.Vector2(-150, -20).rotate(Phaser.Math.DegToRad(angle)).scale(scale);
    this.scene.tweens.killTweensOf(this.holder);
    this.scene.tweens.chain({
      targets: this.holder,
      tweens: [
        { x: REST.x + 90, y: REST.y - 110, angle: 34, scale: REST.scale * 1.06, duration: 45, ease: 'Quad.Out' },
        { x: x - edge.x, y: y - edge.y, angle, scale, duration: 85, ease: 'Quad.In' },
        { angle: angle - 5, duration: 60 },
        { ...REST, duration: 260, ease: 'Back.Out' },
      ],
    });
  }
}
