import * as Phaser from 'phaser';
import { BOSS } from '../config';
import { drawSausageBody, drawSausageFace } from '../draw';
import { playMusic } from '../music';
import { dinoIcon } from '../objects/Dino';
import { save, state, type DinoId } from '../state';
import { COLORS, FONT, HEIGHT, WIDTH } from '../theme';
import { Hud, type Field } from '../ui/Hud';
import { t } from '../texts';

export const groundAt = (x: number): number => 850 - x * 0.04;

// Everything both play fields have in common
export abstract class FieldScene extends Phaser.Scene {
  protected hud!: Hud;
  // With a remote: true while you choose among the buttons at the top and bottom
  menuOpen = false;
  private dinoSlots: Phaser.GameObjects.Container[] = [];
  private chooseDino: (id: DinoId) => void = () => {};
  private canChooseDino: () => boolean = () => true;
  private message!: Phaser.GameObjects.Text;

  protected addInterface(active: Field): void {
    this.menuOpen = false;
    playMusic(active === 'island' ? 'jungle' : active);
    const before = new Set(this.children.list);
    this.message = this.add
      .text(1175, 110, '', {
        fontFamily: FONT, fontSize: '52px', color: '#2b2b2b', align: 'center', wordWrap: { width: 920 }, stroke: '#ffffff', strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.hud = new Hud(this, active, (field) => {
      if (field === active) return;
      if (field === 'boss' && state.tamed.length < BOSS.dinosNeeded) {
        this.say(t().bossNotYet);
        return;
      }
      if (field === 'island' || field === 'jungle') this.scene.start(field);
      else this.scene.start('battle', { boss: field === 'boss' });
    });
    // The interface stays on the screen while the island moves
    for (const child of this.children.list) {
      if (!before.has(child)) (child as Phaser.GameObjects.Container).setScrollFactor(0);
    }
  }

  remoteMenu(open: boolean): void {
    if (open && !this.menuOpen) this.say(t().menuHint);
    this.menuOpen = open;
  }

  remoteMenuDefault(): Phaser.GameObjects.Container | undefined {
    return this.hud.chosenSlot;
  }

  // First out of the menu, then out of the field
  remoteBack(): boolean {
    if (this.menuOpen) this.menuOpen = false;
    else this.leaveField();
    return true;
  }

  protected leaveField(): void {
    this.scene.start('island');
  }

  // The next thing in the inventory
  remoteSwitch(): void {
    this.hud.nextSlot();
  }

  protected say(text: string): void {
    this.tweens.killTweensOf(this.message);
    this.message.setText(text).setAlpha(1);
    this.tweens.add({ targets: this.message, alpha: 0, delay: 3000, duration: 600 });
  }

  // One button per tamed dino at the bottom left, the chosen one has a frame
  protected drawDinoSlots(onChoose: (id: DinoId) => void, allowed: () => boolean = () => true): void {
    this.chooseDino = onChoose;
    this.canChooseDino = allowed;
    this.dinoSlots = [];
    this.refreshDinoSlots();
  }

  protected get chosenDinoSlot(): Phaser.GameObjects.Container | undefined {
    return this.dinoSlots[state.tamed.findIndex((id) => id === state.companion)];
  }

  protected refreshDinoSlots(): void {
    for (const slot of this.dinoSlots) slot.destroy();
    this.dinoSlots = state.tamed.map((id, i) => {
      const box = this.add.graphics();
      box.fillStyle(0xffffff).fillRoundedRect(-75, -75, 150, 150, 22);
      const chosen = id === state.companion;
      const half = chosen ? 83 : 75;
      box.lineStyle(chosen ? 12 : 4, COLORS.ink).strokeRoundedRect(-half, -half, half * 2, half * 2, 24);
      return this.add
        .container(115 + i * 175, HEIGHT - 110, [box, dinoIcon(this, id)])
        .setDepth(11)
        .setScrollFactor(0)
        .setSize(150, 150)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.pickDino(id));
    });
  }

  private pickDino(id: DinoId): void {
    if (!this.canChooseDino()) return;
    if (id !== state.companion) {
      state.companion = id;
      save();
      this.refreshDinoSlots();
    }
    this.chooseDino(id);
    this.say(t().comesAlong(id));
  }

  protected miniSausage(): Phaser.GameObjects.Container {
    const outline = this.add.graphics();
    drawSausageBody(outline);
    const face = this.add.graphics();
    drawSausageFace(face, 'defeated');
    return this.add.container(0, 0, [outline, face]).setScale(0.28);
  }

  protected priceSign(cost: number): Phaser.GameObjects.Container {
    const box = this.add.graphics();
    box.fillStyle(0xffffff).fillRoundedRect(-145, -65, 290, 130, 30);
    box.lineStyle(6, COLORS.ink).strokeRoundedRect(-145, -65, 290, 130, 30);
    const text = this.add
      .text(35, 0, String(cost), { fontFamily: FONT, fontSize: '72px', color: '#2b2b2b', fontStyle: 'bold' })
      .setOrigin(0.5);
    return this.add.container(0, 0, [box, this.miniSausage().setX(-88), text]);
  }

  protected drawGround(): void {
    const g = this.add.graphics();
    g.fillStyle(COLORS.grassFill);
    g.fillPoints(
      [
        new Phaser.Math.Vector2(0, groundAt(0)),
        new Phaser.Math.Vector2(WIDTH, groundAt(WIDTH)),
        new Phaser.Math.Vector2(WIDTH, HEIGHT),
        new Phaser.Math.Vector2(0, HEIGHT),
      ],
      true,
    );
    g.lineStyle(8, COLORS.grass).lineBetween(0, groundAt(0), WIDTH, groundAt(WIDTH));
  }
}
