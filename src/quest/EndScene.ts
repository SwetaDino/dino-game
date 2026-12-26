import * as Phaser from 'phaser';
import { WideScene } from '../WideScene';
import { drawEgg } from '../draw';
import { playMusic } from '../music';
import { Dino } from '../objects/Dino';
import { groundAt } from '../scenes/FieldScene';
import { sounds } from '../sound';
import { t } from '../texts';
import { COLORS, FONT, FULL_WIDTH, HEIGHT, LEFT, RIGHT } from '../theme';
import { addMuteButton } from '../ui/muteButton';
import { LAST_LEVEL, LEVELS, type Boss } from './level';
import { quest } from './progress';
import { prepareCourt, prepareQuestArt } from './questArt';

// The lines of t().quest.end at which something happens on the stage
const PROUD = 2, ANSWER = 3, SORRY = 4, FLEE = 5;
// Where the other dinos dance, x and the ground below their feet
const PARTY_SPOTS = [[1130, 945], [1545, 945], [880, 745], [1330, 745], [330, 745], [1730, 745]];

// The king explains himself, is ashamed and runs away. Then the dinos celebrate.
export class EndScene extends WideScene {
  private line = 0;
  private text!: Phaser.GameObjects.Text;
  private nextButton!: Phaser.GameObjects.Container;
  private dancers: (Phaser.GameObjects.Image | Phaser.GameObjects.Graphics)[] = [];
  private king!: Phaser.GameObjects.Image;
  private court: { picture: Phaser.GameObjects.Image; boss?: Boss }[] = [];
  private eggs: Phaser.GameObjects.Graphics[] = [];
  private dino!: Dino;
  private fleeing = false;
  private party = false;

  constructor() {
    super('questEnd');
  }

  create(): void {
    Object.assign(this, { line: 0, party: false, fleeing: false, dancers: [], court: [], eggs: [] });
    playMusic('jungle');
    prepareQuestArt(this, 'jungle');
    // The castle only opens when every other land is done, so all bosses and all eggs are here
    const guests = LEVELS.filter(({ theme }) => theme !== 'castle');
    for (const { boss } of [...guests, LEVELS[LAST_LEVEL]]) prepareCourt(this, boss);
    const g = this.add.graphics();
    g.fillGradientStyle(0xbfe3f5, 0xbfe3f5, 0xeaf7fb, 0xeaf7fb).fillRect(LEFT, 0, FULL_WIDTH, 620);
    g.fillGradientStyle(0xb9dca4, 0xb9dca4, 0xd9efc9, 0xd9efc9).fillRect(LEFT, 620, FULL_WIDTH, HEIGHT - 620);
    for (let i = -2; i < 11; i++) this.add.image(60 + i * 225, 560 + Math.abs(i % 2) * 50, 'tree-big').setScale(0.42);
    addMuteButton(this);

    // The guests at the back, king and dino in front
    guests.forEach(({ boss }, i) => this.court.push({ boss, picture: this.add.image(240 + i * (1500 / Math.max(1, guests.length - 1)), 690, `${boss}-laugh`).setScale(guests.length > 8 ? 0.5 : 0.58).setOrigin(0.5, 0.96).setDepth(2) }));
    this.court.push({ picture: this.add.image(120, 730, 'dancer').setScale(0.6).setOrigin(0.5, 0.96).setDepth(2) });
    this.king = this.add.image(1180, 900, 'king-angry').setScale(1.05).setOrigin(0.5, 0.96).setDepth(4);
    this.court.push({ picture: this.king, boss: 'king' });
    this.dancers.push(...this.court.map(({ picture }) => picture));
    for (let i = 0; i < LEVELS.length; i++) {
      const egg = this.add.graphics({ x: 70 + (i % 8) * 84, y: 915 + Math.floor(i / 8) * 95 }).setScale(0.8).setDepth(3 + i / 10);
      drawEgg(egg);
      this.eggs.push(egg);
      this.dancers.push(egg);
    }
    const dino = this.dino = new Dino(this, 640, 900, quest.dinos[quest.dinos.length - 1] ?? 'microraptor').faceRight();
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
    this.text.setText(t().quest.end[0]);
    this.cameras.main.fadeIn(280, 255, 255, 255);
  }

  override update(time: number): void {
    const lively = this.party || this.fleeing;
    this.dancers.forEach((dancer, i) => dancer.setAngle(Math.sin(time / (lively ? 150 : 520) + i) * (lively ? 15 : 3)));
  }

  remoteDefault(): Phaser.GameObjects.Container {
    return this.nextButton;
  }

  remoteBack(): boolean {
    this.scene.start('questMap', {});
    return true;
  }

