import * as Phaser from 'phaser';
import { sounds } from '../sound';
import { FONT } from '../theme';

const MEMBERS = [[-62, 8], [0, 30], [62, 0]];

// Three sausages that stroll around their place and laugh when you come close
export class Gang {
  x: number;
  y: number;
  private readonly members: Phaser.GameObjects.Image[];
  private readonly laugh: Phaser.GameObjects.Text;
  private clock = Math.random() * 20;
  private laughUntil = 0;
  private nextLaugh = 0;

  constructor(scene: Phaser.Scene, readonly index: number, private readonly home: { x: number; y: number }) {
    this.x = home.x;
    this.y = home.y;
    this.members = MEMBERS.map(() => scene.add.image(0, 0, 'sausage-angry').setOrigin(0.5, 0.96));
    this.laugh = scene.add
      .text(0, 0, 'HAHAHA!', { fontFamily: FONT, fontSize: '40px', color: '#b5278f', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 8 })
      .setOrigin(0.5)
      .setDepth(8)
      .setVisible(false);
  }

  update(delta: number, distance: number): void {
    this.clock += delta / 1000;
    const t = this.clock;
    this.x = this.home.x + Math.cos(t * 0.45) * 130;
    this.y = this.home.y + Math.sin(t * 0.7) * 60;
    if (distance < 420 && t > this.nextLaugh) {
      this.laughUntil = t + 1.1;
      this.nextLaugh = t + 3.5;
      sounds.laugh(false);
    }
    const laughing = t < this.laughUntil;
    this.members.forEach((member, i) => {
      const [dx, dy] = MEMBERS[i];
      const y = this.y + dy;
      member
        .setTexture(laughing ? 'sausage-laugh' : 'sausage-angry')
        .setPosition(this.x + dx, y - Math.abs(Math.sin(t * (laughing ? 14 : 7) + i)) * 14)
        .setAngle(Math.sin(t * 7 + i) * 5)
        .setDepth(y / 1000);
    });
    this.laugh.setVisible(laughing).setPosition(this.x, this.y - 190).setAngle(Math.sin(t * 20) * 4);
  }
}
