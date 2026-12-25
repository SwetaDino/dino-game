import * as Phaser from 'phaser';
import { BOSS, FIGHT, SAUSAGES } from '../config';
import { drawSausageBody, drawBunShield, drawKnightBody, drawSausageFace, drawXxlBody } from '../draw';
import { closeness, depthAt, feetAt, NEAR_SCALE } from '../perspective';
import { sounds } from '../sound';
import { COLORS, FONT } from '../theme';
import type { Dino } from './Dino';
import { t } from '../texts';

const FEET = 188;
const BAR_WIDTH = 170;
// Closeness of the dino that stands beside you
export const DINO_CLOSENESS = 0.75;

export type SausageLook = 'normal' | 'xxl' | 'knight';

const BODIES = { normal: drawSausageBody, xxl: drawXxlBody, knight: drawKnightBody };

export class Sausage extends Phaser.GameObjects.Container {
  readonly maxHp: number;
  hp: number;

  private readonly figure: Phaser.GameObjects.Container;
  private readonly face: Phaser.GameObjects.Graphics;
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  // Axe hits the bun still withstands, 0 = no bun
  private shield = 0;
  private bun?: Phaser.GameObjects.Graphics;
  // HP values at which the knight hides again
  private readonly shieldAt: number[];
  private laughTimer?: Phaser.Time.TimerEvent;
  private calmTimer?: Phaser.Time.TimerEvent;
  private distance: number;
  private mode: 'coming' | 'teasing' | 'back' = 'coming';
  private teaseLeft = 0;
  private clock = Math.random() * 10;

