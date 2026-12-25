import * as Phaser from 'phaser';
import { ABILITY_CHARGE } from '../config';
import { dinoIcon } from '../objects/Dino';
import { state, type DinoId } from '../state';
import { COLORS, FONT, HEIGHT } from '../theme';

const RADIUS = 82;

// Round button at the bottom left, the ring fills up with every axe hit
export class AbilityButton {
  private readonly ring: Phaser.GameObjects.Graphics;
  private readonly button: Phaser.GameObjects.Container;
  private readonly label: Phaser.GameObjects.Text;

  constructor(private readonly scene: Phaser.Scene, id: DinoId, private readonly name: string, onTap: () => void) {
    this.ring = scene.add.graphics();
    this.button = scene.add
      .container(125, HEIGHT - 120, [this.ring, dinoIcon(scene, id).setScale(0.3)])
      .setDepth(11)
      .setSize(RADIUS * 2, RADIUS * 2)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', onTap);
    this.label = scene.add
      .text(235, HEIGHT - 120, '', { fontFamily: FONT, fontSize: '42px', color: '#2b2b2b', fontStyle: 'bold' })
      .setOrigin(0, 0.5)
      .setDepth(11);
    this.refresh();
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.button);
    this.button.destroy();
    this.label.destroy();
  }

  refresh(): void {
    const share = Math.min(1, state.charge / ABILITY_CHARGE);
    const full = share === 1;
    this.ring.clear();
    this.ring.fillStyle(full ? 0xffe27a : 0xffffff).fillCircle(0, 0, RADIUS);
    this.ring.lineStyle(14, 0xd8d8d8).strokeCircle(0, 0, RADIUS);
    if (share > 0) {
      this.ring.lineStyle(14, COLORS.dinoTab).beginPath();
      this.ring.arc(0, 0, RADIUS, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2 - 0.001);
      this.ring.strokePath();
    }
    this.label.setText(full ? `${this.name}!` : this.name).setAlpha(full ? 1 : 0.5);
    if (full && !this.scene.tweens.isTweening(this.button)) {
      this.scene.tweens.add({ targets: this.button, scale: 1.12, duration: 350, yoyo: true, repeat: -1 });
    } else if (!full) {
      this.scene.tweens.killTweensOf(this.button);
      this.button.setScale(1);
    }
  }
}
