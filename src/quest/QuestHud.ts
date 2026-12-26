import * as Phaser from 'phaser';
import { DINOS } from '../config';
import { drawPan, drawHeart } from '../draw';
import { t } from '../texts';
import { COLORS, FONT, HEIGHT, LEFT, RIGHT, WIDTH } from '../theme';
import { addHomeButton } from '../ui/homeButton';
import { STRIKE, TouchPad } from '../ui/TouchPad';
import { DirectionArrow } from '../ui/directionArrow';
import { ExitSigns, type Sign } from '../ui/exitSigns';
import { addMuteButton } from '../ui/muteButton';
import { addDinoSlots, addViewButtons, type ViewControl, addFieldTabs, addSlotBox, AXE_SLOT, frameSlot, miniSausage, openField, SAUSAGE_SLOT } from '../ui/panels';
import { DINO_ATTACKS, ENERGY, SUPER, THINGS, type Theme } from './level';
import type { Maze, Spot } from './Maze';
import { quest, saveQuest, type Weapon } from './progress';

const CELL = 7.5;

// The same panels as in the mini-games. New are the energy below the tabs, the superpower and the map at the right.
export class QuestHud {
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly hearts: Phaser.GameObjects.Graphics[] = [];
  private readonly count: Phaser.GameObjects.Text;
  // What you have to find in this level
  private readonly things: Phaser.GameObjects.Image[];
  private found = 0;
  // You hold a sausage to feed a dino
  food = false;
  // A wild dino stands close to you
  hungryNear = false;
  private readonly peas: ReturnType<QuestHud['itemSlot']>;
  private readonly socks: ReturnType<QuestHud['itemSlot']>;
  private readonly foodSlot: Phaser.GameObjects.Container;
  // Already yours, but still on their way to the counter
  flying = 0;
  private readonly message: Phaser.GameObjects.Text;
  // Below the faces, so nobody's jokes and grimaces are covered
  private readonly plate: Phaser.GameObjects.Graphics;
  private bubbleX = 1450;
  private readonly touch: boolean;
  private readonly map: Phaser.GameObjects.Graphics;
  private readonly arrow: DirectionArrow;
  private readonly exits: ExitSigns;
  private readonly power: Phaser.GameObjects.Container;
  private readonly powerRing: Phaser.GameObjects.Graphics;
  readonly views: ReturnType<typeof addViewButtons>;
  private readonly axeSlot: Phaser.GameObjects.Container;
  private readonly selection: Phaser.GameObjects.Graphics;
  private dinoSlots: Phaser.GameObjects.Container[] = [];

  constructor(private readonly scene: Phaser.Scene, theme: Theme, private readonly onWeapon: () => void, onPower: () => void, onPeas: () => void, onSock: () => void, onView: (control: ViewControl) => void) {
    this.touch = TouchPad.supported(scene);
    addMuteButton(scene);
    addHomeButton(scene, () => scene.scene.start('questMap'));
    addFieldTabs(scene, undefined, (field) => openField(scene, field));
    const heart = scene.add.graphics({ x: 75, y: 250 }).setScale(1.15).setDepth(20);
    drawHeart(heart);
    this.bar = scene.add.graphics().setDepth(20);
    this.showHearts();
    this.foodSlot = addSlotBox(scene, SAUSAGE_SLOT, miniSausage(scene, 0.33), () => this.takeFood());
    const axe = scene.add.graphics({ x: -9, y: -11 }).setScale(0.235).setAngle(-40);
    drawPan(axe, 270, 22);
    this.axeSlot = addSlotBox(scene, AXE_SLOT, axe, () => this.choose('axe'));
    this.selection = scene.add.graphics().setDepth(12);
    this.count = this.text(SAUSAGE_SLOT.x + 62, SAUSAGE_SLOT.y + 66, 48).setOrigin(1, 1);
    this.peas = this.itemSlot(1, 'item-p', 0.82, onPeas);
    this.socks = this.itemSlot(2, 'junk-sock', 0.68, onSock);
    const tray = scene.add.graphics().setDepth(19);
    tray.fillStyle(0xffffff, 0.8).fillRoundedRect(560, 200, THINGS * 95 + 20, 100, 24).lineStyle(5, COLORS.ink).strokeRoundedRect(560, 200, THINGS * 95 + 20, 100, 24);
    // A tap on the things tells where to look
    scene.add
      .container(570 + THINGS * 47.5, 250, [])
      .setDepth(20)
      .setSize(THINGS * 95 + 20, 100)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.explainThings());
    this.things = Array.from({ length: THINGS }, (_, i) => scene.add.image(617 + i * 95, 250, `thing-${theme}`).setScale(0.55).setDepth(20).setAlpha(0.25));
    this.message = this.text(WIDTH / 2, 790, 46).setOrigin(0.5, 1).setAlign('center').setWordWrapWidth(1240);
    this.message.setDepth(22);
    this.plate = scene.add.graphics().setDepth(21);
    this.map = scene.add.graphics({ x: WIDTH - 35 - 36 * CELL, y: 165 }).setDepth(20);
    this.arrow = new DirectionArrow(scene, WIDTH / 2, 115, 20);
    this.exits = new ExitSigns(scene, 910, this.touch ? 170 : 34, 20);

