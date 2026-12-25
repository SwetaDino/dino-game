import * as Phaser from 'phaser';
import { drawAxe } from '../draw';
import { DinoFigure } from '../objects/dinoRigs';
import { state, type DinoId, type Slot } from '../state';
import { COLORS, FONT } from '../theme';
import { addHomeButton } from './homeButton';
import { addMuteButton } from './muteButton';
import { addFieldTabs, addSlotBox, AXE_SLOT, DINO_SLOT, frameSlot, miniSausage, SAUSAGE_SLOT, type Field, type Tabs } from './panels';

// Field buttons at the top left, inventory at the bottom right
export class Hud {
  // Sausages that are already saved but still flying to the inventory
  flying = 0;
  homeButton!: Phaser.GameObjects.Container;

  readonly sausageSlot = SAUSAGE_SLOT;
  // Called when you tap the dino that is already chosen
  onDinoAgain?: () => void;
  private readonly slots = {} as Record<Slot, Phaser.GameObjects.Container>;
  private readonly selection: Phaser.GameObjects.Graphics;
  private readonly count: Phaser.GameObjects.Text;
  private readonly tabs: Tabs;

  constructor(private readonly scene: Phaser.Scene, private readonly active: Field, onField: (field: Field) => void) {
    this.tabs = addFieldTabs(scene, active, onField);

    addMuteButton(scene);
    this.homeButton = addHomeButton(scene, 'questMap');

    const axe = scene.add.graphics({ x: -8, y: -14 }).setScale(0.23).setAngle(-31);
    drawAxe(axe, 270, 22);
    this.addSlot('sausage', this.sausageSlot, miniSausage(scene, 0.33));
    this.addSlot('axe', AXE_SLOT, axe);
    if (this.fighting) {
      this.addSlot('dino', DINO_SLOT, new DinoFigure(scene, state.companion!).setScale(0.3));
      if (state.tamed.length > 1) this.addChangeSign();
    }
    this.selection = scene.add.graphics().setDepth(12);
    this.count = scene.add
      .text(this.sausageSlot.x + 62, this.sausageSlot.y + 66, '', {
        fontFamily: FONT, fontSize: '48px', color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 8,
      })
      .setOrigin(1, 1)
      .setDepth(13);
    this.refresh();
  }

  get chosenSlot(): Phaser.GameObjects.Container {
    return this.slots[state.slot] ?? this.slots.axe;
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
    frameSlot(this.selection, { axe: AXE_SLOT, sausage: this.sausageSlot, dino: DINO_SLOT }[state.slot]);
  }

  // In a fight between the axe and the dino, otherwise between the axe and the sausages
  nextSlot(): void {
    const other = this.fighting ? 'dino' : 'sausage';
    state.slot = state.slot === 'axe' ? other : 'axe';
    this.refresh();
  }

  bumpCount(): void {
    this.scene.tweens.add({ targets: this.count, scale: { from: 1.6, to: 1 }, duration: 250 });
  }

  pulseTab(field: Field): void {
    this.scene.tweens.add({ targets: this.tabs[field], scale: 1.15, duration: 350, yoyo: true, repeat: 5 });
  }

  // The next dino takes the place in the inventory
  showDino(id: DinoId): void {
    const icon = this.slots.dino.list[1] as Phaser.GameObjects.Container;
    icon.destroy();
    this.slots.dino.addAt(new DinoFigure(this.scene, id).setScale(0.3), 1);
  }

  private addSlot(slot: Slot, at: { x: number; y: number }, icon: Phaser.GameObjects.GameObject): void {
    this.slots[slot] = addSlotBox(this.scene, at, icon, () => {
      if (slot === 'dino' && state.slot === 'dino') this.onDinoAgain?.();
      state.slot = slot;
      this.refresh();
    });
  }

  // Two arrows in a circle: tap again for the next dino
  private addChangeSign(): void {
    const g = this.scene.add.graphics({ x: 58, y: -58 });
    g.fillStyle(0xffffff).fillCircle(0, 0, 28).lineStyle(4, COLORS.ink).strokeCircle(0, 0, 28);
    for (const start of [0.3, 0.3 + Math.PI]) {
      const end = start + 2.1;
      g.lineStyle(6, COLORS.dinoTab).beginPath().arc(0, 0, 14, start, end).strokePath();
      const tip = (angle: number, r: number): [number, number] => [Math.cos(angle) * r, Math.sin(angle) * r];
      g.fillStyle(COLORS.dinoTab).fillTriangle(...tip(end, 5), ...tip(end, 23), ...tip(end + 0.75, 15));
    }
    this.slots.dino.add(g);
  }
}
