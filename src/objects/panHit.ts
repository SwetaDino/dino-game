import * as Phaser from 'phaser';
import { t } from '../texts';
import { COLORS, FONT } from '../theme';

const STARS = 5;

// BONG! The word pops up and little stars circle around the head. `size` is the width of the circle.
export function panHit(scene: Phaser.Scene, x: number, y: number, size: number): void {
  const width = Phaser.Math.Clamp(size, 90, 420);
  const word = scene.add
    .text(x + width * 0.85, Math.max(400, y + width * 0.15), t().bong, { fontFamily: FONT, fontSize: `${Math.round(40 + width * 0.16)}px`, color: '#f0a92c', fontStyle: 'bold', stroke: '#2b2b2b', strokeThickness: 12 })
    .setOrigin(0.5).setDepth(9.45).setAngle(12).setScale(0.3);
  scene.tweens.add({ targets: word, scale: 1.1, duration: 130, ease: 'Back.Out' });
  scene.tweens.add({ targets: word, alpha: 0, y: word.y - 50, delay: 330, duration: 220, onComplete: () => word.destroy() });

  const stars = Array.from({ length: STARS }, () => {
    const star = scene.add.graphics().setDepth(9.4).setScale(0.5 + width / 420);
    for (const [r, color] of [[24, COLORS.ink], [16, COLORS.mustard]]) {
      star.fillStyle(color).fillPoints(Array.from({ length: 10 }, (_, i) => new Phaser.Math.Vector2(0, i % 2 ? -r * 0.5 : -r).rotate((i * Math.PI) / 5)), true);
    }
    return star;
  });
  const place = (turn: number): void => stars.forEach((star, i) => {
    const angle = turn + (i * Math.PI * 2) / STARS;
    star.setPosition(x + Math.cos(angle) * width * 0.5, y + Math.sin(angle) * width * 0.15);
  });
  place(0);
  scene.tweens.addCounter({
    from: 0, to: 9, duration: 850,
    onUpdate: (tween) => {
      place(tween.getValue() ?? 0);
      stars.forEach((star) => star.setAlpha(Math.min(1, (1 - tween.progress) * 3)));
    },
    onComplete: () => stars.forEach((star) => star.destroy()),
  });
}
