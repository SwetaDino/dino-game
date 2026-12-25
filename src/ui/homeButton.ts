import * as Phaser from 'phaser';
import { t } from '../texts';
import { COLORS, FONT, WIDTH } from '../theme';

// The little house at the top right leads out of a field
export function addHomeButton(scene: Phaser.Scene, onTap: () => void): Phaser.GameObjects.Container {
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
    .on('pointerdown', onTap);
}

// From a mini-game back into the adventure. A level you left for it still sleeps and goes on where you were.
export function backToAdventure(scene: Phaser.Scene): void {
  if (!scene.scene.isSleeping('quest')) {
    scene.scene.start('questMap');
    return;
  }
  scene.scene.stop();
  scene.scene.wake('quest');
}

// The house alone was not clear enough
export function addBackButton(scene: Phaser.Scene): void {
  const label = scene.add.text(30, 0, t().backToAdventure, { fontFamily: FONT, fontSize: '40px', color: '#2b2b2b', fontStyle: 'bold' }).setOrigin(0.5);
  const [width, height] = [label.width + 120, 84];
  const box = scene.add.graphics();
  box.fillStyle(COLORS.mustard).fillRoundedRect(-width / 2, -height / 2, width, height, 30).lineStyle(6, COLORS.ink).strokeRoundedRect(-width / 2, -height / 2, width, height, 30);
  const left = -width / 2;
  box.fillStyle(COLORS.ink).fillTriangle(left + 22, 0, left + 52, -22, left + 52, 22).fillRect(left + 48, -8, 20, 16);
  scene.add
    .container(35 + width / 2, 245, [box, label])
    .setDepth(10)
    .setSize(width, height)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', () => backToAdventure(scene));
}
