import * as Phaser from 'phaser';
import { BOSS, DINOS } from '../config';
import { drawKnightBody, drawSausageBody, drawSausageFace } from '../draw';
import { state, type DinoId } from '../state';
import { COLORS, FONT, HEIGHT, WIDTH } from '../theme';
import { dinoPortrait, portraitColor, portraitHat } from './dinoPortraits';

// The parts of the panels that look the same everywhere: mini-games at the top left,
// your dinos at the bottom left and the inventory at the bottom right

export type Field = 'battle' | 'boss' | 'island';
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
  if (field === 'boss' && state.tamed.length < BOSS.dinosNeeded) {
    refuse();
    return;
  }
  const [key, data] = field === 'island' ? ['island', {}] : ['battle', { boss: field === 'boss' }];
  // A level is not lost, it waits for you
  if (scene.scene.key === 'quest') scene.scene.launch(key, data).sleep();
  else scene.scene.start(key, data);
}

export function addFieldTabs(scene: Phaser.Scene, active: Field | undefined, onField: (field: Field) => void): Tabs {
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
    boss: tab('boss', 280, COLORS.hpSoft, boss),
    island: tab('island', 450, 0x8fd0ea, map),
  };
  if (state.tamed.length < BOSS.dinosNeeded) tabs.boss.setAlpha(0.35);
  return tabs;
}

export function addSlotBox(scene: Phaser.Scene, at: { x: number; y: number }, icon: Phaser.GameObjects.GameObject, onTap: () => void): Phaser.GameObjects.Container {
  const box = scene.add.graphics();
  box.fillStyle(0xffffff).fillRoundedRect(-SLOT_SIZE / 2, -SLOT_SIZE / 2, SLOT_SIZE, SLOT_SIZE, 22);
  box.lineStyle(6, COLORS.ink).strokeRoundedRect(-SLOT_SIZE / 2, -SLOT_SIZE / 2, SLOT_SIZE, SLOT_SIZE, 22);
  return scene.add
    .container(at.x, at.y, [box, icon])
    .setDepth(11)
    .setSize(SLOT_SIZE, SLOT_SIZE)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', onTap);
}

// Lies directly on the edge of the slot
const FRAME = { grow: 5, width: 14 };

export function frameSlot(g: Phaser.GameObjects.Graphics, { x, y }: { x: number; y: number }): void {
  const size = SLOT_SIZE + FRAME.grow * 2;
  g.lineStyle(FRAME.width, COLORS.ink).strokeRoundedRect(x - size / 2, y - size / 2, size, size, 26);
}

// A little star with the damage that a dino does with one hit. Has the same size under every button.
function damageLabel(scene: Phaser.Scene, id: DinoId, scale: number, chosen: boolean): Phaser.GameObjects.Container {
  const text = scene.add
    .text(0, 0, `${DINOS[id].damage}`, { fontFamily: FONT, fontSize: chosen ? '38px' : '33px', color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 8 })
    .setOrigin(0, 0.5);
  const star = scene.add.graphics();
  for (const [size, color] of [[21, 0xffffff], [17, COLORS.ink], [12, COLORS.hp]]) {
    star.fillStyle(color).fillPoints(Array.from({ length: 16 }, (_, i) => new Phaser.Math.Vector2(0, i % 2 ? -size * 0.6 : -size).rotate((i * Math.PI) / 8)), true);
  }
  const left = -(text.width + 26) / 2;
  star.x = left + 13;
  text.x = left + 26;
  return scene.add.container(0, (LABEL_Y - DINO_ROW_Y) / scale, [star, text]).setScale(1 / scale);
}

const DINO_ROW_Y = HEIGHT - 134;
const LABEL_Y = HEIGHT - 24;

// One button per tamed dino, the chosen one is bigger and has a thick frame
export function addDinoSlots(scene: Phaser.Scene, chosen: DinoId | undefined | null, onTap: (id: DinoId) => void): Phaser.GameObjects.Container[] {
  // Many dinos stand closer together, so more of the paws stays free
  const [small, big, step] = state.tamed.length > 4 ? [0.78, 0.95, 137] : [0.86, 1.04, 158];
  const at = state.tamed.findIndex((id) => id === chosen);
  // The big one pushes its neighbors aside
  const push = ((big - small) * SLOT_SIZE) / 2 + 4;
  return state.tamed.map((id, i) => {
    const half = SLOT_SIZE / 2;
    const aside = at < 0 || i < at ? 0 : i === at ? push : push * 2;
    const box = scene.add.graphics().fillStyle(portraitColor(id)).fillRoundedRect(-half, -half, SLOT_SIZE, SLOT_SIZE, 22);
    const edge = scene.add.graphics();
    if (id === chosen) frameSlot(edge, { x: 0, y: 0 });
    else edge.lineStyle(6, COLORS.ink).strokeRoundedRect(-half, -half, SLOT_SIZE, SLOT_SIZE, 22);
    return scene.add
      .container(40 + half * small + i * step + aside, DINO_ROW_Y, [box, dinoPortrait(scene, id), edge, ...portraitHat(scene, id), damageLabel(scene, id, id === chosen ? big : small, id === chosen)])
      .setScale(id === chosen ? big : small)
      .setDepth(11)
      .setScrollFactor(0)
      .setSize(SLOT_SIZE, SLOT_SIZE)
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
