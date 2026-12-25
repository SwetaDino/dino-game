import * as Phaser from 'phaser';
import { isMuted, setMuted } from '../sound';
import { COLORS, WIDTH } from '../theme';

// The speaker at the top right turns all sound on and off
export function addMuteButton(scene: Phaser.Scene): void {
  const icon = scene.add.graphics();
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
  scene.add
    .container(WIDTH - 85, 85, [icon])
    .setDepth(21)
    .setSize(110, 110)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', () => {
      setMuted(!isMuted());
      draw();
    });
}
