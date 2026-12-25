import * as Phaser from 'phaser';
import { COLORS, WIDTH } from '../theme';

// The little house at the top right leads out of a field
export function addHomeButton(scene: Phaser.Scene, leadsTo: string): Phaser.GameObjects.Container {
  const box = scene.add.graphics();
  box.fillStyle(0xffffff).fillRoundedRect(-50, -50, 100, 100, 20).lineStyle(4, COLORS.ink).strokeRoundedRect(-50, -50, 100, 100, 20);
  const house = scene.add.graphics();
  house.fillStyle(COLORS.ink).fillTriangle(-38, 0, 38, 0, 0, -36).fillRect(-26, -2, 52, 36);
  house.fillStyle(0xffffff).fillRect(-8, 10, 16, 24);
  return scene.add
    .container(WIDTH - 205, 85, [box, house])
    .setDepth(21)
    .setSize(110, 110)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', () => scene.scene.start(leadsTo));
}
