import * as Phaser from 'phaser';
import { drawCastle, marker } from '../draw';
import { closeness, feetAt, HORIZON } from '../perspective';
import { COLORS, FULL_WIDTH, HEIGHT, LEFT, RIGHT } from '../theme';
import { bakeTree } from './islandArt';

// The meadow you look across during a fight
export function drawFightView(scene: Phaser.Scene, middle: number, withCastle: boolean): void {
  const g = scene.add.graphics().setDepth(-3);
  g.fillStyle(0xcfeaf6).fillRect(LEFT, 0, FULL_WIDTH, HORIZON + 20);
  g.fillStyle(COLORS.leafDark, 0.55);
  for (let x = -420; x <= RIGHT + 210; x += 210) g.fillEllipse(x, HORIZON, 330, 120 + ((x / 210 + 3) % 3) * 50);
  addClouds(scene);
  if (withCastle) drawCastle(scene.add.graphics({ x: middle - 1090 * 0.44, y: HORIZON + 12 - 850 * 0.44 }).setScale(0.44).setDepth(-2), true);

  const ground = scene.add.graphics().setDepth(-1);
  ground.fillStyle(COLORS.grassFill).fillRect(LEFT, HORIZON, FULL_WIDTH, HEIGHT - HORIZON);
  marker(ground, [[LEFT, HORIZON], [RIGHT, HORIZON]], 7, COLORS.grass);
  // The path gets narrow in the distance
  ground.fillStyle(0xe0c583).fillPoints([[-45, HORIZON + 3], [45, HORIZON + 3], [720, HEIGHT], [-720, HEIGHT]].map(([x, y]) => new Phaser.Math.Vector2(middle + x, y)), true);
  ground.fillStyle(0xf6e6b8).fillPoints([[-38, HORIZON + 3], [38, HORIZON + 3], [690, HEIGHT], [-690, HEIGHT]].map(([x, y]) => new Phaser.Math.Vector2(middle + x, y)), true);
  const random = new Phaser.Math.RandomDataGenerator(['fight']);
  for (let i = 0; i < 80; i++) {
    const distance = random.realInRange(1, 7);
    const size = closeness(distance);
    const x = middle + random.realInRange(-3.6, 3.6) * 700 * size;
    const y = feetAt(distance);
    if (Math.abs(x - middle) < 800 * size) continue;
    for (const lean of [-15, 0, 15]) marker(ground, [[x + (lean / 3) * size, y], [x + lean * size, y - 34 * size]], Math.max(3, 9 * size), COLORS.leafDark);
  }

  bakeTree(scene);
  for (const [side, distance] of [[-2.4, 5.5], [-1.75, 3.9], [-2, 2.7], [2.2, 5], [1.7, 3.6], [2.05, 2.5], [-3.6, 5], [3.5, 4.4]]) {
    const size = closeness(distance);
    scene.add.image(middle + side * 620 * size, feetAt(distance), 'tree').setOrigin(0.5, 0.95).setScale(2.4 * size).setDepth(-0.5 + size);
  }
}

function addClouds(scene: Phaser.Scene): void {
  for (const [x, y, size] of [[250, 270, 1], [1000, 215, 0.8], [1650, 300, 1.1]]) {
    const cloud = scene.add.graphics({ x, y }).setScale(size).setDepth(-2.5);
    cloud.fillStyle(0xffffff, 0.9);
    for (const [cx, cy, r] of [[-60, 0, 38], [-15, -20, 50], [40, -6, 42], [80, 6, 28]]) cloud.fillCircle(cx, cy, r);
    scene.tweens.add({ targets: cloud, x: x + 160, duration: 26000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }
}
