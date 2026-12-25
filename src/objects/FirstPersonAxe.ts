import * as Phaser from 'phaser';
import { curve, marker, type G, type Point } from '../draw';
import { state } from '../state';
import { COLORS, HEIGHT } from '../theme';

const REST = { x: 1270, y: HEIGHT + 120, angle: 10, scale: 1 };
const WOOD = 0xa8713c;
// Distance from the turning point to the blade
const REACH = 430;

// The big axe in front of the screen, as if you were holding it yourself
export class FirstPersonAxe {
  private readonly holder: Phaser.GameObjects.Container;
  private readonly picture: Phaser.GameObjects.Graphics;
  private clock = 0;
  private lowered = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.picture = scene.add.graphics();
    drawBigAxe(this.picture);
    this.holder = scene.add.container(REST.x, REST.y, [this.picture]).setAngle(REST.angle).setDepth(9);
  }

  update(delta: number): void {
    this.clock += delta / 1000;
    // Without the axe in your hand it sinks out of the picture
    this.lowered = Phaser.Math.Linear(this.lowered, state.slot === 'axe' ? 0 : 1, Math.min(1, delta / 110));
    this.picture.setPosition(Math.sin(this.clock * 1.7) * 16, Math.abs(Math.cos(this.clock * 1.7)) * 14 + this.lowered * 700);
  }

  // Swings the blade onto the tapped point
  swing(x: number, y: number): void {
    const angle = -38;
    const scale = 0.8;
    const turn = Phaser.Math.DegToRad(angle);
    // The middle of the blade edge lands on the point
    const edge = new Phaser.Math.Vector2(-150, -REACH).rotate(turn).scale(scale);
    this.scene.tweens.killTweensOf(this.holder);
    this.scene.tweens.chain({
      targets: this.holder,
      tweens: [
        { x: REST.x + 60, y: REST.y - 90, angle: 32, scale: 1.08, duration: 45, ease: 'Quad.Out' },
        { x: x - edge.x, y: y - edge.y, angle, scale, duration: 85, ease: 'Quad.In' },
        { angle: angle - 5, duration: 60 },
        { ...REST, duration: 260, ease: 'Back.Out' },
      ],
    });
  }
}

function drawBigAxe(g: G): void {
  // The handle is long enough to reach out of the picture even when you hit something high up
  const handle: Point[] = [[0, -REACH - 75], [4, 1000]];
  marker(g, handle, 66, COLORS.ink);
  marker(g, handle, 50, WOOD);
  marker(g, [[-10, -REACH + 80], [-8, 1000]], 9, 0xc99359);
  // Leather around the grip
  for (let y = -215; y < 60; y += 36) marker(g, [[-25, y + 12], [27, y - 10]], 15, 0x5b3a1e);

  const blade: Point[] = [
    [48, -REACH - 52], [-34, -REACH - 46],
    ...curve([-34, -REACH - 46], [-100, -REACH - 62], [-150, -REACH - 118], 10),
    ...curve([-150, -REACH - 118], [-228, -REACH], [-150, -REACH + 118], 20),
    ...curve([-150, -REACH + 118], [-100, -REACH + 62], [-34, -REACH + 46], 10),
    [48, -REACH + 52], [48, -REACH - 52],
  ];
  g.fillStyle(COLORS.steel).fillPoints(blade.map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
  // Sharp, shiny edge
  marker(g, curve([-144, -REACH - 98], [-204, -REACH], [-144, -REACH + 98], 20), 24, 0xe9eef2);
  marker(g, [[-70, -REACH - 24], [20, -REACH - 24]], 9, 0xe9eef2);
  marker(g, blade, 9, COLORS.ink);
  for (const y of [-22, 22]) g.fillStyle(COLORS.ink).fillCircle(14, -REACH + y, 7);
}
