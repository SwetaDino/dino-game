import * as Phaser from 'phaser';
import { curve, drawHeart, marker, type G, type Point } from '../draw';
import type { DinoId } from '../state';
import { COLORS, HEIGHT, WIDTH } from '../theme';

const PAINT: Record<DinoId, { line: number; fill: number; spots?: number; wide: number }> = {
  microraptor: { line: COLORS.microraptor, fill: COLORS.microraptorFill, wide: 0.72 },
  velociraptor: { line: COLORS.velociraptor, fill: COLORS.velociraptorFill, wide: 0.82 },
  deinonychus: { line: COLORS.deinonychus, fill: COLORS.deinonychusFill, wide: 0.9 },
  babyGiganotosaurus: { line: COLORS.giganotosaurus, fill: COLORS.giganotosaurusFill, wide: 1 },
  spinosaurus: { line: COLORS.spinosaurus, fill: COLORS.spinosaurusFill, wide: 0.92 },
  giganotosaurus: { line: COLORS.giganotosaurus, fill: COLORS.giganotosaurusFill, wide: 1.2 },
  tyrannosaurus: { line: COLORS.tyrannosaurus, fill: COLORS.tyrannosaurusFill, spots: COLORS.tyrannosaurusSpots, wide: 1.25 },
};

const REST = { x: WIDTH / 2, y: HEIGHT + 20 };

// You are the dino: the top of your own head at the lower edge, and your mouth when you bite
export class DinoPov {
  private readonly head: Phaser.GameObjects.Container;
  private readonly jaws: Phaser.GameObjects.Graphics[];
  private clock = 0;
  private walk = 0;

  constructor(private readonly scene: Phaser.Scene, id: DinoId) {
    const { line, fill, spots, wide } = PAINT[id];
    const g = scene.add.graphics();
    this.drawHead(g, line, fill, spots, id);
    this.head = scene.add.container(REST.x, REST.y, [g]).setDepth(9).setScale(wide, 1);
    this.jaws = [1, -1].map((side) => this.drawJaw(side, line, fill).setDepth(9.1).setVisible(false));
  }

  update(delta: number, walking: boolean): void {
    this.clock += delta / 1000;
    this.walk = Phaser.Math.Linear(this.walk, walking ? 1 : 0, Math.min(1, delta / 120));
    if (this.scene.tweens.isTweening(this.head)) return;
    const wave = this.clock * 9;
    this.head.setPosition(
      REST.x + Math.sin(wave / 2) * 26 * this.walk,
      REST.y + Math.abs(Math.sin(wave / 2)) * 22 * this.walk + Math.sin(this.clock * 2) * 5,
    ).setAngle(Math.sin(wave / 2) * 2.5 * this.walk);
  }

  // The mouth opens in front of you and snaps shut on the target after `duration`
  bite(x: number, y: number, size: number, duration: number): void {
    const { tweens } = this.scene;
    const scale = Phaser.Math.Clamp(size, 0.45, 1.5);
    this.nod(duration);
    this.jaws.forEach((jaw, i) => {
      const side = i === 0 ? -1 : 1;
      tweens.killTweensOf(jaw);
      jaw.setVisible(true).setAlpha(1).setScale(scale * 1.5).setPosition(Phaser.Math.Linear(REST.x, x, 0.4), Phaser.Math.Linear(HEIGHT, y, 0.4) + side * 330 * scale);
      tweens.chain({
        targets: jaw,
        tweens: [
          { x, y: y + side * 34 * scale, scale, duration, ease: 'Quad.In' },
          { alpha: 0, delay: 110, duration: 130, onComplete: () => jaw.setVisible(false) },
        ],
      });
    });
  }

  // The whole head goes down for a stomp or bite
  nod(duration: number): void {
    this.scene.tweens.killTweensOf(this.head);
    this.scene.tweens.chain({
      targets: this.head,
      tweens: [
        { x: REST.x, y: REST.y - 95, angle: 0, duration, ease: 'Quad.Out' },
        { y: REST.y + 60, duration: 90 },
        { y: REST.y, duration: 170, ease: 'Sine.Out' },
      ],
    });
  }

