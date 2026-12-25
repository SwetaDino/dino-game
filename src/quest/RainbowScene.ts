import * as Phaser from 'phaser';
import { drawEgg } from '../draw';
import { DinoFigure } from '../objects/dinoRigs';
import { sounds } from '../sound';
import { t } from '../texts';
import { COLORS, FONT, HEIGHT, WIDTH } from '../theme';
import { LEVELS } from './level';
import { quest } from './progress';
import type { Result } from './QuestMapScene';

// Red, orange, yellow, green, light blue, blue, violet
const COLORS_OF_RAINBOW = [0xff4b4b, 0xff9a2e, 0xffe03a, 0x4fcf5b, 0x4cc9f5, 0x4a7df0, 0xa65cf0];
const MIDDLE = { x: 960, y: 960 };
const INNER = 450;
const BAND = 38;
const OUTER = INNER + BAND * COLORS_OF_RAINBOW.length;

// The rescued egg cracks, a rainbow comes out and your dino slides along it to the next place
export class RainbowScene extends Phaser.Scene {
  private leaving = false;
  private result: Result = {};

  constructor() {
    super('rainbow');
  }

  create(result: Result): void {
    this.result = result;
    this.leaving = false;
    const g = this.add.graphics();
    g.fillGradientStyle(0x9fd6f5, 0x9fd6f5, 0xeaf7fb, 0xeaf7fb).fillRect(0, 0, WIDTH, HEIGHT);
    for (const [x, y, size] of [[330, 200, 1.1], [1480, 160, 1.3], [980, 620, 0.9], [1750, 520, 0.8], [90, 520, 0.7]]) {
      const cloud = this.add.graphics({ x, y }).setScale(size).fillStyle(0xffffff, 0.95);
      for (const [cx, cy, r] of [[-60, 0, 38], [-15, -20, 50], [40, -6, 42], [80, 6, 28]]) cloud.fillCircle(cx, cy, r);
      this.tweens.add({ targets: cloud, x: x + 70, duration: 4000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    const rainbow = this.add.graphics();
    const text = this.add
      .text(WIDTH / 2, 800, t().quest.eggCracks, { fontFamily: FONT, fontSize: '84px', color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 16, align: 'center' })
      .setOrigin(0.5)
      .setDepth(10);

    const nest = { x: MIDDLE.x - (INNER + OUTER) / 2, y: 900 };
    const egg = this.add.graphics({ ...nest }).setScale(3).setDepth(5);
    drawEgg(egg);
    this.tweens.add({ targets: egg, angle: { from: -7, to: 7 }, duration: 75, yoyo: true, repeat: 9 });
    [250, 650, 1050].forEach((delay, i) => this.time.delayedCall(delay, () => {
      sounds.crack();
      egg.lineStyle(4, COLORS.ink).beginPath();
      [[-38, -10], [-22, 2], [-10, -12], [6, 4], [20, -10], [38, 0]].slice(0, 2 + i * 2).forEach(([x, y], n) => (n === 0 ? egg.moveTo(x, y) : egg.lineTo(x, y)));
      egg.strokePath();
    }));
    const rider = this.add.container(0, 0).setDepth(6).setVisible(false);
    const dino = new DinoFigure(this, quest.dinos.includes(quest.weapon as never) ? (quest.weapon as never) : (quest.dinos[quest.dinos.length - 1] ?? 'microraptor'));
    // The figures look to the left
    const size = Math.min(dino.size * 0.8, 0.62);
    dino.setScale(-size, size).setY(-134 * size);
    rider.add(dino);

    this.time.delayedCall(1450, () => {
      sounds.win();
      this.tweens.add({ targets: egg, scale: 4.2, alpha: 0, duration: 260 });
      const grow = { share: 0 };
      this.tweens.add({
        targets: grow, share: 1, duration: 1000, ease: 'Sine.InOut',
        onUpdate: () => {
          rainbow.clear();
          const arc = (radius: number, width: number, color: number, alpha = 1): void => {
            rainbow.lineStyle(width, color, alpha).beginPath();
            rainbow.arc(MIDDLE.x, MIDDLE.y, radius, Math.PI, Math.PI * (1 + grow.share), false, 0.02).strokePath();
          };
          // A soft white glow around it
          for (const wide of [44, 26]) arc((INNER + OUTER) / 2, OUTER - INNER + wide, 0xffffff, 0.35);
          COLORS_OF_RAINBOW.forEach((color, i) => arc(OUTER - (i + 0.5) * BAND, BAND + 2, color));
          // The colours melt into each other
          COLORS_OF_RAINBOW.slice(1).forEach((color, i) => {
            const [a, b] = [COLORS_OF_RAINBOW[i], color].map((c) => Phaser.Display.Color.IntegerToColor(c));
            const mix = Phaser.Display.Color.GetColor((a.red + b.red) / 2, (a.green + b.green) / 2, (a.blue + b.blue) / 2);
            arc(OUTER - (i + 1) * BAND, 12, mix);
          });
        },
        onComplete: () => {
          this.fluffyCloud(1);
          this.slide(rider, dino, text);
        },
      });
      this.fluffyCloud(-1);
    });
    // Nobody has to wait
    this.input.on('pointerdown', () => this.leave());
    this.cameras.main.fadeIn(250, 255, 255, 255);
  }

  remoteBack(): boolean {
    this.leave();
    return true;
  }

  // The ends of the rainbow stand in clouds
  private fluffyCloud(side: -1 | 1): void {
    const cloud = this.add.graphics({ x: MIDDLE.x + (side * (INNER + OUTER)) / 2, y: 950 }).setDepth(7).setScale(0);
    const puffs = [[-170, 30, 70], [-95, -20, 92], [5, -48, 108], [105, -16, 90], [175, 34, 68], [0, 50, 110]];
    cloud.fillStyle(0xcfe6f5);
    for (const [x, y, r] of puffs) cloud.fillCircle(x, y + 10, r);
    cloud.fillStyle(0xffffff);
    for (const [x, y, r] of puffs) cloud.fillCircle(x, y, r);
    this.tweens.add({ targets: cloud, scale: 1, duration: 450, ease: 'Back.Out' });
  }

  private slide(rider: Phaser.GameObjects.Container, dino: DinoFigure, text: Phaser.GameObjects.Text): void {
    text.setText(t().quest.wheee).setScale(0);
    this.tweens.add({ targets: text, scale: 1, duration: 300, ease: 'Back.Out' });
    sounds.whoosh();
    sounds.slip();
    rider.setVisible(true);
    const ride = { share: 0.03 };
    const top = OUTER;
    this.tweens.add({
      targets: ride, share: 1, duration: 2300, ease: 'Sine.In',
      onUpdate: () => {
        const angle = Math.PI * (1 + ride.share);
        rider.setPosition(MIDDLE.x + Math.cos(angle) * top, MIDDLE.y + Math.sin(angle) * top).setRotation(angle + Math.PI / 2);
        const wave = Math.sin(this.time.now / 45);
        dino.turn('nearLeg', -60 + wave * 8);
        dino.turn('farLeg', -45 - wave * 8);
        dino.turn('tail', wave * 14);
        dino.turn('wing', -20, wave);
        dino.turn('arm', -60 + wave * 25);
        dino.turn('jaw', -dino.jawAngle);
      },
      onComplete: () => this.leave(),
    });
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(250, 255, 255, 255);
    const last = this.result.finished === LEVELS.length - 1;
    this.time.delayedCall(260, () => this.scene.start(last ? 'questEnd' : 'questMap', this.result));
  }
}
