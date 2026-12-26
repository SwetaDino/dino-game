import * as Phaser from 'phaser';
import { WideScene } from '../WideScene';
import { drawEgg, drawStraw } from '../draw';
import { Dino } from '../objects/Dino';
import { HATS } from '../objects/hats';
import { groundAt } from '../scenes/FieldScene';
import { sounds } from '../sound';
import { t } from '../texts';
import { COLORS, FONT, FULL_WIDTH, HEIGHT, LEFT, WIDTH } from '../theme';
import { LAST_LEVEL, LEVELS } from './level';
import { eggsHome, quest, saveQuest } from './progress';
import { prepareQuestArt } from './questArt';
import type { Result } from './QuestMapScene';

const NEST = { x: 1330, y: 850 };
const NEST_SCALE = 3.7;
const EGG_SCALE = 1.15;
// So nobody skips it by still hitting the boss button
const SKIP_AFTER = 1200;

// Your dino carries the rescued egg home and lays it in the nest beside the others
export class NestScene extends WideScene {
  private leaving = false;
  private result: Result = {};
  private dino!: Dino;
  // The egg while it is in the mouth
  private carried?: Phaser.GameObjects.Graphics;

  constructor() {
    super('nest');
  }

  create(result: Result): void {
    this.result = result;
    this.leaving = false;
    prepareQuestArt(this, 'jungle');
    const g = this.add.graphics();
    g.fillGradientStyle(0xbfe3f5, 0xbfe3f5, 0xeaf7fb, 0xeaf7fb).fillRect(LEFT, 0, FULL_WIDTH, 620);
    g.fillGradientStyle(0xb9dca4, 0xb9dca4, 0xd9efc9, 0xd9efc9).fillRect(LEFT, 620, FULL_WIDTH, HEIGHT - 620);
    for (const [x, y, size] of [[330, 330, 1.1], [1480, 280, 1.3], [1000, 380, 0.8]]) {
      const cloud = this.add.graphics({ x, y }).setScale(size).fillStyle(0xffffff, 0.95);
      for (const [cx, cy, r] of [[-60, 0, 38], [-15, -20, 50], [40, -6, 42], [80, 6, 28]]) cloud.fillCircle(cx, cy, r);
      this.tweens.add({ targets: cloud, x: x + 70, duration: 4000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    for (let i = -2; i < 11; i++) this.add.image(60 + i * 225, 560 + Math.abs(i % 2) * 50, 'tree-big').setScale(0.42);

    // The new egg is already counted
    const before = Math.max(0, eggsHome() - 1);
    for (let i = 0; i < before; i++) this.layEgg(i);
    // The back edge behind the eggs, the front in front of them
    this.add.graphics({ x: NEST.x, y: NEST.y + 5 }).setDepth(6).fillStyle(COLORS.bunLine).fillEllipse(0, 0, 620, 110);
    drawStraw(this.add.graphics({ x: NEST.x, y: NEST.y - 5 }).setScale(NEST_SCALE).setDepth(8));
    const text = this.add
      .text(WIDTH / 2, 130, t().quest.carryHome, { fontFamily: FONT, fontSize: '76px', color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 16, align: 'center' })
      .setOrigin(0.5)
      .setDepth(20);

    const id = quest.dinos.includes(quest.weapon as never) ? (quest.weapon as never) : (quest.dinos[quest.dinos.length - 1] ?? 'microraptor');
    this.dino = new Dino(this, LEFT - 260, groundAt(-260), id).faceRight();
    this.dino.disableInteractive();
    this.carried = this.add.graphics().setScale(EGG_SCALE).setDepth(9);
    drawEgg(this.carried);
    this.dino.walkTo(NEST.x - 330 - 150 * this.dino.scale, 2300, () => this.putDown(before, text));

    this.time.delayedCall(SKIP_AFTER, () => this.input.on('pointerdown', () => this.leave()));
  }

  override update(time: number): void {
    // It hangs in front of the mouth and swings a little
    this.carried?.setPosition(this.dino.x + 165 * this.dino.scale, this.dino.y - 45 * this.dino.scale + Math.sin(time / 90) * 7).setAngle(Math.sin(time / 120) * 7);
  }

  remoteBack(): boolean {
    this.leave();
    return true;
  }

  // Three rows of five, each one a bit higher
  private place(i: number): { x: number; y: number; depth: number } {
    const row = Math.floor(i / 5);
    return { x: NEST.x + [0, -1, 1, -2, 2][i % 5] * 104 + [-20, 20, -10][row], y: NEST.y - 45 - row * 62, depth: 7 - row * 0.3 };
  }

  private layEgg(i: number): void {
    const { x, y, depth } = this.place(i);
    const egg = this.add.graphics({ x, y }).setScale(EGG_SCALE).setDepth(depth);
    drawEgg(egg);
    this.tweens.add({ targets: egg, angle: { from: -4, to: 4 }, duration: 500 + i * 60, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  private putDown(i: number, text: Phaser.GameObjects.Text): void {
    const egg = this.carried;
    if (!egg) return;
    this.carried = undefined;
    const { x, y } = this.place(i);
    egg.setDepth(9);
    sounds.whoosh();
    this.tweens.add({ targets: egg, x, duration: 650, angle: 360 });
    this.tweens.chain({
      targets: egg,
      tweens: [
        { y: y - 210, duration: 325, ease: 'Sine.Out' },
        { y, duration: 325, ease: 'Sine.In' },
      ],
      onComplete: () => {
        egg.destroy();
        this.layEgg(i);
        sounds.win();
        this.dino.showHearts(6);
        text.setText(t().quest.eggHome(i + 1, LEVELS.length)).setScale(0);
        this.tweens.add({ targets: text, scale: 1, duration: 300, ease: 'Back.Out' });
        for (let n = 0; n < 14; n++) {
          const star = this.add.star(x, y, 5, 10, 24, COLORS.mustard).setStrokeStyle(4, COLORS.ink).setDepth(12);
          const angle = (n / 14) * Math.PI * 2;
          this.tweens.add({ targets: star, x: x + Math.cos(angle) * 260, y: y + Math.sin(angle) * 200, angle: 200, alpha: 0, duration: 900, ease: 'Quad.Out', onComplete: () => star.destroy() });
        }
        this.time.delayedCall(2000, () => this.giveHat(text));
        this.time.delayedCall(5800, () => this.leave());
      },
    });
  }

  // What the boss left behind flies onto the head of your dino
  private giveHat(text: Phaser.GameObjects.Text): void {
    const { finished } = this.result;
    if (finished === undefined || this.leaving) return;
    const { theme } = LEVELS[finished];
    text.setText(t().quest.hatWon(t().quest.hats[theme][0])).setScale(0);
    this.tweens.add({ targets: text, scale: Math.min(1, 1800 / text.width), duration: 300, ease: 'Back.Out' });
    const hat = this.add.graphics({ x: WIDTH / 2, y: 420 }).setDepth(19).setScale(0);
    HATS[theme](hat);
    sounds.collect();
    this.tweens.add({ targets: hat, scale: 2.2, duration: 450, ease: 'Back.Out' });
    // A dino that already has a hat keeps it, the new one waits in the wardrobe
    const { id } = this.dino;
    const free = !quest.wearing[id];
    if (free) {
      quest.wearing[id] = theme;
      saveQuest();
    }
    this.tweens.add({
      targets: hat, delay: 1500, duration: 500, ease: 'Quad.In', scale: free ? 1.2 : 0, x: this.dino.x + 90 * this.dino.scale, y: this.dino.y - 135 * this.dino.scale,
      onComplete: () => {
        hat.destroy();
        if (free) this.dino.putOn(theme);
        this.dino.showHearts(4);
      },
    });
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    if (this.result.portal) {
      this.scene.start('quest', { level: LEVELS.findIndex(l => l.theme === this.result.portal), portal: true });
      return;
    }
    const last = this.result.finished === LAST_LEVEL;
    this.scene.start(last ? 'questEnd' : 'questMap', this.result);
  }
}