  showHearts(amount: number): void {
    for (let i = 0; i < amount; i++) {
      const heart = this.scene.add.graphics({ x: REST.x + Phaser.Math.Between(-260, 260), y: HEIGHT - 260 }).setDepth(10).setScale(0);
      drawHeart(heart);
      this.scene.tweens.add({ targets: heart, scale: 1.4, duration: 250, delay: i * 120 });
      this.scene.tweens.add({ targets: heart, y: heart.y - 260, alpha: 0, duration: 1400, delay: i * 120, onComplete: () => heart.destroy() });
    }
  }

  destroy(): void {
    this.scene.tweens.killTweensOf([this.head, ...this.jaws]);
    this.head.destroy();
    for (const jaw of this.jaws) jaw.destroy();
  }

  // Seen from behind and above: skull in front, the snout points away from you
  private drawHead(g: G, line: number, fill: number, spots: number | undefined, id: DinoId): void {
    const shape = (grow: number): Phaser.Math.Vector2[] => {
      const half: Point[] = [[0, -300], [52, -292], [84, -250], [96, -190], [150, -150], [196, -90], [214, 0], [210, 90]];
      const points = [...half, ...half.slice(1).reverse().map(([x, y]): Point => [-x, y])];
      return points.map(([x, y]) => new Phaser.Math.Vector2(x * grow, y * grow));
    };
    g.fillStyle(line).fillPoints(shape(1), true);
    g.fillStyle(fill).fillPoints(shape(0.93), true);
    // Eyes bulge out on both sides
    for (const side of [-1, 1]) {
      g.fillStyle(line).fillEllipse(side * 158, -124, 88, 74);
      g.fillStyle(0xffffff).fillEllipse(side * 160, -128, 66, 52);
      g.fillStyle(COLORS.dinoEye).fillCircle(side * 164, -138, 16);
      marker(g, curve([side * 112, -150], [side * 140, -178], [side * 192, -160]), 14, line);
      g.fillStyle(line).fillEllipse(side * 26, -266, 16, 22);
    }
    for (const y of [-190, -130, -70]) marker(g, curve([-38, y], [0, y - 20], [38, y]), 9, line);
    if (spots) for (const [x, y, r] of [[-90, -50, 22], [84, -70, 18], [-40, -20, 14], [120, -20, 20]]) g.fillStyle(spots).fillCircle(x, y, r);
    if (id === 'microraptor' || id === 'velociraptor' || id === 'deinonychus') {
      // Little feathers
      for (const lean of [-50, -25, 0, 25, 50]) marker(g, curve([lean * 0.7, -10], [lean, -60], [lean * 1.6, -100 + Math.abs(lean) * 0.5]), 13, line);
    }
  }

  // side -1 is the lower jaw. Teeth point to the middle of the mouth.
  private drawJaw(side: number, line: number, fill: number): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics();
    const y = (value: number): number => value * -side;
    g.fillStyle(line).fillPoints(curve([-230, y(20)], [0, y(250)], [230, y(20)], 24).map(([px, py]) => new Phaser.Math.Vector2(px, py)), true);
    g.fillStyle(fill).fillPoints(curve([-205, y(26)], [0, y(222)], [205, y(26)], 24).map(([px, py]) => new Phaser.Math.Vector2(px, py)), true);
    marker(g, [[-222, y(20)], [222, y(20)]], 20, line);
    for (let x = -180; x <= 180; x += 60) {
      g.fillStyle(line).fillTriangle(x - 30, y(14), x + 30, y(14), x, y(-54));
      g.fillStyle(0xffffff).fillTriangle(x - 21, y(12), x + 21, y(12), x, y(-38));
    }
    return g;
  }
}
