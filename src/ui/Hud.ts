import * as Phaser from 'phaser';
import { BOSS } from '../config';
import { drawAxe, drawDinoHead, drawKnightBody, drawSausageBody, drawSausageFace } from '../draw';
import { DinoFigure } from '../objects/dinoRigs';
import { isMuted, setMuted } from '../sound';
import { state, type Slot } from '../state';
import { COLORS, FONT, HEIGHT, WIDTH } from '../theme';

export type Field = 'battle' | 'jungle' | 'boss' | 'island';

const SLOT_SIZE = 150;

// Field buttons at the top left, inventory at the bottom right
export class Hud {
  // Sausages that are already saved but still flying to the inventory
  flying = 0;

  readonly sausageSlot = { x: WIDTH - 290, y: HEIGHT - 110 };
  private readonly axeSlot = { x: WIDTH - 115, y: HEIGHT - 110 };
  private readonly dinoSlot = { x: WIDTH - 465, y: HEIGHT - 110 };
  private readonly selection: Phaser.GameObjects.Graphics;
  private readonly count: Phaser.GameObjects.Text;
  private readonly tabs: Record<Field, Phaser.GameObjects.Container>;

  constructor(private readonly scene: Phaser.Scene, private readonly active: Field, onField: (field: Field) => void) {
    const battleTab = this.addTab(110, COLORS.battleTab, active === 'battle', this.miniSausage(0.33), () => onField('battle'));
    const dino = scene.add.graphics();
    drawDinoHead(dino);
    const dinoTab = this.addTab(280, COLORS.dinoTab, active === 'jungle', dino, () => onField('jungle'));

    const knight = scene.add.graphics();
    drawKnightBody(knight);
    const knightFace = scene.add.graphics({ y: 22 });
    drawSausageFace(knightFace, 'angry');
    const boss = scene.add.container(-6, 6, [knight, knightFace]).setScale(0.27);
    const bossTab = this.addTab(450, COLORS.hpSoft, active === 'boss', boss, () => onField('boss'));
    if (state.tamed.length < BOSS.dinosNeeded) bossTab.setAlpha(0.35);
    const map = scene.add.graphics();
    map.fillStyle(0xf6e6b8).fillEllipse(0, 14, 104, 66);
    map.fillStyle(COLORS.grass).fillEllipse(0, 12, 84, 48);
    map.fillStyle(COLORS.bunLine).fillRect(-5, -28, 10, 40);
    map.fillStyle(COLORS.dino).fillCircle(-16, -28, 17).fillCircle(16, -28, 17).fillCircle(0, -41, 17);
    const islandTab = this.addTab(620, 0x8fd0ea, active === 'island', map, () => onField('island'));
    this.tabs = { battle: battleTab, jungle: dinoTab, boss: bossTab, island: islandTab };

    this.addMuteButton();
    this.addHomeButton();

    const axe = scene.add.graphics({ x: -8, y: -14 }).setScale(0.23).setAngle(-31);
    drawAxe(axe, 270, 22);
    this.addSlot('sausage', this.sausageSlot, this.miniSausage(0.33));
    this.addSlot('axe', this.axeSlot, axe);
    if (this.fighting) this.addSlot('dino', this.dinoSlot, new DinoFigure(scene, state.companion!).setScale(0.3));
    this.selection = scene.add.graphics().setDepth(12);
    this.count = scene.add
      .text(this.sausageSlot.x + 62, this.sausageSlot.y + 66, '', {
        fontFamily: FONT, fontSize: '48px', color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 8,
      })
      .setOrigin(1, 1)
      .setDepth(13);
    this.refresh();
  }

  get shownCount(): number {
    return state.sausages - this.flying;
  }

  // Only in a fight you choose between the axe and your dino
  private get fighting(): boolean {
    return state.companion !== null && (this.active === 'battle' || this.active === 'boss');
  }

  refresh(): void {
    this.count.setText(String(this.shownCount));
    this.selection.clear();
    if (state.slot === 'dino' && !this.fighting) return;
    const { x, y } = { axe: this.axeSlot, sausage: this.sausageSlot, dino: this.dinoSlot }[state.slot];
    const size = SLOT_SIZE + 16;
    this.selection.lineStyle(12, COLORS.ink).strokeRoundedRect(x - size / 2, y - size / 2, size, size, 26);
  }

