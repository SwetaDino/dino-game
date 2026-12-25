import * as Phaser from 'phaser';
import { DINOS } from '../config';
import { drawAxe, drawHeart } from '../draw';
import { dinoIcon } from '../objects/Dino';
import { t } from '../texts';
import { COLORS, FONT, HEIGHT, WIDTH } from '../theme';
import { addHomeButton } from '../ui/homeButton';
import { addMuteButton } from '../ui/muteButton';
import { DINO_ATTACKS, ENERGY, SUPER } from './level';
import type { Maze, Spot } from './Maze';
import { quest, saveQuest, type Weapon } from './progress';

const CELL = 11;

// Energy and sausages at the top, your dinos at the bottom, the map at the right
export class QuestHud {
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly count: Phaser.GameObjects.Text;
  private readonly bone: Phaser.GameObjects.Image;
  // Already yours, but still on their way to the counter
  flying = 0;
  private readonly message: Phaser.GameObjects.Text;
  // Below the faces, so nobody's jokes and grimaces are covered
  private readonly plate: Phaser.GameObjects.Graphics;
  private readonly map: Phaser.GameObjects.Graphics;
  private readonly arrow: Phaser.GameObjects.Graphics;
  private readonly power: Phaser.GameObjects.Container;
  private readonly powerRing: Phaser.GameObjects.Graphics;
  // Changes between the eyes of the dino and the view from beside it
  private readonly eye: Phaser.GameObjects.Container;
  private slots: Phaser.GameObjects.Container[] = [];

  constructor(private readonly scene: Phaser.Scene, private readonly onWeapon: () => void, onPower: () => void, onView: () => void) {
    addMuteButton(scene);
    addHomeButton(scene, 'questMap');
    const heart = scene.add.graphics({ x: 75, y: 75 }).setScale(1.15).setDepth(20);
    drawHeart(heart);
    this.bar = scene.add.graphics().setDepth(20);
    scene.add.image(75, 170, 'sausage-defeated').setScale(0.22).setDepth(20);
    this.count = this.text(130, 165, 56).setOrigin(0, 0.5);
    this.bone = scene.add.image(330, 165, 'item-r').setScale(0.8).setDepth(20).setVisible(false);
    this.message = this.text(WIDTH / 2, 790, 46).setOrigin(0.5, 1).setAlign('center').setWordWrapWidth(1240);
    this.message.setDepth(22);
    this.plate = scene.add.graphics().setDepth(21);
    this.map = scene.add.graphics({ x: WIDTH - 35 - 24 * CELL, y: 165 }).setDepth(20);
    this.arrow = scene.add.graphics({ x: WIDTH / 2, y: 110 }).setDepth(20);
    this.arrow.fillStyle(COLORS.ink).fillTriangle(-34, -46, -34, 46, 54, 0);
    this.arrow.fillStyle(COLORS.mustard).fillTriangle(-23, -28, -23, 28, 32, 0);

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
      .container(95, 690, [star, this.powerRing])
      .setDepth(11)
      .setSize(140, 140)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', onPower);
    const eye = scene.add.graphics();
    eye.fillStyle(0xffffff).fillCircle(0, 0, 52).lineStyle(5, COLORS.ink).strokeCircle(0, 0, 52);
    eye.lineStyle(7, COLORS.ink).strokeEllipse(0, 0, 70, 42).fillStyle(COLORS.ink).fillCircle(0, 0, 14);
    this.eye = scene.add.container(95, 545, [eye]).setDepth(11).setSize(110, 110).setInteractive({ useHandCursor: true }).on('pointerdown', onView);
    this.showWeapons();
  }

  get chosenSlot(): Phaser.GameObjects.Container {
    return this.slots[this.weapons.indexOf(quest.weapon)];
  }

  get weapons(): Weapon[] {
    return ['axe', ...quest.dinos];
  }

  choose(weapon: Weapon | undefined): void {
    if (!weapon) return;
    quest.weapon = weapon;
    saveQuest();
    this.showWeapons();
    this.onWeapon();
    const name = weapon === 'axe' ? t().quest.axe : `${t().dinos[weapon].name}: ${t().quest.attacks[DINO_ATTACKS[weapon].kind]}`;
    this.say(name);
  }

  next(): void {
    this.choose(this.weapons[(this.weapons.indexOf(quest.weapon) + 1) % this.weapons.length]);
  }

