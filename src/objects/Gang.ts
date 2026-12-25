import * as Phaser from 'phaser';
import { sounds } from '../sound';
import { FONT } from '../theme';
import type { WalkView } from './WalkView';
import { t } from '../texts';

const MEMBERS = [[-62, 8], [0, 30], [62, 0]];

// Three sausages that stroll around their place and laugh when you come close
export class Gang {
  x: number;
  y: number;
  private readonly members: { stand: Phaser.GameObjects.Container; picture: Phaser.GameObjects.Image }[];
  private readonly laugh: Phaser.GameObjects.Container;
  private clock = Math.random() * 20;
  private laughUntil = 0;
  private nextLaugh = 0;

  constructor(scene: Phaser.Scene, readonly index: number, private readonly home: { x: number; y: number }) {
    this.x = home.x;
    this.y = home.y;
    this.members = MEMBERS.map(() => {
      const picture = scene.add.image(0, 0, 'sausage-angry').setOrigin(0.5, 0.96).setScale(0.42);
      return { picture, stand: scene.add.container(0, 0, [picture]) };
    });
    const text = scene.add
      .text(0, -205, t().laugh, { fontFamily: FONT, fontSize: '40px', color: '#e0488a', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 8 })
      .setOrigin(0.5);
    this.laugh = scene.add.container(0, 0, [text]);
  }

  update(delta: number, distance: number, view: WalkView): void {
    this.clock += delta / 1000;
    const t = this.clock;
    this.x = this.home.x + Math.cos(t * 0.45) * 130;
    this.y = this.home.y + Math.sin(t * 0.7) * 60;
    if (distance < 520 && t > this.nextLaugh) {
      this.laughUntil = t + 1.1;
      this.nextLaugh = t + 3.5;
      sounds.laugh(false);
    }
    const laughing = t < this.laughUntil;
    this.members.forEach(({ stand, picture }, i) => {
      const [dx, dy] = MEMBERS[i];
      picture
        .setTexture(laughing ? 'sausage-laugh' : 'sausage-angry')
        .setY(-Math.abs(Math.sin(t * (laughing ? 14 : 7) + i)) * 14)
        .setAngle(Math.sin(t * 7 + i) * 5);
      view.place(stand, this.x + dx, this.y + dy, 1);
    });
    view.place(this.laugh, this.x, this.y + 20, 1);
    if (!laughing) this.laugh.setVisible(false);
  }
}
