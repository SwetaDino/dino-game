import * as Phaser from 'phaser';

// Australia lies on the other side of the globe, so the whole picture turns upside down for a moment
export function turnWorld(scene: Phaser.Scene, holdMs: number, startsUpside = false): void {
  const camera = scene.cameras.main;
  const ratio = camera.width / camera.height;
  // Comes closer while it turns, so no corner stays empty
  const show = (angle: number): void => {
    camera.setRotation(angle).setZoom(Math.max(1, Math.abs(Math.cos(angle)) + ratio * Math.abs(Math.sin(angle))));
  };
  const world = { angle: startsUpside ? Math.PI : 0 };
  const onUpdate = (): void => show(world.angle);
  show(world.angle);
  const back = { angle: Math.PI * 2, delay: holdMs, duration: 750, ease: 'Sine.InOut', onUpdate, onComplete: () => show(0) };
  scene.tweens.chain({ targets: world, tweens: startsUpside ? [back] : [{ angle: Math.PI, duration: 750, ease: 'Sine.InOut', onUpdate }, back] });
}