  private next(): void {
    this.line++;
    const lines = t().quest.end;
    if (this.line >= lines.length) {
      this.scene.start('questMap', {});
      return;
    }
    this.text.setText(lines[this.line]);
    sounds.collect();
    if (this.line === PROUD) this.king.setTexture('king-laugh');
    else if (this.line === ANSWER) this.answer();
    else if (this.line === SORRY) this.beSorry();
    else if (this.line === FLEE) this.flee();
    else if (this.line === lines.length - 1) this.celebrate();
  }

  // Somebody really lives in there
  private answer(): void {
    this.king.setTexture('king-angry');
    this.tweens.add({ targets: this.dino.pose, jaw: 0.8, duration: 150, yoyo: true, repeat: 5 });
    this.eggs.forEach((egg, i) => this.tweens.add({ targets: egg, y: egg.y - 26, duration: 130, delay: i * 90, yoyo: true, repeat: 3, ease: 'Sine.Out' }));
  }

  private beSorry(): void {
    for (const { picture, boss } of this.court) if (boss) picture.setTexture(`${boss}-sorry`);
    this.tweens.add({ targets: this.king, scaleY: this.king.scaleY * 0.88, duration: 500, ease: 'Sine.Out' });
  }

  private flee(): void {
    this.fleeing = true;
    sounds.whoosh();
    // The king first, then his court from right to left
    [...this.court].sort((a, b) => Number(b.boss === 'king') - Number(a.boss === 'king') || b.picture.x - a.picture.x).forEach(({ picture }, i) => {
      this.tweens.add({ targets: picture, y: picture.y - 40, duration: 120, delay: i * 60, yoyo: true, repeat: -1, ease: 'Sine.Out' });
      this.tweens.add({ targets: picture, x: RIGHT + 350, duration: 500 + (RIGHT + 350 - picture.x) * 0.9, delay: i * 60, ease: 'Sine.In', onComplete: () => picture.setVisible(false) });
    });
    this.time.addEvent({
      delay: 110, repeat: 16,
      callback: () => {
        for (const { picture } of this.court) {
          if (!picture.visible || picture.x > RIGHT) continue;
          const dust = this.add.graphics({ x: picture.x - 50, y: picture.depth > 2 ? 890 : 690 }).setDepth(picture.depth - 0.1);
          dust.fillStyle(0xd8c9a8, 0.7).fillCircle(0, 0, 18);
          this.tweens.add({ targets: dust, x: dust.x - 60, y: dust.y - 40, scale: 2, alpha: 0, duration: 550, onComplete: () => dust.destroy() });
        }
      },
    });
  }

  private celebrate(): void {
    // Also when somebody taps on before they are all gone
    for (const { picture } of this.court) {
      this.tweens.killTweensOf(picture);
      picture.setVisible(false);
    }
    this.fleeing = false;
    this.party = true;
    sounds.win();
    this.dino.showHearts(5);
    this.time.delayedCall(1400, () => this.dance(this.dino, 0));
    quest.dinos.filter((id) => id !== this.dino.id).slice(0, PARTY_SPOTS.length).forEach((id, i) => {
      const [x, ground] = PARTY_SPOTS[i];
      // The left half comes from the left. walkTo follows the sloping ground of the mini-games, here it is level.
      const from = x < 900 ? LEFT - 250 : RIGHT + 250;
      const guest = new Dino(this, from, ground - groundAt(x) + groundAt(from), id).setDepth(ground / 200);
      guest.on('pointerdown', () => guest.showHearts(4));
      guest.walkTo(x, 900 + i * 150, () => {
        if (x > 640) guest.face(-1);
        this.dance(guest, i + 1);
      });
    });
    this.time.addEvent({
      delay: 90, loop: true,
      callback: () => {
        const color = [COLORS.hp, COLORS.mustard, COLORS.battleTab, COLORS.grass, COLORS.sausage][Math.floor(Math.random() * 5)];
        const paper = this.add.rectangle(LEFT + Math.random() * FULL_WIDTH, -30, 26, 16, color).setDepth(8);
        this.tweens.add({ targets: paper, y: HEIGHT + 40, angle: 900, duration: 2600, onComplete: () => paper.destroy() });
      },
    });
  }

  // Everybody jumps and sways in an own rhythm
  private dance(dino: Dino, i: number): void {
    this.tweens.add({ targets: dino.pose, hop: 1, flap: 0.8, duration: 210 + (i % 3) * 30, yoyo: true, repeat: -1, ease: 'Sine.Out' });
    this.tweens.add({ targets: dino, angle: { from: -6, to: 6 }, duration: 420 + (i % 3) * 60, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }
}
