import * as Phaser from 'phaser';
import { TouchPad } from './TouchPad';
import { dinoSnapshot } from '../objects/dinoRigs';
import { quest, saveQuest } from '../quest/progress';
import { t } from '../texts';
import { DINOS } from '../config';
import { drawSausageBody, drawSausageFace } from '../draw';
import { state, type DinoId } from '../state';
import { COLORS, FONT, HEIGHT, WIDTH } from '../theme';
import { dinoPortrait, portraitColor, portraitHat } from './dinoPortraits';

// The parts of the panels that look the same everywhere: mini-games at the top left,
// your dinos at the bottom left and the inventory at the bottom right

export type Field = 'battle' | 'boss' | 'island' | 'dance';
export type MiniGame = Exclude<Field, 'boss'>;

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

export function openField(scene: Phaser.Scene, field: MiniGame): void {
  // A level is not lost, it waits for you
  if (scene.scene.key === 'quest') scene.scene.launch(field, {}).sleep();
  else scene.scene.start(field, {});
}

export function addFieldTabs(scene: Phaser.Scene, active: Field | undefined, onField: (field: MiniGame) => void): void {
  const map = scene.add.graphics();
  map.fillStyle(0xf6e6b8).fillEllipse(0, 14, 104, 66);
  map.fillStyle(COLORS.grass).fillEllipse(0, 12, 84, 48);
  map.fillStyle(COLORS.bunLine).fillRect(-5, -28, 10, 40);
  map.fillStyle(COLORS.dino).fillCircle(-16, -28, 17).fillCircle(16, -28, 17).fillCircle(0, -41, 17);

  const notes = scene.add.graphics();
  notes.fillStyle(COLORS.ink).fillEllipse(-32, 32, 40, 30).fillEllipse(24, 20, 40, 30);
  notes.fillRect(-24, -33, 12, 65).fillRect(32, -45, 12, 65);
  notes.lineStyle(17, COLORS.ink).lineBetween(-24, -30, 44, -44);

  const tab = (field: MiniGame, x: number, color: number, icon: Phaser.GameObjects.GameObject): Phaser.GameObjects.Container => {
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
  tab('battle', 110, COLORS.battleTab, miniSausage(scene, 0.33));
  tab('island', 280, 0x8fd0ea, map);
  tab('dance', 450, 0xdaa6ff, notes);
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

// A little star with the damage that a dino does with one hit, in the lower corner of its picture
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
  // Ends at the right edge of the picture
  return scene.add.container(SLOT_SIZE / 2 - 9 + left / scale, SLOT_SIZE / 2 - 25, [star, text]).setScale(1 / scale);
}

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
      .container(40 + half * small + i * step + aside, HEIGHT - 110, [box, dinoPortrait(scene, id), edge, ...portraitHat(scene, id), damageLabel(scene, id, id === chosen ? big : small, id === chosen)])
      .setScale(id === chosen ? big : small)
      .setDepth(11)
      .setSize(SLOT_SIZE, SLOT_SIZE)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => onTap(id));
  });
}

export type ViewControl = 'eye' | 'style';

export function toggleView(control: ViewControl): string {
  if (control === 'eye') quest.ownEyes = !quest.ownEyes;
  else quest.flatDinos = !quest.flatDinos;
  saveQuest();
  if (control === 'eye' && quest.ownEyes) return t().quest.ownEyes;
  return quest.flatDinos || !dinoSnapshot ? t().quest.classic : t().quest.beside;
}

// Two independent controls. Keep both at scene level for TV remote navigation.
export function addViewButtons(scene: Phaser.Scene, change: (control: ViewControl) => void, layout: 'game' | 'quest' | 'island' | 'house' = 'game') {
  const top = (layout === 'quest' || layout === 'island') && TouchPad.supported(scene);
  const buttons: Phaser.GameObjects.Container[] = [];
  const painters: (() => void)[] = [];
  const refresh = () => painters.forEach(paint => paint());
  function button(control: ViewControl, x: number, y: number, parts: Phaser.GameObjects.GameObject[]) {
    buttons.push(scene.add.container(x, y, parts).setSize(112, layout === 'house' ? 66 : 110).setDepth(11)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => { change(control); refresh(); }));
  }
  if (layout === 'game' || layout === 'quest') {
    const eye = scene.add.graphics();
    painters.push(() => {
      eye.clear().fillStyle(quest.ownEyes ? COLORS.mustard : 0xffffff).fillCircle(0, 0, 52)
        .lineStyle(5, COLORS.ink).strokeCircle(0, 0, 52);
      eye.lineStyle(7, COLORS.ink).strokeEllipse(0, 0, 70, 42).fillStyle(COLORS.ink).fillCircle(0, 0, 14);
    });
    button('eye', top ? WIDTH - 455 : 95, top ? 85 : 545, [eye]);
  }
  if (dinoSnapshot || layout === 'house') {
    const h = layout === 'house' ? 64 : 94;
    const badge = scene.add.graphics();
    const label = scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: layout === 'house' ? 34 : 43, fontStyle: 'bold', color: '#282828' }).setOrigin(0.5);
    painters.push(() => {
      badge.clear().fillStyle(quest.flatDinos ? 0xffffff : 0xace3ff).fillRoundedRect(-56, -h / 2, 112, h, 22)
        .lineStyle(5, COLORS.ink).strokeRoundedRect(-56, -h / 2, 112, h, 22);
      label.setText(quest.flatDinos ? '2D' : '3D');
    });
    if (layout === 'house') button('style', 585, 47, [badge, label]);
    else if (top) button('style', WIDTH - 330, 85, [badge, label]);
    else button('style', 95, layout === 'island' ? 545 : 417, [badge, label]);
  }
  refresh();
  return { refresh, setVisible: (visible: boolean) => buttons.forEach(b => b.setVisible(visible)) };
}