  showWeapons(): void {
    this.eye.setVisible(quest.weapon !== 'axe');
    for (const slot of this.slots) slot.destroy();
    this.slots = this.weapons.map((weapon, i) => {
      const chosen = weapon === quest.weapon;
      const half = chosen ? 72 : 62;
      const box = this.scene.add.graphics();
      box.fillStyle(0xffffff).fillRoundedRect(-half, -half, half * 2, half * 2, 20);
      box.lineStyle(chosen ? 12 : 4, COLORS.ink).strokeRoundedRect(-half, -half, half * 2, half * 2, 20);
      let icon: Phaser.GameObjects.Graphics | Phaser.GameObjects.Container;
      if (weapon === 'axe') {
        icon = this.scene.add.graphics({ x: -6, y: -12 }).setScale(0.2).setAngle(-31);
        drawAxe(icon, 270, 22);
      } else icon = dinoIcon(this.scene, weapon).setScale(0.25);
      return this.scene.add
        .container(95 + i * 150, HEIGHT - 90, [box, icon])
        .setDepth(11)
        .setSize(130, 130)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.choose(weapon));
    });
  }

  say(text: string): void {
    this.scene.tweens.killTweensOf([this.message, this.plate]);
    this.message.setText(text).setAlpha(1);
    const { x, y, width, height } = this.message.getBounds();
    this.plate.clear().setAlpha(1);
    this.plate.fillStyle(0xffffff, 0.9).fillRoundedRect(x - 34, y - 14, width + 68, height + 28, 34);
    this.plate.lineStyle(6, COLORS.ink).strokeRoundedRect(x - 34, y - 14, width + 68, height + 28, 34);
    this.scene.tweens.add({ targets: [this.message, this.plate], alpha: 0, delay: Math.max(2800, text.length * 55), duration: 600 });
  }

  refresh(energy: number, charge: number, hasBone: boolean): void {
    const share = energy / ENERGY.full;
    this.bar.clear().fillStyle(0xffffff).fillRoundedRect(125, 50, 400, 50, 16);
    if (share > 0) this.bar.fillStyle(share > 0.3 ? COLORS.grass : COLORS.hp).fillRoundedRect(125, 50, Math.max(32, 400 * share), 50, 16);
    this.bar.lineStyle(6, COLORS.ink).strokeRoundedRect(125, 50, 400, 50, 16);
    this.count.setText(String(Math.max(0, quest.sausages - this.flying)));
    this.bone.setVisible(hasBone);
    const loaded = Math.min(1, charge / SUPER.hits);
    this.power.setAlpha(loaded === 1 ? 1 : 0.6);
    this.powerRing.clear();
    if (loaded === 0) return;
    this.powerRing.lineStyle(12, COLORS.dinoTab).beginPath();
    this.powerRing.arc(0, 0, 66, -Math.PI / 2, -Math.PI / 2 + loaded * Math.PI * 2);
    this.powerRing.strokePath();
  }

  bump(): void {
    this.scene.tweens.add({ targets: this.count, scale: { from: 1.5, to: 1 }, duration: 250 });
  }

  // `turn` is the angle to the goal, 0 means straight ahead
  point(turn: number | undefined): void {
    this.arrow.setVisible(turn !== undefined);
    if (turn !== undefined) this.arrow.setRotation(turn - Math.PI / 2);
  }

  // Only what you have already seen
  drawMap(maze: Maze, you: Spot, heading: number, marks: (Spot & { color: number })[]): void {
    this.map.clear().fillStyle(0xffffff, 0.75).fillRoundedRect(-8, -8, maze.width * CELL + 16, maze.height * CELL + 16, 10);
    for (const key of maze.seen) {
      const [x, y] = [key % maze.width, Math.floor(key / maze.width)];
      const wall = maze.isWall(x, y) && maze.openness(x, y) < 0.7;
      const color = wall ? { D: 0xa8672a, R: COLORS.hp, X: 0x7d8590 }[maze.at(x, y)] ?? 0x7dbb6d : 0xf3e3b6;
      this.map.fillStyle(color).fillRect(x * CELL, y * CELL, CELL, CELL);
    }
    for (const { x, y, color } of marks) {
      if (maze.seen.has(maze.key(x, y))) this.map.fillStyle(color).fillCircle(x * CELL, y * CELL, 5);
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