  bumpCount(): void {
    this.scene.tweens.add({ targets: this.count, scale: { from: 1.6, to: 1 }, duration: 250 });
  }

  pulseTab(field: Field): void {
    this.scene.tweens.add({ targets: this.tabs[field], scale: 1.15, duration: 350, yoyo: true, repeat: 5 });
  }

  private addMuteButton(): void {
    const icon = this.scene.add.graphics();
    const draw = (): void => {
      icon.clear();
      icon.fillStyle(0xffffff).fillRoundedRect(-50, -50, 100, 100, 20);
      icon.lineStyle(4, COLORS.ink).strokeRoundedRect(-50, -50, 100, 100, 20);
      icon.fillStyle(COLORS.ink).fillRect(-32, -12, 16, 24).fillTriangle(-24, 0, 2, -28, 2, 28);
      if (isMuted()) {
        icon.lineStyle(8, COLORS.hp).lineBetween(12, -14, 36, 14).lineBetween(36, -14, 12, 14);
        return;
      }
      for (const radius of [16, 32]) {
        icon.lineStyle(6, COLORS.ink).beginPath();
        icon.arc(4, 0, radius, -0.8, 0.8);
        icon.strokePath();
      }
    };
    draw();
    this.scene.add
      .container(WIDTH - 85, 85, [icon])
      .setDepth(21)
      .setSize(110, 110)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        setMuted(!isMuted());
        draw();
      });
  }

  // Back to the title screen, where the story and the controls are explained too
  private addHomeButton(): void {
    const box = this.scene.add.graphics();
    box.fillStyle(0xffffff).fillRoundedRect(-50, -50, 100, 100, 20).lineStyle(4, COLORS.ink).strokeRoundedRect(-50, -50, 100, 100, 20);
    const house = this.scene.add.graphics();
    house.fillStyle(COLORS.ink).fillTriangle(-38, 0, 38, 0, 0, -36).fillRect(-26, -2, 52, 36);
    house.fillStyle(0xffffff).fillRect(-8, 10, 16, 24);
    this.scene.add
      .container(WIDTH - 205, 85, [box, house])
      .setDepth(21)
      .setSize(110, 110)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.scene.start('intro'));
  }

  private miniSausage(scale: number): Phaser.GameObjects.Container {
    const outline = this.scene.add.graphics();
    drawSausageBody(outline);
    const face = this.scene.add.graphics();
    drawSausageFace(face, 'angry');
    return this.scene.add.container(0, 0, [outline, face]).setScale(scale);
  }

  private addTab(
    x: number, color: number, active: boolean, icon: Phaser.GameObjects.GameObject, onTap: () => void,
  ): Phaser.GameObjects.Container {
    const box = this.scene.add.graphics();
    if (active) box.fillStyle(0xffffff).fillRoundedRect(-75, -75, 150, 150, 28);
    box.fillStyle(color).fillRoundedRect(-62, -62, 124, 124, 22);
    if (active) box.lineStyle(7, COLORS.ink).strokeRoundedRect(-75, -75, 150, 150, 28);
    return this.scene.add
      .container(x, 110, [box, icon])
      .setDepth(10)
      .setSize(150, 150)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', onTap);
  }

  private addSlot(slot: Slot, at: { x: number; y: number }, icon: Phaser.GameObjects.GameObject): void {
    const box = this.scene.add.graphics();
    box.fillStyle(0xffffff).fillRoundedRect(-SLOT_SIZE / 2, -SLOT_SIZE / 2, SLOT_SIZE, SLOT_SIZE, 22);
    box.lineStyle(4, COLORS.ink).strokeRoundedRect(-SLOT_SIZE / 2, -SLOT_SIZE / 2, SLOT_SIZE, SLOT_SIZE, 22);
    this.scene.add
      .container(at.x, at.y, [box, icon])
      .setDepth(11)
      .setSize(SLOT_SIZE, SLOT_SIZE)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        state.slot = slot;
        this.refresh();
      });
  }
}
