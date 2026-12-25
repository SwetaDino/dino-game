import * as Phaser from 'phaser';
import { curve, drawHeart, marker, taper, type G, type Point } from '../draw';
import type { DinoId } from '../state';
import { t } from '../texts';
import { COLORS, FONT, HEIGHT, WIDTH } from '../theme';

interface Look {
  line: number;
  fill: number;
  // Distance of the paws from the middle and their size. The T-Rex has tiny arms.
  arms: [number, number];
  twoFingers?: boolean;
}

const LOOKS: Record<DinoId, Look> = {
  microraptor: { line: COLORS.microraptor, fill: COLORS.microraptorFill, arms: [330, 0.95] },
  velociraptor: { line: COLORS.velociraptor, fill: COLORS.velociraptorFill, arms: [330, 1] },
  deinonychus: { line: COLORS.deinonychus, fill: COLORS.deinonychusFill, arms: [340, 1.05] },
  babyGiganotosaurus: { line: COLORS.giganotosaurus, fill: COLORS.giganotosaurusFill, arms: [290, 0.68] },
  spinosaurus: { line: COLORS.spinosaurus, fill: COLORS.spinosaurusFill, arms: [370, 1.2] },
  giganotosaurus: { line: COLORS.giganotosaurus, fill: COLORS.giganotosaurusFill, arms: [345, 0.85] },
  tyrannosaurus: { line: COLORS.tyrannosaurus, fill: COLORS.tyrannosaurusFill, arms: [310, 0.7], twoFingers: true },
};

// The tips of the claws, above the buttons of the dinos
const TIPS_Y = 775;

// You look out of the dino's eyes and only see your own paws, like the hands in Doom
export class DinoPov {
  private readonly paws: Phaser.GameObjects.Graphics[];
  private readonly scratch: Phaser.GameObjects.Graphics;
  private readonly burst: Phaser.GameObjects.Container;
  private readonly burstText: Phaser.GameObjects.Text;
  private readonly look: Look;
  // Where the paws rest
  private readonly restY: number;
  private clock = 0;
  private walk = 0;
  private nextPaw = 1;
  // The paws sink out of the picture while you hold something else
  away = false;
  private lowered = 0;

