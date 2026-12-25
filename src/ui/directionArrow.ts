import * as Phaser from 'phaser';
import { t } from '../texts';
import { COLORS, FONT } from '../theme';

const OUTLINE = [[0, -78], [64, -8], [27, -8], [27, 70], [-27, 70], [-27, -8], [-64, -8]].map(([x, y]) => new Phaser.Math.Vector2(x, y));
const AHEAD = 0.35;
const BEHIND = 2.4;

// Green when you walk the right way, yellow when you have to turn
export function paintArrow(arrow: Phaser.GameObjects.Graphics, right: boolean): void {
  arrow.clear();
  arrow.lineStyle(26, 0xffffff).strokePoints(OUTLINE, true, true);
  arrow.lineStyle(14, COLORS.ink).strokePoints(OUTLINE, true, true);
  arrow.fillStyle(right ? 0x5cc94f : COLORS.mustard).fillPoints(OUTLINE, true);
}

// A big arrow with a word below it: where you have to turn to find what you are looking for
export class DirectionArrow {
  private readonly arrow: Phaser.GameObjects.Graphics;
  private readonly word: Phaser.GameObjects.Text;
  private right?: boolean;

  constructor(private readonly scene: Phaser.Scene, x: number, y: number, depth: number) {
    this.arrow = scene.add.graphics({ x, y }).setDepth(depth).setVisible(false);
    this.word = scene.add
      .text(x, y + 112, '', { fontFamily: FONT, fontSize: '46px', color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 12 })
      .setOrigin(0.5)
      .setDepth(depth)
      .setVisible(false);
  }

  // `turn` is the angle to the goal: 0 straight ahead, positive to the right
  point(turn: number | undefined): void {
    this.arrow.setVisible(turn !== undefined);
    this.word.setVisible(turn !== undefined);
    if (turn === undefined) return;
    const angle = Phaser.Math.Angle.Wrap(turn);
    const ahead = Math.abs(angle) < AHEAD;
    this.paint(ahead);
    const words = t().directions;
    this.word.setText(ahead ? words.ahead : Math.abs(angle) > BEHIND ? words.back : angle > 0 ? words.right : words.left);
    // Close enough snaps to straight ahead, so it does not tremble while you walk
    this.arrow.setRotation(ahead ? 0 : angle).setScale(1 + Math.sin(this.scene.time.now / 160) * 0.06);
  }

  private paint(right: boolean): void {
    if (right === this.right) return;
    this.right = right;
    paintArrow(this.arrow, right);
  }
}
