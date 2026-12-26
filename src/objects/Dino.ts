import * as Phaser from 'phaser';
import { DINOS, type DinoInfo } from '../config';
import { drawHeart } from '../draw';
import { HEIGHT, LEFT, RIGHT, WIDTH } from '../theme';
import { PLAYER_FEET } from '../perspective';
import { groundAt } from '../scenes/FieldScene';
import { sounds } from '../sound';
import type { Theme } from '../quest/level';
import { quest } from '../quest/progress';
import type { DinoId } from '../state';
import { DinoFigure } from './dinoRigs';

const FEET = 134;
const PROFILE = 1.18;
const FORWARD = 2.55;

// Small picture of a dino, for buttons
export function dinoIcon(scene: Phaser.Scene, id: DinoId): Phaser.GameObjects.Container {
  return new DinoFigure(scene, id).wear(quest.wearing[id]).setScale(0.3);
}

export class Dino extends Phaser.GameObjects.Container {
  readonly info: DinoInfo;
  private readonly figure: DinoFigure;
  readonly home: { x: number; y: number; scale: number };
  private shadow?: Phaser.GameObjects.Ellipse;
  private following = false;
  // How strongly each movement is active, from 0 to 1. animate() turns this into angles.
  readonly pose = { walk: 0, jaw: 0, flap: 0, lean: 0, look: 0, hop: 0 };
  // True while an ability is running
  private performing = false;
  private yaw = -PROFILE;
  private targetYaw = -PROFILE;
  private facing: 1 | -1 = -1;
  // A random start, so two dinos never move in step
  private clock = Math.random() * 10;
  private phase = 0;
  private pace = 1;
  private nextBlink = 2;
  private eating = 0;
  private profileView = false;
  private depthTurn = 0;
  private steer = 0;
  private desiredSide: 1 | -1 = 1;
  private turnProgress = 1;

  get profileDirection(): 1 | -1 {
    return this.profileView ? this.facing : 1;
  }

  // Distance from the drawing's centre to the bite point.
  private get snout(): number {
    switch (this.id) {
      case 'microraptor': return 108;
      case 'velociraptor':
      case 'deinonychus': return 130;
      case 'spinosaurus': return 178;
      default: return 154;
    }
  }

  static sideView(scene: Phaser.Scene, id: DinoId, size = 1): Dino {
    const dino = new Dino(scene, 0, PLAYER_FEET, id, true).faceRight();
    dino.profileView = true;
    dino.depthTurn = 1;
    dino.home.scale *= size;
    dino.home.x = WIDTH / 2 - dino.snout * dino.home.scale;
    dino.home.y = PLAYER_FEET - FEET * dino.home.scale;
    dino.addShadow();
    dino.setScale(dino.home.scale).setPosition(dino.home.x, dino.home.y);
    dino.animate(0, 0);
    return dino;
  }

  private addShadow(): void {
    this.shadow = this.scene.add.ellipse(0, FEET, 178, 39, 0x364225, 0.26);
    this.addAt(this.shadow, 0);
  }
  private readonly idleTimer: Phaser.Time.TimerEvent;

