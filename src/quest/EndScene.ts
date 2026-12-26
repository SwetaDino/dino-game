import * as Phaser from 'phaser';
import { WideScene } from '../WideScene';
import { drawEgg } from '../draw';
import { playMusic } from '../music';
import { Dino } from '../objects/Dino';
import { sounds } from '../sound';
import { t } from '../texts';
import { COLORS, FONT, FULL_WIDTH, HEIGHT, LEFT } from '../theme';
import { addMuteButton } from '../ui/muteButton';
import { LAST_LEVEL, LEVELS } from './level';
import { castleOpen, eggsHome, quest } from './progress';
import { prepareBoss, prepareQuestArt } from './questArt';

// The king explains himself, then everybody dances
export class EndScene extends WideScene {
  private line = 0;
  private text!: Phaser.GameObjects.Text;
  private nextButton!: Phaser.GameObjects.Container;
  private dancers: (Phaser.GameObjects.Image | Phaser.GameObjects.Graphics)[] = [];
  private king!: Phaser.GameObjects.Image;
  private party = false;

  constructor() {
    super('questEnd');
  }

  create(): void {
    Object.assign(this, { line: 0, party: false, dancers: [] });
    playMusic('jungle');
    prepareQuestArt(this, 'jungle');
    // Only the bosses you have met
    const guests = LEVELS.filter(({ theme }) => theme !== 'castle' && quest.done.includes(theme));
    for (const { boss } of [...guests, LEVELS[LAST_LEVEL]]) prepareBoss(this, boss);
    const g = this.add.graphics();
    g.fillGradientStyle(0xbfe3f5, 0xbfe3f5, 0xeaf7fb, 0xeaf7fb).fillRect(LEFT, 0, FULL_WIDTH, 620);
    g.fillGradientStyle(0xb9dca4, 0xb9dca4, 0xd9efc9, 0xd9efc9).fillRect(LEFT, 620, FULL_WIDTH, HEIGHT - 620);
    for (let i = -2; i < 11; i++) this.add.image(60 + i * 225, 560 + Math.abs(i % 2) * 50, 'tree-big').setScale(0.42);
    addMuteButton(this);

    // The guests at the back, king and dino in front
    guests.forEach(({ boss }, i) => this.dancers.push(this.add.image(240 + i * (1500 / Math.max(1, guests.length - 1)), 690, `${boss}-laugh`).setScale(guests.length > 8 ? 0.5 : 0.58).setOrigin(0.5, 0.96).setDepth(2)));
    this.dancers.push(this.add.image(120, 730, 'dancer').setScale(0.6).setOrigin(0.5, 0.96).setDepth(2));
    this.king = this.add.image(1180, 900, 'king-angry').setScale(1.05).setOrigin(0.5, 0.96).setDepth(4);
    this.dancers.push(this.king);
    for (let i = 0; i < eggsHome(); i++) {
      const egg = this.add.graphics({ x: 90 + (i % 7) * 88, y: 900 + Math.floor(i / 7) * 95 }).setScale(0.8).setDepth(3 + i / 10);
      drawEgg(egg);
      this.dancers.push(egg);
    }
    const dino = new Dino(this, 640, 900, quest.dinos[quest.dinos.length - 1] ?? 'microraptor').faceRight();
    dino.on('pointerdown', () => dino.showHearts(4));

    const box = this.add.graphics().setDepth(9);
    box.fillStyle(0xffffff, 0.94).fillRoundedRect(150, 40, 1480, 210, 36).lineStyle(7, COLORS.ink).strokeRoundedRect(150, 40, 1480, 210, 36);
    this.text = this.add
      .text(890, 145, '', { fontFamily: FONT, fontSize: '52px', color: '#2b2b2b', align: 'center', wordWrap: { width: 1400 }, lineSpacing: 8 })
      .setOrigin(0.5)
      .setDepth(10);
    const label = this.add.text(0, 0, '▶', { fontFamily: FONT, fontSize: '70px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    const round = this.add.graphics().fillStyle(COLORS.ink).fillCircle(0, 0, 70).fillStyle(COLORS.dino).fillCircle(0, 0, 62);
    this.nextButton = this.add.container(1790, 960, [round, label]).setDepth(12).setSize(150, 150).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.next());
    this.tweens.add({ targets: this.nextButton, scale: 1.1, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.text.setText(eggsHome() < LEVELS.length ? t().quest.endMissing : t().quest.end[0]);
    this.cameras.main.fadeIn(280, 255, 255, 255);
  }

  override update(time: number): void {
    this.dancers.forEach((dancer, i) => dancer.setAngle(Math.sin(time / (this.party ? 150 : 520) + i) * (this.party ? 15 : 3)));
  }

  remoteDefault(): Phaser.GameObjects.Container {
    return this.nextButton;
  }

  remoteBack(): boolean {
    this.scene.start('questMap', {});
    return true;
  }

  private next(): void {
    if (!castleOpen()) {
      this.scene.start('questMap', {});
      return;
    }
    this.line++;
    const lines = t().quest.end;
    if (this.line >= lines.length) {
      this.scene.start('questMap', {});
      return;
    }
    this.text.setText(lines[this.line]);
    sounds.collect();
    if (this.line < lines.length - 1) return;
    this.party = true;
    sounds.win();
    this.king.setTexture('king-laugh');
    this.time.addEvent({
      delay: 90, loop: true,
      callback: () => {
        const color = [COLORS.hp, COLORS.mustard, COLORS.battleTab, COLORS.grass, COLORS.sausage][Math.floor(Math.random() * 5)];
        const paper = this.add.rectangle(LEFT + Math.random() * FULL_WIDTH, -30, 26, 16, color).setDepth(8);
        this.tweens.add({ targets: paper, y: HEIGHT + 40, angle: 900, duration: 2600, onComplete: () => paper.destroy() });
      },
    });
  }
}
