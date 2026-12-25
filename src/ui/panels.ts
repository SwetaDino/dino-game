import * as Phaser from 'phaser';
import { BOSS } from '../config';
import { drawDinoHead, drawKnightBody, drawSausageBody, drawSausageFace } from '../draw';
import { dinoIcon } from '../objects/Dino';
import { state, type DinoId } from '../state';
import { COLORS, HEIGHT, WIDTH } from '../theme';

// The parts of the panels that look the same everywhere: mini-games at the top left,
// your dinos at the bottom left and the inventory at the bottom right

export type Field = 'battle' | 'jungle' | 'boss' | 'island';
export type Tabs = Record<Field, Phaser.GameObjects.Container>;

const SLOT_SIZE = 150;
export const SAUSAGE_SLOT = { x: WIDTH - 290, y: HEIGHT - 110 };
export const AXE_SLOT = { x: WIDTH - 115, y: HEIGHT - 110 };
export const DINO_SLOT = { x: WIDTH - 465, y: HEIGHT - 110 };

export function miniSausage(scene: Phaser.Scene, scale: number): Phaser.GameObjects.Container {
  const outline = scene.add.graphics();
  drawSausageBody(outline);
  const face = scene.add.graphics();
  drawSausageFace(face, 'angry');
  return scene.add.container(0, 0, [outline, face]).setScale(scale);
}

// `refuse` is called when the boss does not let you in yet
export function openField(scene: Phaser.Scene, field: Field, refuse: () => void): void {
  if (field === 'boss' && state.tamed.length < BOSS.dinosNeeded) refuse();
  else if (field === 'island' || field === 'jungle') scene.scene.start(field);
  else scene.scene.start('battle', { boss: field === 'boss' });
}

export function addFieldTabs(scene: Phaser.Scene, active: Field | undefined, onField: (field: Field) => void): Tabs {
  const dino = scene.add.graphics();
  drawDinoHead(dino);
  const knight = scene.add.graphics();
  drawKnightBody(knight);
  const knightFace = scene.add.graphics({ y: 22 });
  drawSausageFace(knightFace, 'angry');
  const boss = scene.add.container(-6, 6, [knight, knightFace]).setScale(0.27);
  const map = scene.add.graphics();
  map.fillStyle(0xf6e6b8).fillEllipse(0, 14, 104, 66);
  map.fillStyle(COLORS.grass).fillEllipse(0, 12, 84, 48);
  map.fillStyle(COLORS.bunLine).fillRect(-5, -28, 10, 40);
  map.fillStyle(COLORS.dino).fillCircle(-16, -28, 17).fillCircle(16, -28, 17).fillCircle(0, -41, 17);

  const tab = (field: Field, x: number, color: number, icon: Phaser.GameObjects.GameObject): Phaser.GameObjects.Container => {
    const box = scene.add.graphics();
    if (field === active) box.fillStyle(0xffffff).fillRoundedRect(-75, -75, 150, 150, 28);
    box.fillStyle(color).fillRoundedRect(-62, -62, 124, 124, 22);
    if (field === active) box.lineStyle(7, COLORS.ink).strokeRoundedRect(-75, -75, 150, 150, 28);
    return scene.add
      .container(x, 110, [box, icon])
      .setDepth(10)
      .setSize(150, 150)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => onField(field));
  };
  const tabs = {
    battle: tab('battle', 110, COLORS.battleTab, miniSausage(scene, 0.33)),
    jungle: tab('jungle', 280, COLORS.dinoTab, dino),
    boss: tab('boss', 450, COLORS.hpSoft, boss),
    island: tab('island', 620, 0x8fd0ea, map),
  };
  if (state.tamed.length < BOSS.dinosNeeded) tabs.boss.setAlpha(0.35);
  return tabs;
}

export function addSlotBox(scene: Phaser.Scene, at: { x: number; y: number }, icon: Phaser.GameObjects.GameObject, onTap: () => void): Phaser.GameObjects.Container {
  const box = scene.add.graphics();
  box.fillStyle(0xffffff).fillRoundedRect(-SLOT_SIZE / 2, -SLOT_SIZE / 2, SLOT_SIZE, SLOT_SIZE, 22);
  box.lineStyle(4, COLORS.ink).strokeRoundedRect(-SLOT_SIZE / 2, -SLOT_SIZE / 2, SLOT_SIZE, SLOT_SIZE, 22);
  return scene.add
    .container(at.x, at.y, [box, icon])
    .setDepth(11)
    .setSize(SLOT_SIZE, SLOT_SIZE)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', onTap);
}

export function frameSlot(g: Phaser.GameObjects.Graphics, { x, y }: { x: number; y: number }): void {
  const size = SLOT_SIZE + 16;
  g.lineStyle(12, COLORS.ink).strokeRoundedRect(x - size / 2, y - size / 2, size, size, 26);
}

// One button per tamed dino, the chosen one has a frame
export function addDinoSlots(scene: Phaser.Scene, chosen: DinoId | undefined | null, onTap: (id: DinoId) => void): Phaser.GameObjects.Container[] {
  return state.tamed.map((id, i) => {
    const box = scene.add.graphics();
    box.fillStyle(0xffffff).fillRoundedRect(-75, -75, 150, 150, 22);
    const half = id === chosen ? 83 : 75;
    box.lineStyle(id === chosen ? 12 : 4, COLORS.ink).strokeRoundedRect(-half, -half, half * 2, half * 2, 24);
    return scene.add
      .container(115 + i * 175, HEIGHT - 110, [box, dinoIcon(scene, id)])
      .setDepth(11)
      .setScrollFactor(0)
      .setSize(150, 150)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => onTap(id));
  });
}

// Changes between the eyes of the dino and the view from beside it
export function addEyeButton(scene: Phaser.Scene, onTap: () => void): Phaser.GameObjects.Container {
  const eye = scene.add.graphics();
  eye.fillStyle(0xffffff).fillCircle(0, 0, 52).lineStyle(5, COLORS.ink).strokeCircle(0, 0, 52);
  eye.lineStyle(7, COLORS.ink).strokeEllipse(0, 0, 70, 42).fillStyle(COLORS.ink).fillCircle(0, 0, 14);
  return scene.add.container(95, 545, [eye]).setDepth(11).setSize(110, 110).setInteractive({ useHandCursor: true }).on('pointerdown', onTap);
}