  constructor(private readonly scene: Phaser.Scene, id: DinoId) {
    this.look = LOOKS[id];
    const size = this.look.arms[1];
    this.restY = TIPS_Y + 298 * size;
    this.paws = [-1, 1].map((side) => {
      const paw = scene.add.graphics().setDepth(9).setScale(-side * size, size);
      if (id === 'microraptor') drawWingTip(paw, this.look);
      else drawPaw(paw, this.look);
      return paw;
    });
    this.scratch = scene.add.graphics().setDepth(9.1).setVisible(false);
    for (const x of [-52, 0, 52]) {
      const line = curve([x + 46, -105], [x + 34, 20], [x - 46, 105], 20);
      marker(this.scratch, line, 20, COLORS.ink);
      marker(this.scratch, line, 11, 0xffffff);
    }
    this.burstText = scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: '54px', color: '#2b2b2b', fontStyle: 'bold' }).setOrigin(0.5);
    const star = scene.add.graphics();
    const spikes = (r: number): Phaser.Math.Vector2[] =>
      Array.from({ length: 24 }, (_, i) => new Phaser.Math.Vector2(Math.cos(i * 0.2618) * r * (i % 2 ? 1 : 0.76) * 1.45, Math.sin(i * 0.2618) * r * (i % 2 ? 1 : 0.76)));
    star.fillStyle(COLORS.ink).fillPoints(spikes(104), true).fillStyle(0xfff3b0).fillPoints(spikes(93), true);
    this.burst = scene.add.container(0, 0, [star, this.burstText]).setDepth(9.2).setVisible(false);
    this.update(0, false);
  }

  // Between the claws of the right paw
  get rightTip(): { x: number; y: number } {
    const paw = this.paws[1];
    const angle = Phaser.Math.DegToRad(paw.angle);
    const length = 298 * this.look.arms[1];
    return { x: paw.x + Math.sin(angle) * length, y: paw.y - Math.cos(angle) * length };
  }

  update(delta: number, walking: boolean): void {
    this.clock += delta / 1000;
    this.walk = Phaser.Math.Linear(this.walk, walking ? 1 : 0, Math.min(1, delta / 120));
    this.lowered = Phaser.Math.Linear(this.lowered, this.away ? 1 : 0, Math.min(1, delta / 110));
    const wave = this.clock * 4.5;
    this.paws.forEach((paw, i) => {
      if (this.scene.tweens.isTweening(paw)) return;
      const side = i ? 1 : -1;
      paw
        .setPosition(WIDTH / 2 + side * this.look.arms[0], this.restY + Math.sin(wave) * side * 48 * this.walk + Math.sin(this.clock * 2 + i) * 7 + this.lowered * 420)
        .setAngle(side * -8 + Math.sin(wave) * 5 * this.walk);
    });
  }

  // One paw after the other reaches for the target and scratches it after `duration`
  hit(x: number, y: number, size: number, duration: number): void {
    const { tweens } = this.scene;
    const near = Phaser.Math.Clamp(size, 0.45, 1.2);
    const side = this.nextPaw ? 1 : -1;
    const paw = this.paws[this.nextPaw];
    this.nextPaw = 1 - this.nextPaw;
    const [away, scale] = this.look.arms;
    // The arm must not end above the lower edge of the screen
    const reachY = Math.max(y + 190 * scale, HEIGHT - 430 * scale);
    const reachX = Phaser.Math.Linear(WIDTH / 2, x, 0.85);
    tweens.killTweensOf([paw, this.scratch, this.burst]);
    tweens.chain({
      targets: paw,
      tweens: [
        { x: reachX + side * 110, y: reachY - 40, angle: side * 14, duration, ease: 'Quad.In' },
        { x: reachX - side * 90, y: reachY + 30, angle: side * -34, duration: 100 },
        { x: WIDTH / 2 + side * away, y: this.restY, angle: side * -8, duration: 220, ease: 'Sine.InOut' },
      ],
    });
    this.scratch.setPosition(x, y).setScale(side * near, near).setAlpha(1).setVisible(false);
    tweens.add({ targets: this.scratch, alpha: 0, delay: duration + 150, duration: 170, onComplete: () => this.scratch.setVisible(false) });
    this.burstText.setText(Phaser.Utils.Array.GetRandom(t().quest.pawHits));
    this.burst.setPosition(Phaser.Math.Clamp(x - side * 175 * near, 220, WIDTH - 220), y - 95 * near).setScale(0).setAlpha(1).setAngle(Phaser.Math.Between(-12, 12)).setVisible(true);
    tweens.chain({
      targets: this.burst,
      tweens: [
        { scale: 0.6 + near * 0.35, delay: duration, duration: 110, ease: 'Back.Out', onStart: () => this.scratch.setVisible(true) },
        { alpha: 0, delay: 230, duration: 130, onComplete: () => this.burst.setVisible(false) },
      ],
    });
  }

  // Both paws go up and slam down for a stomp or a roar
  slam(duration: number): void {
    this.scene.tweens.killTweensOf(this.paws);
    for (const paw of this.paws) {
      this.scene.tweens.chain({
        targets: paw,
        tweens: [
          { y: this.restY - 150, duration, ease: 'Quad.Out' },
          { y: this.restY + 90, duration: 90 },
          { y: this.restY, duration: 190, ease: 'Sine.Out' },
        ],
      });
    }
  }

  // Above or below the big pictures of the super power
  raise(up: boolean): void {
    for (const paw of this.paws) paw.setDepth(up ? 9.62 : 9);
    this.scratch.setDepth(up ? 9.63 : 9.1);
    this.burst.setDepth(up ? 9.64 : 9.2);
  }

  // Beats the wings
  flap(times: number): void {
    this.scene.tweens.killTweensOf(this.paws);
    this.paws.forEach((paw, i) => {
      const side = i ? 1 : -1;
      this.scene.tweens.add({ targets: paw, y: this.restY - 170, angle: side * 32, duration: 150, yoyo: true, repeat: times - 1, ease: 'Sine.InOut' });
    });
  }

  // Wings close to the body for a dive
  sweepBack(duration: number): void {
    this.scene.tweens.killTweensOf(this.paws);
    this.paws.forEach((paw, i) => {
      const side = i ? 1 : -1;
      this.scene.tweens.add({ targets: paw, x: WIDTH / 2 + side * 640, y: this.restY + 40, angle: side * 44, duration: 200, hold: duration - 250, yoyo: true });
    });
  }

  showHearts(amount: number): void {
    for (let i = 0; i < amount; i++) {
      const heart = this.scene.add.graphics({ x: WIDTH / 2 + Phaser.Math.Between(-260, 260), y: HEIGHT - 260 }).setDepth(10).setScale(0);
      drawHeart(heart);
      this.scene.tweens.add({ targets: heart, scale: 1.4, duration: 250, delay: i * 120 });
      this.scene.tweens.add({ targets: heart, y: heart.y - 260, alpha: 0, duration: 1400, delay: i * 120, onComplete: () => heart.destroy() });
    }
  }

  destroy(): void {
    const parts = [this.scratch, this.burst, ...this.paws];
    this.scene.tweens.killTweensOf(parts);
    for (const part of parts) part.destroy();
  }
}

