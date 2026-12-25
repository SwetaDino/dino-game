import * as Phaser from 'phaser';
import { drawPan, PAN_MIDDLE } from '../draw';
import { state } from '../state';
import { HEIGHT } from '../theme';

// Resting place of the pan, with a bit of its handle
const REST = { x: 1450, y: HEIGHT - 215, angle: 12, scale: 0.9 };

// The big frying pan in front of the screen, as if you were holding it yourself.
// Everywhere in the code it is still called axe, its name in the saved games.
export class FirstPersonAxe {
  private readonly holder: Phaser.GameObjects.Container;
  private readonly picture: Phaser.GameObjects.Graphics;
  private clock = 0;
  private lowered = 0;

  constructor(private readonly scene: Phaser.Scene, x = REST.x) {
    this.picture = scene.add.graphics();
    drawPan(this.picture, 350, 9);
    this.holder = scene.add.container(x, REST.y, [this.picture]).setAngle(REST.angle).setScale(REST.scale).setDepth(9);
  }

  update(delta: number): void {
    this.clock += delta / 1000;
    // Without the pan in your hand it sinks out of the picture
    this.lowered = Phaser.Math.Linear(this.lowered, state.slot === 'axe' ? 0 : 1, Math.min(1, delta / 110));
    this.picture.setPosition(Math.sin(this.clock * 1.7) * 13, Math.abs(Math.cos(this.clock * 1.7)) * 11 + this.lowered * 640);
  }

  // Swings the pan onto the tapped point, smaller when the target is far away
  swing(x: number, y: number, size = 1): void {
    const angle = -38;
    const scale = Phaser.Math.Clamp(size, 0.55, 1.1);
    // The middle of the pan lands on the point
    const edge = new Phaser.Math.Vector2(0, PAN_MIDDLE).rotate(Phaser.Math.DegToRad(angle)).scale(scale);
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
