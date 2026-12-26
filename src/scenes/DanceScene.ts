import * as Phaser from 'phaser';
import { WideScene } from '../WideScene';
import { playMusic } from '../music';
import { DinoFigure } from '../objects/dinoRigs';
import { LEVELS, type Theme } from '../quest/level';
import { MOVES } from '../quest/moves';
import { quest, saveQuest } from '../quest/progress';
import { prepareDancer } from '../quest/questArt';
import { sounds } from '../sound';
import { state } from '../state';
import { t } from '../texts';
import { FONT, FULL_WIDTH, LEFT, RIGHT } from '../theme';
import { addHomeButton, backToAdventure } from '../ui/homeButton';
import { addMuteButton } from '../ui/muteButton';
import { addFieldTabs, miniSausage, openField } from '../ui/panels';

const directions = ['left', 'up', 'down', 'right'] as const;
type Direction = typeof directions[number];
const colors = { left: 0xff95bc, up: 0x8fe6ca, down: 0xffcf55, right: 0x93ccff };
const angles = { left: -90, up: 0, down: 180, right: 90 };
const reward = 5;

export class DanceScene extends WideScene {
  private phase: 'watch' | 'repeat' | 'pause' | 'won' = 'watch';
  private themes: Theme[] = [];
  private round = 0;
  private sequence: Direction[] = [];
  private cursor = 0;
  private dancer!: Phaser.GameObjects.Image;
  private skin = '';
  private dino!: DinoFigure;
  private prompt!: Phaser.GameObjects.Text;
  private caption!: Phaser.GameObjects.Text;
  private slots: Phaser.GameObjects.Container[] = [];
  private pads: Phaser.GameObjects.Container[] = [];
  private replay!: Phaser.GameObjects.Container;
  private replayLabel!: Phaser.GameObjects.Text;
  private prize!: Phaser.GameObjects.Container;
  private beat = 0;
  private step?: Direction;
  private stepStart = 0;

  constructor() {
    super('dance');
  }