const mix = (a: number, b: number, share: number): number => {
  const part = (shift: number): number => Math.round(((a >> shift) & 255) * (1 - share) + ((b >> shift) & 255) * share);
  return (part(16) << 16) | (part(8) << 8) | part(0);
};

function feather(g: G, from: Point, to: Point, width: number, line: number, fill: number): void {
  taper(g, curve(from, [(from[0] + to[0]) / 2 + (to[0] - from[0]) * 0.1, (from[1] + to[1]) / 2 - 14], to, 12), width, width * 0.4, line);
  taper(g, curve(from, [(from[0] + to[0]) / 2 + (to[0] - from[0]) * 0.1, (from[1] + to[1]) / 2 - 14], to, 12), width - 18, Math.max(2, width * 0.4 - 14), fill);
}

// The left paw, its palm looks to the middle. The right one is mirrored.
function drawPaw(g: G, { line, fill, twoFingers }: Look): void {
  const arm: Point[] = [[-60, 500], ...curve([-34, 60], [-34, -80], [0, -150], 20)];
  const fingers: Point[][] = twoFingers
    ? [curve([-20, -162], [-42, -214], [-26, -256]), curve([22, -158], [50, -200], [64, -236])]
    : [curve([-26, -160], [-52, -205], [-42, -244]), curve([2, -168], [-2, -224], [18, -262]), curve([28, -152], [58, -186], [78, -212])];
  const claws = fingers.map((finger): [Point, Point] => [finger[finger.length - 1], [finger[finger.length - 1][0] + 13, finger[finger.length - 1][1] - 36]]);
  for (const [from, to] of claws) taper(g, curve(from, [(from[0] + to[0]) / 2 - 4, (from[1] + to[1]) / 2], to, 8), 32, 9, COLORS.ink);
  for (const [from, to] of claws) taper(g, curve(from, [(from[0] + to[0]) / 2 - 4, (from[1] + to[1]) / 2], to, 8), 19, 2, 0xffffff);
  taper(g, arm, 118, 92, line);
  for (const finger of fingers) marker(g, finger, 44, line);
  taper(g, arm, 98, 72, fill);
  for (const finger of fingers) marker(g, finger, 25, fill);
  g.fillStyle(mix(fill, 0xffffff, 0.45)).fillEllipse(-26, -110, 26, 60);
}

function drawWingTip(g: G, { line, fill }: Look): void {
  const light = mix(fill, 0xffffff, 0.45);
  const tips: Point[] = [[112, -128], [94, -186], [58, -232], [12, -262], [-38, -272]];
  for (const tip of tips) feather(g, [-20, -20], tip, 74, line, light);
  const arm: Point[] = [[-60, 500], ...curve([-46, 70], [-50, -60], [-36, -170], 20)];
  taper(g, arm, 116, 50, line);
  taper(g, arm, 94, 28, fill);
}