  constructor(scene: Phaser.Scene, x: number, groundY: number, readonly id: DinoId, classic = false) {
    super(scene, x, groundY);
    this.info = DINOS[id];
    this.figure = new DinoFigure(scene, id, classic).wear(quest.wearing[id]);
    this.y = groundY - FEET * this.figure.size;
    this.home = { x: this.x, y: this.y, scale: this.figure.size };
    this.add(this.figure);
    this.setScale(this.figure.size).setDepth(5).setSize(350, 290).setInteractive({ useHandCursor: true });
    scene.add.existing(this);
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.animate, this);
    // Now and then it lifts its head and calls
    this.idleTimer = scene.time.addEvent({ delay: Phaser.Math.Between(3500, 5500), loop: true, callback: () => this.call() });
  }

  // Height of the top of its head above the ground
  get tallness(): number {
    return 284 * this.figure.size;
  }

  putOn(hat: Theme): void {
    this.figure.wear(hat);
  }

  // Leave the middle of the path visible over the right shoulder.
  static followed(scene: Phaser.Scene, id: DinoId): Dino {
    const ground = PLAYER_FEET;
    const dino = new Dino(scene, 805, ground, id).faceRight();
    dino.following = true;
    dino.addShadow();
    dino.yaw = dino.targetYaw = FORWARD;
    dino.figure.orient(FORWARD);
    dino.home.scale *= 0.76;
    dino.home.y = ground - FEET * dino.home.scale;
    return dino.setScale(dino.home.scale).setY(dino.home.y);
  }

  faceRight(): this {
    return this.face(1);
  }

  face(direction: 1 | -1): this {
    this.facing = direction;
    this.yaw = this.targetYaw = direction * PROFILE;
    return this;
  }

  // Keep the foot cycle continuous when the player slows down or backs up.
  move(speed: number, delta: number, steering = 0): void {
    if (this.performing || this.scene.tweens.isTweening(this)) return;
    const blend = 1 - Math.exp(-delta / 80);
    this.pose.walk = Phaser.Math.Linear(this.pose.walk, Math.abs(speed), blend);
    if (this.profileView) {
      // Ignore small corrections and finish the step even after the key is released.
      if (Math.abs(steering) > 0.22) this.desiredSide = steering < 0 ? -1 : 1;
      const step = Math.min(delta, 50) / 145;
      this.turnProgress += Phaser.Math.Clamp(this.desiredSide - this.turnProgress, -step, step);
      this.facing = this.turnProgress < 0 ? -1 : 1;
      this.home.x = WIDTH / 2 - this.facing * this.snout * this.home.scale;
      this.x = WIDTH / 2 - this.snout * this.home.scale * Math.sin(this.turnProgress * Math.PI / 2);
      this.steer += (steering - this.steer) * blend;
      // Look down the path at rest, just like the chase camera.
      const forward = speed < 0 ? speed : 1;
      this.depthTurn += (forward * (1 - 0.6 * Math.abs(steering)) - this.depthTurn) * blend;
      this.pace = speed || this.pace;
      return;
    }
    // Camera-relative headings: zero looks at us, PI looks down the path.
    // Keep angles continuous through PI when turning left across the path.
    const forward = speed > 0 || (this.following && speed === 0);
    const straight = forward ? FORWARD : speed < 0 ? 0.48 : PROFILE;
    const side = steering < 0 ? (forward ? Math.PI + 1.32 : -1.32) : 1.65;
    this.targetYaw = Phaser.Math.Linear(straight, side, Math.abs(steering));
    if (speed) this.pace = this.figure.isModel ? Math.abs(speed) : speed;
  }

  walkTo(x: number, duration: number, onArrive?: () => void): void {
    this.pace = 1;
    this.facing = x < this.x ? -1 : 1;
    this.targetYaw = this.facing * PROFILE;
    this.scene.tweens.add({ targets: this.pose, walk: 1, duration: 120 });
    this.scene.tweens.add({
      targets: this,
      x,
      y: this.y + groundAt(x) - groundAt(this.x),
      duration,
      onComplete: () => {
        this.scene.tweens.add({ targets: this.pose, walk: 0, duration: 200 });
        onArrive?.();
      },
    });
  }

  // Where the dino has to stand to bite something: `size` is 1 at home and smaller in the distance
  spotAt(x: number, feetY: number, size: number): { x: number; y: number; scale: number } {
    const scale = this.figure.size * size;
    return { x: x - (this.profileView ? this.snout * this.facing : 150) * scale, y: feetY - FEET * scale, scale };
  }

  // Land with the feet on the cross, regardless of the length of the snout.
  stompAt(x: number, y: number, duration: number): void {
    const scale = this.home.scale * 0.86;
    this.jumpAt({ x: x + this.facing * 28 * scale, y: y - FEET * scale, scale }, duration);
  }

  // Leaps forward with open mouth, bites after `duration` and runs back
  jumpAt(spot: { x: number; y: number; scale: number }, duration: number): void {
    if (this.profileView) this.turnProgress = this.facing;
    const { tweens } = this.scene;
    const depth = Math.max(0, this.y - spot.y);
    this.targetYaw = Math.atan2(spot.x - this.x, -depth);
    tweens.killTweensOf([this, this.pose]);
    Object.assign(this.pose, { walk: 0, look: 0, hop: 0, flap: 1 });
    tweens.add({ targets: this.pose, jaw: 1, lean: 1, duration: duration * 0.7 });
    tweens.add({ targets: this.pose, hop: 1, duration: duration / 2, yoyo: true, ease: 'Sine.Out' });
    tweens.chain({
      targets: this,
      tweens: [
        { ...spot, duration, ease: 'Quad.In', onComplete: () => this.bite() },
        { x: this.home.x, y: this.home.y, scale: this.home.scale, delay: 130, duration: 480, ease: 'Sine.InOut', onComplete: () => this.rest() },
      ],
    });
  }

  // Clears all running movements before an ability starts
  prepare(): void {
    this.performing = true;
    this.scene.tweens.killTweensOf([this, this.pose]);
    Object.assign(this.pose, { walk: 0, jaw: 0, flap: 0, lean: 0, look: 0, hop: 0 });
  }

  runHome(done: () => void): void {
    this.turnHome();
    this.scene.tweens.add({ targets: this.pose, walk: 1, jaw: 0, flap: 0, lean: 0, duration: 120 });
    this.scene.tweens.add({
      targets: this,
      x: this.home.x,
      y: this.home.y,
      scale: this.home.scale,
      duration: 450,
      ease: 'Sine.Out',
      onComplete: () => {
        this.performing = false;
        this.rest();
        done();
      },
    });
  }

  // The pickup is already credited. Only the flight and chewing are cosmetic.
  attract(picture: Phaser.GameObjects.Image, food: boolean): void {
    const scene = this.scene;
    const start = picture.visible ? picture.getCenter() : { x: WIDTH / 2, y: HEIGHT };
    start.x = Phaser.Math.Clamp(start.x, LEFT, RIGHT);
    start.y = Math.min(start.y, HEIGHT);
    const scale = Math.min(picture.visible ? picture.scaleX : 1, 220 / picture.width);
    const icon = scene.add.image(start.x, start.y, picture.texture.key).setDepth(9.5).setScale(scale);
    const duration = 360;
    if (food) this.eating = duration + 330;
    scene.tweens.addCounter({
      from: 0, to: 1, duration, ease: 'Sine.InOut',
      onUpdate: tween => {
        if (!this.active) { icon.setVisible(false); return; }
        const t = tween.getValue() ?? 0;
        const target = this.figure.getWorldTransformMatrix().transformPoint(food ? -this.snout : -65, food ? -58 : 12);
        icon.setPosition(Phaser.Math.Linear(start.x, target.x, t), Phaser.Math.Linear(start.y, target.y, t) - 96 * Math.sin(t * Math.PI));
        icon.setScale(scale * (1 - 0.94 * t));
      },
      onComplete: () => {
        icon.destroy();
        if (food && this.active) sounds.munch();
      },
    });
  }

  chew(duration: number): void {
    sounds.munch();
    this.scene.tweens.add({ targets: this.pose, jaw: 1, duration: 110, yoyo: true, repeat: Math.round(duration / 220) - 1 });
  }

  showHearts(amount: number): void {
    this.cheer();
    for (let i = 0; i < amount; i++) {
      const heart = this.scene.add
        .graphics({ x: this.x + Phaser.Math.Between(-130, 130), y: this.y - 120 })
        .setDepth(18)
        .setScale(0);
      drawHeart(heart);
      this.scene.tweens.add({ targets: heart, scale: 1.3, duration: 250, delay: i * 120 });
      this.scene.tweens.add({
        targets: heart, y: heart.y - 200, alpha: 0, duration: 1400, delay: i * 120, onComplete: () => heart.destroy(),
      });
    }
  }

  override destroy(fromScene?: boolean): void {
    this.idleTimer.remove();
    this.scene?.events.off(Phaser.Scenes.Events.UPDATE, this.animate, this);
    this.scene?.tweens.killTweensOf([this, this.pose]);
    super.destroy(fromScene);
  }

  private bite(): void {
    sounds.bite();
    this.turnHome();
    this.pose.jaw = 0;
    this.scene.tweens.add({ targets: this.pose, lean: 0, walk: 1, flap: 0.6, duration: 160 });
  }

  private turnHome(): void {
    const dx = this.home.x - this.x;
    this.targetYaw = Math.atan2(dx, Math.max(1, this.home.y - this.y));
    this.pace = this.figure.isModel ? 1 : dx < 0 ? -this.facing : this.facing;
  }

  private rest(): void {
    this.targetYaw = this.following ? FORWARD : this.facing * PROFILE;
    this.scene.tweens.add({ targets: this.pose, walk: 0, flap: 0, lean: 0, jaw: 0, duration: 200 });
  }

  // Happy little jumps
  private cheer(): void {
    if (this.busy) return;
    sounds.roar(this.info.damage, false);
    this.scene.tweens.add({ targets: this.pose, hop: 1, duration: 170, yoyo: true, repeat: 2, ease: 'Sine.Out' });
    this.scene.tweens.add({ targets: this.pose, jaw: 0.8, flap: 1, duration: 170, hold: 600, yoyo: true });
  }

  private call(): void {
    if (this.busy) return;
    sounds.roar(this.info.damage, false);
    this.scene.tweens.add({ targets: this.pose, look: 1, jaw: 0.9, flap: 0.7, duration: 260, hold: 450, yoyo: true });
  }

  private get busy(): boolean {
    return this.performing || this.scene.tweens.isTweening(this) || this.scene.tweens.isTweening(this.pose);
  }

  private animate(_time: number, delta: number): void {
    this.clock += delta / 1000;
    const { walk, jaw, flap, lean, look, hop } = this.pose;
    const t = this.clock;
    const wave = (speed: number): number => Math.sin(t * speed);
    // Short legs take quicker steps than the big heavy ones.
    const cadence = 15 / this.figure.size;
    this.phase += cadence * Math.sign(this.pace) * Math.sqrt(Math.abs(this.pace)) * Math.min(delta, 50) / 1000;
    const phase = this.phase;
    const step = Math.sin(phase);

    const depth = this.depthTurn * (1 - lean);
    const steer = this.steer * (1 - lean);
    const pivot = 1 - Math.abs(this.turnProgress);
    const lift = Math.sin(pivot * Math.PI / 2);
    const turn = depth - steer * this.facing * 0.65;
    const breath = 1 + 0.018 * wave(2.6);
    const bounce = this.figure.stride(phase, walk, Math.max(hop, lift * 0.65), turn) + hop * 55 + lift * 21;
    const rate = lean > 0 || this.scene.tweens.isTweening(this) ? 18 : 10;
    this.yaw += Phaser.Math.Angle.Wrap(this.targetYaw - this.yaw) * (1 - Math.exp(-rate * delta / 1000));
    // A resting companion turns towards the player when it calls.
    this.figure.orient(this.yaw - this.facing * look * (this.following ? 1.65 : 0.72) * (1 - walk));
    // Keep the drawing's proportions. Change sides at the top of the hop.
    this.figure.setScale(this.figure.isModel ? 1 : -this.facing, breath);
    if (this.profileView) this.figure.x = steer * 38 * (1 - pivot);
    // Breathing stretches upwards, the feet stay on the ground
    this.figure.y = 130 * (1 - breath) - bounce;
    const side = this.figure.isModel ? Math.sin(this.yaw) : this.facing;
    if (this.shadow) {
      this.shadow.setX(this.figure.x - 40 * side * (1 - pivot)).setAlpha(0.26 - hop * 0.12).setScale(1 - hop * 0.25 - lift * 0.18);
    }
    this.figure.angle = side * (lean * 14 + walk * 1.5) + steer * 3;

    this.figure.turn('tail', wave(2.2) * 5 + step * 4 * walk - lean * 10 + turn * 2);
    this.figure.turn('arm', wave(3.1) * 7 + wave(22) * 16 * Math.max(hop, flap));
    // The wing folds up and down by squashing it, from lying flat to raised above the back
    this.figure.turn('wing', wave(2.6) * 3 - flap * 12, 1 - flap * (1.3 + 1.3 * wave(26)));

    const head = turn * 5 + wave(1.7) * 2.5 + look * 11 + Math.sin(2 * phase - 0.6) * 1.8 * walk;
    this.figure.turn('head', head);
    this.eating = Math.max(0, this.eating - delta);
    const munch = this.eating > 330 ? Phaser.Math.Clamp((570 - this.eating) / 180, 0, 1)
      : Math.abs(Math.sin(this.eating * Math.PI / 220));
    this.figure.turn('jaw', -Math.max(jaw, munch) * this.figure.jawAngle, 1, head);
    if (t > this.nextBlink + 0.13) this.nextBlink = t + Phaser.Math.FloatBetween(1.8, 4.5);
    this.figure.turn('eye', 0, t > this.nextBlink ? 0.12 : 1, head);
  }
}