    const star = scene.add.graphics();
    star.fillStyle(0xffffff).fillCircle(0, 0, 66).lineStyle(6, COLORS.ink).strokeCircle(0, 0, 66);
    star.fillStyle(COLORS.mustard).fillPoints(
      Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 ? 19 : 42;
        return new Phaser.Math.Vector2(Math.sin(i * 0.628) * r, -Math.cos(i * 0.628) * r);
      }),
      true,
    );
    this.powerRing = scene.add.graphics();
    this.power = scene.add
      // On touch screens it sits right above the attack button, under the same thumb.
      .container(this.touch ? STRIKE.x : 95, this.touch ? STRIKE.y - 212 : 690, [star, this.powerRing])
      .setScale(this.touch ? 1.12 : 1)
      .setDepth(this.touch ? 16 : 11)
      .setSize(140, 140)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', onPower);
    this.views = addViewButtons(scene, onView, 'quest');
    this.showWeapons();
  }

  get chosenSlot(): Phaser.GameObjects.Container {
    if (this.food) return this.foodSlot;
    return this.dinoSlots[quest.dinos.findIndex((id) => id === quest.weapon)] ?? this.axeSlot;
  }

  get weapons(): Weapon[] {
    return ['axe', ...quest.dinos];
  }

  choose(weapon: Weapon | undefined): void {
    if (!weapon) return;
    quest.weapon = weapon;
    this.food = false;
    saveQuest();
    this.showWeapons();
    this.onWeapon();
    const name = weapon === 'axe' ? t().quest.axe : `${t().dinos[weapon].name}: ${t().quest.attacks[DINO_ATTACKS[weapon].kind]}`;
    this.say(name);
  }

  takeFood(): void {
    this.food = true;
    this.showWeapons();
    this.onWeapon();
    this.say(this.hungryNear ? t().quest.feedNow : t().quest.sausagesFor);
  }

  next(): void {
    // Next to a hungry dino the sausages come first
    if (this.hungryNear && !this.food) {
      this.takeFood();
      return;
    }
    this.choose(this.weapons[(this.weapons.indexOf(quest.weapon) + 1) % this.weapons.length]);
  }

  showWeapons(): void {
    const { weapon } = quest;
    this.views.setVisible(weapon !== 'axe');
    this.selection.clear();
    if (this.food) frameSlot(this.selection, SAUSAGE_SLOT);
    else if (weapon === 'axe') frameSlot(this.selection, AXE_SLOT);
    for (const slot of this.dinoSlots) slot.destroy();
    this.dinoSlots = addDinoSlots(this.scene, weapon === 'axe' || this.food ? null : weapon, (id) => this.choose(id));
  }

  // Move an existing speech bubble out of the way without restarting its timer.
  positionBubble(left: boolean, digX?: number): void {
    const follow = quest.weapon !== 'axe' && !quest.ownEyes;
    const offset = this.touch ? this.touchWidth / 2 + 95 : 490;
    const onLeft = digX !== undefined ? digX > WIDTH / 2 : left;
    const side = WIDTH / 2 + (onLeft ? -offset : offset);
    const x = follow || digX !== undefined ? side : WIDTH / 2;
    if (this.bubbleX === x) return;
    this.bubbleX = x;
    if (this.message.alpha > 0) this.layoutBubble();
  }

  // Leave the two thumb controls and the middle of the path clear.
  private get touchWidth(): number {
    return Math.min(780, RIGHT - WIDTH / 2 - 510);
  }

  private layoutBubble(): void {
    const aside = this.bubbleX !== WIDTH / 2;
    const wrap = aside ? 780 : 1240;
    this.message.setPosition(this.bubbleX, aside ? 828 : 790)
      .setFontSize(this.touch ? 35 : aside ? 37 : 46)
      .setWordWrapWidth(this.touch ? Math.min(wrap, this.touchWidth * (aside ? 1 : 2)) : wrap);
    const { x, y, width, height } = this.message.getBounds();
    this.plate.clear();
    this.plate.fillStyle(0xffffff, 0.9).fillRoundedRect(x - 34, y - 14, width + 68, height + 28, 34);
    this.plate.lineStyle(6, COLORS.ink).strokeRoundedRect(x - 34, y - 14, width + 68, height + 28, 34);
  }

  say(text: string): void {
    this.scene.tweens.killTweensOf([this.message, this.plate]);
    this.message.setText(text).setAlpha(1);
    this.plate.setAlpha(1);
    this.layoutBubble();
    this.scene.tweens.add({ targets: [this.message, this.plate], alpha: 0, delay: Math.max(2800, text.length * 55), duration: 600 });
  }

  private itemSlot(index: number, texture: string, scale: number, use: () => void) {
    const icon = this.scene.add.image(0, -10, texture).setScale(scale);
    const slot = addSlotBox(this.scene, { x: SAUSAGE_SLOT.x - 175 * index, y: SAUSAGE_SLOT.y }, icon, use);
    const glow = this.scene.add.graphics().lineStyle(10, 0x7cc53c).strokeRoundedRect(-66, -66, 132, 132, 16);
    const count = this.text(62, 66, 48).setOrigin(1, 1);
    slot.add([glow, count]);
    return { slot, refresh(amount: number, ready: boolean) {
      slot.setVisible(amount > 0);
      count.setText(String(amount));
      glow.setVisible(ready);
    } };
  }

  get sockSlot(): Phaser.GameObjects.Container {
    return this.socks.slot;
  }

  storePeas(picture: Phaser.GameObjects.Image): void {
    const { x, y } = this.peas.slot;
    const start = picture.visible ? picture.getCenter() : { x: WIDTH / 2, y: HEIGHT };
    const pod = this.scene.add.image(Phaser.Math.Clamp(start.x, LEFT, RIGHT), Math.min(start.y, HEIGHT), 'item-p')
      .setDepth(15).setScale(picture.visible ? Math.min(1.25, picture.scaleX) : 1);
    this.scene.tweens.add({ targets: pod, x, y: y - 10, scale: 0.82, duration: 340, ease: 'Sine.InOut', onComplete: () => pod.destroy() });
  }

  refresh(energy: number, charge: number, found: number, peasReady: boolean, sockReady: boolean): void {
    this.peas.refresh(quest.peas, peasReady);
    this.socks.refresh(quest.socks, sockReady);
    this.found = found;
    const share = energy / ENERGY.full;
    this.bar.clear().fillStyle(0xffffff).fillRoundedRect(125, 225, 400, 50, 16);
    if (share > 0) this.bar.fillStyle(share > 0.3 ? COLORS.grass : COLORS.hp).fillRoundedRect(125, 225, Math.max(32, 400 * share), 50, 16);
    this.bar.lineStyle(6, COLORS.ink).strokeRoundedRect(125, 225, 400, 50, 16);
    this.count.setText(String(Math.max(0, quest.sausages - this.flying)));
    this.things.forEach((thing, i) => thing.setAlpha(i < found ? 1 : 0.25));
    const loaded = Math.min(1, charge / SUPER.hits);
    this.power.setAlpha(loaded === 1 ? 1 : 0.6);
    this.powerRing.clear();
    if (loaded === 0) return;
    this.powerRing.lineStyle(12, COLORS.dinoTab).beginPath();
    this.powerRing.arc(0, 0, 66, -Math.PI / 2, -Math.PI / 2 + loaded * Math.PI * 2);
    this.powerRing.strokePath();
  }

  // Refresh after opening a chest or beating the island knight
  showHearts(): void {
    for (let i = this.hearts.length; i < quest.hearts; i++) {
      const spare = this.scene.add.graphics({ x: 155 + i * 70, y: 325 }).setScale(0.8).setDepth(20);
      drawHeart(spare);
      this.hearts.push(spare);
    }
  }

  // Nothing lies over the super power
  hush(): void {
    this.scene.tweens.killTweensOf([this.message, this.plate]);
    this.message.setAlpha(0);
    this.plate.setAlpha(0);
  }

  explainThings(): void {
    if (this.found < THINGS) this.say(t().quest.whereToLook);
  }

  foundThing(index: number): void {
    this.scene.tweens.add({ targets: this.things[index], scale: { from: 1.6, to: 0.55 }, duration: 500, ease: 'Back.Out' });
  }

  // Shows which slot is meant
  pulseFood(): void {
    if (this.scene.tweens.isTweening(this.foodSlot)) return;
    this.scene.tweens.add({ targets: this.foodSlot, scale: 1.18, duration: 220, yoyo: true, repeat: 2, onComplete: () => this.foodSlot.setScale(1) });
  }

  // The spare heart flies into the energy bar
  useHeart(index: number): void {
    const [heart] = this.hearts.splice(index, 1);
    if (!heart) return;
    this.scene.tweens.add({ targets: heart, x: 325, y: 250, scale: { from: 2, to: 0.3 }, duration: 600, onComplete: () => heart.destroy() });
  }

  bump(): void {
    this.scene.tweens.add({ targets: this.count, scale: { from: 1.5, to: 1 }, duration: 250 });
  }

  // `turn` is the angle to the goal, 0 means straight ahead
  point(turn: number | undefined): void {
    this.arrow.point(turn);
  }

  // Instead of the one big arrow, as soon as you can choose
  showExits(signs: Sign[]): void {
    this.arrow.point(undefined);
    this.exits.show(signs);
  }

  // Only what you have already seen
  drawMap(maze: Maze, you: Spot, heading: number, marks: (Spot & { color: number; size?: number })[]): void {
    this.map.clear().fillStyle(0xffffff, 0.75).fillRoundedRect(-8, -8, maze.width * CELL + 16, maze.height * CELL + 16, 10);
    for (const key of maze.seen) {
      const [x, y] = [key % maze.width, Math.floor(key / maze.width)];
      const wall = maze.isWall(x, y) && maze.openness(x, y) < 0.7;
      const color = wall ? { D: 0xa8672a, R: COLORS.hp, X: 0x7d8590 }[maze.at(x, y)] ?? 0x7dbb6d : 0xf3e3b6;
      this.map.fillStyle(color).fillRect(x * CELL, y * CELL, CELL + 0.5, CELL + 0.5);
    }
    for (const { x, y, color, size = 5 } of marks) {
      if (maze.seen.has(maze.key(x, y))) this.map.fillStyle(color).fillCircle(x * CELL, y * CELL, size);
    }
    const tip = (angle: number, r: number): [number, number] => [you.x * CELL + Math.cos(heading + angle) * r, you.y * CELL + Math.sin(heading + angle) * r];
    this.map.fillStyle(COLORS.ink).fillTriangle(...tip(0, 13), ...tip(2.5, 10), ...tip(-2.5, 10));
  }

  private text(x: number, y: number, size: number): Phaser.GameObjects.Text {
    return this.scene.add
      .text(x, y, '', { fontFamily: FONT, fontSize: `${size}px`, color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 10 })
      .setDepth(20);
  }
}

export const damageOf = (weapon: Weapon, axeDamage: number): number => (weapon === 'axe' ? axeDamage : DINOS[weapon].damage);
