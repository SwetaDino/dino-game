import * as Phaser from 'phaser';
import { COLORS, FONT } from '../theme';
import { paintArrow } from './directionArrow';

const WIDTH = 600;
const HEIGHT = 74;

export interface Sign { name: string; color: number; turn: number }

// A signpost with one board for each exit: its name and an arrow that shows where it is right now
export class ExitSigns {
  private readonly boards: { board: Phaser.GameObjects.Container; arrow: Phaser.GameObjects.Graphics; ahead?: boolean }[] = [];

  constructor(private readonly scene: Phaser.Scene, private readonly x: number, private readonly y: number, private readonly depth: number) {}

  show(signs: Sign[]): void {
    signs.forEach(({ name, color, turn }, i) => {
      this.boards[i] ??= this.addBoard(name, color, i);
      const sign = this.boards[i];
      const angle = Phaser.Math.Angle.Wrap(turn);
      const ahead = Math.abs(angle) < 0.25;
      if (ahead !== sign.ahead) paintArrow(sign.arrow, ahead);
      sign.ahead = ahead;
      sign.arrow.setRotation(ahead ? 0 : angle);
    });
  }

  // The dot has the color of the land, like the dot on the small map
  private addBoard(name: string, color: number, i: number): (typeof this.boards)[number] {
    const plate = this.scene.add.graphics();
    plate.fillStyle(0xffffff, 0.92).fillRoundedRect(0, 0, WIDTH, HEIGHT, 22).lineStyle(6, COLORS.ink).strokeRoundedRect(0, 0, WIDTH, HEIGHT, 22);
    plate.fillStyle(COLORS.ink).fillCircle(WIDTH - 40, HEIGHT / 2, 21).fillStyle(color).fillCircle(WIDTH - 40, HEIGHT / 2, 15);
    const arrow = this.scene.add.graphics({ x: 48, y: HEIGHT / 2 }).setScale(0.38);
    const text = this.scene.add.text(98, HEIGHT / 2, name, { fontFamily: FONT, fontSize: '46px', color: '#2b2b2b', fontStyle: 'bold' }).setOrigin(0, 0.5);
    text.setScale(Math.min(1, (WIDTH - 175) / text.width));
    const board = this.scene.add.container(this.x, this.y + i * (HEIGHT + 8), [plate, arrow, text]).setDepth(this.depth).setAlpha(0);
    this.scene.tweens.add({ targets: board, alpha: 1, x: { from: this.x + 80, to: this.x }, delay: i * 150, duration: 350, ease: 'Back.Out' });
    return { board, arrow };
  }
}