  constructor(
    scene: Phaser.Scene,
    // Middle of the path, and how far beside it this sausage walks when it is close
    private middle: number,
    private readonly side: number,
    maxHp: number,
    private readonly size: number,
    readonly look: SausageLook = 'normal',
  ) {
    super(scene, middle, 0);
    this.distance = FIGHT.startDistance + (look === 'normal' ? Math.random() * 1.2 : 0);
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.shieldAt = look === 'knight' ? BOSS.shieldAt.map((share) => Math.ceil(maxHp * share)) : [];

    const outline = scene.add.graphics();
    BODIES[look](outline);
    this.face = scene.add.graphics();
    if (look === 'xxl') this.face.setPosition(0, 30).setScale(1.3);
    if (look === 'knight') this.face.setPosition(0, 22);
    drawSausageFace(this.face, 'angry');
    this.figure = scene.add.container(0, 0, [outline, this.face]);
    this.bar = scene.add.graphics();
    this.label = scene.add
      .text(0, -258, '', { fontFamily: FONT, fontSize: '36px', color: '#2b2b2b' })
      .setOrigin(0.5);
    this.add([this.figure, this.bar, this.label]);
    this.drawBar();

    // Generous touch area for small fingers
    this.setSize(look === 'normal' ? 260 : 330, 400).setInteractive({ useHandCursor: true });
    scene.add.existing(this);

    this.place();
    scene.tweens.add({ targets: this.figure, angle: { from: -3, to: 3 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.planLaugh();
  }

  // Returns true when this hit defeated the sausage
  hit(damage: number): boolean {
    if (this.hp <= 0) return false;
    // The knight always stops at the next shield, however strong the hit was
    const stop = this.shieldAt[0] ?? 0;
    this.hp = Math.max(stop, this.hp - damage);
    if (stop > 0 && this.hp === stop) {
      this.shieldAt.shift();
      this.raiseShield();
    }
    this.drawBar();
    if (this.hp === 0) {
      this.fallOver();
      return true;
    }
    if (this.look === 'normal') this.distance += FIGHT.push;
    this.scene.tweens.add({ targets: this.figure, x: { from: 16, to: 0 }, duration: 220, ease: 'Bounce.Out' });
    return false;
  }

  // Walks towards you, laughs into your face and runs back to come again
  walk(delta: number): void {
    if (this.hp <= 0) return;
    const step = (delta / 1000) * FIGHT.speed;
    const stop = this.look === 'normal' ? FIGHT.stopDistance : FIGHT.bossStopDistance;
    this.clock += delta / 1000;
    if (this.mode === 'coming') {
      this.distance -= this.look === 'normal' ? step : step * 0.8;
      if (this.distance <= stop) {
        this.distance = stop;
        this.mode = 'teasing';
        this.teaseLeft = FIGHT.teaseMs;
        this.laugh();
      }
    } else if (this.mode === 'teasing') {
      this.teaseLeft -= delta;
      // Pushed back a little, it steps up to you again
      this.distance = Math.max(stop, this.distance - step);
      // The big ones are not afraid and stay
      if (this.teaseLeft <= 0 && this.look === 'normal') this.mode = 'back';
    } else {
      this.distance += step * 2;
      if (this.distance >= FIGHT.backDistance) this.mode = 'coming';
    }
    this.place();
  }

  // The view has moved, for example because the dino needs less room
  setMiddle(middle: number): void {
    this.middle = middle;
    if (this.hp > 0) this.place();
  }

  get inReach(): boolean {
    return this.distance <= FIGHT.axeReach;
  }

  // Size compared with something right in front of you
  get closeness(): number {
    return closeness(this.distance);
  }

  // Where a dino stands to bite it
  biteSpot(dino: Dino): { x: number; y: number; scale: number } {
    const halfWidth = (this.look === 'normal' ? 60 : 110) * this.scale;
    return dino.spotAt(this.x - halfWidth, feetAt(this.distance), this.closeness / DINO_CLOSENESS);
  }

  private place(): void {
    const near = this.closeness;
    const scale = near * NEAR_SCALE * this.size;
    const hop = this.mode === 'teasing' ? 0 : Math.abs(Math.sin(this.clock * 8)) * 16 * scale;
    this.setPosition(this.middle + (this.side + Math.sin(this.clock * 0.9) * 45) * near, feetAt(this.distance) - FEET * scale - hop)
      .setScale(scale)
      .setDepth(depthAt(this.distance));
  }

  get shielded(): boolean {
    return this.shield > 0;
  }

  hitShield(byAbility: boolean): void {
    this.shield = byAbility ? 0 : this.shield - 1;
    if (this.shield > 0) sounds.shield();
    else sounds.crack();
    const bun = this.bun;
    if (!bun) return;
    if (this.shield > 0) {
      this.scene.tweens.add({ targets: bun, angle: { from: 5, to: 0 }, duration: 150 });
    } else {
      this.bun = undefined;
      this.scene.tweens.killTweensOf(bun);
      this.scene.tweens.add({ targets: bun, scale: 1.7, angle: 25, alpha: 0, duration: 400, onComplete: () => bun.destroy() });
    }
    this.drawBar();
  }

  private raiseShield(): void {
    this.shield = BOSS.shieldHits;
    const bun = this.scene.add.graphics();
    drawBunShield(bun);
    this.bun = bun;
    this.add(bun);
    this.scene.tweens.add({ targets: bun, scale: { from: 0, to: 1 }, duration: 300, ease: 'Back.Out' });
  }

  // Makes room for the XXL sausage
  runAway(): void {
    this.hp = 0;
    this.disableInteractive();
    this.laughTimer?.remove();
    this.scene.tweens.add({ targets: this, scale: 0, duration: 250, onComplete: () => this.destroy() });
  }

  laugh(): void {
    if (this.hp <= 0 || this.calmTimer) return;
    drawSausageFace(this.face, 'laugh');
    sounds.laugh(this.look !== 'normal');
    this.scene.tweens.add({ targets: this.figure, y: -16, duration: 110, yoyo: true, repeat: 4 });
    const text = this.scene.add
      .text(this.x + 90 * this.scale, this.y - 90 * this.scale, t().laugh, {
        fontFamily: FONT, fontSize: '56px', color: '#e0488a', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 8,
      })
      .setScale(Math.max(0.45, this.scale))
      .setDepth(8)
      .setAngle(-10);
    this.scene.tweens.add({ targets: text, y: text.y - 70, alpha: 0, duration: 1200, onComplete: () => text.destroy() });
    this.calmTimer = this.scene.time.delayedCall(1100, () => {
      this.calmTimer = undefined;
      drawSausageFace(this.face, 'angry');
    });
  }

  override destroy(fromScene?: boolean): void {
    this.laughTimer?.remove();
    this.calmTimer?.remove();
    super.destroy(fromScene);
  }

  private planLaugh(): void {
    const delay = Phaser.Math.Between(SAUSAGES.laughMinMs, SAUSAGES.laughMaxMs);
    this.laughTimer = this.scene.time.delayedCall(delay, () => {
      this.laugh();
      this.planLaugh();
    });
  }

  private fallOver(): void {
    this.disableInteractive();
    this.laughTimer?.remove();
    this.calmTimer?.remove();
    this.scene.tweens.killTweensOf(this.figure);
    drawSausageFace(this.face, 'defeated');
    this.scene.tweens.add({ targets: this.figure, angle: -80, x: 0, y: 110, duration: 350, ease: 'Bounce.Out' });
  }

  private drawBar(): void {
    this.label.setText(this.shielded ? t().shield(this.shield) : `${this.hp}/${this.maxHp} HP`);
    this.bar.clear();
    this.bar.fillStyle(0xffffff).fillRect(-BAR_WIDTH / 2, -232, BAR_WIDTH, 30);
    this.bar.fillStyle(COLORS.hp).fillRect(-BAR_WIDTH / 2, -232, (BAR_WIDTH * this.hp) / this.maxHp, 30);
    this.bar.lineStyle(5, COLORS.ink).strokeRect(-BAR_WIDTH / 2, -232, BAR_WIDTH, 30);
  }
}