  create(): void {
    this.stage();
    addFieldTabs(this, 'dance', field => {
      if (field !== 'dance') openField(this, field);
    });
    addMuteButton(this);
    addHomeButton(this, () => this.remoteBack());
    this.label(100, t().quest.dance.title, 64);
    this.caption = this.label(192, '', 40, '#ffe18a');
    this.prompt = this.label(304, '', 54);
    this.dancer = this.add.image(364, 574, '__WHITE');
    const id = quest.weapon === 'axe' ? state.companion ?? quest.dinos[0] ?? 'microraptor' : quest.weapon;
    this.dino = new DinoFigure(this, id).wear(quest.wearing[id]);
    this.add.existing(this.dino);
    this.slots = [];
    this.pads = directions.map((dir, i) => {
      const pad = this.arrow(dir).setPosition(600 + i * 240, 933).setSize(196, 176).setInteractive({ useHandCursor: true });
      return pad.on('pointerdown', () => this.remoteArrow(dir));
    });
    this.replayLabel = this.label(0, '', 37, '#2b2144').setX(0);
    const box = this.add.graphics().fillStyle(0xfff4d9).fillRoundedRect(-204, -43, 408, 86, 34);
    this.replay = this.add.container(960, 708, [box, this.replayLabel]).setSize(408, 86)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => this.remoteOk());
    const amount = this.label(0, '+' + reward, 64).setX(-47);
    this.prize = this.add.container(960, 411, [amount, miniSausage(this, 0.25).setX(58)]);
    this.startBattle();
  }

  private stage(): void {
    const g = this.add.graphics();
    g.fillStyle(0x302052).fillRect(LEFT, 0, FULL_WIDTH, 1080);
    for (const x of [364, 1556]) {
      g.fillStyle(0xcbbaff, 0.13).fillTriangle(x, 164, x - 350, 770, x + 350, 770);
      g.fillStyle(0xffdd84).fillRoundedRect(x - 58, 181, 116, 22, 10);
    }
    for (let i = 0; i < 38; i++) {
      const x = LEFT + (i * 317 + 77) % FULL_WIDTH, y = 245 + (i * 137) % 460;
      if (Math.abs(x - 960) < 400) continue;
      g.fillStyle(0xfff5ba, 0.7).fillEllipse(x, y, 7, 32).fillEllipse(x, y, 26, 6);
    }
    g.fillStyle(0x493274).fillRect(LEFT, 760, FULL_WIDTH, 320);
    for (let i = -8; i <= 8; i++) g.lineStyle(5, 0x8263b7).lineBetween(960 + i * 165, 760, 960 + i * 264, 1080);
    for (const y of [760, 829, 924, 1050]) g.lineStyle(5, 0x8263b7).lineBetween(LEFT, y, RIGHT, y);
    for (const x of [364, 1556]) {
      g.fillStyle(0x20163c).fillEllipse(x, 770, 606, 108);
      g.fillStyle(x < 960 ? 0xff95bc : 0x8fe6ca).fillEllipse(x, 754, 594, 92);
      g.fillStyle(0xffffff, 0.55).fillEllipse(x, 749, 544, 66);
    }
  }

  private label(y: number, value: string, size: number, color = '#ffffff') {
    return this.add.text(960, y, value, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color }).setOrigin(0.5);
  }

  private arrow(dir: Direction) {
    const tile = this.add.graphics();
    tile.fillStyle(0x20163c).fillRoundedRect(-98, -80, 196, 182, 38);
    tile.fillStyle(colors[dir]).fillRoundedRect(-98, -88, 196, 176, 38);
    const sign = this.add.graphics().setAngle(angles[dir]);
    sign.fillStyle(0x302052).fillTriangle(-60, 2, 0, -58, 60, 2).fillRect(-22, 0, 44, 54);
    return this.add.container(0, 0, [tile, sign]);
  }

  private startBattle(): void {
    this.themes = Phaser.Utils.Array.Shuffle(LEVELS.map(level => level.theme)).slice(0, 3);
    this.round = 0;
    this.prize.setVisible(false);
    this.replayLabel.setText(t().quest.dance.show);
    this.startRound();
  }

  private startRound(): void {
    const theme = this.themes[this.round];
    playMusic(theme);
    this.skin = prepareDancer(this, theme);
    this.beat = 0;
    const place = t().quest.places[LEVELS.findIndex(level => level.theme === theme)];
    this.caption.setText(`${t().quest.dance.round} ${this.round + 1} / 3   •   ${place}`);
    this.sequence = Array.from({ length: this.round + 2 }, () => Phaser.Math.RND.pick(directions.slice()));
    this.slots.forEach(slot => slot.destroy());
    this.slots = this.sequence.map((dir, i) => {
      const blank = this.add.graphics().fillStyle(0x543a80).fillRoundedRect(-68, -61, 136, 122, 24);
      blank.lineStyle(5, 0xb599ed).strokeRoundedRect(-68, -61, 136, 122, 24);
      return this.add.container(960 + (i - (this.sequence.length - 1) / 2) * 157, 540, [blank, this.arrow(dir).setScale(0.69)]);
    });
    this.demonstrate();
  }

  private demonstrate(): void {
    this.phase = 'watch';
    this.step = undefined;
    this.cursor = 0;
    this.prompt.setText(t().quest.dance.watch);
    this.replay.setVisible(false);
    this.pads.forEach(pad => pad.setAlpha(0.5));
    this.hideSequence();
    this.sequence.forEach((dir, i) => {
      this.time.delayedCall(740 + 830 * i, () => {
        this.move(dir);
        this.reveal(i);
        sounds.collect();
      });
    });
    this.time.delayedCall(950 + 830 * this.sequence.length, () => {
      this.phase = 'repeat';
      this.step = undefined;
      this.hideSequence();
      this.prompt.setText(t().quest.dance.repeat);
      this.pads.forEach(pad => pad.setAlpha(1));
      this.replay.setVisible(true);
    });
  }

  private hideSequence(): void {
    this.slots.forEach(slot => slot.getAt<Phaser.GameObjects.Container>(1).setVisible(false));
  }

  private reveal(i: number): void {
    const icon = this.slots[i].getAt<Phaser.GameObjects.Container>(1).setVisible(true);
    this.tweens.add({ targets: icon, scale: { from: 0.3, to: 0.69 }, duration: 210, ease: 'Back.Out' });
  }

  private move(dir: Direction): void {
    this.step = dir;
    this.stepStart = this.time.now;
    const pad = this.pads[directions.indexOf(dir)];
    this.tweens.killTweensOf(pad);
    this.tweens.add({ targets: pad.setScale(1), scale: 1.15, duration: 140, yoyo: true });
  }

  remoteArrow(dir: Direction): void {
    if (this.phase !== 'repeat') return;
    this.move(dir);
    if (dir !== this.sequence[this.cursor]) {
      this.phase = 'pause';
      this.replay.setVisible(false);
      this.prompt.setText(t().quest.dance.oops);
      sounds.slip();
      this.time.delayedCall(1200, () => this.demonstrate());
      return;
    }
    this.reveal(this.cursor++);
    if (this.cursor < this.sequence.length) {
      sounds.collect();
      return;
    }
    this.prompt.setText(t().quest.dance.great);
    if (this.round + 1 < this.themes.length) {
      this.phase = 'pause';
      this.replay.setVisible(false);
      sounds.collect();
      this.time.delayedCall(1200, () => {
        this.round++;
        this.startRound();
      });
    } else {
      this.phase = 'won';
      quest.sausages += reward;
      saveQuest();
      sounds.win();
      this.prize.setVisible(true);
      this.replayLabel.setText(t().quest.dance.again);
    }
  }

  override update(time: number, delta: number): void {
    const showing = this.phase === 'watch';
    const dancing = showing || this.phase === 'won';
    if (dancing) this.beat += delta / 1000;
    const pose = MOVES[this.themes[this.round]].motion(this.beat);
    const pulse = this.step ? Math.sin(Math.PI * Phaser.Math.Clamp((time - this.stepStart) / 510, 0, 1)) : 0;
    const side = this.step === 'left' ? -pulse : this.step === 'right' ? pulse : 0;
    const jump = this.step === 'up' ? pulse : 0;
    const duck = this.step === 'down' ? pulse : 0;
    const bounce = Math.abs(Math.sin(time / 155));
    if (!dancing) {
      this.dancer.setTexture(this.skin + '-laugh').setFlipX(false).setPosition(364, 565 - bounce * 8).setScale(1).setAngle(0);
    } else {
      this.dancer.setTexture(this.skin + '-act' + pose.frame).setFlipX(pose.flip)
        .setPosition(364 + pose.x * 0.6 + (showing ? side * 86 : 0), 565 + pose.y - (showing ? jump * 105 - duck * 40 : bounce * 8))
        .setScale(pose.wide, showing ? 1 - duck * 0.22 : 1).setAngle(pose.angle + (showing ? side * 17 : 0));
    }
    const lean = showing ? 0 : side;
    const hop = showing ? 0 : jump + (this.phase === 'won' ? bounce * 0.55 : 0);
    const squat = showing ? 0 : duck;
    this.dino.setPosition(1540 + lean * 65, 593 - hop * 116 + squat * 48 - bounce * 7)
      .setScale(1.2, 1.2 - squat * 0.34).setAngle(lean * 16);
    const head = -lean * 10 + squat * -23 + hop * 14;
    this.dino.turn('head', head);
    this.dino.turn('eye', 0, 1, head);
    this.dino.turn('jaw', -hop * this.dino.jawAngle, 1, head);
    this.dino.turn('nearLeg', lean * 36 + hop * 28);
    this.dino.turn('farLeg', -lean * 36 - hop * 28);
    this.dino.turn('arm', hop * 60 - squat * 28);
    this.dino.turn('wing', hop * 42);
    this.dino.turn('tail', Math.sin(time / 160) * 9 + lean * 24);
  }

  remoteSelects(): boolean { return false; }

  remoteOk(): void {
    if (this.phase === 'repeat') this.demonstrate();
    else if (this.phase === 'won') this.startBattle();
  }

  remoteBack(): boolean {
    backToAdventure(this);
    return true;
  }
}
